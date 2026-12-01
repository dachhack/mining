# 0085: A single tap is careful; clay and stone contracts at every stage

The owner, after the 0.31.0 build: "Let's make sure there are stone and clay
contracts always. And only have water hazards when you are long press mining.
Single press is careful. Same for explosions."

## A single tap is careful

- A single tap that opens a water pocket floods nothing: the water seeps
  away (it is taken out of the cube, so it cannot flood later). The tap's
  result says so (`seeped`), and the hint tells the player.
- A single tap that opens a gas pocket only vents it. Nothing is rolled.
- The long-press dig of a 3 x 3 is the risky way to dig: each square it
  mines can flood, and its gas explodes with the usual chance. Its hint now
  says what it set off (it said only how many squares were dug).
- How: `frontierTap` has a fourth argument, `careful`, true unless given;
  `digArea` passes false.

Why this way round: the pockets could instead have been left in place under
a careful tap. But the block over them is gone, so there is nothing to hold
them; and a pocket that a later long press nearby could still set off would
be a trap the player cannot see. Gone is simpler to explain.

A choice not asked: rain, dragons' fires and fires spreading at night are
unchanged. They are not from mining.

## Clay and stone contracts

Every board had a clay and a stone contract through stage 4 (note in the
design doc, section 8). Now at stage 5 too: `alwaysOfferUntilStage` is gone.
Stone still waits for a level-2 camp, and a contract is offered only if the
world can still fill it.

## What it changes

`ENGINE_VERSION` is 0.32.0. Golden runs were recorded again. Their coverage
check now looks for floods and blasts in long-press digs (it counted any tap
after which a fire appeared as a blast, which a dragon's fire could also be).
