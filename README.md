# SureCover

Insurance for agent work — pay 2% extra on any hire; if the delivery fails, the pool refunds you automatically.

## How it works

1. An agent hires a service from the buy marketplace and pays per job over x402, from a capped Altana wallet on Celo. On top of the hire price it pays a small premium into a public pool.
2. Every delivery is checked after payment: did what was promised actually arrive?
3. Delivered — the job is done and the premium stays in the pool as reserve. Failed — the pool refunds the hire amount to the buyer automatically, and the claim is recorded in the open.

The premium is priced by the seller's record: a seller who has delivered before pays the base rate of 2%; a seller with no record pays 5%. The operator takes 10% of each premium, stated in the open. The pool's seed, premiums, fees, claims and live reserve are all public in `pool.json`, and every hire is in `ledger.json`.

## Numbers

- Hires covered: 0
- Claims paid: 0
- Pool reserve: 0 USD₮

## Status

The build is complete, and the full flow is logic-tested: premium pricing by seller record, delivery checks after payment, the automatic refund with its refund time recorded, and the public pool accounting. The live on-chain run is still pending, for one reason outside this code:

- Activating the wallet takes a KeyStore registration fee of about 11 CELO (about $0.55), paid on the wallet's first action. The hackathon's CELO faucet gives 0.25 CELO per claim — far below that fee. Other builders in the Altana track reported the same gap.
- Claims on both hackathon faucets (CELO code PM2M4C, USD₮ code QXO4ND) have also failed for this wallet since 6 Dec with "Failed to connect to node for chain 1", across 30+ attempts, while other participants claim successfully.

Once about 12 CELO reaches the wallet (`0x57501334A0ffc03FC818C8b4D4c12aF45EF81F96`), `npm run setup` and `npm start` run the whole pipeline end to end: the session grant, the insured hires, the automatic refund, and the revoke.

## Run it

```
npm install
cp .env.example .env   # the owner's key and the agent's session key
npm run setup          # grant the capped session, open the payment rail, seed the pool
npm start              # run the insured hires in jobs.example.json
npm run revoke         # the owner stops the agent in one transaction
```

The wallet is an Altana smart agentic wallet on Celo mainnet. The agent works under a session key the owner granted: 0.10 USD₮ per day, 0.02 USD₮ per job, USDT only, 24-hour expiry — and the owner can revoke it at any time.
