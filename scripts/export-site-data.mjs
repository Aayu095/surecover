// Writes site/data.json from the live ledger and pool files, so the
// presentation site always renders the real run — never typed-in numbers.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const read = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : fallback);
const ledger = read(new URL("../ledger.json", import.meta.url).pathname, { entries: [] });
const pool = read(new URL("../pool.json", import.meta.url).pathname, {
  seedUsdt: 0, premiumsInUsdt: 0, operatorFeesUsdt: 0, claimsOutUsdt: 0, entries: [],
});

const claims = ledger.entries.filter((e) => e.claimTxHash);
const reserve = pool.seedUsdt + (pool.premiumsInUsdt - pool.operatorFeesUsdt) - pool.claimsOutUsdt;
const fastest = claims.length ? Math.min(...claims.map((e) => e.refundSeconds ?? Infinity)) : null;

const data = {
  updatedAt: new Date().toISOString(),
  stats: {
    reserveUsdt: Number(reserve.toFixed(6)),
    premiumsInUsdt: pool.premiumsInUsdt,
    hiresCovered: ledger.entries.length,
    claimsPaid: claims.length,
    refundedUsdt: pool.claimsOutUsdt,
    fastestRefundSeconds: fastest,
  },
  hires: ledger.entries,
  claimStory: claims.length ? claims[claims.length - 1] : null,
};
writeFileSync(new URL("../site/data.json", import.meta.url).pathname, JSON.stringify(data, null, 2));
console.log("site/data.json written:", data.stats);
