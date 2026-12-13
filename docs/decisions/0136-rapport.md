# 0136: Rapport with the buyers, kept between runs (contracts plan, step 2)

**Asked:** step 2 of `docs/plans/contracts-and-rapport.md` (question 245; the owner, after step 1: "Let's do it").

**Done (engine 0.60.0; state version 47):**

- **Earning.** The state holds `rapport`, a count for each buyer (`src/engine/frontier/rapport.ts`). Delivering a contract, held or filled from the board, adds `contractRapport` to its buyer's: `FRONTIER_RAPPORT.perContract` by tier (10, 25, 40), 50% more if it asks for the buyer's favourite, and cut by the same percent as the pay when late (the recommended answer to the plan's open question 3). An early tip adds nothing. Dropping costs nothing (`dropCost: 0`).
- **Tiers.** `rapportTier` gives 0 (Stranger) to 4 (Confidant) at 0, 100, 300, 700 and 1,200; `rapportFloor` is the tier's threshold.
- **Kept between runs.** `keptRapport` is what a run hands on: each buyer's tier floor, never less than earlier runs handed on. The app keeps it in `localStorage` under `mining-game.family`, updated whenever the run is saved, and `createFrontier(seed, rapport)` starts a new run from it (the game only; the Lab 2 sandbox starts with none). Rapport inside a tier is not kept: a run that ends at 250 with the Builder hands on 100.
- **Determinism.** A run's starting rapport is part of its starting state. Play logs (`tools/play`) and golden runs may name it (`rapport`); missing means none, so every existing log replays as before. The hash includes it.
- **Saves.** A save from state version 46 (the build before) loads with no rapport, so a run in progress carries on through this update.
- **The rule checker** (`tools/frontierInvariants.ts`) checks after every step that only a delivery changes rapport, only its buyer's, by exactly `contractRapport`.

**Golden runs:** every frontier hash changed, because the state (and so the hash) has the new `rapport` field and the engine version is new. No run's steps changed, and none starts with rapport.

**Not yet:** nothing on screen shows the buyers or rapport (step 3), and no reward comes with a tier yet. The text play tool has no option to start with rapport; a play log's `rapport` field can be written by hand.
