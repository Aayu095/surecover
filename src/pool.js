import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { OPERATOR_FEE_SHARE } from "./config.js";

const POOL_PATH = new URL("../pool.json", import.meta.url).pathname;

// The pool is the product's promise, kept in public. It holds a seed plus
// the reserve share of every premium, and it pays claims out of that
// reserve. Every movement in or out is an entry here — nothing is off-book.
//
// reserve = seed + premiums kept (premium minus the operator's fee) - claims
export function loadPool() {
  if (!existsSync(POOL_PATH)) {
    return { seedUsdt: 0, premiumsInUsdt: 0, operatorFeesUsdt: 0, claimsOutUsdt: 0, entries: [] };
  }
  return JSON.parse(readFileSync(POOL_PATH, "utf8"));
}

function savePool(pool) {
  writeFileSync(POOL_PATH, JSON.stringify(pool, null, 2));
  return pool;
}

export function reserveUsdt(pool = loadPool()) {
  const kept = pool.premiumsInUsdt - pool.operatorFeesUsdt;
  return Number((pool.seedUsdt + kept - pool.claimsOutUsdt).toFixed(6));
}

export function seedPool(amountUsdt) {
  const pool = loadPool();
  if (pool.seedUsdt > 0) return pool;
  pool.seedUsdt = amountUsdt;
  pool.entries.push({ at: new Date().toISOString(), kind: "seed", amountUsdt });
  return savePool(pool);
}

// A delivery passes: the premium joins the pool. The operator's fee is
// carved out first, in the open; the rest becomes reserve.
export function collectPremium({ seller, job, premiumUsdt, hireTxHash }) {
  const pool = loadPool();
  const fee = Number((premiumUsdt * OPERATOR_FEE_SHARE).toFixed(6));
  pool.premiumsInUsdt = Number((pool.premiumsInUsdt + premiumUsdt).toFixed(6));
  pool.operatorFeesUsdt = Number((pool.operatorFeesUsdt + fee).toFixed(6));
  pool.entries.push({
    at: new Date().toISOString(),
    kind: "premium",
    seller,
    job,
    amountUsdt: premiumUsdt,
    operatorFeeUsdt: fee,
    hireTxHash: hireTxHash || null,
  });
  return savePool(pool);
}

// A delivery fails: the claim is the hire amount, paid from the reserve.
// The caller executes the actual transfer and passes its hash back in.
export function recordClaim({ seller, job, amountUsdt, refundTxHash, refundSeconds }) {
  const pool = loadPool();
  pool.claimsOutUsdt = Number((pool.claimsOutUsdt + amountUsdt).toFixed(6));
  pool.entries.push({
    at: new Date().toISOString(),
    kind: "claim",
    seller,
    job,
    amountUsdt,
    refundTxHash: refundTxHash || null,
    refundSeconds,
  });
  return savePool(pool);
}

export function poolTotals(pool = loadPool()) {
  return {
    seedUsdt: pool.seedUsdt,
    premiumsInUsdt: pool.premiumsInUsdt,
    operatorFeesUsdt: pool.operatorFeesUsdt,
    claimsOutUsdt: pool.claimsOutUsdt,
    claimsPaid: pool.entries.filter((e) => e.kind === "claim").length,
    reserveUsdt: reserveUsdt(pool),
  };
}
