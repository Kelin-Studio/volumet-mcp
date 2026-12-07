# Volumet for Gemini CLI

This extension connects Gemini CLI to Volumet, a Singapore 3D laser scanning company (scan-to-BIM, as-built surveys, drone and LiDAR mapping, digital twins). The hosted MCP server is at https://www.volumet.net/mcp and needs no account.

## Tools

- `recommend_scan_service`: match a site and goal to a Volumet service.
- `get_rental_price`: current rental price for a scanner and period, with delivery options.
- `compare_scanners`: compare two scanners and pick one for the job.
- `find_global_partner`: find a Volumet partner by country and service.
- `lidar_rental_checklist`: what to plan, bring and check when renting a LiDAR scanner.
- `submit_enquiry`: send an enquiry to the Volumet team.

## How to use them

- Quote prices exactly as the tools return them, to the cent. Never round or estimate a price. Prices from the tools are published starting prices, not quotes.
- Rental prices exclude GST.
- Scan-to-BIM at LOD 300 and above is quoted per project. Say so instead of giving a number.
- `submit_enquiry` sends a real email to the Volumet team. Show the user what will be sent and call it with `user_confirmed: true` only after they say to send it. `dry_run: true` checks the fields and sends nothing.
- Volumet captures on site in Singapore and Malaysia case by case. For other countries use `find_global_partner`.

## Skills

The `skills/` folder holds four `SKILL.md` guides: `volumet-scan-brief`, `scan-to-bim-lod-guide`, `corenet-x-ifc-sg-checklist` and `rental-decision-guide`. Read the one that fits the request before calling the tools.

More: https://www.volumet.net/llms.txt and https://www.volumet.net/agents.md.
