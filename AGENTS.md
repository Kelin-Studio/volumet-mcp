# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Windsurf, Copilot, Gemini CLI and the rest) working in this repository or using Volumet from a project of their own.

## What this repository is

Client configuration for the Volumet MCP server, four skills, and plugin manifests. The server itself is hosted by Volumet at `https://www.volumet.net/mcp` (no sign-in). Nothing here runs a server, builds, or needs dependencies.

Layout:

- `plugin.json`, `mcp.json`, `skills/`: an Agent Plugins package (https://agent-plugins.org). `mcp.json` names the server; each `skills/*/SKILL.md` is a skill.
- `.mcp.json`: the same server for Claude Code and Cursor (`claude mcp add --transport http volumet https://www.volumet.net/mcp`).
- `.claude-plugin/`, `.cursor-plugin/`, `gemini-extension.json`: client-specific manifests.
- `server.json`: the entry for the official MCP Registry, name `net.volumet/mcp`.
- `chatgpt-plugin/`: the package uploaded to the ChatGPT app directory.
- `glama.json`, `skills.sh.json`, `llms-install.md`: directory and installer files.
- `README.md`: the human setup guide.

## Rules for changes here

- The server's tools are the source of truth. Before editing a manifest, call `tools/list` on `https://www.volumet.net/mcp` (6 tools). Never list a tool the server does not have, and copy descriptions verbatim.
- Keep `plugin.json` within the Agent Plugins 1.0.0 schema: only the fields it allows at the top level; anything else goes under `extensions`.
- Bump `version` in `plugin.json`, `package.json`, `gemini-extension.json`, `server.json` and the Claude and Cursor manifests together.
- No em dashes or en dashes in any file. No prices that are not on https://www.volumet.net or returned by the server's tools. Never round a quoted price.
- Do not add secrets, tokens or personal details. The server needs none.
- Do not add tools or skills for Volumet's second-hand equipment store. It is unlisted and its catalogue is not published.

## Checking a change

Nothing to install. From the repo root:

```bash
for f in $(git ls-files '*.json'); do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$f" || echo "BAD JSON: $f"; done
grep -rnP '\x{2014}|\x{2013}' --exclude-dir=.git . && echo "dash found" || echo "no dashes"
curl -s https://www.volumet.net/mcp -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

The first line parses every manifest, the second finds forbidden dashes, the third lists the live tools to compare against `README.md`, `server.json` and the skills.

## Free local tools (next release)

Version 1.0.0 has none. The next release adds small typed tools that run on your machine with no account and no call to Volumet: point cloud and IFC checks, unit and coordinate converters, scan coverage and time estimates. When they land, this section will say how to install, run, test and rebuild each one, one tool per file. Each tool's source and licence are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md): permissive code may be adapted with attribution, GPL and AGPL code is never copied, LGPL is a dependency only.

## Using Volumet from your own code

- Everything an agent needs to know, in order: https://www.volumet.net/llms.txt, https://www.volumet.net/agents.md.
- Facts to keep straight: prices from the tools are published starting prices, not quotes; rental prices exclude GST; `submit_enquiry` sends a real email to the Volumet team, so call it only after the user confirms (or use `dry_run: true`); Volumet captures on site in Singapore and Malaysia case by case, and refers other countries to partners.
