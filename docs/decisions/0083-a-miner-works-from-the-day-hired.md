# 0083: A miner works from the day it is hired, and the first one helps the dig

The owner, after the 0.30.0 build: "Buying a miner did not increase my turns
or make long tap mining less expensive."

Both were the rules as written, and neither was what a player expects:

- **Taps.** A shift's taps are set at End shift, and the market opens after
  that night, before the day. A miner hired there changed nothing until the
  next shift. Now a miner hired adds the taps the bigger crew gives to the
  day at once (`trade` in market.ts): 100 becomes 125 with the first miner.
  Taps lost to unpaid upkeep stay lost.
- **The long-press dig.** Only the second miner made it cheaper (the owner's
  numbers: 4, 3 and 2 taps with 2, 3 and 4 miners). The first miner now caps
  a 3 x 3 at 5 taps, a default chosen to continue that run of numbers; it
  was 1 tap a square (up to 9).

The market's note says both when a miner is hired. `ENGINE_VERSION` is
0.31.0; the golden runs were recorded again.
