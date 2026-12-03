# 0093: A smaller camp picture, and the map alone

The owner, on the first build with pictures (a camp with a pen and a
smelter): "A lot of icon crowding. Maybe make the camp smaller. Also if we
could quick snap to a view without the info bars so the mining area is
larger."

- **The camp's picture is smaller.** The tent was 2.3 squares across on the
  camp's 3 x 3 and the pen, smelter and tower were drawn over its left side.
  It is now 1.9 squares, or 1.7 and moved right when the camp has one of
  those add-ons; they are 0.84 of a square in a column down the left edge,
  clear of the tent.
- **The map alone** (the ⛶ button on the map, above #). The title, the row of
  counts and the tray's idle contents (pinned recipes, the legend) are
  hidden and the map takes their room. The hint line stays, since it says
  why a tap was refused. A panel still opens in the tray when something is
  selected or being placed, and the tray goes again when it closes. The
  choice is kept between visits (`mining-game.wide`).

Screen only: no rule, no state and no golden run changed.

Checked by `tests/e2e/miners.spec.ts` (the map-alone view) and by looking at
a camp with all three add-ons.
