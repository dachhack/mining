# 0140: Buyers on the board, and rapport tiers for one run

Plan `docs/plans/contracts-and-rapport.md`, step 3. The owner said yes to
"buyers, rapport and the cheap buttons on the market card".

## What was decided

- **Every contract row shows its buyer.** On the market's board, among your
  contracts (market and goals card) and in the Urgent section: the buyer's
  face, name and hearts (one for each tier past Stranger) and the rapport
  delivering it now would earn.
- **A price chip sells it cheap** (question 247). It shows on any row that can
  be delivered or filled now. Tap it to go round full price, 25% off
  (+50% rapport) and 50% off (double). The row's pay and rapport follow it,
  and Deliver or Fill uses it. The choice is forgotten when the app closes.
- **The goals card lists the buyers you have met** (rapport above 0): face,
  name, tier and hearts, how far to the next tier, their line for the tier
  and their favourite.
- **The text play tool** names each contract's buyer and the rapport it would
  earn, and lists the buyers met.
- **Tiers are set for one 100-shift run:** Regular 30, Trusted 80,
  Partner 150, Confidant 250 [Default]. The old numbers (100 to 1,200) were
  written for many runs. Over 100 shifts on seeds 1 to 6, the careful
  simulated player, which spreads its deliveries over every buyer and never
  sells cheap, had 30 to 50 rapport with its best buyer by shift 20, 40 to
  110 by shift 45, 100 to 160 by shift 70 and 125 to 250 by shift 100; its
  second buyer ended at 98 to 184. A player who favours one buyer and sells
  cheap goes about twice as fast, which should meet the plan's targets
  (Regular by about shift 20, Trusted by 45, Partner with two by 70).
- **Tiers open nothing yet.** What each tier opens (bigger orders, a recipe,
  market stock) is the next step, with its own decision.

## Engine and golden runs

No rule or state shape changed: the thresholds decide only the tier's name
and hearts, and a tier's floor, which rapport never reaches since rapport
only rises. No golden run changed. The engine version stays 0.60.0.
