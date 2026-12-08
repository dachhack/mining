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

## Consequences

- A dragon still waits on its edge square between its own mornings, in the day. It cannot be struck then. Unchanged.
- In the game a dragon now shields the camps from marauders for as long as it stays. With the numbers as they are (a dragon 1 night in 12 from shift 20, a raid 1 night in 10 from shift 15) that is a small effect.
- The sim's rule checker now fails a run in which a raid is on with a dragon on the map.
