import fs from "fs";
import path from "path";

/**
 * htmlRenderer.js
 *
 * Converts the markdown analysis returned by the MCP server into a
 * self-contained HTML file.  No external CDN dependencies — everything
 * is inlined so reports work offline.
 *
 * Exported functions:
 *   renderSpecReport(spec, analysisMarkdown, meta) → HTML string
 */

// ── Minimal markdown → HTML ───────────────────────────────────────────────────
// We implement just the subset the LLM actually produces:
//   ## / ### headings, **bold**, `inline code`, ```fenced blocks```, bullet lists

function mdToHtml(md) {
  if (!md) return "";

  const lines = md.split("\n");
  const out = [];
  let inFence = false;
  let fenceLang = "";
  let fenceBuffer = [];

  const flush = () => {
    if (!fenceBuffer.length) return;
    const code = fenceBuffer
      .join("\n")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    out.push(`<pre><code class="lang-${fenceLang}">${code}</code></pre>`);
    fenceBuffer = [];
    fenceLang = "";
  };

  for (const raw of lines) {
    // Fenced code blocks
    if (/^```/.test(raw)) {
      if (inFence) {
        flush();
        inFence = false;
      } else {
        inFence = true;
        fenceLang = raw.replace(/^```/, "").trim() || "text";
      }
      continue;
    }

    if (inFence) {
      fenceBuffer.push(raw);
      continue;
    }

    // Headings
    if (/^### /.test(raw)) {
      out.push(`<h3>${inline(raw.slice(4))}</h3>`);
      continue;
    }
    if (/^## /.test(raw)) {
      out.push(`<h2>${inline(raw.slice(3))}</h2>`);
      continue;
    }
    if (/^# /.test(raw)) {
      out.push(`<h1>${inline(raw.slice(2))}</h1>`);
      continue;
    }

    // Bullet list items (-, *, •)
    if (/^[-*•] /.test(raw.trimStart())) {
      const indent = raw.length - raw.trimStart().length;
      out.push(`<li style="margin-left:${indent * 8}px">${inline(raw.trimStart().slice(2))}</li>`);
      continue;
    }

    // Empty line → paragraph break
    if (/^\s*$/.test(raw)) {
      out.push("<br>");
      continue;
    }

    out.push(`<p>${inline(raw)}</p>`);
  }

  if (inFence) flush(); // unterminated fence

  // Wrap consecutive <li> tags in <ul>
  return out
    .join("\n")
    .replace(/(<li[^>]*>[\s\S]*?<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
}

function inline(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

// ── Severity badge ────────────────────────────────────────────────────────────

function confidenceBadge(markdown) {
  const m = /##\s*Confidence\s*\n([^\n]+)/i.exec(markdown || "");
  if (!m) return "";
  const level = m[1].trim().toLowerCase().split(/[\s|]/)[0];
  const colors = { high: "#16a34a", medium: "#d97706", low: "#dc2626" };
  const bg = colors[level] || "#6b7280";
  return `<span style="background:${bg};color:#fff;border-radius:4px;padding:2px 10px;font-size:0.78rem;font-weight:600;letter-spacing:.05em">${level.toUpperCase()}</span>`;
}

// ── Main renderer ─────────────────────────────────────────────────────────────

/**
 * @param {object} spec
 * @param {string}   spec.specFile          relative spec path
 * @param {Array}    spec.failed            [{title, errors}]
 * @param {Array}    spec.passed            [{title}]
 * @param {Array}    spec.skipped           [{title}]
 * @param {number}   spec.durationMs
 *
 * @param {string} analysisMarkdown         raw markdown from the LLM
 *
 * @param {object} meta
 * @param {string}   meta.model             e.g. "qwen2.5-coder:7b"
 * @param {string[]} meta.filesAnalyzed     list of source files examined
 * @param {string}   meta.runTimestamp      ISO-8601 timestamp of the run
 */
export function renderSpecReport(spec, analysisMarkdown, meta = {}) {
  const failCount  = spec.failed.length;
  const passCount  = spec.passed.length;
  const skipCount  = (spec.skipped || []).length;
  const totalCount = failCount + passCount + skipCount;
  const durationS  = (spec.durationMs / 1000).toFixed(1);

  const failedRows = spec.failed
    .map(
      (f) => `
      <div class="test-row fail">
        <span class="icon">✖</span>
        <span class="test-title">${esc(f.title)}</span>
        ${f.errors
          .map(
            (e) => `
          <div class="error-block">
            <div class="error-msg">${esc(e.message)}</div>
            ${e.stack ? `<pre class="stack">${esc(e.stack)}</pre>` : ""}
          </div>`
          )
          .join("")}
      </div>`
    )
    .join("");

  const passedRows = spec.passed
    .map(
      (p) => `
      <div class="test-row pass">
        <span class="icon">✔</span>
        <span class="test-title">${esc(p.title)}</span>
      </div>`
    )
    .join("");

  const skippedRows = (spec.skipped || [])
    .map(
      (s) => `
      <div class="test-row skip">
        <span class="icon">⊘</span>
        <span class="test-title">${esc(s.title)}</span>
      </div>`
    )
    .join("");

  const filesHtml = (meta.filesAnalyzed || []).length
    ? `<ul class="file-list">${meta.filesAnalyzed.map((f) => `<li><code>${esc(f)}</code></li>`).join("")}</ul>`
    : "<p><em>No source files recorded.</em></p>";

  const badge = confidenceBadge(analysisMarkdown);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Failure Analysis — ${esc(spec.specFile)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      line-height: 1.6;
      padding: 2rem 1rem;
    }
    a { color: #38bdf8; }
    .container { max-width: 960px; margin: 0 auto; }

    /* ── Header ── */
    .page-header {
      border-left: 4px solid #f87171;
      padding: 1rem 1.25rem;
      background: #1e293b;
      border-radius: 0 8px 8px 0;
      margin-bottom: 2rem;
    }
    .page-header h1 { font-size: 1.1rem; color: #f87171; font-weight: 700; margin-bottom: .25rem; }
    .page-header .spec-path { font-size: .85rem; color: #94a3b8; font-family: monospace; word-break: break-all; }
    .meta-row { display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: .75rem; font-size: .82rem; color: #64748b; }
    .meta-row span strong { color: #cbd5e1; }

    /* ── Stats strip ── */
    .stats { display: flex; gap: .75rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .stat {
      flex: 1; min-width: 100px;
      background: #1e293b; border-radius: 8px; padding: .75rem 1rem;
      text-align: center;
    }
    .stat .num { font-size: 2rem; font-weight: 700; }
    .stat .lbl { font-size: .72rem; color: #64748b; text-transform: uppercase; letter-spacing: .08em; }
    .stat.fail .num { color: #f87171; }
    .stat.pass .num { color: #4ade80; }
    .stat.skip .num { color: #fbbf24; }
    .stat.total .num { color: #94a3b8; }

    /* ── Cards ── */
    .card {
      background: #1e293b; border-radius: 8px;
      margin-bottom: 1.5rem; overflow: hidden;
    }
    .card-header {
      padding: .75rem 1.25rem;
      font-weight: 600; font-size: .9rem;
      display: flex; align-items: center; gap: .5rem;
      border-bottom: 1px solid #334155;
    }
    .card-header.fail  { color: #f87171; }
    .card-header.pass  { color: #4ade80; }
    .card-header.skip  { color: #fbbf24; }
    .card-header.ai    { color: #818cf8; }
    .card-header.files { color: #38bdf8; }
    .card-body { padding: 1.25rem; }

    /* ── Test rows ── */
    .test-row { padding: .6rem 0; border-bottom: 1px solid #0f172a; }
    .test-row:last-child { border-bottom: none; }
    .test-row .icon { margin-right: .5rem; font-size: .9rem; }
    .test-row.fail .icon { color: #f87171; }
    .test-row.pass .icon { color: #4ade80; }
    .test-row.skip .icon { color: #fbbf24; }
    .test-title { font-size: .88rem; }

    /* ── Error blocks ── */
    .error-block { margin-top: .5rem; margin-left: 1.5rem; }
    .error-msg {
      background: #450a0a; border-left: 3px solid #f87171;
      color: #fca5a5; padding: .5rem .75rem;
      font-size: .83rem; border-radius: 0 4px 4px 0;
    }
    .stack {
      background: #0f172a; color: #64748b;
      font-size: .75rem; padding: .75rem; margin-top: .25rem;
      border-radius: 4px; overflow-x: auto; white-space: pre;
    }

    /* ── AI analysis markdown output ── */
    .ai-body { font-size: .9rem; }
    .ai-body h1 { font-size: 1.3rem; color: #e2e8f0; margin: 1rem 0 .5rem; }
    .ai-body h2 { font-size: 1.1rem; color: #818cf8; margin: 1.25rem 0 .4rem; border-bottom: 1px solid #334155; padding-bottom: .2rem; }
    .ai-body h3 { font-size: .95rem; color: #a5b4fc; margin: 1rem 0 .3rem; }
    .ai-body p  { margin: .4rem 0; color: #cbd5e1; }
    .ai-body ul { padding-left: 1.25rem; margin: .4rem 0; }
    .ai-body li { margin: .25rem 0; color: #cbd5e1; }
    .ai-body strong { color: #e2e8f0; }
    .ai-body code {
      background: #0f172a; color: #7dd3fc;
      padding: .1em .35em; border-radius: 3px;
      font-family: "JetBrains Mono", "Fira Code", Consolas, monospace;
      font-size: .85em;
    }
    .ai-body pre {
      background: #0f172a; border: 1px solid #334155;
      border-radius: 6px; padding: 1rem; overflow-x: auto;
      margin: .75rem 0;
    }
    .ai-body pre code {
      background: none; color: #e2e8f0; font-size: .82rem; padding: 0;
    }
    .ai-body br { display: block; margin: .3rem 0; content: ""; }

    /* ── File list ── */
    .file-list { padding-left: 1.25rem; }
    .file-list li { margin: .2rem 0; font-size: .83rem; }
    .file-list code { color: #38bdf8; font-size: .82rem; }

    /* ── Footer ── */
    .page-footer { text-align: center; color: #334155; font-size: .75rem; margin-top: 2rem; }
  </style>
</head>
<body>
<div class="container">

  <!-- Header -->
  <div class="page-header">
    <h1>⚠ Test Failure Analysis</h1>
    <div class="spec-path">${esc(spec.specFile)}</div>
    <div class="meta-row">
      <span><strong>Run:</strong> ${esc(meta.runTimestamp || new Date().toISOString())}</span>
      <span><strong>Duration:</strong> ${durationS}s</span>
      ${meta.model ? `<span><strong>Model:</strong> ${esc(meta.model)}</span>` : ""}
      ${badge ? `<span><strong>Confidence:</strong> ${badge}</span>` : ""}
    </div>
  </div>

  <!-- Stats strip -->
  <div class="stats">
    <div class="stat fail"><div class="num">${failCount}</div><div class="lbl">Failed</div></div>
    <div class="stat pass"><div class="num">${passCount}</div><div class="lbl">Passed</div></div>
    <div class="stat skip"><div class="num">${skipCount}</div><div class="lbl">Skipped</div></div>
    <div class="stat total"><div class="num">${totalCount}</div><div class="lbl">Total</div></div>
  </div>

  <!-- Failed tests -->
  ${failCount ? `
  <div class="card">
    <div class="card-header fail">✖ Failed Tests (${failCount})</div>
    <div class="card-body">${failedRows}</div>
  </div>` : ""}

  <!-- AI Analysis -->
  <div class="card">
    <div class="card-header ai">⚙ AI Root Cause Analysis</div>
    <div class="card-body ai-body">${mdToHtml(analysisMarkdown)}</div>
  </div>

  <!-- Passed tests (collapsed by default) -->
  ${passCount ? `
  <details>
    <summary style="cursor:pointer;color:#4ade80;margin-bottom:.5rem">✔ Passed Tests (${passCount})</summary>
    <div class="card">
      <div class="card-body">${passedRows}</div>
    </div>
  </details>` : ""}

  <!-- Source files analyzed -->
  <div class="card">
    <div class="card-header files">📂 Source Files Analyzed</div>
    <div class="card-body">${filesHtml}</div>
  </div>

  <div class="page-footer">Generated by WDIO Failure Analyzer • ${esc(meta.model || "local LLM")}</div>
</div>
</body>
</html>`;
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Master index renderer ─────────────────────────────────────────────────────

/**
 * Scan all dated run folders under baseDir and build a single index.html
 * that lists every HTML report across every run, newest run first.
 *
 * @param {string} baseDir   absolute path to test-reports/
 * @param {string} activeRunDir  the run just analyzed (highlighted)
 * @returns {string} HTML
 */
export function renderIndex(baseDir, activeRunDir) {
  const RUN_RE = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/;

  // Collect all run folders, newest first
  const runs = fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && RUN_RE.test(e.name))
    .map((e) => e.name)
    .sort()
    .reverse();

  const runSections = runs.map((runName) => {
    const runDir  = path.join(baseDir, runName);
    const isActive = path.resolve(runDir) === path.resolve(activeRunDir);

    // Read NDJSON for pass/fail totals
    const ndjsonPath = path.join(runDir, "run.ndjson");
    let totalPassed = 0, totalFailed = 0, totalSpecs = 0;
    if (fs.existsSync(ndjsonPath)) {
      const lines = fs.readFileSync(ndjsonPath, "utf8")
        .split("\n")
        .filter((l) => l.trim() && !l.startsWith("//"));
      for (const line of lines) {
        try {
          const r = JSON.parse(line);
          totalSpecs++;
          totalPassed += r.passed?.length ?? 0;
          totalFailed += r.failed?.length ?? 0;
        } catch { /* skip */ }
      }
    }

    // Collect HTML reports in this run folder
    const reports = fs
      .readdirSync(runDir)
      .filter((f) => f.endsWith("_analysis.html"))
      .sort();

    const reportRows = reports.length
      ? reports.map((f) => {
          const label = f.replace(/_analysis\.html$/, "").replace(/_/g, "/");
          // relative href from index.html (sits one level up in test-reports/)
          const href = `${runName}/${f}`;
          return `<li><a href="${esc(href)}">${esc(label)}</a></li>`;
        }).join("\n")
      : "<li><em>No analysis reports yet — run <code>npm run analyze</code></em></li>";

    const statusColor = totalFailed > 0 ? "#f87171" : "#4ade80";
    const badge = totalFailed > 0
      ? `<span class="badge fail">${totalFailed} failed</span>`
      : `<span class="badge pass">all passed</span>`;

    return `
    <section class="run${isActive ? " active" : ""}">
      <div class="run-header">
        <span class="run-name">${esc(runName)}${isActive ? " <em>(latest analysis)</em>" : ""}</span>
        <span class="run-meta">
          ${badge}
          <span class="dim">${totalSpecs} spec${totalSpecs !== 1 ? "s" : ""} · ${totalPassed} passed · ${totalFailed} failed</span>
        </span>
      </div>
      <ul class="report-list">${reportRows}</ul>
    </section>`;
  }).join("\n");

  const generatedAt = new Date().toISOString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>WDIO Failure Analysis — All Runs</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f172a; color: #e2e8f0;
      line-height: 1.6; padding: 2rem 1rem;
    }
    .container { max-width: 860px; margin: 0 auto; }
    h1 { font-size: 1.4rem; color: #818cf8; margin-bottom: .25rem; }
    .subtitle { color: #475569; font-size: .83rem; margin-bottom: 2rem; }

    .run {
      background: #1e293b; border-radius: 8px;
      margin-bottom: 1.25rem; overflow: hidden;
      border: 1px solid #334155;
    }
    .run.active { border-color: #818cf8; }

    .run-header {
      display: flex; align-items: center; justify-content: space-between;
      flex-wrap: wrap; gap: .5rem;
      padding: .75rem 1.25rem;
      border-bottom: 1px solid #334155;
      background: #0f172a;
    }
    .run-name { font-family: monospace; font-size: .9rem; color: #cbd5e1; }
    .run-name em { color: #818cf8; font-style: normal; font-size: .78rem; margin-left: .5rem; }
    .run-meta { display: flex; align-items: center; gap: .75rem; }
    .dim { color: #475569; font-size: .8rem; }

    .badge {
      font-size: .72rem; font-weight: 700; letter-spacing: .05em;
      padding: 2px 8px; border-radius: 4px; text-transform: uppercase;
    }
    .badge.fail { background: #7f1d1d; color: #fca5a5; }
    .badge.pass { background: #14532d; color: #86efac; }

    .report-list {
      list-style: none; padding: 1rem 1.25rem;
      display: flex; flex-direction: column; gap: .4rem;
    }
    .report-list li { font-size: .88rem; }
    .report-list a {
      color: #38bdf8; text-decoration: none;
      display: inline-flex; align-items: center; gap: .4rem;
    }
    .report-list a::before { content: "⚠"; font-size: .75rem; color: #f87171; }
    .report-list a:hover { text-decoration: underline; }
    .report-list em { color: #475569; font-size: .83rem; }

    footer { text-align: center; color: #334155; font-size: .72rem; margin-top: 2rem; }
  </style>
</head>
<body>
<div class="container">
  <h1>⚙ WDIO Failure Analysis</h1>
  <p class="subtitle">All runs · Generated ${esc(generatedAt)} · Newest first</p>
  ${runSections || "<p style=\"color:#475569\">No runs found yet.</p>"}
  <footer>test-reports/ · ${esc(baseDir)}</footer>
</div>
</body>
</html>`;
}