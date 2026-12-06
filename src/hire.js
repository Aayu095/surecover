import { appendFileSync } from "node:fs";
import { PER_JOB_CAP_USDT, DAILY_CAP_USDT, BASE_PREMIUM_RATE, NEW_SELLER_PREMIUM_RATE } from "./config.js";
import { loadLedger, recordEntry, totals, sellerRecord } from "./ledger.js";
import { collectPremium, recordClaim, reserveUsdt } from "./pool.js";
import { verifyDelivery } from "./verify.js";

const ALERTS_PATH = new URL("../alerts.log", import.meta.url).pathname;

function alertOwner(message) {
  const line = `${new Date().toISOString()} ${message}`;
  appendFileSync(ALERTS_PATH, line + "\n");
  console.error(`OWNER ALERT: ${message}`);
}

// The premium is priced by the seller's record on this ledger: a seller
// who has delivered before and never failed pays the base rate; anyone
// without that clean record pays the new-seller rate.
export function premiumRateFor(seller, ledger = loadLedger()) {
  const rec = sellerRecord(seller, ledger);
  return rec.delivered > 0 && rec.failures === 0 ? BASE_PREMIUM_RATE : NEW_SELLER_PREMIUM_RATE;
}

// Hire one service under cover.
//
// payAndDeliver(job) performs the paid call from the Altana session wallet
// and resolves with { amountUsdt, txHash, delivery }.
// payRefund(amountUsdt) pays a claim out of the pool and resolves with the
// refund's transaction hash.
//
// The rules:
//  1. The caps are checked before any money moves.
//  2. The premium is fixed before the hire, by the seller's record.
//  3. The delivery is verified after payment, every time.
//  4. A failed delivery fires the claim automatically — the pool refunds
//     the hire amount to the buyer. No form, no waiting, no argument.
//  5. A delivered job's premium stays in the pool as reserve.
export async function hireInsured(job, payAndDeliver, payRefund) {
  if (job.priceUsdt > PER_JOB_CAP_USDT) {
    return { status: "refused", reason: `price ${job.priceUsdt} USDT is over the per-job cap of ${PER_JOB_CAP_USDT}` };
  }
  const before = totals(loadLedger());
  if (before.spentUsdt + job.priceUsdt > DAILY_CAP_USDT) {
    return { status: "refused", reason: `daily cap of ${DAILY_CAP_USDT} USDT would be exceeded` };
  }

  const rate = premiumRateFor(job.seller);
  const premiumUsdt = Number((job.priceUsdt * rate).toFixed(6));

  const startedAt = Date.now();
  const { amountUsdt, txHash, delivery } = await payAndDeliver(job);
  const { verdict, reason } = verifyDelivery(job, delivery);

  if (verdict === "delivered") {
    collectPremium({ seller: job.seller, job: job.title, premiumUsdt, hireTxHash: txHash });
    recordEntry({
      seller: job.seller, job: job.title, amountUsdt, premiumUsdt, premiumRate: rate,
      txHash: txHash || null, verdict, reason, claimTxHash: null, refundSeconds: null,
    });
    return { status: "delivered_covered", verdict, reason, amountUsdt, premiumUsdt, txHash };
  }

  // The delivery failed. The claim fires on its own: if the reserve covers
  // the hire amount, the pool pays the buyer back right now.
  let claimTxHash = null;
  let refundSeconds = null;
  if (reserveUsdt() >= amountUsdt) {
    claimTxHash = await payRefund(amountUsdt);
    refundSeconds = Math.round((Date.now() - startedAt) / 1000);
    recordClaim({ seller: job.seller, job: job.title, amountUsdt, refundTxHash: claimTxHash, refundSeconds });
  }
  recordEntry({
    seller: job.seller, job: job.title, amountUsdt, premiumUsdt, premiumRate: rate,
    txHash: txHash || null, verdict, reason, claimTxHash, refundSeconds,
  });
  alertOwner(
    `${job.seller} did not deliver on "${job.title}" (${verdict}: ${reason}). ` +
      (claimTxHash
        ? `Claim paid automatically: ${amountUsdt} USDT refunded to the buyer, tx ${claimTxHash}, ${refundSeconds}s after the hire.`
        : `Pool reserve could not cover the ${amountUsdt} USDT claim — no refund sent.`),
  );
  return {
    status: claimTxHash ? "claim_paid" : "failed_uncovered",
    verdict, reason, amountUsdt, premiumUsdt, txHash, claimTxHash, refundSeconds,
  };
}
