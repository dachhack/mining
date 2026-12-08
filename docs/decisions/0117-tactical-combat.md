# 0117: Fights are played like a tactical RPG

Engine 0.48.0 (the first rule change after build 347), state version 43.
Owner, on the combat playtest: "Let's do it like a tactical RPG." Asked, the
owner chose the turn rule "Move, then act" and all four of "Ranges and
threat", "Preview and confirm", "Counterattacks" and "Terrain matters".
This replaces the two actions a round of note 0116.

## Rules

- **Move, then act.** Each round a troop may move once and then strike
  once. A strike ends its turn. `FrontierTroop` has `moved`, `acted` and
  `from` (where it stood before its move) in place of `actionsLeft`.
  Deploying counts as the move of that round.
- **Take back.** Until a troop strikes, its move can be taken back
  (`unmoveTroop`): it stands on `from` again and may move elsewhere.
- **Counterattacks.** A fighter struck from one of the 8 squares round it,
  and still standing, strikes back at once. This holds for a marauder
  struck by a troop (`strikeMarauder`) and for a troop struck by a marauder
  when the round ends (`endRound`). A strike from further off (an archer's)
  is not answered. A troop out of hits is wounded, as before.
- **Terrain** (`src/engine/frontier/tactics.ts`, numbers in
  `FRONTIER_TACTICS`): a step between squares of different depth costs 2
  squares of movement, for troops and marauders; a fighter on higher ground
  than its target strikes for 1 more; a tree on the line blocks an archer's
  shot at anything more than one square off.
- **Hits.** A guard takes 3 hits (was 2) and a knight 5 (was 4). With
  counterattacks a guard at 2 hits lost to a plain raider one to one, and a
  knight at 4 to a brute; with these it wins both, narrowly.

## The screen

- A picked troop: blue squares where it can move, light red where it could
  strike, strong red on a foe it can strike now.
- A tap on a foe it can strike shows the strike in a bar over the map
  (`strikePreview`: damage, hits left, the answer) with Strike and Cancel.
  A second tap on the foe also orders it.
- A tap on any other marauder shows its plan (`marauderPlan`): its way this
  round in orange and the squares it threatens in red.
- A blue pip over a troop: it can still move. A red pip: it can still
  strike. A troop that has struck is faded. "Take back move" stands in the
  bar while the picked troop's move can be taken back.

## Choices made without asking (question 229)

- There is no "wait" order: a troop that does nothing simply ends the round
  with everyone else at Next round.
- A deployment cannot be taken back (the troop has left its barracks).
- A marauder leaving with loot answers a strike too.
- A marauder's first step of a round is always taken, whatever it costs, so
  a slow one is never stuck at the lip of a dig. Troops are still not
  slowed by their own trenches.
- Cover from barricades was not added: a barricade already cannot be walked
  through, and a second rule for it would be hard to show. High ground is
  the one cover rule.
- The dragon neither answers a strike nor is answered, and terrain does not
  change strikes on it or its fire.
- With a troop picked, only that troop strikes when a foe is tapped; with
  none picked, the first troop that can.

## Tests and golden runs

- tests/engine/frontierTactics.test.ts: climbing costs movement, high
  ground, trees block arrows, counterattacks both ways, the marauder's plan.
- tests/engine/frontierTroops.test.ts: one move a round, take back, a
  strike ends the turn.
- tests/e2e/hazards.spec.ts: the preview, Cancel and Strike; the plan of a
  marauder; the move and Take back.
- Golden runs were recorded again: the hashed state changed shape (the
  troop's fields), and fights play out differently.

## Changed after build 358

Owner: "Take back move chip covers the map. Just an undo chip would work."
Taking a move back is now a small "↶ Undo" chip in Undo's corner of the map
(above the Deploy button when both show), not a bar across the top. The
strike preview keeps its bar. No rule changed.

## Changed after build 365

The owner: "Can't really see the movement and attack highlights. Let's go with square outlines again." The ranges were washes of colour over the squares, which were lost on grass and dirt. They are outlines now, as the deploy squares are: blue where the picked troop can move, red where it could strike, a heavier red one on a foe it can strike now; a tapped foe's way in orange and the squares it threatens in dashed red. Each line has a dark line under it so it shows on any ground.

In the same message: "Let's have the dragon never in the air and always attackable from adjacent ground troops." While the dragon waits at the map's edge a troop beside it strikes it, as when it has landed (engine 0.52.0; before, only an archer could). The dragon still flies from the edge to its target and back between rounds; it is only never out of reach.

## Changed after build 367

The owner: "Let's have troops follow square by square paths moving to adjacent cardinal squares to get to their destination. Pathfind to the shortest route."

The rules already moved a troop that way: its reach is every square it can get to within its steps, going between face neighbours and round whatever is in the way. But the screen slid the troop in a straight line from where it stood to where it was sent, over trees and barricades. The engine now also gives the route (`troopPath` in `troops.ts`: the cheapest way, the same search that finds the reach), and the screen walks the troop along it a square at a time, facing the way it steps. Taking the move back walks it back the same way. No rule changed, so the engine version did not.

## Changed after build 371

The owner, with a screenshot of a raid whose last raider was beaten and the button still saying Next round: "Marauders are finished but it still says next round and waits."

A raid ended only when a round was ended, so beating the last marauder left an empty map to tap through. Engine 0.54.0: the strike that beats the last marauder closes the raid in the same action, as the strike that beats a dragon closes its morning. The strike's outcome carries the raid's result (`raid`), the troops go home, and the day starts. The golden runs were recorded again where a policy beat the last marauder: the round it used to end after that is no longer there.

The owner, the same day: "Marauders pointer gets covered up". The pointer at a marauder or a dragon off the screen was kept clear of the top and bottom of the map by fixed margins, which did not cover the buttons up the right side or the deploy card. The screen now measures every button and card over the map and slides a pointer the shortest way out from under any of them (`pointerSpot` in `src/app/lab/campScreen.ts`). Drawing only.

The owner, the same day, of a guard and a knight that had struck: "Why are they transparent?" A troop that had struck was drawn at half strength to show it was done for the round. It read as a fault in the picture. Troops are drawn whole now; the two pips over a troop's head (blue: can move; red: can strike) already say what it has left. Drawing only.
