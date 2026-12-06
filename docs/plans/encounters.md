# Encounters: hazards as turn-based battles on the map

The owner, on build 305: "How can we make the hazards more turn based
battles? Hazard vs your resources." Then: "Marauders appear on the map and
make for a building. You need to deploy troops or defenses. Same for the
dragon. The encounter should be on a different time scale than the daily
taps. We don't want a day to end in the middle of an encounter." And: "Maybe
we add new resources you build for the battles like guards and knights."

## 1. The encounter clock

- An encounter **pauses the shift**. While one runs, the shift's taps are
  not spent, and nothing else in the world moves: animals do not wander,
  nothing grows, and the shift cannot end. Every action but an encounter's
  own is refused.
- An encounter is played in **rounds**. In a round the player gives orders
  (PR 2 on), then ends the round; then the hazard's pieces move.
- Every encounter **ends**: when no piece of the hazard is left on the map,
  or after `FRONTIER_ENCOUNTER.rounds` rounds, when the pieces left go.
- An encounter **starts at dawn**: it is rolled at End shift, and the new
  shift opens in it, before any tap ([Default], question 209).

## 2. Marauders

- The night's raid roll is as it was (from shift 15, 1 night in 10), and so
  is the strength drawn, 1 to 4. Instead of being settled at once, the raid
  puts `strength` marauders on walkable squares at the map's edge, each a
  piece with a place, and the camp they make for.
- A marauder steps up to `marauderSteps` squares a round along the shortest
  path of face neighbours over ground it can walk (not a tree or water; from the
  second half of PR 3 a dry pit is walked through), to a square of the camp's 3 x 3 or beside it. If no path is left it
  breaks or bridges its way through (as built in the second half of PR 3,
  decision note 0110; in PR 1 and 2 it went).
- At the camp: the camp's defenses **turn away** one marauder for each
  defense level (the first to arrive; they are taken off the map). Each one
  after that **loots**: it takes `stealShare` of each goods stack in the
  store (never coins, tools or the family's own) and strips
  `upgradesPerShortfall` of the camp's upgrades, then carries its loot back to
  the edge the way it came. With no troops, a raid costs what it cost before:
  the shortfall of defense against strength, a marauder for each point.
- Loot is the marauder's until it steps off the map. From PR 2 a marauder
  beaten on its way out drops what it carries, and the store has it back.

## 3. Troops and defenses (PR 2 and 3)

- **Barracks**: a camp part, as the smelter and pen are, built at a camp of
  level 2 or more. It holds up to 3 troops.
- **Guard**: hired at a barracks for coins and a sword (no upkeep: question
  213). In an encounter it is deployed on open ground within 3 squares of
  its camp, steps up to 2 squares a round, and strikes once a round a
  marauder on one of the 8 squares round it. Two strikes beat a marauder.
  A marauder coming in with a guard beside it fights the guard and does not
  walk; one leaving with loot does not stop. (As built in PR 2: decision
  note 0106.)
- **Archer** (strikes from 3 squares away; one hit wounds it) and **knight**
  (twice a guard's hits and strike, a step more): as built in PR 3, decision
  note 0109. First planned as arrows from lumber and iron, and a guard, a
  horse and armour.
- **Barricade** (6 wood; marauders go round it, or break it in 3 hits when
  there is no way round) and **trench** (2 stone; a marauder stepping in
  stops for the round): as built in the second half of PR 3, decision note 0110. Marauders with no way bridge water or a tree in a round; mined ground
  is walked over by marauders and troops alike.
- A troop that is beaten is **wounded** for some shifts, not lost
  ([Default], question 210).

## 4. The dragon (PR 4)

As built (engine 0.43.0, decision note 0112). The owner chose, asked: one
encounter "Each morning" a dragon is on the map, beaten by "Troops only",
"3 attacks" a morning.

- Each attack is two rounds: it **circles** at the edge with its target
  ringed (deploy troops beside the ring), then **lands** there (strike it
  with a tap), and at the end of that round breathes: eats, burns, or fires
  a camp, and scorches every troop on or beside the square for 1 hit.
- It comes for animals (owner: "It's there to eat all your sheep"): the
  nearest one roaming in the light. With none, it may go for the least
  protected pen: chance 0.4 / (1 + defense levels and troops at home).
  1 such attack in 20 is the nearest camp itself.
- Otherwise it has lost interest (owner: "it should still cause other
  mischief, it just loses interest after a bit"): one last fire on a tree
  or grass, and it flies off the map, not beaten.
- 6 hits beat it, kept from morning to morning. Beaten, it is gone for
  good. The sword no longer drives it off; a tap on it does nothing.
- Whether it stays is asked after every breath. With nothing at all to
  attack it circles 2 rounds and flies off.
- Troops deploy anywhere in the camps' light against a dragon.
- A morning with a raid has no dragon encounter: it waits a day.
- This replaces its night flight and its attack every 1 to 3 taps.

## 5. The pull requests

1. This plan; the encounter mode in the engine and marauders on the map (no
   troops: the player watches the raid arrive and ends each round); the
   screen's banner, pieces and "Next round".
2. The barracks and guards; orders; wounded troops; loot won back.
3. Barricades and trenches; archers and knights.
4. The dragon's encounter.

Each bumps the state version, and the first of a batch `ENGINE_VERSION`.
