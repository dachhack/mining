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

## It is there for the sheep, and loses interest

The owner, on the build of pull request 205, in three messages: "The dragon
should fly off after only a few rounds if there are no animals or animals in
pens"; "It's there to eat all your sheep"; "it should still cause other
mischief, it just loses interest after a bit if there are no animals
wandering or the animals in camps are heavily protected. Sometimes it still
goes for protected animals, but the chance is a lot less."

`dragonTarget` gives the next target and whether the dragon is `bored`:

- An animal roaming in the light: the nearest one.
- With none: the least protected camp with penned animals, on a roll of
  `penChance` (0.4) / (1 + protection). Protection is the camp's defense
  levels plus its troops at home. It eats one animal from the pen
  (attack kind 'pen'; `DragonTarget.pen`).
- In either case 1 attack in 20 is the nearest camp itself.
- Otherwise it is bored: the nearest lit tree or grass, burned, as its last
  act. With nothing to burn the target is `null` and it circles
  `searchRounds` (2) rounds.

It is asked again after every breath; a bored dragon is taken off the map
(`DragonMorning.left`). It is not beaten, earns no feat, and another may
come by the same nightly roll (question 223).

## Defaults chosen here (question 222)

- 6 hits to beat it; its breath scorches troops on or beside the square for
  1 hit. The careful bot beat all 8 dragons that came in a full run, so 6
  may be too few.
- Troops deploy anywhere the camps light against a dragon, since it may
  land far from any one camp.
- A morning with a raid has no dragon encounter (one encounter at a time).
- Hits are kept between mornings.

## Golden runs

Every golden hash changed (the state's shape and the dragon's rules).
`careful-seed-4-blast` became `careful-seed-8-blast` (seed 8, 53 shifts):
with no sword bought for a dragon the old run no longer met a gas blast.
With dragons setting far fewer fires, `random-seed-23-fire`
became `digger-seed-7-fire` (30 shifts) and `careful-seed-18-fire-out`
became `careful-seed-22-fire-out` (26 shifts): both fires are gas fires.
The coverage item 'dragonBeaten' is now a `strikeDragon` that beats one.

## Changed after build 373

The owner: "Combat is pretty good. Let's make the dragon drop some loot."

Engine 0.55.0: a beaten dragon drops its hoard straight into the store, as a beaten marauder's loot goes back to it: by default 100 coins, 2 gold ingots and a ruby (`FRONTIER_DRAGON.loot` in `src/data/frontier.ts`; question 236). The strike's outcome says what was dropped (`loot` on the dragon's morning) and the hint lists it. A dragon that flies off drops nothing. The state's shape is unchanged. The golden runs that beat a dragon were recorded again.
