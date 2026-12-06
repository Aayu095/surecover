import { encodeFunctionData } from "viem";
import { createAgentClient } from "./client.js";
import { loadSession } from "./session.js";
import { USDT_CELO, BUYER_ADDRESS } from "./config.js";

const ERC20_TRANSFER_ABI = [
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
];

// Pay a claim: move the hire amount from the pool (held in the agent's
// Altana wallet) to the buyer's own wallet. The call goes through the
// agent's session — the session's allowlist names only the USDT contract,
// and a token transfer is exactly a call to that contract, inside the cap.
export async function payRefund(amountUsdt) {
  const client = createAgentClient();
  const { session } = loadSession();
  const data = encodeFunctionData({
    abi: ERC20_TRANSFER_ABI,
    functionName: "transfer",
    args: [BUYER_ADDRESS, BigInt(Math.round(amountUsdt * 1e6))],
  });
  const result = await client.execute({
    session,
    chainId: 42220,
    calls: [{ to: USDT_CELO, data }],
  });
  return result.transactionHash || result.hash || null;
}
