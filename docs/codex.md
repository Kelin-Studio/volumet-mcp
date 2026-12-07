# Volumet in Codex

The server URL is `https://www.volumet.net/mcp`. No account and no API key.

## Add the server

```bash
codex mcp add volumet --url https://www.volumet.net/mcp
```

Or add it by hand to `~/.codex/config.toml`:

```toml
[mcp_servers.volumet]
url = "https://www.volumet.net/mcp"
```

Restart Codex, then ask: "Compare the Lixel K2 and the Leica BLK360 for a factory floor."

## Skills

The four guides in [skills/](../skills) are plain `SKILL.md` files. Copy the folders you want into your Codex skills location, or point your agent at the repo and let it read them.

## Writes

Only `submit_enquiry` writes anything. It asks you to confirm before it sends, and `dry_run` sends nothing.
