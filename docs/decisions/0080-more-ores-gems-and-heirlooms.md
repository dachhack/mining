# 0080: More ores, three gems, and the family's heirlooms

The owner, after the 0.28.0 build: "Let's do the ores and three gems. Don't
change the tool ladder, just fit the new ores and gems into the existing.
They should sell for contracts. Family heirlooms are good with the key stones
and no contracts for those, they are just game goals."

Asked, the owner chose: bars and bronze; tools split by depth; the relics
renamed as heirlooms; glory only.

## What was decided

- **Ores:** tin (depth 4 to 11, with iron and copper), silver (12 to 24),
  gold (16 to 31). **Gems:** ruby, sapphire, emerald, single cells in the
  deep. Placed by `FRONTIER_ORES` with a generator of their own, as the
  extra coal is. Every number is a default.
- **Tools:** unchanged ladder. The iron drill mines tin; the steel drill
  mines silver, gold and the gems.
- **Smelting:** silver and gold smelt into ingots as iron does. Bronze takes
  tin and copper ore in the same smelter, half of each. Tin alone smelts
  into nothing: there is no tin ingot, so tin has one use and one price.
  A camp's load has three more counts (`smeltTin`, `smeltSilver`,
  `smeltGold`): state version 30.
- **Selling and contracts:** each new ore, bar and gem has a sell price and
  at least one contract. Tin at stage 2, bronze at stage 4, the rest at
  stage 5 (tier 3), which the steel drill opens anyway.
- **Heirlooms:** the 8 relics are 8 named heirlooms (the item id stays
  `relic`, so saves and the block's code do not change). They and the 2
  keystones are goals only: not sold, in no contract (three tier-3
  contracts asked for them; two are gone and the collector's order now asks
  for silver), never stolen, never blown away, never doubled by a pickaxe.
  A new accomplishment, both keystones (40 glory).

## What it changes

- Every world is different below depth 3 (ore replaces plain rock), so every
  golden run was recorded again. `ENGINE_VERSION` is 0.29.0.
- The syrup golden run moved seed again (see `tools/golden.ts`).

## Left open

- Whether glory should replace coins as the run's score (question 206).
- The prices and contract sizes are first guesses; the owner playtests the
  market.
