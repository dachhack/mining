# 0111: Water left alone spreads

The owner, on the build of pull request 204: "Water should spread if you
don't pump it". Until now a flood stayed as it was made (design doc 4.5 said
"The water does not spread later"). Engine 0.42.0 (the same batch as the
fieldworks; nothing of it is merged yet). No change to the shape of the state.

- **The rule** (`water.ts`, `spreadWater`; `FRONTIER_WATER.spreadPerShift`,
  1): at each End shift, after the pumps have drained, every flooded square
  floods its face neighbours that are dug, as deep as it or deeper, and not
  a camp's ground: one ring a night. The night's report counts them
  (`waterSpread`), and the morning's line says "Water spread to n more
  squares: set a pump."
- **A flood with a pump on it does not spread.** A pump drains 12 squares a
  night, a whole first flood; one still standing in the morning is on a
  flood too big for a night, and that flood holds while it is pumped.
- **Water does not climb.** It spreads on the level and down, as the first
  flood does. So it matters where a pit's floor is wider than the 12
  squares a first flood takes, and wherever the player digs down beside
  standing water. If the owner wants it to rise up a pit's steps as well,
  that is one number more (question 221).
- **No draw from the generator:** the spread is the same every time.
- Marauders already treat water as in their way and bridge it (note 0110),
  so a spreading flood can be a moat the player did not mean to dig.
