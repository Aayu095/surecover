import { signerFromPrivateKey } from "@altananetwork/sdk";
import { createAgentClient } from "./client.js";
import { loadSession } from "./session.js";

// The owner's brake: one transaction revokes the agent's session key.
// After this, every call the agent tries reverts — it is stopped, onchain.

const client = createAgentClient();
const admin = signerFromPrivateKey(process.env.OWNER_PRIVATE_KEY);
const wallet = await client.createWallet({ signer: admin });
const { session } = loadSession();
const result = await client.revokeSession({ wallet, signer: admin, session });
console.log("Session revoked. Revoke tx:", result.transactionHash);
console.log("The agent can no longer spend from", wallet.address);
