# Volumet for AI assistants

<img src="assets/logo.png" alt="Volumet" width="72" align="right">

Volumet is a Singapore 3D laser scanning company: scan-to-BIM, as-built surveys, drone and LiDAR mapping, and digital twins. This repo connects Volumet to your AI assistant. Ask it which scan service fits your building, what a week of Lixel K2 rental costs, how two scanners compare, or who can do the work in another country. Answers come straight from Volumet's live price lists and partner data, and you can send an enquiry to the team from the chat.

[![Add to Cursor](https://img.shields.io/badge/Cursor-Install_server-000000?style=for-the-badge&logo=cursor&logoColor=white)](https://cursor.com/install-mcp?name=volumet&config=eyJ1cmwiOiJodHRwczovL3d3dy52b2x1bWV0Lm5ldC9tY3AifQ==)
[![Add to VS Code](https://img.shields.io/badge/VS_Code-Install_server-0098FF?style=for-the-badge&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=volumet&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fwww.volumet.net%2Fmcp%22%7D)
[![Add to Claude](https://img.shields.io/badge/Claude-Add_connector-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](docs/claude.md)
[![Use in ChatGPT](https://img.shields.io/badge/ChatGPT-Setup_steps-10A37F?style=for-the-badge&logo=openai&logoColor=white)](docs/chatgpt.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/Kelin-Studio/volumet-mcp)](https://github.com/Kelin-Studio/volumet-mcp/releases)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-net.volumet%2Fmcp-informational)](https://registry.modelcontextprotocol.io/v0/servers?search=net.volumet/mcp)

The hosted server is at **https://www.volumet.net/mcp**. No account and no API key.

<a href="https://glama.ai/mcp/servers/Kelin-Studio/volumet-mcp"><img width="380" height="200" src="https://glama.ai/mcp/servers/Kelin-Studio/volumet-mcp/badge" alt="Volumet MCP server on Glama" /></a>

## Install

| App | How |
|---|---|
| ChatGPT | Add `https://www.volumet.net/mcp` as a connector. Steps in [docs/chatgpt.md](docs/chatgpt.md). |
| Claude | Settings, Connectors, Add custom connector, paste `https://www.volumet.net/mcp`. Steps in [docs/claude.md](docs/claude.md). |
| Claude Code | Marketplace commands below, or `claude mcp add --transport http volumet https://www.volumet.net/mcp`. |
| Codex | `codex mcp add volumet --url https://www.volumet.net/mcp`. Steps in [docs/codex.md](docs/codex.md). |
| Gemini CLI | Extension command below. |
| Cursor | Click the Cursor button above. Steps in [docs/cursor.md](docs/cursor.md). |
| VS Code | Click the VS Code button above. |
| Free local tools | `npx -y github:Kelin-Studio/volumet-mcp#release`, see [Free tools](#free-tools-run-locally-no-account). |
| Cline and other MCP clients | Streamable HTTP, URL `https://www.volumet.net/mcp`. See [llms-install.md](llms-install.md) and [docs/other-clients.md](docs/other-clients.md). |

Claude Code plugin (MCP server plus skills):

```bash
/plugin marketplace add Kelin-Studio/volumet-mcp#release
```

```bash
/plugin install volumet@volumet
```

Gemini CLI extension:

```bash
gemini extensions install https://github.com/Kelin-Studio/volumet-mcp --ref release
```

## Try it

- "Which Volumet service do I need to scan and model a three-storey shophouse in Singapore for renovation drawings?"
- "What does a week of Lixel K2 rental with delivery cost?"
- "Compare the Lixel K2 and the Leica BLK360 for a factory floor."
- "Who can do Scan-to-BIM in Qatar?"
- "I am handing a scan job to a contractor. What should I check before they start?"

## Free tools (run locally, no account)

These seven tools run on your machine. Your files are never uploaded, nothing calls Volumet, and no account is needed. They need Node 18 or newer.

| Tool | What it does |
|---|---|
| `inspect_point_cloud` | Reads a LAS, LAZ or E57 file: point count, bounds, size, density, coordinate system, scans, warnings. |
| `thin_point_cloud` | Makes a smaller LAS copy, one point per voxel or every Nth point. |
| `convert_point_cloud` | Converts LAS to XYZ, CSV or PLY. |
| `check_ifc` | Pre-submission hygiene check of an IFC model for CORENET X: schema, structure, units, SVY21 georeference, spaces, proxies, containment, duplicate IDs, SGPset property sets. Not an official validation. |
| `plan_scan` | Estimates on-site time, point count and point spacing for an area, and suggests a scanner. Assumptions are listed and can be overridden. |
| `convert_coordinates` | SVY21 (EPSG:3414) to and from WGS84. |
| `convert_units` | Metric and imperial length, area and volume. |

Add it to any MCP client that runs a local command:

```bash
npx -y github:Kelin-Studio/volumet-mcp#release
```

Claude Code: `claude mcp add volumet-tools -- npx -y github:Kelin-Studio/volumet-mcp#release`. The Claude Code plugin and the Gemini CLI extension start it for you. To call one tool from a shell: `node tools/cli.js convert_units '{"value":1000,"from":"ft2","to":"m2"}'`.

Each tool is one file in [tools/](tools/) with a test in [tools/test/](tools/test/). How to run, test and rebuild them is in [AGENTS.md](AGENTS.md). The source is MIT and written from the public file format specifications.

## Hosted tools

All six tools are public and need no sign-in. Only `submit_enquiry` writes anything.

| Tool | Sign-in | What it does |
|---|---|---|
| `recommend_scan_service` | No | Matches a described site and goal to Volumet's scanning, as-built, Scan-to-BIM, drone/LiDAR or digital twin services. |
| `get_rental_price` | No | Returns the current rental price for a scanner and period, with delivery options. Prices come from the live price list. |
| `compare_scanners` | No | Compares two scanners on range, accuracy, speed and best use, with a pick for your job. |
| `find_global_partner` | No | Finds Volumet's vetted partners by country and service. |
| `lidar_rental_checklist` | No | A checklist for renting a LiDAR scanner: what to plan, what to bring, what to check on return. |
| `submit_enquiry` | No | Sends an enquiry to the Volumet team after you confirm. The `dry_run` option only validates and sends nothing. |

Scan-to-BIM at LOD 300 and above is quoted per project, so no tool returns a fixed price for it.

## Skills

Four skills ship in [skills/](skills) for Claude Code, Codex and other agents that read `SKILL.md`:

| Skill | Use it for |
|---|---|
| `volumet-scan-brief` | Turning a vague scan request into a brief a scanning company can quote. |
| `scan-to-bim-lod-guide` | Choosing the right level of detail for a BIM model. |
| `corenet-x-ifc-sg-checklist` | Checking a model against Singapore CORENET X and IFC-SG submission needs. |
| `rental-decision-guide` | Deciding between renting a scanner and hiring a scan service. |

## Pricing

Using the server is free. Volumet services and rentals are quoted by the team. Rental prices returned by `get_rental_price` are the same figures as on [volumet.net](https://www.volumet.net). Nothing is booked or charged through the server.

## Privacy

- The tools that read prices, comparisons and partners send only what you type into the tool call, such as a scanner name or a country.
- `submit_enquiry` emails what you give it (name, email, message) to the Volumet team, who reply within one working day. No confirmation email goes to your address. It asks you to confirm first.
- Calls are rate limited per client.
- Volumet's privacy policy is at https://www.volumet.net/privacy.

## Versions and development

- `main` is the working branch. `release` is the stable branch that the Claude Code marketplace and the Gemini CLI extension install from. Tagged versions are on the [releases](https://github.com/Kelin-Studio/volumet-mcp/releases) page.
- The hosted server runs inside the Volumet website. This repo holds the plugin manifests, skills, docs and the free local tools in `tools/`. How to check and change them is in [AGENTS.md](AGENTS.md).
- Registry name: `net.volumet/mcp`. Server card: https://www.volumet.net/.well-known/mcp/server-card.json.

## Support and links

- Developers page: https://www.volumet.net/developers
- [llms.txt](https://www.volumet.net/llms.txt) and [agents.md](https://www.volumet.net/agents.md)
- ChatGPT app package: [chatgpt-plugin/](chatgpt-plugin)
- Agent install notes: [llms-install.md](llms-install.md), [AGENTS.md](AGENTS.md), [GEMINI.md](GEMINI.md)
- Third party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- Email: sales@volumet.net

MIT licence, see [LICENSE](LICENSE).
