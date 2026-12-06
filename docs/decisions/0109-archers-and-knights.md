# 0109: Archers and knights

Part 3 of `docs/plans/encounters.md`, split in two: this note is the troops;
barricades and trenches follow in their own pull request. The owner, on build
323: "Keep going". Engine 0.41.0, state version 37.

- **Two more troops** (`FRONTIER_ARCHER`, `FRONTIER_KNIGHT`; all three are in
  `FRONTIER_TROOPS`). An **archer** (40 coins, 10 wood, 2 iron ingots) takes
  1 hit, steps 2 and strikes for 1 up to 3 squares away. A **knight** (80
  coins, a sword, 4 iron ingots) takes 4 hits, steps 3 and strikes for 2
  beside it. The plan said arrows from lumber and a horse for the knight;
  wood and iron keep both within reach of a camp with a smelter and no saw
  house or lumberjack camp (question 219).
- **One barracks, three troops in all**, of any kinds. A camp keeps a count
  and a list of the wounded for each kind (`archers`, `archersHealing`,
  `knights`, `knightsHealing`, beside the guards' own).
- **Actions.** `hireTroop {id, troop}` hires any kind; `hireGuard` stays, so
  older logs replay. `deployTroop` takes an optional `troop` (a guard if
  left out). A strike takes its kind's `strike` hits off a marauder within
  its kind's `range`.
- **What marauders do is unchanged:** one strikes a troop only when beside
  it. So an archer behind a guard, or across a pit, shoots freely; a brute
  or a captain that reaches it wounds it at once. That is the archer's whole
  trade-off.
- **Screen.** The barracks tab shows the three counts, a button that goes
  round the kinds (its cost shows beside it) and Hire. In a raid a button
  stands in Undo's place (orders cannot be undone) saying which kind the
  next tap deploys and how many are ready; a tap on it goes to the next
  kind. Each troop is drawn with its own sprite sheet (made in PR 1).
- **A fix:** after one troop was deployed, a tap further off was taken as a
  step of that troop ("no steps left") and nothing else could be deployed
  that round until another troop was picked. It now deploys the next troop.
- **Another fix,** found by the acceptance simulation: a marauder that tore
  down a barracks left that camp's troops standing on the map with nothing
  to belong to. They now go with the barracks, as its resting troops do.
- **Tools.** Text interface: `archer N`, `knight N`, `deploy N X,Y archer`.
  The careful policy hires one archer first; every policy sends a knight
  before a guard before an archer. The golden runs must now hire a troop
  with `hireTroop`; every hash changed (new state fields, and the careful
  policy's play).
