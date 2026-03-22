#!/usr/bin/env node
/**
 * analyze.js
 *
 * Post-run failure analysis script.
 * Reads the NDJSON log produced by ConsoleReporter, sends each failed
 * spec to the MCP server (which calls the local Ollama model), and
 * writes one HTML report per spec into the same run folder.
 *
 * Usage:
 *   node src/analysis/analyze.js              # analyzes latest run
 *   node src/analysis/analyze.js --run 2026-03-22_14-30-00  # specific run
 *   node src/analysis/analyze.js --spec checkout/cart.spec.js  # one spec only
 *   node src/analysis/analyze.js --all        # include specs with no failures
 *
 * npm shorthand (add to package.json scripts):
 *   "analyze": "node src/analysis/analyze.js"
 */

import fs from "fs";
import path from "path";
import { parseArgs } from "util";
import * as dotenv from "dotenv";
import { McpClient } from "./mcpClient.js";
import { renderSpecReport, renderIndex } from "./htmlRenderer.js";
import { findLatestRunDir } from "../utils/reporters/reportWriter.js";

// Load .env from project root before anything reads process.env
dotenv.config();

// ── CLI args ──────────────────────────────────────────────────────────────────

const { values: argv } = parseArgs({
  options: {
    run:       { type: "string",  short: "r" }, // specific run folder name
    spec:      { type: "string",  short: "s" }, // filter to one spec file
    all:       { type: "boolean", short: "a", default: false }, // include passing specs
    "all-runs":{ type: "boolean",             default: false }, // analyze every unanalyzed run
    help:      { type: "boolean", short: "h", default: false },
  },
  strict: false,
});

if (argv.help) {
  console.log(`
Usage: node src/analysis/analyze.js [options]

Options:
  -r, --run   <folder>  Analyze a specific dated run folder (default: latest)
  -s, --spec  <path>    Analyze only the spec matching this substring
  -a, --all             Include specs that have no failures
      --all-runs        Analyze ALL run folders that have failures but no reports yet
  -h, --help            Show this help
`);
  process.exit(0);
}

// ── Logging helpers ───────────────────────────────────────────────────────────

const C = {
  reset:  "\x1b[0m",
  cyan:   "\x1b[36m",
  green:  "\x1b[32m",
  red:    "\x1b[31m",
  yellow: "\x1b[33m",
  gray:   "\x1b[90m",
  bold:   "\x1b[1m",
};

const log  = (...a) => console.log(...a);
const info = (msg)  => log(`${C.cyan}ℹ${C.reset}  ${msg}`);
const ok   = (msg)  => log(`${C.green}✔${C.reset}  ${msg}`);
const warn = (msg)  => log(`${C.yellow}⚠${C.reset}  ${msg}`);
const err  = (msg)  => log(`${C.red}✖${C.reset}  ${msg}`);
const dim  = (msg)  => log(`${C.gray}${msg}${C.reset}`);
const sep  = ()     => log(`${C.gray}${"─".repeat(64)}${C.reset}`);

// ── NDJSON reader ─────────────────────────────────────────────────────────────

function readNdjson(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return raw
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("//")) // skip header comment
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        warn(`Skipping malformed NDJSON line: ${l.slice(0, 80)}`);
        return null;
      }
    })
    .filter(Boolean);
}

// ── Slug helpers ──────────────────────────────────────────────────────────────

/** Turn a spec path into a safe filename: tests/specs/a/b.spec.js → a_b.spec */
function specToFilename(specFile) {
  return specFile
    .replace(/^.*specs[\\/]/, "") // strip leading path up to /specs/
    .replace(/[\\/]/g, "_")
    .replace(/\.[jt]sx?$/, "")   // drop .js/.ts extension
    .replace(/[^a-zA-Z0-9_.-]/g, "_");
}

// ── Build human-readable console text block for a spec ────────────────────────

function buildConsoleBlock(spec) {
  const lines = [];
  lines.push(`START OF TEST EXECUTION FOR SPEC ${spec.specFile}`);
  lines.push("");

  for (const t of spec.passed) {
    lines.push(`  ✔  ${t.title}`);
  }
  for (const t of spec.failed) {
    lines.push(`  ✖  ${t.title}`);
    for (const e of t.errors || []) {
      lines.push(`     Error: ${e.message}`);
      if (e.stack) {
        for (const frame of e.stack.split("\n").filter(Boolean)) {
          lines.push(`       ${frame.trim()}`);
        }
      }
    }
  }
  for (const t of spec.skipped || []) {
    lines.push(`  ⊘  ${t.title} (skipped)`);
  }

  lines.push("");
  lines.push(`END OF TEST EXECUTION FOR SPEC ${spec.specFile}`);
  return lines.join("\n");
}

