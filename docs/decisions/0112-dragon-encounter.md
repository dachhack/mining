# 0112: The dragon is an encounter, beaten by troops

Encounters PR 4 (plan `docs/plans/encounters.md`, section 4). Engine 0.43.0,
state version 39. The owner chose, asked on 2026-12-06:

- **When it attacks:** "Each morning". One paused encounter every morning a
  dragon is on the map. Nothing between taps, nothing in the night.
- **How it is beaten:** "Troops only". A tap with a sword no longer drives
  it off. The sword is what a guard or knight is hired with.
- **How long:** "3 attacks" a morning.

## What was built

- `FrontierEncounter` has a `kind` ('raid' or 'dragon') and, for a dragon, a
  `DragonFight`: which dragon, its phase ('circling' or 'landed'), its
  target, how many attacks are left, and what it has done this morning.
- `dragons.ts`: `startDragonFight` (morning), `endDragonRound` (circling to
  landed; landed to breath, scorch, fly off, next target), `strikeDragon`
  (a troop's strike; at no hits left the dragon is removed and the
  encounter ends at once). `nightOfDragons` is now only the arrival roll.
- A dragon keeps only its place and its hits. Its heading and its rest
  count are gone from the state.
- The feat "Dragon-slayer" is earned by beating one with troops.

## It is there for the sheep

The owner, on the build of pull request 205: "The dragon should fly off
after only a few rounds if there are no animals or animals in pens", and
then: "It's there to eat all your sheep".

- Its target is the nearest lit roaming animal (1 attack in 20, a camp). It
  no longer goes for trees or grass, so a dragon starts no fire but a
  camp's.
- After a breath, with no roaming animal left in the camps' light, it is
  taken off the map and the morning is over (`dragonBait`;
  `DragonMorning.left`).
- On a morning with none in the open, its fight has no target
  (`DragonFight.target` is `null`): it circles `searchRounds` (2) rounds,
  counted down in `searchLeft`, and flies off. Archers in range can strike
  it meanwhile.
- A dragon that flew off is not beaten, earns no feat, and another may come
  by the same nightly roll (question 223).

## Defaults chosen here (question 222)

- 6 hits to beat it; its breath scorches troops on or beside the square for
  1 hit. The careful bot beat all 8 dragons that came in a full run, so 6
  may be too few.
- 1 attack in 20 is the nearest camp, while there is an animal in the open.
- Troops deploy anywhere the camps light against a dragon, since it may
  land far from any one camp.
- A morning with a raid has no dragon encounter (one encounter at a time).
- Hits are kept between mornings.

## Golden runs

Every golden hash changed (the state's shape and the dragon's rules).
`careful-seed-4-blast` became `careful-seed-8-blast` (seed 8, 53 shifts):
with no sword bought for a dragon the old run no longer met a gas blast.
With dragons starting no fires on trees and grass, `random-seed-23-fire`
became `digger-seed-7-fire` (30 shifts) and `careful-seed-18-fire-out`
became `careful-seed-22-fire-out` (26 shifts): both fires are gas fires.
The coverage item 'dragonBeaten' is now a `strikeDragon` that beats one.
