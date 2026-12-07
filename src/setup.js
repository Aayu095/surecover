import { writeFileSync } from "node:fs";
import { signerFromPrivateKey, serializeSession, PERMIT2_ADDRESS } from "@altananetwork/sdk";
import { createAgentClient } from "./client.js";
import { USDT_CELO, DAILY_CAP_USDT, SESSION_EXPIRY_HOURS, POOL_SEED_USDT } from "./config.js";
import { seedPool } from "./pool.js";

// One-time owner setup:
//  1. Create the Altana wallet (the admin key stays with the owner).
//  2. Grant the agent a session key: a USDT spend cap per day, an allowlist
//     with only the USDT contract, and an expiry. The chain enforces all
//     three; a call outside them reverts before it executes.
//  3. Set up the x402 payment rail (Permit2) so the session can sign
//     per-request payments to services.
// The wallet's ERC-8004 agent identity is registered by the SDK on the
// wallet's first onchain action.

const ownerKey = process.env.OWNER_PRIVATE_KEY;
const agentKey = process.env.AGENT_PRIVATE_KEY;
if (!ownerKey || !agentKey) {
  console.error("Set OWNER_PRIVATE_KEY and AGENT_PRIVATE_KEY first (see .env.example).");
  process.exit(1);
}

const client = createAgentClient();
const admin = signerFromPrivateKey(ownerKey);
const wallet = await client.createWallet({ signer: admin });
console.log("Wallet:", wallet.address);

const expiry = Math.floor(Date.now() / 1000) + SESSION_EXPIRY_HOURS * 60 * 60;
const session = await client.grantSession({
  wallet,
  signer: admin,
  sessionSigner: signerFromPrivateKey(agentKey),
  permissions: {
    calls: [{ to: USDT_CELO }],
    spend: [{ limit: BigInt(Math.round(DAILY_CAP_USDT * 1e6)), period: "day", token: USDT_CELO }],
  },
  expiry,
  // Skip the KeyStore registry entry for now: registering the key there is
  // charged in CELO, and the account-level authorization does not depend on
  // it. The key can be registered later with registerSessionKey.
  register: false,
});
if (session.status !== "granted") {
  console.error("Session grant failed:", JSON.stringify(session.legs, null, 2));
  process.exit(1);
}
console.log("Session granted. Grant tx:", session.transactionHash);
console.log("Daily cap:", DAILY_CAP_USDT, "USDT. Expiry:", new Date(expiry * 1000).toISOString());
if (session.agentIdentities?.length) {
  console.log("ERC-8004 agent identities:", JSON.stringify(session.agentIdentities));
}

await client.approveTokenForPermit2({ wallet, signer: admin, token: USDT_CELO });
await client.approveSignatureChecker({ wallet, signer: admin, session, checker: PERMIT2_ADDRESS });
console.log("x402 payment rail ready (Permit2).");

writeFileSync(
  new URL("../session.json", import.meta.url),
  JSON.stringify(
    {
      walletAddress: wallet.address,
      grantTx: session.transactionHash,
      expiry,
      session: serializeSession(session),
    },
    null,
    2,
  ),
);
seedPool(POOL_SEED_USDT);
console.log("Pool seeded with", POOL_SEED_USDT, "USDT of the wallet balance as starting reserve.");
console.log("Saved session.json. Fund the wallet with CELO and USDT first if setup ran dry, then run the agent.");
