# 0087: Deep squares stay readable

The owner, after the 0.31.0 build, with a picture of a wide pit at depth:
"Really dark at depths. Anyway to keep the depth but allow players to see
the block?"

Each level down took a tenth off a square's brightness, down to half: by
depth 7 every square was at half brightness, and ore on hard rock (dark to
begin with) could hardly be seen.

Changed (`src/app/lab/depthLook.ts`, numbers in `LAB_LOOK`):

- Plain ground (dirt, stone, hard rock, rubble, clay) dims 4% a level, and
  never below 72%.
- A block with something to find in it (ore, coal, crystal, a gem, an
  heirloom, a keystone) dims 1.5% a level and never below 90%, so it stands
  out of the ground round it.
- Depth is still shown: the first levels still get darker step by step, and
  the shadow along every edge that faces higher ground is unchanged.

Screen only. Considered and left for later, if this is not enough: a number
on each square for its depth, or a way to see one depth at a time.
