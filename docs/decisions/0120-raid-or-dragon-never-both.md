# 0120: A raid or a dragon in a morning, never both

Date: 2026-12-08. Engine 0.51.0.

## What the owner said

On build 361, in the combat playtest, with a dragon at the map's edge after a raid: "Can't attack the dragon and he stuck around when the combat was over and bandits were gone."

Then, shown a first fix (the dragon's fight beginning the moment the raid ended): "Let's never have both happen. For the battle playtest, let's just randomly pick one each shift."

## What was happening

A dragon attacks in the morning, in its own encounter. On a morning marauders raided, the raid went first and the dragon waited a day. So after the raid the dragon sat on its edge square all day. Troops are only on the map in an encounter, and a tap does nothing to a dragon, so there was no way to strike it. In the combat playtest, where a dragon was always on the map and marauders came 1 morning in 2, this happened half the mornings.

## Decision

- **The game.** Marauders never raid on a morning a dragon is on the map (`raids.ts`, `rollRaid`: no roll is made). That morning is the dragon's. A dragon stays until it is beaten or loses interest, so raids pause while one is about.
- **The combat playtest.** Each night draws one fight for the morning (`dragons.ts`, `nightOfDragons`): the marauders' with chance `FRONTIER_PLAYTEST.raidChance` (1 in 2), else a dragon's. On a night the marauders are drawn, a dragon still on the map from an earlier morning flies off, so the two never meet; on a dragon's night the one on the map stays (with the hits it has left), or a new one flies in.

The first fix (the dragon's fight straight after the raid) is not in the code.

## The dragon flies off after its 3 attacks

The owner, on the build of this change: "Dragon encounter should last until it is defeated or flys away. Sitting in the map noninteractive is weird." Asked when it flies away, with three choices (after its 3 attacks; only when it loses interest; 3 attacks and then perhaps another 3): "After its 3 attacks".

So after its last attack of the morning the dragon flies off the map, not beaten (`dragons.ts`, `endDragonRound`). Before, it waited on its edge square for the next morning, with its hits kept. Now a dragon is on the map only during its own encounter: there is no day with a dragon that cannot be touched.

## Consequences

- A dragon must be beaten in one morning: 6 hits in at most 3 landings (an archer can also strike while it circles). One that gets away is not beaten, and the next comes with all its hits.
- A dragon costs at most 3 attacks in all, where it used to come back every morning while animals were in the open.
- "Marauders never raid on a morning a dragon is on the map" now only ever means the night the dragon flew in. In the playtest the code that sends a lingering dragon off on a marauders' night only matters for a run saved on an older build.
- The sim's rule checker fails a run in which a raid is on with a dragon on the map, or a dragon is on the map outside its own encounter.
