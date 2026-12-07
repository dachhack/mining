# 0115: The combat playtest

Engine 0.46.0 (the first rule change after build 343), state version 41.
Owner, on build 341: "We need a combat playtest APK". Asked on 2026-12-07,
the owner chose:

- **What it starts with:** "Ready army, fights daily".
- **How to get into it:** "Button in Options" (one APK, not a second app).

## What was built

- `FrontierState.playtest`: `'combat'` or `null`. It is part of the hash and
  the save.
- `createCombatPlaytest(seed)` (src/engine/frontier/playtest.ts): a new
  world whose store is filled, then built up with the game's own actions
  (upgrade twice, barracks, lantern, watch tower, pen, 4 animals penned,
  guard, archer, knight, 4 barricades), then the store filled again. Because
  it uses the actions, the world is one a player could have reached and
  every rule about it holds.
- Two night rolls read the flag: `rollRaid` (from shift 1, chance
  `FRONTIER_PLAYTEST.raidChance`) and `nightOfDragons` (from shift 1, always,
  while no dragon is on the map). The existing rule "a dragon on the map
  attacks in the morning unless marauders did" then gives one fight every
  morning.
- The Options card has a "Playtest" section with a two-tap button. It
  replaces the saved run; New run returns to the game.

## Choices made without asking (question 227)

- No walls (camp defense): they turn raids away, which would hide fights.
- The numbers, all in `FRONTIER_PLAYTEST`.
- The sims and golden runs never use the playtest; the game proper draws the
  same random numbers as before.

## Tests and golden runs

- tests/engine/frontierPlaytest.test.ts: the prepared camp on 30 seeds; an
  encounter every morning for 8 nights on 3 seeds, both kinds seen; a new
  game still has no fight on its first morning.
- tests/e2e/game.spec.ts: the button asks twice, starts the world, the first
  End shift brings an encounter, and a reload keeps it.
- Every golden hash changed, only because the hashed state gained the
  `playtest` field. The recorded steps are the same.
