# 0110: Barricades and trenches

The second half of part 3 of `docs/plans/encounters.md` (the troops were
note 0109). The owner, on build 325: "Merge. What's next?", after I said
barricades and trenches were next, with marauders bridging pits. Engine
0.42.0, state version 38.

- **Two fieldworks** (`FRONTIER_BARRICADE`, `FRONTIER_TRENCH`), built from
  the build tool like any building, with no upkeep. A **barricade** (6 wood)
  blocks marauders and troops and takes 3 hits. A **trench** (2 stone) ends
  the round of a marauder that steps into it; troops cross freely.
- **Where they go.** Other buildings need bare dirt. Fieldworks go on grass
  and stone as well (the grass is cleared), since a line of them has to be
  put where the marauders walk, not where the ground happens to be bare.
  Not on a pit, a tree, water, a camp or another building.
- **Marauders with no way get through.** Until now a marauder with no open
  way left the map, and a camp with no way to it was not raided at all, so a
  ring of pits was a perfect defense. With barricades that would be a
  cheaper perfect defense still. Now a marauder first looks for an open way
  (round barricades); only if there is none does it take the shortest way
  through things. Where its next step is not open it stops and spends the
  round on it: a barricade loses the marauder's strike in hits and is
  removed at none; water or a tree is **bridged** (kept in the
  encounter's `bridged` list, so the ground is not changed and the bridge is
  gone when the raid ends).
- **Mined ground is walked over** (owner, on the build of this pull request:
  "Raiders should be able to go over mined levels so should defenders.
  Maybe adjust the shadows to show depth on the sprites"). A dry pit of any
  depth is open to marauders and troops; only water, trees and barricades
  are in the way. A troop can be deployed in a pit. On the screen a troop or
  marauder on ground level has a shadow at its feet; one down a pit is drawn
  smaller and dimmer for each level (`CAMP_LOOK.pitScalePerLevel` and its
  neighbours). Animals still keep out of pits.
- **So a moat of water is now a delay, not a wall, and a dry one is nothing.** Each gap costs one marauder one
  round, and the rest then walk over it. A barricade with a way round costs
  them the detour; a closed ring costs 2 or 3 marauder-rounds a barricade.
  The raid still ends after 12 rounds, so enough layers can still run the
  clock out (question 220).
- **What the screen shows.** Planks over a bridged square, pips on a
  barricade being broken, and the hint after a round says when a barricade
  was hit or broken or a gap bridged.
- **Golden runs.** Every hash changed (the state has new fields, and the
  random policy now builds fieldworks, which moves everything it does
  after). `random-seed-15-cider` became `random-seed-9-cider` (16 shifts),
  the nearest seed where the random policy still presses cider and saws
  lumber, and it builds a barricade and a trench too.
