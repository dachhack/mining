# 0084: The run is saved during a shift

The owner, after the 0.31.0 build, with a night's message saying marauders
of strength 3 met "defense 2" at camp 3: "The defense math isn't correct.
This camp was a fortress." Asked whether it was another camp: "The camp was a
fortress, not a stone wall."

The raid's sums are right, and nothing in the engine lowers a camp's
defenses (the simulator checks that after every step). What could turn a
fortress back into a stone wall was the save: the run was saved only at the
start of a shift (question 152). Whatever was done in a shift was lost if the
app closed before End shift: killed in the background, or updated to a new
build. It opened again at the start of that shift and said nothing. Two
levels of defenses built that shift, and what they cost, would be undone; the
next raid then met the stone wall.

This cannot be proved from the picture, but it is reproduced in a test
(build a level, reopen: the level was gone), and it loses a player's work
whatever was built.

**Changed:** the run is also saved 1.5 seconds after the last action, and at
once when the app is hidden or left (`visibilitychange`, `pagehide`). It is
not written on every tap: writing the whole world takes time a tap should
not pay (notes 0078, 0079). Undo does not reach back past a reopening.

**Also:** the night's raid line names the levels: "strength 3 against
defense 2 (stone wall)", "A camp with defense 3 (gatehouse) would have
turned them away."

Screen only: no rule changed, no engine version change.
