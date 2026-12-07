# 0118: A fight opens with a deploy card

Engine 0.49.0 (the first rule change after build 349); the state's shape is
unchanged. Owner, on build 349: "When combat begins, we need a deploy troops
card that lists available troops. You select the troop and you can see the
squares where you can deploy them. Once you have deployed your troops, you
take your combat turn."

## What changed

- **The card.** When a raid or a dragon's morning starts with troops ready,
  a "Deploy troops" card stands over the map: a button for each kind that
  has a troop ready, with how many, and Fight. The first kind is picked.
- **The squares.** The picked kind's deploy squares are shaded green
  (`deploySquares` in troops.ts: every square `deployRefusal` allows from
  any camp). A tap on one deploys a troop there, from the nearest camp that
  can. While the card is open a tap orders nothing else.
- **Then the turn.** The card closes when every troop is out, or at Fight.
  From then taps pick, move and strike as before; a tap on open ground no
  longer deploys. With troops held back, a "Deploy" button in Undo's place
  opens the card again, in this round or a later one.
- **Rule.** A troop just deployed has its whole turn (`moved` is false): it
  may move and strike that round. Before, deploying was its move.

## Choices made without asking (question 230)

- Deployment is a part of the screen, not a phase of the rules: troops can
  still be held back and deployed in a later round.
- The card lists kinds with a count, not each troop by name, and counts
  troops of all camps together.
- A deployment still cannot be taken back.
- The marauders do not wait for the card: nothing moves until Next round.

## Tests and golden runs

- tests/engine/frontierTroops.test.ts: a deployed troop may move at once;
  `deploySquares` agrees with `deployRefusal`.
- tests/e2e/hazards.spec.ts: the card and its rows, the green squares, a
  tap off them deploys nothing, the card closes with the last troop, Fight
  and the Deploy button.
- Golden runs were recorded again: the sim's troops can move in the round
  they are deployed, so fights play out differently.
