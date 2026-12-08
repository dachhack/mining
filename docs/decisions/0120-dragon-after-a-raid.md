# 0120: A dragon attacks once the raid is over

Date: 2026-12-08. Engine 0.51.0.

## What the owner said

On build 361, in the combat playtest, with a dragon at the map's edge after a raid: "Can't attack the dragon and he stuck around when the combat was over and bandits were gone."

## What was happening

A dragon attacks in the morning, in its own encounter. On a morning marauders raided, the raid went first and the dragon waited a day (design doc 4.7, a [Default]). So after the raid the dragon sat on its edge square all day. Troops are only on the map in an encounter, and a tap does nothing to a dragon, so there was no way to strike it. In the combat playtest, where both come every morning that the raid roll allows, this happened most mornings.

## Decision

When a raid's last round ends and a dragon is on the map, the dragon's encounter begins at once, the same morning (`shift.ts`, the `endRound` action). The troops go home when the raid ends, as before, and are deployed again for the dragon; a troop wounded in the raid is not there for it. The dragon's first target is drawn on the state's own generator, as its later targets are.

A dragon still waits on its edge square between its mornings (after its attacks of the day, until the next morning). That is unchanged.

## Why this and not the others

- **One fight with marauders and the dragon together** is the bigger change (two sides' turns in one round, two summaries) and makes the hardest morning harder still.
- **Striking a waiting dragon in the day** would need troops on the map outside an encounter, which is the open question about troops staying out (raised with the owner after build 358).
- This one is the smallest rule that leaves no morning with a dragon the player cannot fight.

## Consequence to watch

In the ordinary game a raid and a dragon on the same morning is now two fights in a row, where it was one. The dragon's chance is 1 night in 12 from shift 20, so it is rare; the numbers are unchanged. Question 232 in `docs/owner-questions.md`.
