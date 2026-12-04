# 0103: The old hold is buried in every run

Date: 2026-12-04

Owner, on build 297: "Let's bury the old hold in each run. A stone ruin with treasure inside." Asked four things, the owner chose:

- **Treasure:** "Keystones + some heirlooms + a hoard." Both keystones are in the hold's end walls, 4 of the 8 heirlooms are in its rooms, with 2 hoards (150 coins each) and one ruby, sapphire and emerald. The other 4 heirlooms stay scattered from depth 12.
- **Depth:** "Very deep, about 22-28." The roof is at depth 22 or 23 and the floor 5 below, so the hold spans 22 to 27 or 23 to 28.
- **Finding it:** "Prospector's hut only." Nothing shows on the surface. The first prospector's hut points at the nearest hold stone out of sight, besides its usual find, until some hold stone is seen.
- **Walls:** "Old masonry, needs a drill." A new block, hold stone, that only a drill (iron or steel) breaks; it gives 3 stone. The rooms are full of flood silt (dirt and clay) that any camp digs.

What was added without being asked, all [Default]:

- The size (9 x 7, four levels of rooms, a cross wall with a doorway) and that it is 3 squares or more from the map's edge.
- It is a ruin: 12 in 100 of the roof's and walls' blocks are rubble, so there are ways in beside drilling the roof. The floor is whole.
- A hoard is a block of its own, mined with a drill; its coins are not doubled by the pickaxe. Opening one is an accomplishment worth 30 glory.
- The hold's box is kept clear of scattered treasure, coal, ore, water, gas and lava.

Two blocks were added (`holdStone`, code 22; `hoard`, code 23). The state's shape did not change (the hold is only blocks in the cube), so the state version stays 32, but worlds differ, so a saved run keeps the world it has (no hold) and new runs get one. Engine 0.36.0. Every frontier golden hash changed.

Tests: `tests/engine/frontierHold.test.ts`, `tests/app/prospectText.test.ts`.