// ── Resolve absolute spec path ────────────────────────────────────────────────

function resolveSpecPath(specFile) {
  // specFile is already relative to cwd (stored that way by ConsoleReporter)
  const abs = path.resolve(process.cwd(), specFile);
  if (fs.existsSync(abs)) return abs;

  // Fallback: maybe the file moved or CI uses a different cwd
  warn(`Spec file not found at ${abs} — analysis may have limited code context`);
  return abs; // still pass it; server will warn gracefully
}

// ── Run discovery ────────────────────────────────────────────────────────────────

const RUN_RE = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/;

/**
 * Return all dated run folders under test-reports/ that:
 *  - have a run.ndjson with at least one failed spec
 *  - have NO *_analysis.html files yet (i.e. not yet analyzed)
 * Sorted oldest → newest so the session context builds up chronologically.
 */
function findUnanalyzedRuns(baseDir) {
  if (!fs.existsSync(baseDir)) return [];

  return fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && RUN_RE.test(e.name))
    .map((e) => path.join(baseDir, e.name))
    .filter((dir) => {
      const ndjson = path.join(dir, "run.ndjson");
      if (!fs.existsSync(ndjson)) return false;

      // Must have at least one failure
      const lines = fs.readFileSync(ndjson, "utf8").split("\n")
        .filter((l) => l.trim() && !l.startsWith("//"));
      const hasFailure = lines.some((l) => {
        try { return JSON.parse(l).failed?.length > 0; } catch { return false; }
      });
      if (!hasFailure) return false;

      // Must not already have analysis reports
      const hasReports = fs.readdirSync(dir).some((f) => f.endsWith("_analysis.html"));
      return !hasReports;
    })
    .sort(); // oldest first → chronological session context
}

// ── Main ──────────────────────────────────────────────────────────────────────

/**
 * Analyze all failed specs inside a single run folder.
 * Returns the list of result objects written.
 *
 * @param {string}    runDir    absolute path to dated run folder
 * @param {McpClient} client    already-connected MCP client
 * @param {object}    opts
 * @param {string}    [opts.sessionId]   carry session across runs
 * @param {boolean}   [opts.includeAll]  include passing specs too
 * @param {string}    [opts.specFilter]  substring filter on specFile
 * @returns {{ results, sessionId }}
 */
async function analyzeRunDir(runDir, client, { sessionId, includeAll, specFilter } = {}) {
  const ndjsonPath = path.join(runDir, "run.ndjson");
  if (!fs.existsSync(ndjsonPath)) {
    warn(`No run.ndjson in ${runDir} — skipping.`);
    return { results: [], sessionId };
  }

  info(`Run folder : ${runDir}`);
  sep();

  let specs = readNdjson(ndjsonPath);
  if (!includeAll) specs = specs.filter((s) => s.failed.length > 0);
  if (specFilter)  specs = specs.filter((s) => s.specFile.includes(specFilter));

  if (!specs.length) {
    warn("No failed specs in this run — skipping.");
    return { results: [], sessionId };
  }

  info(`Specs to analyze: ${specs.length}`);
  log("");

  const runTimestamp = new Date().toISOString();
  const results = [];

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    sep();
    log(`${C.bold}[${i + 1}/${specs.length}]${C.reset} ${C.cyan}${spec.specFile}${C.reset}`);
    log(`  Failures: ${C.red}${spec.failed.length}${C.reset}  Passed: ${C.green}${spec.passed.length}${C.reset}`);
    log("");

    const consoleOutput = buildConsoleBlock(spec);
    const specFilePath  = resolveSpecPath(spec.specFile);

    let analysis, model, filesAnalyzed;

    try {
      info("Sending to MCP server…");
      const response = await client.analyzeFailure({
        consoleOutput,
        specFilePath,
        sessionId,
      });

      if (!response.success) {
        warn(`MCP server returned an error: ${response.error}`);
        analysis = `**Analysis unavailable**\n\nServer error: ${response.error}`;
        filesAnalyzed = [];
      } else {
        ok("Analysis received.");
        analysis      = response.analysis;
        model         = response.model;
        filesAnalyzed = response.filesAnalyzed || [];
        sessionId     = response.sessionId;
      }
    } catch (e) {
      err(`Unexpected error during analysis: ${e.message}`);
      analysis = `**Analysis unavailable**\n\nError: ${e.message}`;
      filesAnalyzed = [];
    }

    const html     = renderSpecReport(spec, analysis, { model, filesAnalyzed, runTimestamp });
    const htmlName = `${specToFilename(spec.specFile)}_analysis.html`;
    const htmlPath = path.join(runDir, htmlName);
    fs.writeFileSync(htmlPath, html, "utf8");
    ok(`Report written → ${htmlPath}`);

    results.push({ specFile: spec.specFile, htmlPath, failCount: spec.failed.length });
  }

  return { results, sessionId };
}

