import { readFileSync, writeFileSync, existsSync } from "node:fs";

const LEDGER_PATH = new URL("../ledger.json", import.meta.url).pathname;

// The hire ledger: every covered hire, what it cost, the premium charged,
// whether the paid-for work actually arrived, and — when it did not — the
// claim that followed. A failure stays on the seller's record, and the
// record is what prices that seller's next premium.
export function loadLedger() {
  if (!existsSync(LEDGER_PATH)) return { entries: [] };
  return JSON.parse(readFileSync(LEDGER_PATH, "utf8"));
}

export function recordEntry(entry) {
  const ledger = loadLedger();
  ledger.entries.push({ at: new Date().toISOString(), ...entry });
  writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2));
  return ledger;
}

export function totals(ledger = loadLedger()) {
  const t = { hiresCovered: 0, delivered: 0, claims: 0, spentUsdt: 0, premiumsUsdt: 0, refundedUsdt: 0 };
  for (const e of ledger.entries) {
    t.hiresCovered += 1;
    t.spentUsdt += e.amountUsdt || 0;
    t.premiumsUsdt += e.premiumUsdt || 0;
    if (e.verdict === "delivered") t.delivered += 1;
    if (e.claimTxHash) {
      t.claims += 1;
      t.refundedUsdt += e.amountUsdt || 0;
    }
  }
  for (const k of ["spentUsdt", "premiumsUsdt", "refundedUsdt"]) t[k] = Number(t[k].toFixed(6));
  return t;
}

export function sellerRecord(seller, ledger = loadLedger()) {
  const entries = ledger.entries.filter((e) => e.seller === seller);
  return {
    hires: entries.length,
    delivered: entries.filter((e) => e.verdict === "delivered").length,
    failures: entries.filter((e) => e.verdict === "failed" || e.verdict === "junk").length,
  };
}
