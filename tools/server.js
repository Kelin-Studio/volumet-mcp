#!/usr/bin/env node
// Local MCP server over stdio (newline delimited JSON-RPC). No network calls, no account.
import { realpathSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { TOOLS, VERSION } from "./index.js";

const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const listing = TOOLS.map((tool) => ({
  name: tool.name,
  title: tool.title,
  description: tool.description,
  inputSchema: tool.inputSchema,
  annotations: { title: tool.title, readOnlyHint: tool.readOnly, destructiveHint: !tool.readOnly, openWorldHint: false },
}));

/**
 * Answer one JSON-RPC message. Returns null for notifications.
 * @param {any} message
 */
export function handle(message) {
  const { id, method, params = {} } = message ?? {};
  if (id === undefined || id === null) return null;
  const reply = (result) => ({ jsonrpc: "2.0", id, result });
  if (method === "initialize") {
    const wanted = params.protocolVersion;
    return reply({
      protocolVersion: PROTOCOLS.includes(wanted) ? wanted : PROTOCOLS[0],
      capabilities: { tools: {} },
      serverInfo: { name: "volumet-tools", title: "Volumet free scan tools", version: VERSION },
      instructions: "Free local tools for point clouds, IFC models, scan planning and Singapore coordinates. Files stay on this machine.",
    });
  }
  if (method === "ping") return reply({});
  if (method === "tools/list") return reply({ tools: listing });
  if (method === "tools/call") {
    const tool = TOOLS.find((t) => t.name === params.name);
    if (!tool) return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${params.name}` } };
    try {
      const result = tool.run(/** @type {any} */ (params.arguments ?? {}));
      return reply({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result });
    } catch (error) {
      return reply({ content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true });
    }
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

function main() {
  createInterface({ input: process.stdin }).on("line", (line) => {
    if (!line.trim()) return;
    let response;
    try {
      response = handle(JSON.parse(line));
    } catch {
      response = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } };
    }
    if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
  });
}

// npx runs this through a symlink, so compare real paths.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
