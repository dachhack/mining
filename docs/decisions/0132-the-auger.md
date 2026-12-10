# 0132: The auger, for steeper pits

**Owner, after the 0.58.0 build:** "Can we add a drill that lets you go down two blocks? Let see if that works visually and with the game mechanics." Asked how: **"Steeper pits"** (not 2 blocks a tap), and **"Market and recipe"** to get it.

## The rule

- While the store holds an auger (`FRONTIER_AUGER`, step 2), `mayMine` and `labMine` take a `step`: a square may be mined while, once mined, it is at most 2 levels below each face neighbour. Without one the step is 1, as before (design doc 4.3, [Decided]; this is the owner's change to it).
- `levelStep(inventory)` in `tap.ts` picks the step. `frontierTap` and `previewTap` use it, so a tap, the miners' 3×3 dig and a blast all get it.
- Gas, cave trolls and a deep camp's sink still call `mayMine` with step 1: they are not the player's digging.
- Filling is unchanged: a square with a deeper face neighbour cannot be filled, so filling never makes a drop steeper.
- It does not wear out, is never stolen, and a second one is not sold while you hold one (`uselessWhenHeld`).

## Getting it ([Default] numbers)

- Recipe `auger` at a smelter: 6 iron ingots, 2 copper ingots, 4 wood, 1 tap.
- Market: 120 coins, once the best camp is level 3, like the drills.

## How it looks

A first screenshot showed a 2-level cliff drawn exactly like a 1-level step, because a shadow was on or off. `steepEdges` (shadows.ts) now names the edges that face a drop of 2 or more, and `drawBlockSquare` draws their shadow `LAB_LOOK.steepShadowScale` (1.6) times as wide and dark.

## Checks

- `tests/engine/frontierAuger.test.ts`: the step, a 2-deep tap and the refused third, `mayMine` with step 2, the recipe, the market from level 3, and the rule checker.
- The rule checker (`tools/frontierInvariants.ts`) allows a mined square `levelStep(before.inventory)` levels below a neighbour.
- No golden run holds an auger, so no hash changed. The simulator's policies do not make or buy one yet.
