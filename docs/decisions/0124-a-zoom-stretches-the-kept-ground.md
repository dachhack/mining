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

## Changed after build 383

The owner, on build 383: "It jumps when zooming out now."

Copied smaller, the kept ground stopped reaching the edges of the view
(its spare margin is 160 css pixels a side, and a pinch is rarely about the
middle): a blank band showed at an edge until the zoom stopped, and then the
ground jumped in.

- The kept ground is used only while it reaches every edge of the view. When
  it would not, it is drawn again at once, **for a zoom 1.4 times further
  out** (`GROUND_ZOOM_AHEAD`) about the same middle, so the rest of the zoom
  out needs no more drawing. Until the zoom stops it is copied a little
  larger than drawn, so a little soft. The "under half its size" limit is
  gone: reaching the edges is the test now.
- The wait before the sharp drawing starts when the camera moves, not at
  every frame, so a cue playing after a zoom no longer puts it off.

Checked by `tests/e2e/fullMap.spec.ts` ("zooming out leaves no part of the
view without ground"): the frame in the middle of a zoom out, off-centre,
against the finished picture. It failed before the change with 436 blocks in
some 20,000 far off (the band).
