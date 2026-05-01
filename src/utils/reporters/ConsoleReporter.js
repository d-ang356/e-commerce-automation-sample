import WDIOReporter from "@wdio/reporter";
import chalk from "chalk";
import path from "path";
import { getReportWriter } from "./reportWriter.js";

/**
 * ConsoleReporter
 *
 * Dual output:
 *  1. Colored, human-readable stdout (unchanged from previous version)
 *  2. NDJSON log — one JSON line per completed spec, written to the dated
 *     run folder managed by reportWriter.  The analyze.js script reads this.
 *
 * NDJSON line shape:
 * {
 *   specFile: string,          // relative path from cwd
 *   passed:  [{ title }],
 *   failed:  [{ title, errors: [{ message, stack }] }],
 *   skipped: [{ title }],
 *   durationMs: number,
 *   timestamp: string          // ISO-8601
 * }
 */
export default class ConsoleReporter extends WDIOReporter {
  constructor(options) {
    super({ ...options, stdout: true });
    // cid → { specFile, passed[], failed[], skipped[], startTime }
    this._suites = new Map();
    this._writer = null; // lazy — initialised on first suite
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  onSuiteStart(suite) {
    if (suite.parent) return; // nested describe blocks — ignore

    const cid = suite.cid;
    if (this._suites.has(cid)) return;

    // Lazy-init the shared report writer (creates the dated folder once)
    if (!this._writer) {
      this._writer = getReportWriter();
      // Expose the run directory to the afterTest hook in the same worker process
      // so failure artifacts land in the same folder as the NDJSON.
      process.env.WDIO_ARTIFACT_DIR = this._writer.runDir;
    }

    const specFile = suite.file
      ? path.relative(process.cwd(), suite.file)
      : suite.title;

    this._suites.set(cid, {
      specFile,
      passed: [],
      failed: [],
      skipped: [],
      startTime: Date.now(),
    });

    this._printSuiteHeader(specFile);
  }

  onTestPass(test) {
    const entry = this._suites.get(test.cid);
    if (!entry) return;
    entry.passed.push({ title: test.fullTitle });
    this._printPass(test.fullTitle);
  }

  onTestFail(test) {
    const entry = this._suites.get(test.cid);
    if (!entry) return;
    const errors = (test.errors || []).map((e) => ({
      message: e.message || String(e),
      stack: e.stack || "",
    }));
    entry.failed.push({ title: test.fullTitle, errors });
    this._printFail(test.fullTitle, test.errors || []);
  }

  onTestSkip(test) {
    const entry = this._suites.get(test.cid);
    if (!entry) return;
    entry.skipped.push({ title: test.fullTitle });
    this._printSkip(test.fullTitle);
  }

  onSuiteEnd(suite) {
    if (suite.parent) return; // only handle top-level close

    const entry = this._suites.get(suite.cid);
    if (!entry) return;

    this._printSuiteFooter(entry);
    this._flushNdjson(entry);
    this._suites.delete(suite.cid);
  }

  // ── NDJSON persistence ────────────────────────────────────────────────────

  _flushNdjson(entry) {
    if (!this._writer) return;

    const record = {
      specFile: entry.specFile,
      passed: entry.passed,
      failed: entry.failed,
      skipped: entry.skipped,
      durationMs: Date.now() - entry.startTime,
      timestamp: new Date().toISOString(),
    };

    try {
      this._writer.appendNdjson(record);
    } catch (err) {
      // Never crash the test run over reporting
      console.error(chalk.yellow(`[ConsoleReporter] NDJSON write failed: ${err.message}`));
    }
  }

  // ── Console printers (unchanged from v1) ─────────────────────────────────

  _printSuiteHeader(specFile) {
    const bar = this._bar(specFile.length + 14);
    console.log("");
    console.log(chalk.cyan(bar));
    console.log(chalk.cyan(`  ▶  START  `) + chalk.white.bold(specFile));
    console.log(chalk.cyan(bar));
  }

  _printPass(title) {
    console.log(`  ${chalk.green("✔")}  ${chalk.green(title)}`);
  }

  _printFail(title, errors) {
    console.log(`  ${chalk.red("✖")}  ${chalk.red.bold(title)}`);
    for (const err of errors) {
      const message = err.message || String(err);
      const messageLines = message.split("\n");
      console.log(`     ${chalk.red(messageLines[0])}`);
      for (const line of messageLines.slice(1)) {
        console.log(`     ${chalk.red(line)}`);
      }
      if (err.stack) {
        const stackLines = err.stack
          .split("\n")
          .filter((l) => !l.startsWith(message.split("\n")[0]))
          .filter(Boolean);
        for (const line of stackLines) {
          console.log(`       ${chalk.gray(line.trim())}`);
        }
      }
    }
  }

  _printSkip(title) {
    console.log(
      `  ${chalk.yellow("⊘")}  ${chalk.yellow(title)} ${chalk.gray("(skipped)")}`
    );
  }

  _printSuiteFooter(entry) {
    const elapsed = ((Date.now() - entry.startTime) / 1000).toFixed(1);
    const passed  = entry.passed.length;
    const failed  = entry.failed.length;
    const skipped = entry.skipped.length;

    const summary = [
      passed  ? chalk.green(`${passed} passed`)   : null,
      failed  ? chalk.red(`${failed} failed`)     : null,
      skipped ? chalk.yellow(`${skipped} skipped`) : null,
    ]
      .filter(Boolean)
      .join(chalk.gray(", "));

    const bar = this._bar(entry.specFile.length + 14);
    const statusIcon = failed ? chalk.red("■") : chalk.green("■");
    console.log(chalk.cyan(bar));
    console.log(
      `  ${statusIcon}  ${chalk.cyan("END")}  ${chalk.white.bold(entry.specFile)}  ` +
        chalk.gray(`(${summary}${chalk.gray(`, ${elapsed}s`)})`)
    );
    console.log(chalk.cyan(bar));
    console.log("");
  }

  _bar(minWidth = 60) {
    return "─".repeat(Math.max(minWidth + 4, 64));
  }
}