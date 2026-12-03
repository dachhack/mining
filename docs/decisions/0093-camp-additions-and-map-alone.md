# 0093: The camp's additions above the old camp icon, and the map alone

The owner, on the first build with pictures (a camp with a pen and a
smelter): "A lot of icon crowding. Maybe make the camp smaller. Also if we
could quick snap to a view without the info bars so the mining area is
larger."

- **The camp is the old disc with a tent again.** A smaller tent picture
  was tried first; the owner then said: "Let's just use the old camp icon
  and place the additions above it and place them so they don't intersect
  with the wall. Each icon in a separate square." So the camp and deep camp
  pictures are no longer used (their files are removed). The watch tower,
  the pen and the smelter are pictures in the three squares of the top row
  of the camp's 3 x 3, one each (left, middle, right), 0.76 of a square
  across so they stay inside their square and off the wall. With any of
  them the disc sits 0.3 of a square lower, clear of that row. A plain
  lantern, the level and the defenses stay as tags on the disc.
- **Then: the camp in the centre square, everything else round it.** The
  owner, on that build: "Make the camp icon smaller and fit in the center
  square. Arrange the other symbols and upgrades around each in a square if
  possible." The disc's radius is 0.42 of a square (`CAMP_LOOK.markerRadius`,
  was 0.62) and it stays in the middle. Each other mark has a square of the
  3 x 3 to itself: the lantern or watch tower top left, the pen top middle,
  the defenses' shield top right, the smelter bottom left, the level bottom
  right. The tags are a little larger, having a square each.
- **The map alone** (the ⛶ button on the map, above #). The title, the row of
  counts and the tray's idle contents (pinned recipes, the legend) are
  hidden and the map takes their room. The hint line stays, since it says
  why a tap was refused. A panel still opens in the tray when something is
  selected or being placed, and the tray goes again when it closes. The
  choice is kept between visits (`mining-game.wide`).

Screen only: no rule, no state and no golden run changed.

Checked by `tests/e2e/miners.spec.ts` (the map-alone view) and by looking at
a camp with all three add-ons.

Later (owner: "Let's make the full view have a bit of animation. Slide the
footer and header off"): the title and the counts slide up and the tray
slides down, over 260 ms, and the map grows into their room as they go;
they slide back the same way. Each is moved by a negative margin of its own
height, which `campScreen.ts` keeps in a CSS variable. With the phone's
"reduce motion" setting they go at once, and on a phone on its side (the
grid layout) they are simply hidden, as before.

And the map holds still while they slide (owner: "So the center of the map
does not move when it happens"): as the map's top edge moves up the screen
the camera moves by as much the other way, so every square stays where it
was and the map only gains rows above and below.
