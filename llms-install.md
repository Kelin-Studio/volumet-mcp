# Volumet MCP: install for Cline and other agents

Volumet is a remote MCP server. There is nothing to clone, build or install, and no API key.

Add this to the Cline MCP settings (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "volumet": {
      "url": "https://www.volumet.net/mcp",
      "type": "streamableHttp"
    }
  }
}
```

Tools: `recommend_scan_service`, `get_rental_price`, `compare_scanners`, `find_global_partner`, `lidar_rental_checklist` (all read-only) and `submit_enquiry` (sends an email to the Volumet team, only after the user confirms).

Check it works: ask "What would a week of Lixel K2 rental cost in Singapore, with delivery?"
