# 0082: Choosing a deep camp's spot

The owner, after the 0.29.0 build, with a picture of the camp tool switched
to a deep camp and no spot chosen: "Can't place the deep camp".

A plain tap on a deep enough square did choose the spot (the browser test
has always done that), so the cause could not be shown for certain. Three
things on that screen could each stop a player, and all three are changed:

- **A press held a little long was a dig, not a choice.** Half a second
  starts the long-press dig preview, also while a tool is open. Now, with
  the camp, planting or building tool open, a held press is that tool's tap:
  the camp's spot follows the held finger, and nothing is dug.
- **The panel's line was cut off after one line**: "Any lit 3 × 3 that
  levels at depth 3+: its concrete foundation d…", and likewise the reason a
  spot is refused. The line now wraps over two, and the deep camp's words
  are shorter. A spot too shallow says how deep it goes and what is needed.
- **The hint under the map was the ordinary camp's** ("a flat, lit 3 × 3",
  "Tap Place camp"). A deep camp has its own: a lit square at depth 3 or
  more; "Tap Place deep".

Screen only: no rule changed.
