# 0124: A zoom stretches the kept ground, and draws it once it stops

The owner's first performance log (note 0123), from build 381 on a Pixel 10
Pro, 52 seconds of play:

- The screen refreshes 120 times a second and nearly always did: the median
  gap was 8.3 ms, with 0.9% of gaps over 25 ms. A tap reached the screen in
  14 ms (median), 34 ms at worst. Copying the kept picture took 0.3 ms, a
  tap's part of the ground 3.7 ms, a pan's strips 6.5 ms.
- **Every one of the 15 slowest things was at a change of zoom** (at 9.6 to
  12.4 s and 42.9 to 46.0 s, as the map went between 8, 17, 21 and 25
  squares across): gaps of 100 to 367 ms. The whole ground was drawn 36
  times, 142 ms of code at worst, and the phone then took longer still to
  paint each one, which shows as long gaps in which the map was "not drawn".

The cause: the ground was kept for one zoom, so each frame of a pinch (or of
the wheel) drew all of it again.

**Now** (`drawGroundTall` and `drawStill` in `src/app/lab/campScreen.ts`):
while the zoom changes, the ground drawn for the old zoom is kept, and each
frame copies it stretched to the new zoom. 150 ms after the zoom stops
(`GROUND_SETTLE_MS`, as for a pan) it is drawn whole and sharp, once. If a
zoom stretches it to under half or over twice its size
(`GROUND_ZOOM_LEAST`, `GROUND_ZOOM_MOST`) it is drawn again at once, so it is
never very blurred and never covers too little of the view. A tap during a
zoom still draws its part, at the kept zoom. No rule and no state changed.

What is left: one whole drawing when a zoom stops, and whole drawings when
the canvas changes size.

Checked by `tests/e2e/fullMap.spec.ts`: eight steps of zoom in a row draw
no ground; then exactly one whole drawing follows, and the picture is the
same as one drawn all again.
