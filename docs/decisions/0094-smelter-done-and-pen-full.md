# 0094: The map says when a smelter is done and a pen is full

The owner, on the build with the camp's marks in squares: "We need to show
when the smelter is done and when there are sheep ready to be removed from
pens."

What "done" and "ready" mean here (`src/app/lab/campReady.ts`; no rule
changed):

- **A smelter is done** when it holds no ore: it has smelted all it was
  given and makes nothing more until it is loaded. A green tick sits on the
  corner of its square. A smelter never loaded shows the tick too: it is
  as ready to load.
- **A smelter with ore but no coal** cannot work: a red `!` instead.
- **A pen is full** at `FRONTIER_PEN.capacity` animals: none are born until
  some are taken out. Its count sits on gold at the bottom middle of its square
  (clear of the wall; the owner wants nothing but the watch tower to touch it),
  and its line in the camp's panel ends "full: take some out".
- **The night's news** says so once, on the night a smelter finishes, runs
  out of coal, or a pen fills.

Screen only. Checked by `tests/app/campReady.test.ts` and
`tests/e2e/miners.spec.ts`.
