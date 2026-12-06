import { createClient, CELO } from "@altananetwork/sdk";
import { ATTRIBUTION_CODES, AGENT_IDENTITY } from "./config.js";

// Every transaction this client sends carries the attribution codes above:
// the app's own code and the code issued at hackathon registration.
// The tag is set here, where the client is built, so no call site can forget it.
export function createAgentClient() {
  return createClient({
    chains: [CELO],
    appCode: ATTRIBUTION_CODES,
    agentIdentity: AGENT_IDENTITY,
  });
}
