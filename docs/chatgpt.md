# Volumet in ChatGPT

The server URL is `https://www.volumet.net/mcp`. No account and no API key.

## Add it as a connector

1. Open Settings, then Connectors. If custom connectors are hidden, turn on Developer mode under Advanced.
2. Choose Create.
3. Name it Volumet, paste `https://www.volumet.net/mcp`, and set authentication to none.
4. Save, then turn Volumet on from the tools menu in a new chat.

Which of these steps you see depends on your plan and workspace settings. Workspace owners may need to allow custom connectors first.

## Try it

- "What does a week of Lixel K2 rental with delivery cost?"
- "Compare the Lixel K2 and the Leica BLK360 for a factory floor."
- "Who can do Scan-to-BIM in Qatar?"

## Writes

Only `submit_enquiry` writes anything. It asks you to confirm before it sends, and `dry_run` sends nothing.

## App package

The ChatGPT app directory package is in [chatgpt-plugin/](../chatgpt-plugin).
