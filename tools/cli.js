#!/usr/bin/env node
// Run one tool from a shell: node tools/cli.js <tool> '<json arguments>'
import { TOOLS } from "./index.js";

const [name, json = "{}"] = process.argv.slice(2);
const tool = TOOLS.find((t) => t.name === name);

if (!tool) {
  console.error("Usage: volumet-tools <tool> '<json arguments>'\n");
  for (const t of TOOLS) console.error(`  ${t.name.padEnd(22)}${t.title}`);
  process.exit(name ? 1 : 0);
}

try {
  console.log(JSON.stringify(tool.run(JSON.parse(json)), null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
