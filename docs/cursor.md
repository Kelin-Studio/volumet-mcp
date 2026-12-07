# Volumet in Cursor

The server URL is `https://www.volumet.net/mcp`. No account and no API key.

## One click

Use the Cursor button at the top of the [README](../README.md). Cursor shows the server and asks you to confirm.

## By hand

Add this to `.cursor/mcp.json` in your project, or to `~/.cursor/mcp.json` for every project:

```json
{
  "mcpServers": {
    "volumet": {
      "url": "https://www.volumet.net/mcp"
    }
  }
}
```

Open Cursor Settings, then MCP, and check that volumet shows six tools.

## Writes

Only `submit_enquiry` writes anything. It asks you to confirm before it sends, and `dry_run` sends nothing.
