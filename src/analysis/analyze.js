#!/usr/bin/env node
/**
 * analyze.js
 *
 * Post-run failure analysis script.
 * Reads the NDJSON log produced by ConsoleReporter, sends each failed
 * spec to the MCP server (which calls the local Ollama model), and
 * writes one HTML report per spec into the same run folder.
 *
 * IMPORTANT — what this script does NOT do:
 *   It does not read source files, walk imports, or pass file contents
 *   to the MCP server. That is the Python server's job (CodeAnalyzer /
 *   tree-sitter). Doing it here would bypass the server's import walker
 *   and cause the LLM to miss bugs in page objects.
 *   This script's only job: read NDJSON → build console block → pass
 *   console_output + spec_file_path → render HTML from the response.
 *
 * Usage:
 *   node src/analysis/analyze.js              # analyzes latest run
 *   node src/analysis/analyze.js --run 2026-03-22_14-30-00
 *   node src/analysis/analyze.js --spec checkout/cart.spec.js
 *   node src/analysis/analyze.js --all        # include specs with no failures
 *   node src/analysis/analyze.js --all-runs   # all unanalyzed runs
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
    run:        { type: "string",  short: "r" },
    spec:       { type: "string",  short: "s" },
    all:        { type: "boolean", short: "a", default: false },
    "all-runs": { type: "boolean",             default: false },
    help:       { type: "boolean", short: "h", default: false },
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
    .filter((l) => l.trim() && !l.startsWith("//"))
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

// ── Slug helper ───────────────────────────────────────────────────────────────

function specToFilename(specFile) {
  return specFile
    .replace(/^.*specs[\\/]/, "")
    .replace(/[\\/]/g, "_")
    .replace(/\.[jt]sx?$/, "")
    .replace(/[^a-zA-Z0-9_.-]/g, "_");
}

// ── Console block builder ─────────────────────────────────────────────────────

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

// ── Spec file path resolution ─────────────────────────────────────────────────

/**
 * Resolve the spec file to an absolute path the Python server can read.
 * The server must be able to open this path — it runs on the same machine,
 * so a local absolute path is all that's needed.
 */
function resolveSpecPath(specFile) {
  // specFile is stored relative to cwd by ConsoleReporter
  const abs = path.resolve(process.cwd(), specFile);
  if (fs.existsSync(abs)) return abs;

  warn(`Spec file not found: ${abs} — server will have limited code context`);
  return abs; // pass anyway; server warns gracefully
}

// ── Run discovery ─────────────────────────────────────────────────────────────

const RUN_RE = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/;

function findUnanalyzedRuns(baseDir) {
  if (!fs.existsSync(baseDir)) return [];

  return fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && RUN_RE.test(e.name))
    .map((e) => path.join(baseDir, e.name))
    .filter((dir) => {
      const ndjson = path.join(dir, "run.ndjson");
      if (!fs.existsSync(ndjson)) return false;

      const lines = fs.readFileSync(ndjson, "utf8").split("\n")
        .filter((l) => l.trim() && !l.startsWith("//"));
      const hasFailure = lines.some((l) => {
        try { return JSON.parse(l).failed?.length > 0; } catch { return false; }
      });
      if (!hasFailure) return false;

      const hasReports = fs.readdirSync(dir).some((f) => f.endsWith("_analysis.html"));
      return !hasReports;
    })
    .sort(); // oldest first → chronological session context
}

// ── Core: analyze one run folder ──────────────────────────────────────────────

async function analyzeRunDir(runDir, client, { includeAll, specFilter } = {}) {
  const ndjsonPath = path.join(runDir, "run.ndjson");
  if (!fs.existsSync(ndjsonPath)) {
    warn(`No run.ndjson in ${runDir} — skipping.`);
    return { results: [] };
  }

  info(`Run folder : ${runDir}`);
  sep();

  let specs = readNdjson(ndjsonPath);
  if (!includeAll) specs = specs.filter((s) => s.failed.length > 0);
  if (specFilter)  specs = specs.filter((s) => s.specFile.includes(specFilter));

  if (!specs.length) {
    warn("No failed specs in this run — skipping.");
    return { results: [] };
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

    // Resolve failure artifacts (screenshot + DOM snapshot) saved by wdio.conf.js afterTest
    const artifactKey = spec.specFile.replace(/[\\/]/g, '__');

    function findArtifact(baseDir, fileName) {
      // Primary: look in the current run folder
      const primary = path.join(baseDir, 'artifacts', fileName);
      if (fs.existsSync(primary)) return primary;

      // Fallback: older runs may have artifacts in the wrong folder due to
      // a race condition in the directory-scan approach. Search all run folders.
      const reportsBase = path.resolve(process.cwd(), 'test-reports');
      if (!fs.existsSync(reportsBase)) return null;
      const runDirs = fs.readdirSync(reportsBase, { withFileTypes: true })
        .filter(e => e.isDirectory() && /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/.test(e.name))
        .map(e => path.join(reportsBase, e.name, 'artifacts', fileName));
      for (const p of runDirs) {
        if (fs.existsSync(p)) return p;
      }
      return null;
    }

    const screenshotPath = findArtifact(runDir, `${artifactKey}_screenshot.txt`);
    const domPath        = findArtifact(runDir, `${artifactKey}_dom.html`);

    let screenshotBase64;
    let domSnapshot;

    if (screenshotPath) {
      screenshotBase64 = fs.readFileSync(screenshotPath, 'utf8');
    } else {
      warn(`No screenshot artifact found for ${spec.specFile}`);
    }

    if (domPath) {
      domSnapshot = fs.readFileSync(domPath, 'utf8');
    } else {
      warn(`No DOM snapshot artifact found for ${spec.specFile}`);
    }

    let analysis, model, filesAnalyzed;

    try {
      info("Sending to MCP server…");
      // Each spec gets a brand-new session — no history carried forward.
      // Passing a session across specs causes the 7B model to recycle
      // conclusions from previous analyses instead of reading the new code.
      const response = await client.analyzeFailure({
        consoleOutput,
        specFilePath,
        screenshotBase64,
        domSnapshot,
        screenshotMimeType: screenshotBase64 ? 'image/png' : undefined,
        // sessionId intentionally omitted — server creates a fresh one each time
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
        // response.sessionId intentionally discarded — not carried forward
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

  return { results };
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const baseDir   = path.resolve(process.cwd(), "test-reports");
  const indexPath = path.join(baseDir, "index.html");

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

  const allResults = [];
  let lastRunDir = runDirs[0];

  for (let ri = 0; ri < runDirs.length; ri++) {
    const runDir = runDirs[ri];
    lastRunDir = runDir;

    if (runDirs.length > 1) {
      log("");
      log(`${C.bold}${C.cyan}══ Run ${ri + 1}/${runDirs.length}: ${path.basename(runDir)} ══${C.reset}`);
    }

    const { results } = await analyzeRunDir(runDir, client, {
      includeAll: argv.all,
      specFilter: argv.spec,
    });

    allResults.push(...results.map((r) => ({ ...r, runDir })));
  }

  sep();
  info("Disconnecting from MCP server…");
  try {
    await client.disconnect();
  } catch { /* Non-fatal */ }

  try {
    const indexHtml = renderIndex(baseDir, lastRunDir);
    fs.writeFileSync(indexPath, indexHtml, "utf8");
    ok(`Master index updated → ${indexPath}`);
  } catch (e) {
    warn(`Could not write master index: ${e.message}`);
  }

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