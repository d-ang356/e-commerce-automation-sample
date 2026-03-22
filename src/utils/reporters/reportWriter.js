/**
 * reportWriter.js
 *
 * Singleton that owns the dated output folder for one WDIO run.
 * Folder name: test-reports/YYYY-MM-DD_HH-MM-SS/
 *
 * Public API used by ConsoleReporter and analyze.js:
 *   getReportWriter()          → singleton ReportWriter instance
 *   writer.runDir              → absolute path to the dated folder
 *   writer.ndjsonPath          → absolute path to run.ndjson
 *   writer.appendNdjson(obj)   → append one record to run.ndjson
 *   writer.writeFile(name, txt)→ write an arbitrary file into runDir
 */

import fs from "fs";
import path from "path";

// ── Helpers ───────────────────────────────────────────────────────────────────

function pad(n) {
  return String(n).padStart(2, "0");
}

function datestamp() {
  const d = new Date();
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`
  );
}

// ── ReportWriter ──────────────────────────────────────────────────────────────

class ReportWriter {
  constructor(baseDir = "test-reports") {
    this.runDir = path.resolve(process.cwd(), baseDir, datestamp());
    this.ndjsonPath = path.join(this.runDir, "run.ndjson");

    fs.mkdirSync(this.runDir, { recursive: true });

    // Write a header comment so the file is recognisable even when empty
    fs.writeFileSync(
      this.ndjsonPath,
      `// WDIO run — ${new Date().toISOString()}\n`,
      "utf8"
    );
  }

  /** Append one structured record as a single JSON line. */
  appendNdjson(record) {
    fs.appendFileSync(this.ndjsonPath, JSON.stringify(record) + "\n", "utf8");
  }

  /** Write any file (e.g. HTML report) into the run folder. */
  writeFile(name, text) {
    const dest = path.join(this.runDir, name);
    fs.writeFileSync(dest, text, "utf8");
    return dest;
  }
}

// ── Singleton ─────────────────────────────────────────────────────────────────

let _instance = null;

/**
 * Returns the shared ReportWriter for this process.
 * Creates it (and the dated folder) on first call.
 */
export function getReportWriter() {
  if (!_instance) _instance = new ReportWriter();
  return _instance;
}

/**
 * Returns the path to the most recent run folder under test-reports/.
 * Used by analyze.js when launched independently (not during the WDIO run).
 */
export function findLatestRunDir(baseDir = "test-reports") {
  const base = path.resolve(process.cwd(), baseDir);
  if (!fs.existsSync(base)) {
    throw new Error(`Report base directory not found: ${base}`);
  }

  const entries = fs
    .readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((n) => /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/.test(n))
    .sort(); // lexicographic == chronological for this format

  if (!entries.length) {
    throw new Error(`No dated run folders found in ${base}`);
  }

  return path.join(base, entries[entries.length - 1]);
}