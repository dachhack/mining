# 0100: Trees stand in forests; bare dirt is paths

Date: 2026-12-04

Owner, on build 293: "Let's edit the placement algorithm to make trees more clumped together like forests. Plain dirt should be like paths across the landscape."

- **Forests:** 7 a world, each grown a square at a time from a random square to 20 to 38 squares, then a tree on each square with chance 0.92; 6 trees stand alone. About as many trees as before (some 165 a world), but 4 in 5 now have three or more trees beside them (it was half).
- **Paths:** 3 walks of bare dirt from one edge to the opposite one, turning a square sideways 1 step in 4. A path cuts through a forest. Every other square of dirt is grass (chance 0.98, was 0.65).
- **Soil:** stone on top under a forest or a path becomes dirt. Without this, the stone scattered over a third of the surface left holes in every forest and gaps in every path. It costs a world about 85 of its 310 squares of surface stone; stone below is untouched.
- Grass still spreads onto open dirt at night (design doc 4.3), so paths green over in time unless that rule is changed: owner question 208.

All [Default], in `FRONTIER_SURFACE`. Engine 0.34.0. Only new worlds change: a saved run keeps its surface. Checked over 30 seeds by `tests/engine/frontierForests.test.ts`.
