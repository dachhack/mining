# 0133: Drag to size the long-press dig

**Owner, after the 0.59.0 build:** "Let's let the user select the size mined with long press." Asked how: **"Drag to size"** (not a size button or a pinch), **"Up to 7x7"**, and for the miners' cap **"Scale with the area"**.

## The rule (engine 0.60.0)

- The `digArea` action takes an optional `to`, the other corner. Without it the dig is the 3 × 3 round (x, y), as before, so old play logs and golden runs replay unchanged; with it, every square of the rectangle from (x, y) to `to`, row by row, each as a tap would (dig.ts, `digSquares`).
- A side longer than `FRONTIER_DIG_AREA.maxSide` (7) is refused ('tooBig').
- The miners' cap (`areaCostFor`): the 3 × 3's `areaCost` × the area's squares ÷ `capSquares` (9), rounded up, at least 1. For a 3 × 3 it is the cap it was.
- A play-log step is `digArea X,Y X2,Y2`; the text play tool takes `area X,Y X2,Y2`.

## On screen

- The square first held stays put. Held still, the preview is the 3 × 3 round it, and the hint adds "Drag to size it."
- Dragged off it, the preview is the rectangle to the finger, brought in to 7 a side; the hint says its size ("(4 × 2)"). Back on the held square it is the 3 × 3 again.
- The 3 × 3 no longer follows the finger: a drag sizes the dig instead.

## A fix on the way

A finger dragged above the map's frame still counted as over the squares hidden beyond it (labGestures.ts, `squareAt`), so "letting go off the map digs nothing" held only where those squares had nothing to dig. Any point outside the frame is now off the map. The e2e test of dragging off the map failed before the fix.

## Checks

`tests/engine/frontierDigSize.test.ts` (the area, the 7 × 7 limit, the scaled cap, a dragged dig with and without miners, a 1 × 1, the play-log step and the rule checker); `tests/e2e/miners.spec.ts` (a dragged press shows the rectangle and its size, and digs it for the scaled cost). No golden hash changed; the goldens are re-stamped to 0.60.0. The simulator's policies do not drag.
