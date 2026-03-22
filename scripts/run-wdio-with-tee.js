#!/usr/bin/env node
/**
 * run-wdio-with-tee.js
 *
 * Wrapper script to run WDIO with spec argument and tee output.
 * Usage: node scripts/run-wdio-with-tee.js <config-path> [spec-path]
 *
 * Examples:
 *   node scripts/run-wdio-with-tee.js ./config/browsers/chrome.conf.js
 *   node scripts/run-wdio-with-tee.js ./config/browsers/chrome.conf.js ./tests/specs/checkout.spec.js
 */

import { spawn } from "child_process";
import { createWriteStream } from "fs";
import path from "path";

const configPath = process.argv[2];
const specPath = process.argv[3];
const teeOutputPath = "test-reports/.latest-console.txt";

if (!configPath) {
  console.error("Usage: node run-wdio-with-tee.js <config-path> [spec-path]");
  process.exit(1);
}

// Build wdio arguments
const wdioArgs = ["run", configPath];
if (specPath) {
  wdioArgs.push("--spec", specPath);
}

console.log(`Running: wdio ${wdioArgs.join(" ")}`);

// Spawn wdio process
const wdio = spawn("npx", ["wdio", ...wdioArgs], {
  stdio: ["inherit", "pipe", "pipe"],
  shell: true,
});

// Create tee output stream
const teeStream = createWriteStream(teeOutputPath, { flags: "w" });

// Pipe stdout and stderr to both console and tee file
wdio.stdout.pipe(process.stdout);
wdio.stdout.pipe(teeStream);
wdio.stderr.pipe(process.stderr);
wdio.stderr.pipe(teeStream);

wdio.on("close", (code) => {
  teeStream.end();
  process.exit(code);
});
