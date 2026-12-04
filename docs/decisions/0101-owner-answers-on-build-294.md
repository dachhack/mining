# 0101: The open questions, answered on build 294

Date: 2026-12-04

The owner went through every open question in `docs/owner-questions.md` in one sitting. Three change the rules (engine 0.35.0; state version 32), one the camp's panel, and four needed nothing built.

- **No tip on a contract the market can fill (question 207):** "No tip on those." A contract whose every item the market sells (wood, hay, apples, animals, clay: ten contracts today) pays no tip when delivered early. Bought on a market day and handed over, the tip paid a little more than the goods cost. Late, it is cut as any contract is. `marketCanFill` in `contracts.ts`; `FRONTIER_CONTRACT_TIMING.tipWhenMarketFills`. The row says "no early tip".
- **Paths stay bare (question 208):** "Stay bare for good." The state now keeps which squares are path (`paths`, set when the world is made, never changed), and the night's grass does not spread onto them. A sapling or a crop may still be planted on a path, and a path square can be dug like any other. `FRONTIER_SURFACE.grassOnPaths`.
- **Fewer tier-1 contracts later (question 179):** "Fewer once tier 2 opens." Tiers no longer open the board (stages do, note 0080), so "tier 2 opens" is read as: the board has reached the first stage with a contract bigger than tier 1 (stage 4 today). From then a day's board offers at most `FRONTIER_BOARD.tier1Most` (1) tier-1 contract, and a stage's whole pool is drawn, not 4 of it, so the board still shows 3 to 7. Clay and stone come before the limit: if only a tier-1 contract could ask for one of them, it is offered all the same.
- **The camp's panel (question 180):** "One row of buttons." The panel is four rows whatever the camp has: its title; a row of buttons (Camp, Smelter, Pen, Defense, Lantern or Tower: only the ones this camp has or could build, a dashed edge on the ones not built); its ring and what it mines; and the open part's row, words or a cost on the left and its buttons on the right. It is exactly as tall as the tray (164 px), so the map no longer shrinks. Before, a level-3 camp with everything made the tray 400 px tall on a 360 x 740 phone. The open part is kept while the panel is drawn again and from camp to camp. The buttons carry words only: with pictures, the fifth did not fit a 360 px phone.
- **Nothing to build:** questions 177 (apples for level 3) and 178 (the deep camp's depth) had been answered on 2026-11-23 and were asked again by mistake; the owner's answers match what is built (the market sells apples from the start; a deep camp needs depth 3). Questions 7 and 44 were about the old game and are closed.

Golden runs: every hash changed (the state has a new field, and the three rules). The same seeds still cover everything the coverage test asks for.

Tests: `tests/engine/frontierOwnerAnswers.test.ts`, `tests/app/contractTiming.test.ts`, `tests/e2e/campPanel.spec.ts`.
