# 0116: Troops have two actions a round and a movement radius

Engine 0.47.0 (the first rule change after build 345), state version 42.
Owner, on build 345 (the combat playtest): "We need to work on combat a bit.
Troops should have a radius of movement per turn. 2-3 squares is way to
small. Two actions per turn. Move or attack or two of each."

## What changed

- A troop had `stepsLeft` (2 or 3 single steps a round) and `struck` (one
  strike a round). It now has `actionsLeft`:
  `FRONTIER_ENCOUNTER.troopActions` (2) each round.
- A **move** costs one action and goes to any square the troop can walk to
  within its kind's `steps` (now its movement radius): guard 5, archer 5,
  knight 7. `troopReach` (troops.ts) floods out from the troop over squares
  a troop can stand on, so it goes round a barricade, tree, water or anyone
  in the way. `moveRefusal` gives 'far' for a square outside it.
- A **strike** (on a marauder or a dragon) costs one action. Two strikes a
  round are allowed.
- Deploying is the troop's first action of that round: it has one left.
- The screen shades the picked troop's reach and draws its actions left as
  pips over its head. The text interface and the sim's fight policy use the
  same rules.

## Choices made without asking (question 228)

- "Two of each" is read as two actions in all (two moves, or two strikes,
  or one of each), not two moves and two strikes.
- The radius numbers, and that the radius is walked, not a straight-line
  circle: otherwise barricades would not hold troops either.
- Marauders and the dragon are unchanged, so troops are stronger than
  before. That is left for the owner to feel in the playtest.

## Tests and golden runs

- tests/engine/frontierTroops.test.ts: two moves a round within the radius
  and 'far' beyond it; move + strike, strike + strike, strike + move, then
  'noActions'; a move goes round a wall of barricades.
- tests/engine/frontierDragons.test.ts: two strikes on a dragon a round.
- tests/e2e/hazards.spec.ts: a deployed guard moves with a tap on a shaded
  square and then has no action left.
- Golden runs were recorded again: the hashed state changed shape, and runs
  with fights play out differently.
