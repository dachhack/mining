# 0126: Coal in the deep, and rare ore sooner

The owner, on build 387, asked what a run mines of each material, then what
the map should hold "so it's a challenge but not impossible", then: "Do the
suggested and even more coal at the deeper depths. We need more coal for
smelting all the ore."

Engine 0.57.0. The state's shape is unchanged: a saved run keeps its world.

## What the count showed

20 full runs of the simulator's careful policy (a bot; a person digs with
more purpose). Medians for a world, and for what a run mined:

- Dirt, clay and stone are the bulk of a run; iron, copper and tin (depth 4
  to 11) are about a fifth used.
- Coal: about 240 in a world, half of it mined. A smelter burns 1 coal for
  2 ore, and a world holds about 1,200 iron, copper and tin: 600 coal to
  smelt it all.
- Everything for the last phase began at depth 12, where the working ores
  stop; depth 12 to 19 held about 190 crystal, silver and platinum in 8,000
  blocks; half the runs never passed depth 13.

## What changed

`FRONTIER_DEEP_VEINS` (src/data/frontier.ts), placed by `placeDeepVeins`
after the coal and the ores with a generator of its own, growing only
through plain rock, so no vein that was there before moves:

- 80 seams of coal at depth 12 to 24: a world's coal goes from about 240 to
  about 750. Shallow coal is as tight as it was, so the early game is not
  easier; the coal to smelt everything is the reward for going down.
- A little crystal and silver at depth 9 to 11, met beside the working ores.
- About twice the crystal, silver and platinum at depth 12 to 19.
- Gold, the gems and the old hold are as they were.

## Tests

`tests/engine/frontierOres.test.ts`: more coal below depth 12 than above;
coal enough to smelt a world's iron, copper and tin; crystal and silver
above depth 12; at least 300 rare blocks at depth 12 to 19.

## Still open

How deep a person's run gets by shift 100 (question 243): if depth 20 is
rarely reached, gold, the gems and the hold need to come up too.
