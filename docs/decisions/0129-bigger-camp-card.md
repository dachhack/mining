# 0129: A bigger card when you open a camp

No engine change: the app alone.

The owner, after the helmet-icon build: "Bigger expanded card when you
select a camp."

This partly replaces note 0101 (question 180), which kept the camp's panel
exactly as tall as the tray (164 px) so that the map never shrank.

## What changed

- A camp's card is taller than the tray: at least 390 px, with bigger text,
  48 px buttons, cost chips that wrap instead of being cut off, and the part
  buttons (Camp, Smelter, Pen, Defense, Guards, Lantern) in a grid of three
  columns. It is one size for every part, so it does not jump as you switch
  parts.
- While it is open, the map is shorter by as much as the card grew. The
  map's top, left and width stay put, and so do its squares on the screen:
  it only loses rows at its bottom. Everything else still never moves the
  map (note 0042).
- If the open camp is off the map, or within two squares of its top or
  bottom edge (where End shift, Undo and the tools ride on the map), the map
  centres on the camp. When the card closes the map goes back to where it
  was, unless you panned or zoomed meanwhile.
- A tap on the map no longer sends the browser's click after it. Once the
  map could shrink under a finger, that click could land on Undo as it moved
  up into the finger's place (found by the deep camp e2e test).

## Tests

- tests/e2e/campPanel.spec.ts: the card grows by at least 100 px, the map
  shrinks by exactly as much, every part keeps the same size, and every cost
  chip and button is wholly on screen at 360 x 740; the open camp is kept
  clear of the map's edges and the map goes back after closing.
- tests/e2e/lab2.spec.ts: the "map never moves" tests now allow exactly this
  one change while a camp's card is open.
