# 0134: Pricier miners and a smaller dig discount

**Owner, after the 0.59.0 build:** "Let's review the number of taps you get for adding miners. I'm on shift 49 and already hitting depth 32 and looting the ruins." Shown the numbers, and asked what to change: **"Let's do a mix. I like pricier miners."**

## Why

The miners' extra taps (100 to 200 a shift) were not what made digging fast: their cap on the long-press dig was. With 6 miners a 3 × 3 cost 1 tap, 9 blocks a tap, 1,800 a shift, 18 times a crew with none. The smallest pit to the bottom of the cube (into a corner) is about 6,000 blocks: 3 shifts of digging with a full crew.

## What changed (engine 0.60.0, all [Default])

- **The dig's caps** (`FRONTIER_MINERS.levels[].areaCost`): 8, 7, 6, 5, 4, 3 for 1 to 6 miners (they were 5, 4, 3, 2, 2, 1). A full crew digs at most 3 blocks a tap, 600 a shift: the bottom in about 10 shifts of nothing but digging, not 3. The taps a shift are unchanged.
- **Pricier miners** (`FRONTIER_MINERS.priceStep`, 100): the first costs the market's 200 coins, each next one 100 more: 200, 300, 400, 500, 600, 700, 2,700 for six (it was 1,200). One is hired at a time, so each is priced on the crew already hired (`lotNow`, `mostLots` and `tradeRefusal` in market.ts).

## Checks

The miners', the dig size's and the deep camp's tests take the new numbers, and a test buys miners one at a time at rising prices. Four golden runs whose policies hire miners changed hash (careful seeds 8, 10 and 14, gatherer seed 16) and were re-recorded. The simulator's policies run 40 shifts and seldom hire miners, so its numbers do not show this change: a playtest will.
