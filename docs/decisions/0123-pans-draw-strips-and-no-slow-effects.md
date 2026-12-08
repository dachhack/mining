# 0123: A pan draws only strips; no filter and no blurred shadow

The owner, on build 377: "Game is slowing down again on the full map.
Anything we can do to improve performance?"

Measured as in notes 0078 and 0079 (Chromium, CPU slowed 4 times, a
Pixel-sized screen), on a careful-policy run at shift 96 with the whole map
revealed, and in a combat playtest fight. Standing still costs nothing (no
frame is drawn), and a tap costs 60 to 80 ms of script. Two things stood out,
and both are changed here, in the screen only (`src/app/lab/campScreen.ts`);
no rule and no state changed.

- **A pan drew the whole ground each time it crossed the ground's spare
  margin** (every 160 css pixels), and once more when it stopped: the longest
  pauses measured, 250 to 330 ms each. Now the kept ground is shifted by whole
  device pixels and only the strips the shift bared are drawn
  (`drawGroundTall`; the canvas's `data-ground-drawn` says `strip`). The
  ground's camera moves by exactly the shift, so it can rest up to half a
  device pixel from the real camera; the copy each frame rounds that away. A
  zoom or a new canvas size still draws it all.

  |                   | long tasks in a 240 px pan | script per pan move |
  | ----------------- | -------------------------- | ------------------- |
  | build 377         | 672 ms                     | 14.0 ms             |
  | after this note   | 285 ms                     | 7.5 ms              |
  | zoomed out, 377   | 248 ms                     | 7.3 ms              |
  | zoomed out, after | 93 ms                      | 4.0 ms              |

- **Two canvas effects that are slow on a phone's graphics chip**, and do not
  show as slow on the test machine, which draws on the CPU:
  - every troop and marauder standing in a pit was dimmed with
    `ctx.filter = brightness()`, on every frame of a fight drawn in full. In a
    late game most of the map is dug, and the combat playtest's troll pit is
    12 deep. Now the figure is drawn on a small canvas of its own, black is
    laid over its own pixels (`source-atop`), and that is copied to the map:
    the same look.
  - each camp's disc had a blurred shadow (`shadowBlur`). Now a gradient
    ring: nearly the same look.

  These two could not be measured here; they are changed on what is known
  of phones, and the owner's playtest will say whether they were the cause.

Checked by `tests/e2e/fullMap.spec.ts`: a short pan ends with one `strip`
draw, and after a long pan (strips down a side and along an edge, several
times, never the whole ground) the picture is the same as the ground drawn
all at once, compared as the mean colour of 8 x 8 blocks of pixels, since
the two may sit half a device pixel apart.

Not done, and what could come next if it is still slow: each frame of a
tap's cue clears and copies the whole canvas twice (cheap on a graphics
chip); a frame in which something walks draws every camp and figure again.
