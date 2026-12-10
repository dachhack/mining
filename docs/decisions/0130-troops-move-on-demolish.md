# 0130: A demolished camp's troops move to another barracks

Engine 0.59.0. The state's shape is unchanged.

The owner, after the 0.58.0 build, on being told that a demolished camp's
guards, archers and knights were lost with it: "I'd like to move the troops
to a new barracks if there is one."

## What changed

- Demolishing a camp moves its hired troops to the other camps that have a
  barracks with room (FRONTIER_BARRACKS.capacity, 3, of the hired kinds in
  all): `rehouseTroops` in src/engine/frontier/demolish.ts.
- The nearest camp first (by distance between the camps' middles, then the
  lower id), each filled before the next.
- The dearest kind first: knights, then archers, then guards. Of a kind, the
  healthy ones before the wounded; a wounded one keeps the shifts it still
  rests.
- Those no barracks has room for are lost, as before. The line after
  Demolish says who moved where and who was lost ("1 knight and 1 guard
  moved to camp 1's barracks. 1 guard had no barracks with room, and has
  gone."); the Demolish button's tooltip says the same beforehand.
- Guard dogs are not hired: they come with the camp's defenses and go with
  them.
- A camp cannot be demolished during a raid or a dragon's morning, so no
  troop is on the map when this happens.

## Open

What becomes of troops that no barracks has room for (lost, as before, or
half their cost back like the rest of the camp) is asked in
docs/owner-questions.md.

## Tests

tests/engine/frontierDemolish.test.ts (order, room, rest kept, none lost when
there is room, all lost with no barracks, the whole state);
tests/e2e/campPanel.spec.ts (demolish from the panel, and the line).
