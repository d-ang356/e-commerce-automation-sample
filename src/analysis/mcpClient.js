/**
 * mcpClient.js
 *
 * Thin wrapper around the MCP TypeScript SDK that:
 *  1. Spawns the Python MCP server as a stdio child process
 *  2. Exposes a single `analyzeFailure(params)` call
 *  3. Tears the process down cleanly when done
 *
 * IMPORTANT — responsibility split:
 *   This client passes ONLY console_output + spec_file_path to the server.
 *   The Python server's CodeAnalyzer handles all file reading and import
 *   resolution via tree-sitter. Do NOT read or pass source files from here —
 *   doing so bypasses the server's import walker and causes the LLM to miss
 *   bugs in page objects / utilities that are only reachable via imports.
 *
 * Python resolution order (no config needed for the common case):
 *  1. MCP_PYTHON_CMD=uv   → uv run --project <serverDir> <script>
 *  2. .venv found inside serverDir → that venv's python directly
 *  3. MCP_PYTHON_CMD=<anything else> → treat as python binary path/name
 *  4. fallback → "python" (Windows) / "python3" (Unix)
 *
 * Set MCP_SERVER_PATH in .env to point at mcp_server.py if it lives
 * outside the default location (<project-root>/mcp_server/mcp_server.py).
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_WIN = process.platform === "win32";

// ── Path resolution ───────────────────────────────────────────────────────────

function resolveServerScript() {
  if (process.env.MCP_SERVER_PATH) {
    return path.resolve(process.env.MCP_SERVER_PATH);
  }
  // Default: <project-root>/mcp_server/mcp_server.py
  // src/analysis/mcpClient.js → up 3 levels → project root
  return path.resolve(__dirname, "../../../mcp_server/mcp_server.py");
}

/**
 * Return { command, args } to spawn the MCP server process.
 *
 * @param {string} serverScript  absolute path to mcp_server.py
 */
function resolveSpawnArgs(serverScript) {
  const serverDir = path.dirname(serverScript);
  const envCmd = (process.env.MCP_PYTHON_CMD || "").trim();

  // ── 1. Explicit uv ──────────────────────────────────────────────────────────
  if (envCmd.toLowerCase() === "uv") {
    // uv run --project <dir> <script>
    // --project tells uv where the pyproject.toml / .venv lives,
    // so it works regardless of the Node process's cwd.
    return {
      command: IS_WIN ? "uv.exe" : "uv",
      args: ["run", "--project", serverDir, serverScript],
    };
  }

  // ── 2. Auto-detect .venv inside the server directory ───────────────────────
  if (!envCmd) {
    const venvPython = IS_WIN
      ? path.join(serverDir, ".venv", "Scripts", "python.exe")
      : path.join(serverDir, ".venv", "bin", "python");

    if (fs.existsSync(venvPython)) {
      return { command: venvPython, args: [serverScript] };
    }
  }

  // ── 3. Explicit binary name/path (e.g. MCP_PYTHON_CMD=python3.11) ──────────
  if (envCmd) {
    return { command: envCmd, args: [serverScript] };
  }

  // ── 4. Bare fallback ────────────────────────────────────────────────────────
  return {
    command: IS_WIN ? "python" : "python3",
    args: [serverScript],
  };
}

// ── McpClient ─────────────────────────────────────────────────────────────────

export class McpClient {
  constructor() {
    this._client = null;
    this._transport = null;
    this._connected = false;
  }

