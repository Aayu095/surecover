import { createAgentClient } from "./client.js";
import { loadSession } from "./session.js";

// The paid call itself. The agent hands the session to the Altana SDK's
// x402 fetch: the service answers 402, the SDK signs the payment from the
// session (the onchain cap is measured before signing, and an over-cap
// payment is refused), a facilitator settles it, and the paid content comes
// back as the delivery.
export async function payAndDeliver(job) {
  const client = createAgentClient();
  const { session } = loadSession();
  try {
    const init = job.method
      ? {
          method: job.method,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(job.body || {}),
        }
      : undefined;
    const res = await client.fetchWithX402({ session, url: job.url, init });
    const text = await res.text();
    let delivery;
    try {
      delivery = JSON.parse(text);
    } catch {
      delivery = text;
    }
    return { amountUsdt: job.priceUsdt, txHash: res.headers.get("x-payment-response") || null, delivery };
  } catch (err) {
    return {
      amountUsdt: job.priceUsdt,
      txHash: null,
      delivery: { error: String(err?.message || err).slice(0, 300) },
    };
  }
}
