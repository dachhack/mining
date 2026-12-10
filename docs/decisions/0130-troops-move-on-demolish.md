# 0130: A demolished camp's troops go where the player says

Engine 0.59.0. The state's shape is unchanged; the demolish action gains
`homes`.

The owner, after the 0.58.0 build, on being told that a demolished camp's
guards, archers and knights were lost with it: "I'd like to move the troops
to a new barracks if there is one." Then: "Let's let players decide which
barracks each troop goes to. If there is not enough room, warn the player
before demolishing the camp. Allow half refund for troops with no new home."
(question 244).

## What changed

- The demolish action names a new home for each of the camp's hired troops
  (`homes`, in `campTroops` order: knights, then archers, then guards;
  healthy before wounded): another camp with a barracks, or `null` to let it
  go. Code: src/engine/frontier/demolish.ts.
- The homes must fit: each a camp with a barracks, and none over
  FRONTIER_BARRACKS.capacity (3) with the ones already there
  (`troopHomesRefusal`); otherwise the demolish is refused.
- A troop let go gives back FRONTIER_DEMOLISH.refundShare (half) of what it
  was hired for, its coins and goods, added together over the troops let go
  and rounded down (`letGoRefund`). Half of one sword rounds to nothing.
- A wounded troop that moves keeps the shifts it still rests.
- Left out (the simulator's policies, "demolish N" in the text play
  interface), each troop goes where `suggestedHomes` says: the nearest
  barracks with room (by distance between the camps, then the lower id),
  each filled before the next; those with no room are let go.
- Guard dogs are not hired: they come with the camp's defenses and go with
  them.
- A camp cannot be demolished during a raid or a dragon's morning, so no
  troop is on the map when this happens.

## The screen

Demolish on a camp with troops does not demolish at once: the camp's panel
asks "Where do its troops go?", says how much room each barracks has left,
and has a row for each troop with a button for each other camp with a
barracks and Let go. The suggested homes are chosen to start. A full
barracks is off. If any troop is to be let go, a red line says so and what
it gives back, before the camp goes. Cancel, or Demolish. A camp without
troops is demolished at once, as before. The line after Demolish says who
moved where, and who was let go for what.

## Tests

- tests/engine/frontierDemolish.test.ts: the order, the suggestion, the
  refusals, the moves and the rest kept, the half back, and the whole state.
- tests/tools/frontierSim.test.ts: "demolish 2 1,-,3" in a play log.
- tests/e2e/campPanel.spec.ts: the rows, the warning, Cancel, choosing, and
  the line and coins after.
