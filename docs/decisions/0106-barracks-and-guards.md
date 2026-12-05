# 0106: The barracks and guards

The owner, on build 305: "Marauders appear on the map and make for a
building. You need to deploy troops or defenses." And: "Maybe we add new
resources you build for the battles like guards and knights." After build
318 ("Let's keep going then") this is PR 2 of `docs/plans/encounters.md`.
Engine 0.39.0, state version 35.

- **The barracks** (`src/engine/frontier/troops.ts`, `FRONTIER_BARRACKS`): a
  camp part, built from the panel's new **Guards** tab at a camp of level 2 or
  more for 30 wood and 30 stone and 1 tap. It holds 3 guards. A fire or a raid
  takes it after the lantern, and its guards with it (question 216). The plan
  first said lumber; the cost is wood so that a camp can have one before it
  has a saw house, and so the simulation's players build one.
- **A guard** (`FRONTIER_GUARD`): hired at a barracks for 30 coins and a
  sword, which it keeps, and 1 tap. No upkeep (question 213).
- **Orders** are three new actions, allowed only in an encounter, for no tap,
  and not undoable: `deployTroop` (a ready guard goes on open ground within 3
  squares of its camp; it can strike that round but not step), `moveTroop`
  (a step to a face neighbour, 2 a round) and `strikeMarauder` (a marauder
  on one of the 8 squares round the troop, once a round). Questions 214, 215.
- **The fight.** A marauder takes 2 strikes; beaten, it is off the map and
  what it carried is back in the store (`wonBack`). When the round ends, a
  marauder still coming for the camp with a troop beside it strikes that
  troop and does not walk, so a guard in its way holds it; one leaving with
  loot runs past and must be caught. A guard that takes 2 strikes is
  **wounded**: off the map, and resting 3 shifts at its barracks (question
  210, as assumed). Troops left when the raid ends go home whole.
- **Not blocking.** Troops and marauders do not block each other's way: a
  wall of guards across a gap would otherwise leave a marauder with "no way"
  and send it home at once. Barricades (PR 3) are where blocking belongs.
- **The screen.** In a raid a tap is an order: on a marauder, a troop beside
  it strikes; on a troop, it is picked (a gold ring); on a square beside the
  picked troop, it steps; on open ground near a camp with a guard ready, one
  is deployed. Hurt figures show pips for the hits they can still take. The
  guard uses the sprite sheet drawn for it in PR 1.
- **Tools.** The text interface has `barracks N`, `guard N`, `deploy N X,Y`,
  `move T X,Y` and `strike T M`. Every simulation policy fights the same way
  in an encounter (strike, else deploy nearest a marauder, else step
  towards one); the careful policy builds a barracks and hires guards while
  no dragon is on the map (a guard takes the sword that would drive it off).
- **Golden runs.** Every hash changed (the state has new fields).
  `careful-seed-18-guards` is new and covers the barracks, a hire and all
  three orders. Spending wood on a barracks moved the careful policy's play,
  so `careful-seed-1-defended` became `careful-seed-12-defended`, and
  `careful-seed-4-blast` was added for the gas blast the full run on seed 10
  no longer meets.

Left for later: archers, knights, barricades and trenches (PR 3); the dragon's
encounter (PR 4); the guard dog (question 212); the wounded-guard picture in
the panel; marauders that fight back at a guard who strikes them while they
are leaving.
