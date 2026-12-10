# 0127: Price trends on market days only

Engine 0.58.0. The state's shape is unchanged (`FrontierState.trends`); a
saved run's trends end at its next night.

The owner, after the helmet-icon build: "Market trends only on market days.
They don't really make sense or are actionable other days. Tips on products
you can buy at the market are okey, just price those items higher. If an item
is not unlocked in the market for whatever reason, just don't show it. For the
increased demand, just say x is in demand this day and fetching higher prices.
Contract values for that item go up."

## What changed (from decision note 0113)

- `nightOfTrends` (src/engine/frontier/trends.ts) rolls only on the night
  before a market day: `FRONTIER_TRENDS.most` (2) rolls at
  `FRONTIER_TRENDS.chance` (50%) each, every trend for that day only. Other
  nights end the last day's trends and draw nothing from the generator.
  `minDays` and `maxDays` are gone.
- Only a resource the player can act on that day trends (`canTrend`): one
  the store holds, or one the market sells and has open (`lotIsOpen`, new in
  market.ts and used by `tradeRefusal` too).
- Demand up: buying costs `FRONTIER_TRENDS.upBuyTimes` (2) times the coins.
  Before, the market had none to sell (refusal `scarce`, now gone). Selling
  still pays `upSellTimes` times, contracts still pay 50% more.
- The words: "📈 Coal is in demand today and fetching higher prices.
  Contracts for it pay more." (down: "is plentiful today and fetching lower
  prices"). No more "for N days", and no "back to normal" in the morning.
- The market card leaves out a lot that is not open yet; before, it showed
  it with a lock and when it would open (an earlier ask of the owner's: "I
  have 5 coins but I can't buy the apples"). The newest ask wins.
- The shift report's `trendStarted` and `trendsEnded` became `trendsStarted`
  (a list).

## Choices made without asking

- Demand down stays, worded to match ("plentiful ... lower prices"): the
  owner named the up side only.
- Buying in demand costs the same multiple selling pays (2), so a trend
  never makes a buy-then-sell profit.
- Two rolls at 50% a market day: about one trend a market day, since market
  days are 3 to 10 shifts apart (it was about one running on an average day).

## Tests and golden runs

- tests/engine/frontierTrends.test.ts; tests/e2e/market.spec.ts; invariants
  in tools/frontierInvariants.ts (a trend only after End shift onto a market
  day, for that day; a buy in demand at the dearer price).
- Every golden hash changed: nights other than before a market day no longer
  draw from the seeded generator, which moves everything after them.
  `random-seed-31-cider` no longer saws lumber or presses cider and was
  replaced by `random-seed-29-cider`.
