# 0136: Rapport with the buyers, within the run (contracts plan, step 2)

**Asked:** step 2 of `docs/plans/contracts-and-rapport.md` (question 245; the owner, after step 1: "Let's do it"). The first version also kept each buyer's tier between runs, as recommended. The owner, on seeing it: "Nothing should be tracked between runs. Let's alter the plan so that every game is contained in a run." That part was taken out before it was merged.

**Done (engine 0.60.0; state version 47):**

- **Earning.** The state holds `rapport`, a count for each buyer (`src/engine/frontier/rapport.ts`). Delivering a contract, held or filled from the board, adds `contractRapport` to its buyer's: `FRONTIER_RAPPORT.perContract` by tier (10, 25, 40), 50% more if it asks for the buyer's favourite, and cut by the same percent as the pay when late (the recommended answer to the plan's open question 3). An early tip adds nothing. Dropping costs nothing (`dropCost: 0`).
- **Tiers.** `rapportTier` gives 0 (Stranger) to 4 (Confidant) at 0, 100, 300, 700 and 1,200; `rapportFloor` is the tier's threshold, below which rapport never falls within the run.
- **Contained in the run.** Every new run starts with no rapport (`createFrontier(seed)` takes nothing else). Nothing about buyers is kept on the phone between runs. The best glory is still kept across runs, as before (design doc section 0a); that was not part of this change.
- **Saves.** A save from state version 46 (the build before) loads with no rapport, so a run in progress carries on through this update.
- **The rule checker** (`tools/frontierInvariants.ts`) checks after every step that only a delivery changes rapport, only its buyer's, by exactly `contractRapport`.

**Golden runs:** every frontier hash changed, because the state (and so the hash) has the new `rapport` field and the engine version is new. No run's steps changed.

**Not yet:** nothing on screen shows the buyers or rapport (step 3), and no reward comes with a tier yet. The tier thresholds and the Patron's gate need setting for one 100-shift run (the plan's pacing section).
