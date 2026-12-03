# 0095: Eight looks for the sheep, drawn upright

The owner, on the first build with a sheep's picture: "The sheep look like
weird bugs. Can we try a couple other options?", with a sheet of eight.

- The one picture was turned to face the way the animal last stepped; on its
  side or upside down, at the size of a square, it read as a bug. Sheep are
  now always drawn upright.
- All eight of the owner's sheep are used (`SHEEP_LOOKS` in
  `src/app/lab/art.ts`): each animal keeps one look, chosen by its number,
  so a flock is mixed. The two drawn walking left are mirrored after a step
  to the right.

Screen only. To drop a look the owner dislikes, take its line out of
`SHEEP_LOOKS`.

The first sheet of eight was on a dark, glowing background and the cut left
a dark fringe on some; the owner sent the same eight on a plain green
screen ("Some of the issue is that they are not trimmed well. Try this
one"), which cuts cleanly. Pictures on a flat green (or a clear) background
are the ones to send.
