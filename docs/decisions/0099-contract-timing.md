# 0099: Contracts have a due shift, a tip for early and a cut for late

Date: 2026-12-04

Owner, on build 289: "Let's add timing to contracts. With penalties for late delivery and tips for early." Asked three questions; the owner took the recommended answer to each.

- **Due by size:** 10 shifts after it is taken at tier 1, 20 at tier 2, 30 at tier 3.
- **Late, the pay shrinks:** 5% less for each shift late, down to half. A late contract is never cancelled and can always still be delivered.
- **Early, a tip per shift:** 2% more for each shift left, up to 25%. Filling a contract straight from the board pays no tip; so that Take-then-Deliver at the market is no better than Fill, a contract delivered on the shift it was taken pays no tip either.

This changes design doc section 8, which said "There is no deadline" under a [Decided] heading: changed on the owner's word. The numbers are [Default], in `FRONTIER_CONTRACT_TIMING` (src/data/frontier.ts). Engine 0.33.0; the state's shape is unchanged (a held contract already recorded the shift it was taken on), so older saves load and their contracts are timed from when they were taken.

Open (owner question 207): a few small contracts ask only for things the market sells. Bought on a later market day and delivered early, the tip can make them pay a little more than the goods cost (about 3 coins on the 30-wood contract, once a market day).
