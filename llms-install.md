# Installing the 402panel MCP server

402panel is a remote MCP server: nothing to install or build, no API key, no environment variables.

- Transport: streamable HTTP
- URL: `https://mcp.402panel.com/mcp`
- Auth: none

## Cline

Add this to `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "402panel": {
      "type": "streamableHttp",
      "url": "https://mcp.402panel.com/mcp"
    }
  }
}
```

## Other clients

Any client that supports remote MCP servers over streamable HTTP: point it at `https://mcp.402panel.com/mcp`.
Ready configs for Claude, Cursor, VS Code and Windsurf are in [`clients/`](clients/).

## Check

Call `list_services`: it is free and returns every service with its `service_id`, quantity limits and example prices.
`quote` is free too. `place_order` answers with an x402 payment request (USDC on Base); an x402-capable client or
wallet signs it. See [`examples/pay-with-x402`](examples/pay-with-x402) and https://402panel.com/mcp/.
