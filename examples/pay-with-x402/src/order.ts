/**
 * Place one 402panel order over MCP and pay it with x402.
 *
 *   npm run order -- <service_id> <link> <quantity>
 *   npm run order -- 1061 https://t.me/yourchannel 100
 *
 * Flow: quote (free) -> place_order -> the server answers with an x402 PaymentRequired -> the client signs a USDC
 * transfer authorization (EIP-3009) and calls again -> order_id + order_token + settlement receipt.
 * The payment hook refuses anything that is not USDC on Base or costs more than MAX_USD.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { x402Client } from "@x402/core/client";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { x402MCPClient } from "@x402/mcp";
import { parseUnits, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const MCP_URL = "https://mcp.402panel.com/mcp";
const BASE = "eip155:8453";
const USDC_BASE = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";

const [serviceId, link, quantity] = process.argv.slice(2);
if (!serviceId || !link || !quantity) {
  console.error("usage: npm run order -- <service_id> <link> <quantity>");
  process.exit(2);
}
const key = process.env.PRIVATE_KEY;
if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
  console.error("PRIVATE_KEY missing or invalid in .env");
  process.exit(2);
}
const maxAtomic = parseUnits(process.env.MAX_USD ?? "1.00", 6);
const account = privateKeyToAccount(key as Hex);

const mcp = new Client({ name: "402panel-example", version: "1.0.0" });
await mcp.connect(new StreamableHTTPClientTransport(new URL(MCP_URL)));

// 1. Quote: price and availability, nothing is charged.
const quote = (await mcp.callTool({
  name: "quote",
  arguments: { service_id: Number(serviceId), link, quantity: Number(quantity) },
})) as { structuredContent?: Record<string, unknown> };
const q = quote.structuredContent ?? {};
console.log("quote:", q);
if (q.available !== true || typeof q.quote_id !== "string") {
  console.error("the service cannot take this order now");
  process.exit(1);
}

// 2. Place the order; the paying client handles the x402 PaymentRequired.
const payments = new x402Client().register(BASE, new ExactEvmScheme(account));
const paying = new x402MCPClient(mcp as unknown as ConstructorParameters<typeof x402MCPClient>[0], payments, {
  autoPayment: true,
  onPaymentRequested: ({ paymentRequired }) => {
    const r = paymentRequired.accepts[0];
    const ok =
      r !== undefined &&
      r.network === BASE &&
      r.asset.toLowerCase() === USDC_BASE &&
      BigInt(r.amount) <= maxAtomic;
    console.log(ok ? `paying ${Number(r!.amount) / 1e6} USDC` : "payment refused by the local limits");
    return ok;
  },
});
let res: Awaited<ReturnType<typeof paying.callTool>>;
try {
  res = await paying.callTool("place_order", { quote_id: q.quote_id });
} catch (err) {
  console.error(`not paid: ${(err as Error).message}`);
  await mcp.close();
  process.exit(1);
}
const text = (res.content[0] as { text?: string } | undefined)?.text ?? "{}";
console.log("order:", JSON.parse(text)); // keep order_token: get_order, request_refill and cancel_order need it
console.log("settlement:", res.paymentResponse ?? null);
await mcp.close();
