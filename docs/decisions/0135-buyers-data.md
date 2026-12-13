# 0135: The buyers' data and headshots (contracts plan, step 1)

**Asked:** the plan `docs/plans/contracts-and-rapport.md` (PR #235) was reconciled with the current game, with twelve recommended answers and a five-step build (question 245). The owner: "Let's make headshot images from Gemini for each buyer. Let's do it."

**Done (step 1, data only; no rule changes, no engine version bump, no golden run changed):**

- `src/data/buyers.ts`: four buyers at launch (the Builder, the Smith, the Jeweler and the Cook; the Cook stands in for the plan's Collector, whose relics can't be asked for), each with a line on what they buy, a favourite, a dislike, a headshot and one line for each rapport tier. `FRONTIER_RAPPORT` holds the plan's tuning knobs, every one [Default], with the per-run ones counted in market days.
- Every contract in `FRONTIER_CONTRACTS` names its buyer:
  - the Builder: clay, stone, wood and lumber (13 contracts);
  - the Smith: coal, raw ore and ingots (13). Coal goes to the Smith, not the Builder as the plan's table had it, since the contracts ask for it "for the forge" and "for a winter";
  - the Cook: hay, apples, animals, crops, cider, syrup and mushrooms (14);
  - the Jeweler: every tier-3 contract but stone by the thousand, which is the Builder's (11).
    Stage 1 offers only the Builder's and the Cook's, so a run meets them first; the Jeweler appears at stage 5.
- Headshots drawn with Gemini in the style of the marauder and prospector icons: `public/art/portraits/*.webp` (256 px), the 1024 px originals in `art-source/buyers/`.

**Not yet:** nothing reads the buyers. Step 2 tracks rapport and keeps it between runs; step 3 shows the buyers on the board. The endgame item is question 246.
