#!/usr/bin/env node
/**
 * tee.js
 *
 * Cross-platform stdin → stdout + file tee.
 * Replaces the Unix `tee` command in npm scripts so they work on Windows.
 *
 * Usage (in package.json scripts):
 *   "wdio run ... 2>&1 | node scripts/tee.js test-reports/.latest-console.txt"
 */

import fs from "fs";
import path from "path";

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: node scripts/tee.js <output-file>");
  process.exit(1);
}

// Ensure the parent directory exists
fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });

const fileStream = fs.createWriteStream(filePath, { flags: "w" });

process.stdin.on("data", (chunk) => {
  process.stdout.write(chunk);
  fileStream.write(chunk);
});

process.stdin.on("end", () => {
  fileStream.end();
});

process.stdin.on("error", () => fileStream.end());
fileStream.on("error", (e) => {
  console.error(`tee.js write error: ${e.message}`);
});