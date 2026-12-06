// One place for the numbers that bound the agent and the pool.

export const ATTRIBUTION_CODES = ["surecover", "celo_bf41bb6e4f54"];

export const USDT_CELO = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";

// The session the owner grants on Altana: a small cap and a short expiry.
// Faucet funding for the whole run is 0.10 USDT, so the caps sit inside it.
export const PER_JOB_CAP_USDT = 0.02;
export const DAILY_CAP_USDT = 0.1;
export const SESSION_EXPIRY_HOURS = 24;

// The buyer in these runs: the named user's own wallet. Premiums are paid
// from the agent wallet on her behalf, and claims are paid out to her.
export const BUYER_ADDRESS = "0xe5946ff0148c25755efa8f03cd745da76305f483";

// The pool. It is seeded once from the wallet's balance at setup, then it
// lives on premiums: a clean seller record costs the base rate, a seller
// with no record costs more. The operator takes 10% of each premium,
// stated in the open — the other 90% is reserve that pays claims.
export const POOL_SEED_USDT = 0.05;
export const BASE_PREMIUM_RATE = 0.02;
export const NEW_SELLER_PREMIUM_RATE = 0.05;
export const OPERATOR_FEE_SHARE = 0.1;

export const AGENT_IDENTITY = {
  name: "SureCover",
  description:
    "Insurance for agent hires on Celo: a small premium on any hire, and if the delivery fails, the pool refunds the hire automatically.",
  endpoint: "https://github.com/Aayu095/surecover",
};
