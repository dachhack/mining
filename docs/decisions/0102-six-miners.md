# 0102: Up to six miners

Date: 2026-12-04

Owner, on build 294: "Let's add two more levels of available miner hires."

- The crew can hold 6 miners (it was 4), each still 200 coins at the market and 1 food whenever the crew eats.
- The two new levels, both [Default] in `FRONTIER_MINERS.levels`: 5 miners give 180 taps a shift, and the long-press dig of a 3 x 3 still costs at most 2 taps; 6 miners give 200 taps, and the dig costs 1 tap. The steps in taps (15, then 20) follow the earlier ones (10, 15, 15).
- The "A full crew" accomplishment now asks for 6 miners.
- Engine 0.35.0 (the same batch as note 0101). A crew of 6 eats 7 food each time the crew eats: nothing else was changed for that.

Test: `tests/engine/frontierMiners.test.ts`.
