# Volumet in Claude

The server URL is `https://www.volumet.net/mcp`. No account and no API key.

## Claude on the web and in the desktop app

1. Open Settings, then Connectors.
2. Choose Add custom connector.
3. Name it Volumet and paste `https://www.volumet.net/mcp`.
4. Save. In a new chat, turn the connector on from the tools menu.

Then try: "Which Volumet service do I need to scan and model a three-storey shophouse in Singapore for renovation drawings?"

On Team and Enterprise plans an owner adds the connector once for the whole workspace.

## Claude Code

Plugin with the server and four skills:

```bash
/plugin marketplace add Kelin-Studio/volumet-mcp#release
```

```bash
/plugin install volumet@volumet
```

Server only:

```bash
claude mcp add --transport http volumet https://www.volumet.net/mcp
```

Check it with `claude mcp list`. Inside Claude Code, `/mcp` shows the six tools.

## Writes

Only `submit_enquiry` writes anything. It asks you to confirm before it sends, and `dry_run` sends nothing.
