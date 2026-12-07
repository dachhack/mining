# 0114: At least 25 wood within reach of the first camp

Engine 0.45.0 (the first rule change after build 341). No change to the
shape of the state. Owner, on build 341: "Let's make sure there is at least
25 wood available within the range of the first camp".

## What was built

- `FRONTIER_START_WOOD = 25` (src/data/frontier.ts).
- `plantStartWood` (src/engine/frontier/generation.ts) runs once, when a
  world is made: it counts the trees and apple trees in the first camp's
  level-1 ring (off its own 3 x 3) at `FRONTIER_SURFACE.woodPerTree` each,
  and while that is short it plants a tree on an empty square of the ring:
  beside the trees already there first, then farthest from the camp, then
  row by row. It draws nothing from the seeded generator.

## Choices made without asking (question 226)

- The camp does not move. A first version also made `startSquare` prefer a
  ring that already had 25 wood; that moved the camp on some seeds and broke
  an older promise (seed 177: the first ring and a second camp no longer
  held the wood level 2 costs; tests/app/surface.test.ts). Adding trees
  where the camp already stands keeps every older promise.
- Wood is counted without an axe (2 a tree), so 25 wood is 13 trees.

## Tests and golden runs

- tests/engine/frontier.test.ts: on 200 seeds the ring holds at least 25
  wood, each tree on dirt with no animal under it. It failed first on seed
  52 (22 wood).
- No golden hash changed: none of the recorded seeds was short of wood.
  The files were recorded again only for the engine version they name.
