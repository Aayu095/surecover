import { readFileSync } from "node:fs";
import { signerFromPrivateKey, deserializeSession } from "@altananetwork/sdk";

// Rebuild the live session from its stored half plus the agent's own key.
export function loadSession() {
  const saved = JSON.parse(readFileSync(new URL("../session.json", import.meta.url), "utf8"));
  const signer = signerFromPrivateKey(process.env.AGENT_PRIVATE_KEY);
  return { saved, session: deserializeSession(saved.session, signer) };
}