async function main() {
  const baseDir   = path.resolve(process.cwd(), "test-reports");
  const indexPath = path.join(baseDir, "index.html");

  // ── Determine which run folders to process ────────────────────────────────

  let runDirs = [];

  if (argv["all-runs"]) {
    runDirs = findUnanalyzedRuns(baseDir);
    if (!runDirs.length) {
      ok("All run folders with failures have already been analyzed.");
      process.exit(0);
    }
    info(`Found ${runDirs.length} unanalyzed run folder${runDirs.length !== 1 ? "s" : ""}:`);
    runDirs.forEach((d) => dim(`  ${path.basename(d)}`));
    log("");
  } else if (argv.run) {
    const dir = path.resolve(baseDir, argv.run);
    if (!fs.existsSync(dir)) {
      err(`Run folder not found: ${dir}`);
      process.exit(1);
    }
    runDirs = [dir];
  } else {
    try {
      runDirs = [findLatestRunDir()];
    } catch (e) {
      err(e.message);
      process.exit(1);
    }
  }

  // ── Connect once — reuse across all run folders ───────────────────────────

  const client = new McpClient();
  info("Starting MCP server…");
  try {
    await client.connect();
    ok("MCP server connected.\n");
  } catch (e) {
    err(`Failed to connect to MCP server: ${e.message}`);
    err("Make sure Python, dependencies, and Ollama are available.");
    process.exit(1);
  }

  // Session carries forward across all runs for cumulative LLM context
  let sessionId = undefined;
  const allResults = [];
  let lastRunDir = runDirs[0];

  // ── Process each run folder sequentially ─────────────────────────────────

  for (let ri = 0; ri < runDirs.length; ri++) {
    const runDir = runDirs[ri];
    lastRunDir = runDir;

    if (runDirs.length > 1) {
      log("");
      log(`${C.bold}${C.cyan}══ Run ${ri + 1}/${runDirs.length}: ${path.basename(runDir)} ══${C.reset}`);
    }

    const { results, sessionId: nextSession } = await analyzeRunDir(runDir, client, {
      sessionId,
      includeAll: argv.all,
      specFilter: argv.spec,
    });

    sessionId = nextSession;
    allResults.push(...results.map((r) => ({ ...r, runDir })));
  }

  // ── Cleanup ───────────────────────────────────────────────────────────────

  sep();
  info("Disconnecting from MCP server…");
  try {
    if (sessionId) await client.clearSession(sessionId);
    await client.disconnect();
  } catch { /* Non-fatal */ }

  // ── Refresh master index ──────────────────────────────────────────────────

  try {
    const indexHtml = renderIndex(baseDir, lastRunDir);
    fs.writeFileSync(indexPath, indexHtml, "utf8");
    ok(`Master index updated → ${indexPath}`);
  } catch (e) {
    warn(`Could not write master index: ${e.message}`);
  }

  // ── Final summary ─────────────────────────────────────────────────────────

  sep();
  log(`\n${C.bold}Analysis complete.${C.reset}  ${allResults.length} report${allResults.length !== 1 ? "s" : ""} written:\n`);
  for (const r of allResults) {
    log(`  ${C.green}✔${C.reset}  ${r.specFile} (${r.failCount} failure${r.failCount !== 1 ? "s" : ""})`);
    dim(`       → ${r.htmlPath}`);
  }
  log(`\n  ${C.cyan}Master index:${C.reset} ${indexPath}\n`);
}

main().catch((e) => {
  err(`Fatal: ${e.message}`);
  console.error(e);
  process.exit(1);
});