  /**
   * Spawn the Python server and perform the MCP handshake.
   * Must be called before analyzeFailure().
   */
  async connect() {
    if (this._connected) return;

    const serverScript = resolveServerScript();

    if (!fs.existsSync(serverScript)) {
      throw new Error(
        `MCP server script not found: ${serverScript}\n` +
        `Set MCP_SERVER_PATH in your .env to point at mcp_server.py`
      );
    }

    const { command, args } = resolveSpawnArgs(serverScript);

    // Log what we're about to spawn so startup errors are easy to diagnose
    console.error(`[McpClient] spawning: ${command} ${args.join(" ")}`);

    this._transport = new StdioClientTransport({
      command,
      args,
      env: { ...process.env }, // forward everything (OLLAMA_HOST, PATH, etc.)
    });

    this._client = new Client(
      { name: "wdio-analysis-client", version: "1.0.0" },
      { capabilities: {} }
    );

    await this._client.connect(this._transport);
    this._connected = true;
  }

  /**
   * Call the `analyze_failure` MCP tool.
   *
   * Passes console_output + spec_file_path + optional screenshot_base64 +
   * dom_snapshot + screenshot_mime_type. The Python server's
   * CodeAnalyzer walks imports via tree-sitter from spec_file_path —
   * this is what finds bugs in page objects. Do not add file-reading
   * logic here; it will only degrade analysis quality.
   *
   * @param {object} params
   * @param {string} params.consoleOutput  - Raw text block for one spec
   * @param {string} params.specFilePath   - Absolute path to the spec file
   * @param {string} [params.sessionId]    - Optional session ID for continuity
   * @param {string} [params.screenshotBase64] - Base64-encoded PNG screenshot
   * @param {string} [params.domSnapshot]  - Stripped DOM snapshot HTML
   * @param {string} [params.screenshotMimeType] - MIME type (default image/png)
   *
   * @returns {Promise<{
   *   success: boolean,
   *   analysis?: string,
   *   sessionId?: string,
   *   model?: string,
   *   filesAnalyzed?: string[],
   *   error?: string
   * }>}
   */
  async analyzeFailure({ consoleOutput, specFilePath, sessionId, screenshotBase64, domSnapshot, screenshotMimeType } = {}) {
    this._assertConnected();

    const toolArgs = {
      console_output: consoleOutput,
      spec_file_path: specFilePath,
    };
    if (sessionId) toolArgs.session_id = sessionId;
    if (screenshotBase64) toolArgs.screenshot_base64 = screenshotBase64;
    if (domSnapshot) toolArgs.dom_snapshot = domSnapshot;
    if (screenshotMimeType) toolArgs.screenshot_mime_type = screenshotMimeType;

    // MCP_OLLAMA_TIMEOUT is the Ollama-side limit (default 300s).
    // Add 30s headroom so the SDK never cuts the wire before Ollama finishes.
    const ollamaTimeout = parseInt(process.env.MCP_OLLAMA_TIMEOUT || "300", 10);
    const sdkTimeoutMs  = (ollamaTimeout + 30) * 1000;

    const response = await this._client.callTool(
      { name: "analyze_failure", arguments: toolArgs },
      undefined,          // resultSchema — not needed
      { timeout: sdkTimeoutMs }
    );

    // The server returns a JSON string inside the MCP content array
    const rawText = response?.content
      ?.filter((c) => c.type === "text")
      ?.map((c) => c.text)
      ?.join("") ?? "";

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return { success: true, analysis: rawText };
    }

    return {
      success: parsed.success ?? false,
      analysis: parsed.analysis,
      sessionId: parsed.session_id,
      model: parsed.model,
      filesAnalyzed: parsed.files_analyzed ?? [],
      error: parsed.error,
    };
  }

  /**
   * Clear a session on the server (optional housekeeping).
   */
  async clearSession(sessionId) {
    this._assertConnected();
    await this._client.callTool({
      name: "clear_session",
      arguments: { session_id: sessionId },
    });
  }

  /**
   * Gracefully close the MCP connection and kill the Python process.
   */
  async disconnect() {
    if (!this._connected) return;
    try {
      await this._client.close();
    } finally {
      this._connected = false;
      this._client = null;
      this._transport = null;
    }
  }

  _assertConnected() {
    if (!this._connected) {
      throw new Error("McpClient: call connect() before using the client.");
    }
  }
}