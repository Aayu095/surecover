import { readFileSync } from "node:fs";
import { hireInsured } from "./hire.js";
import { payAndDeliver } from "./pay.js";
import { payRefund } from "./refund.js";
import { totals } from "./ledger.js";
import { poolTotals } from "./pool.js";

// Jobs come from a JSON file:
// [{ seller, title, url, priceUsdt, expectIncludes, minLength }]
// Each job is one insured hire: a paid call to a service on the buy
// marketplace (usebuy.ai), paid over x402 from the agent's Altana session
// wallet, verified, and refunded by the pool if the delivery fails.
const file = process.argv[2] || "jobs.example.json";
const jobs = JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

for (const job of jobs) {
  const result = await hireInsured(job, payAndDeliver, payRefund);
  console.log(job.title, "->", result.status, result.reason || "");
}
console.log("\nHires:", totals());
console.log("Pool:", poolTotals());
