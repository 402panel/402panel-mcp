# 402panel MCP server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-402panel-402panel-mcp-ef696aa8/badge.svg)](https://www.tensorblock.co/mcp/servers/github-402panel-402panel-mcp-ef696aa8)

Social media growth services (followers, likes, views, subscribers and more) for AI agents, paid per order in
**USDC on Base** with [x402](https://x402.org). No account, no API key: the wallet that pays is the identity.

- MCP endpoint (streamable HTTP, no sign-in): `https://mcp.402panel.com/mcp`
- Docs: [402panel.com/mcp/](https://402panel.com/mcp/) · [llms.txt](https://402panel.com/llms.txt) ·
  [OpenAPI](https://api.402panel.com/openapi.json)
- Platforms: Instagram, TikTok, YouTube, X, Telegram, Facebook, Spotify, LinkedIn, Twitch.
  Full catalog with prices: [402panel.com/services/](https://402panel.com/services/)

## Tools

| Tool | What it does | Cost |
|---|---|---|
| `list_services` | Every service with `service_id`, min/max quantity, refill days, cancel, example prices | free |
| `quote` | Price and availability for one order (`service_id`, `link`, `quantity`); returns a `quote_id` | free |
| `place_order` | Places the order; answers with an x402 PaymentRequired, then returns `order_id` and `order_token` | price of the order |
| `get_order` | Status, delivered and remaining units, credit, refill availability | free |
| `request_refill` | Refill request on a completed order within its refill window | free |
| `cancel_order` | Cancels an order; the undelivered part becomes credit on your wallet | free |
| `get_credit` | Credit of your wallet (signed request) | free |

Keep the `order_token` returned by `place_order`: every later call on the order needs it, and it is shown once.

## Connect

The free tools work in any MCP client. Configs for common clients are in [`clients/`](clients/):

| Client | Config |
|---|---|
| Claude Code | `claude mcp add --transport http --scope user 402panel https://mcp.402panel.com/mcp` |
| Claude Desktop / claude.ai | Settings > Connectors > Add custom connector, URL `https://mcp.402panel.com/mcp`; or [`claude-desktop.json`](clients/claude-desktop.json) (via `mcp-remote`) |
| Cursor | [`cursor.mcp.json`](clients/cursor.mcp.json) into `~/.cursor/mcp.json` or `.cursor/mcp.json` |
| VS Code | [`vscode.mcp.json`](clients/vscode.mcp.json) into `.vscode/mcp.json` |
| Windsurf | [`windsurf.mcp_config.json`](clients/windsurf.mcp_config.json) into `~/.codeium/windsurf/mcp_config.json` |
| Cline | [`cline.mcp_settings.json`](clients/cline.mcp_settings.json) |
| Kiro | [![Add to Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=402panel&config=%7B%22url%22%3A%22https%3A//mcp.402panel.com/mcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D) |

## Paying

`place_order` follows the x402 MCP convention:

1. The first call returns a tool result with `isError: true` and the x402 `PaymentRequired` in `structuredContent`
   (scheme `exact`, network `eip155:8453`, asset USDC).
2. The client signs a USDC transfer authorization (EIP-3009) and calls `place_order` again with the payment in
   `_meta["x402/payment"]`.
3. The result carries `order_id`, `order_token` and the settlement in `_meta["x402/payment-response"]`.

The payer needs USDC on Base only; the gas is paid by the facilitator. A chat client pays only if it has an
x402-capable wallet; otherwise use a client library such as [`@x402/mcp`](https://www.npmjs.com/package/@x402/mcp).

### Example: one paid order in TypeScript

[`examples/pay-with-x402`](examples/pay-with-x402/) quotes an order and pays it with `@x402/mcp`, refusing any
payment that is not USDC on Base or costs more than `MAX_USD`.

```sh
cd examples/pay-with-x402
npm install
cp .env.example .env    # PRIVATE_KEY of a dedicated wallet with a little USDC on Base, MAX_USD
npm run order -- 1061 https://t.me/yourchannel 100
```

Use a dedicated wallet with a small balance and never commit its key.

## Refunds and credit

Partial or canceled orders are credited to the paying wallet, never refunded on-chain. Credit pays later orders
through `place_order` with a signed `credit_auth`, and `get_credit` reads it. Rules:
[terms of service](https://402panel.com/terms/) · [privacy policy](https://402panel.com/privacy/).

## Without MCP

The same flow runs over plain HTTP with x402 at `https://api.402panel.com/x402/*`
([docs](https://402panel.com/agents/)), and resellers can use a prepaid balance with the panel API v2 at
`https://api.402panel.com/api/v2` ([docs](https://402panel.com/api/)).

## Contact

[service@402panel.com](mailto:service@402panel.com)

## License

MIT

## Support and privacy

- Support: service@402panel.com
- Terms: https://402panel.com/terms/
- Privacy policy: https://402panel.com/privacy/
