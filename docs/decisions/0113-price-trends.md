# 0113: Price trends

Engine 0.44.0 (the first rule change after build 339), state version 40.
Owner: "Let's add resources price fluctuations. Daily there is a chance that
you hear a resource demand is trending up or down. The demand change is in
effect for 1 to 7 days and effects contract prices and availability of goods
in the market."

## What was built

- `FrontierState.trends`: a list of `{ item, up, until }`. `until` is the last
  shift the trend is in effect.
- `nightOfTrends` (src/engine/frontier/trends.ts) runs at the end of each
  night, just before the market opens: trends past their last day are
  dropped, then with `FRONTIER_TRENDS.chance` one starts on a resource that
  has none, up or down with equal odds, for `minDays` to `maxDays` days.
- The market (`lotNow`): demand up pays `upSellTimes` the coins and sells
  none (refusal `scarce`); demand down asks `downSellTimes` the goods for the
  same coins. Buying a resource whose demand is down costs the usual price.
- Contracts (`contractTrendPercent`, added into `contractPay`): +50% for each
  asked resource in demand, -25% for each out of demand, at delivery time.
- The shift report, the market card ("Word at the market") and the goals
  card ("Prices") say which trends run and for how long. The text interface
  prints the same.

## Choices made without asking (question 225)

- 25% a night, at most 3 at once. With 1 to 7 days each, about one trend is
  running on an average day.
- Down does not make buying cheaper. If it did, a resource could be bought
  cheaply and sold on the same day to another trend or a contract; the owner
  asked for "availability", which the up side covers (none to be had).
- Only resources trend: tools, saplings, kits, gems and heirlooms do not.

## Tests and golden runs

- tests/engine/frontierTrends.test.ts; a browser test in
  tests/e2e/market.spec.ts; invariants in tools/frontierInvariants.ts (only
  End shift changes trends, never more than the cap, never past `until`,
  trade amounts match the day's lots).
- Every golden hash changed: the night now draws from the seeded RNG for the
  trend roll, which moves everything after it. Two runs lost what they were
  recorded to cover and were replaced: `digger-seed-7-fire` by
  `random-seed-14-fire`, `random-seed-9-cider` by `random-seed-31-cider`.
- tests/tools/frontierSim.test.ts now uses gatherer seed 17 for the same
  reason.
