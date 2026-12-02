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

## Added in the same batch: the long press gathers, and a mode shows what can be dug

The owner, later the same day: "Let's have a mode that highlights all dig
able squares. Also long tap to dig should harvest surface resources."

- **The long press gathers.** Where a tap would gather something on the
  surface, the long press gathers it (one tap's worth: one apple from an
  apple tree, not all of them) and leaves that square undug. It costs a tap a
  square as digging does, under the miners' cap. Choices not asked: it never
  catches an animal (an animal is not gathered by accident), and a press that
  picked an apple cannot be undone, since a picked apple never can (question
  141).
- **Showing what can be dug** is a button above Undo. It marks the squares a
  tap would mine now. Squares with something on them are left out: a tap
  there gathers first. Screen only.

## Added in the same batch: workers harvest before the night's growth

The owner: "Let's let things grow and populate on the shift so you can see
them, then after the shift they get harvested. You just don't have to spend
taps."

At End shift the workers of the work camps used to work last, after apples
came back, crops ripened and mushrooms came up, so they took everything in
the night it grew and the player never saw it. Now the order is: the crew's
upkeep, then the workers (on the world as it stood during the shift), then
the rest of the night. What grows tonight stands all the next shift; the
player may take it by hand, and the workers take what is left the night
after.

A side effect, wanted: the workers now eat on the same nights as the crew.
They used to be fed by the number of the shift about to start, one night
out of step with the crew, though the messages said "when the crew eats".
