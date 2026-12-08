# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Windsurf, Copilot, Gemini CLI and the rest) working in this repository or using Volumet from a project of their own.

## What this repository is

Client configuration for the Volumet MCP server, four skills, plugin manifests, and seven free local tools in `tools/`. The hosted server is run by Volumet at `https://www.volumet.net/mcp` (no sign-in). The local tools have no dependencies and need no build step.

Layout:

- `plugin.json`, `mcp.json`, `skills/`: an Agent Plugins package (https://agent-plugins.org). `mcp.json` names the server; each `skills/*/SKILL.md` is a skill.
- `.mcp.json`: the same server for Claude Code and Cursor (`claude mcp add --transport http volumet https://www.volumet.net/mcp`).
- `.claude-plugin/`, `.cursor-plugin/`, `gemini-extension.json`: client-specific manifests.
- `server.json`: the entry for the official MCP Registry, name `net.volumet/mcp`.
- `chatgpt-plugin/`: the package uploaded to the ChatGPT app directory.
- `glama.json`, `skills.sh.json`, `llms-install.md`: directory and installer files.
- `tools/`: the free local tools and their stdio MCP server (see below).
- `README.md`: the human setup guide.

## Rules for changes here

- The server's tools are the source of truth. Before editing a manifest, call `tools/list` on `https://www.volumet.net/mcp` (6 tools). Never list a tool the server does not have, and copy descriptions verbatim.
- Keep `plugin.json` within the Agent Plugins 1.0.0 schema: only the fields it allows at the top level; anything else goes under `extensions`.
- Bump `version` in `plugin.json`, `package.json`, `gemini-extension.json`, `server.json` and the Claude and Cursor manifests together.
- No em dashes or en dashes in any file. No prices that are not on https://www.volumet.net or returned by the server's tools. Never round a quoted price.
- Do not add secrets, tokens or personal details. The server needs none.
- Do not add tools or skills for Volumet's second-hand equipment store. It is unlisted and its catalogue is not published.

## Checking a change

From the repo root (the manifest checks need nothing installed; `npm test` needs Node 18 or newer):

```bash
for f in $(git ls-files '*.json'); do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$f" || echo "BAD JSON: $f"; done
grep -rnP '\x{2014}|\x{2013}' --exclude-dir=.git . && echo "dash found" || echo "no dashes"
curl -s https://www.volumet.net/mcp -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Also run `npm test`. The first line parses every manifest, the second finds forbidden dashes, the third lists the live tools to compare against `README.md`, `server.json` and the skills.

## Free local tools

Plain ESM JavaScript with JSDoc types, Node 18 or newer, no dependencies, no build step. Nothing in `tools/` makes a network call.

```
tools/
  index.js                 the list of tools and the version
  server.js                stdio MCP server (newline delimited JSON-RPC)
  cli.js                   run one tool: node tools/cli.js <tool> '<json>'
  inspect_point_cloud.js   one tool per file, each exports name, title, description,
  thin_point_cloud.js      readOnly, inputSchema and run(args)
  convert_point_cloud.js
  check_ifc.js
  plan_scan.js
  convert_coordinates.js
  convert_units.js
  lib/                     las.js, e57.js, step.js: format readers shared by the tools
  test/                    node:test files; LAS and IFC fixtures are built in code (helpers.js)
```

Run the server: `node tools/server.js`, or from anywhere `npx -y github:Kelin-Studio/volumet-mcp#release`.
Run the tests: `npm test`. Type check (JSDoc, no emit): `npm run check` (needs `typescript` and `@types/node`).
Run on the Kelin build pool instead of a laptop: `kelin-build --install "npm i --no-save typescript@5 @types/node@22" --node 22 <repo> -- node --test "tools/test/*.test.js"`.

To add a tool: copy the smallest file (`convert_units.js`), keep one tool per file, add it to `tools/index.js`, add a test, then run the tests and the type check. A tool that writes a file must refuse to overwrite unless `overwrite: true`. Do not add rental prices or quotes to a local tool: point to the hosted `get_rental_price`.

Where each format comes from (rebuild from these, not from other projects' code):

- LAS 1.0 to 1.4: the ASPRS LAS specification, public header and point record layouts. LAZ shares the header, so it can be inspected but is not decoded.
- E57: ASTM E2807, file header, 1024 byte pages with a 4 byte checksum, XML section.
- IFC: ISO 10303-21 text and the buildingSMART IFC4 schema. IFC-SG property sets are named `SGPset_`.
- SVY21: EPSG:3414, Transverse Mercator, EPSG Guidance Note 7-2 formulas. Tests compare against PROJ output to under a millimetre.

Licences: each tool's source and licence are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Permissive code may be adapted with attribution, GPL and AGPL code is never copied, LGPL is a dependency only. The survey of related open source projects is in Kelin Studio's `agent-platforms/research/oss/volumet.md`.

## Using Volumet from your own code

- Everything an agent needs to know, in order: https://www.volumet.net/llms.txt, https://www.volumet.net/agents.md.
- Facts to keep straight: prices from the tools are published starting prices, not quotes; rental prices exclude GST; `submit_enquiry` sends a real email to the Volumet team, so call it only after the user confirms (or use `dry_run: true`); Volumet captures on site in Singapore and Malaysia case by case, and refers other countries to partners.
