# Volumet in other MCP clients

Volumet is a remote server over Streamable HTTP. No account and no API key.

- URL: `https://www.volumet.net/mcp`
- Transport: Streamable HTTP (stateless, JSON responses)
- Server card: https://www.volumet.net/.well-known/mcp/server-card.json

## VS Code

Use the VS Code button in the [README](../README.md), or add this to `.vscode/mcp.json`:

```json
{
  "servers": {
    "volumet": {
      "type": "http",
      "url": "https://www.volumet.net/mcp"
    }
  }
}
```

## Cline

In `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "volumet": {
      "type": "streamableHttp",
      "url": "https://www.volumet.net/mcp"
    }
  }
}
```

More in [llms-install.md](../llms-install.md).

## Clients that only speak stdio

Bridge with `mcp-remote`:

```json
{
  "mcpServers": {
    "volumet": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://www.volumet.net/mcp"]
    }
  }
}
```

## Check the server by hand

```bash
curl -s https://www.volumet.net/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

The answer lists six tools: `recommend_scan_service`, `get_rental_price`, `compare_scanners`, `find_global_partner`, `lidar_rental_checklist` and `submit_enquiry`.
