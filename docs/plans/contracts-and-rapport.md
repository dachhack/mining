# Mining game: contracts and buyer rapport

Dec 12, 2026 · Matt

## Goals and the problem

Once the player can mine anything they need, the mid and late game lose their decisions. Buyers with different tastes, limited contract slots and rapport that gates the endgame turn "what do I take on next" into the main choice.

- **Make contract choice the core mid-game decision.** Each accepted order means turning another down.
- **Give every part of the mine a second life.** Each depth band and each processing step is some buyer's favourite.
- **Earn the endgame item through relationships.** It comes from a chain of favours built up over the run's 100 shifts, not one long grind.
- **Stay cosy.** Progress is never lost. Mistakes slow you down; they never set you back.

## How this fits the game

(Rewritten on 2026-12-13 for the game as it is now, and again the same day for the owner's rule that **every game is contained in a run**: "Nothing should be tracked between runs. Let's alter the plan so that every game is contained in a run." Sources: design doc sections 0, 5.1, 6a, 8 and 9, and `docs/plans/progression-phases.md` section 5. The first draft described the old run, with keystone escapes, credits and 1-of-3 contracts. "Conflicts with the current design", at the end, lists what else in this doc still needs a decision.)

**The game today.** Cosy Miner is the turn-based roguelike on a 32×32×32 cube:

- **A run is 100 shifts**, the season before winter closes the pass. The crew is never lost. A run ends after its last shift, or sooner if the player closes the mine.
- **The score is the coins held at the end.** There is no escape. Keystones and heirlooms are the family's own goals, brought up for glory; they are never sold, and no contract asks for them.
- **Nothing is kept between runs, and nothing will be** (the owner, above). The best glory is the one thing the phone already remembers across runs. Design doc section 9's credits and unlocks are not built and are not planned.

**The contract board today** (design doc section 8):

- **On market days** (every 10, 5 or 3 shifts, by the best camp's level), the market's card shows 3 to 7 anonymous contracts.
- **Stages 1 to 5 decide which items can be asked for.** Each stage opens with a milestone and a count of contracts delivered.
- **Each contract has a tier (1, 2 or 3) that says how big it is:** about 40 to 120 coins, 150 to 450 (up to 1,400 for stone by the thousand), and 500 to 1,500.
- **Only contracts the world can still fill are offered.**
- **Taking** is done only at the market. As many can be held as the best camp's level (1 to 4).
- **Delivering** is free, on any shift.
- **Dropping** is free and gives nothing back.
- **Timing:** a contract is due 10, 20 or 30 shifts after it is taken, by tier. Delivered early it pays up to 25% more; late, it pays less, down to half. It is never lost.

**How buyers fit in:**

- **Named buyers on the existing board.** Each contract the board draws comes from a buyer. The board keeps its cadence, its size (3 to 7), its stages and its rule of offering only what can be filled. Buyers change who asks, not how the board is drawn.
- **The doc's "slots" are the existing contract limit.** The best camp's level already gives 1 to 4 places, rising as camps level up. No separate slot unlock is needed.
- **Two kinds of tier.** A contract's tier (1 to 3) stays its size. Rapport tiers (Stranger to Confidant) are per buyer. Stages decide which items any buyer can ask for. A buyer's rapport tier decides how big and how special that buyer's orders get.
- **Time is counted in shifts and market days, not runs.** Due windows are already in shifts. The doc's other "per run" numbers (gifts, saturation recovery, the exclusive-deal pause) become per market day or per shift. One run holds about 10 to 33 market days.
- **Pay is coins, and coins are the score.** Rapport rewards are options, such as recipes, market stock, bigger orders or a hint, never raw power, as section 9 requires.
- **Rapport belongs to the run.** Every run starts with every buyer a Stranger, and nothing about them is kept on the phone. The whole arc, from Stranger to the Patron's commission, has to fit in one 100-shift run. The same seed and inputs give the same run, as now.
- **Buyers map to today's bands and stages:**
  - the Builder: clay, stone, wood and coal (the upper band, stages 1 and 2);
  - the Smith: raw iron, copper and tin, and ingots and bronze (the middle band, stages 2 and 4);
  - the Jeweler: crystal, gems, platinum, silver and gold (the deep band, stage 5).

  The surface's goods (hay, apples, animals, crops, syrup, mushrooms, lumber) make up a third of today's contracts (17 of 51), and no buyer in this doc wants them. The Collector and the Alchemist want things the game doesn't have.

- **No contract ends the run.** The Patron's commission is a big contract like any other. Finishing it earns glory and its accomplishment; the run goes on to its last shift.
- **Why now.** Playtest round bal-r1 (`docs/playtests/bal-r1/evaluation.md`, on an unmerged branch) found that coins stop mattering from about shift 25 to 45, and that the late game has few decisions. Buyers with tastes, rivals and saturation give the late game a choice each market day.

## Core contract loop

The key decision each market day is which buyer to advance, not how much to mine.

1. **Read the board.** It shows 4 to 6 offers from buyers you have met. Each offer names the buyer, items, quantity, quality grade, reward and a soft due window.
2. **Fill your slots.** Accept up to your slot limit (2 at the start, up to 4 later). Declining is free, and declined offers can return.
3. **Plan the run.** Orders that share a depth band are efficient together. Scattered orders cost extra shifts.
4. **Mine and process.** Refine where the order asks for a higher grade.
5. **Deliver.** Earn coin and rapport with that buyer.
6. **Climb a tier.** Crossing a rapport threshold opens bigger orders, recipes or new areas, and the board refreshes.

Then back to step 1.

## Buyers and their tastes

Four buyers at launch, each pulling the player toward a different part of the mine; a fifth joins late. Every depth band and every processing step is at least one buyer's favourite. Names are placeholder roles.

| Buyer            | Wants                                        | Pulls the player toward            | Unlocks lean toward             |
| ---------------- | -------------------------------------------- | ---------------------------------- | ------------------------------- |
| Jeweler          | Crystals and gems, high grade, small amounts | Deep band, careful mining, cutting | Cutting and polishing tools     |
| Smith            | Iron and copper ingots in bulk               | Middle band, smelting              | Drills, supports, forge recipes |
| Collector        | Relics, fossils, odd finds, intact specimens | Caverns, scanning, exploration     | Scanners, hints to rare areas   |
| Builder          | Stone, timber and coal by the cartload       | Upper band, hauling                | Camp blueprints, haul carts     |
| Alchemist (late) | Unstable ore, gas samples, lava glass        | Hazards treated as resources       | Hazard tools and sealants       |

Each buyer also has:

- **A favourite item:** delivering it gives +50% rapport.
- **A dislike:** one item they pay less for, which gives the player a reason to remember who is who.
- **Gifts:** handing over a liked item outside a contract gives a little rapport, capped at once per buyer per market day.
- **A voice:** a few lines that change by tier, so rapport feels like a friendship and not a meter.

## Rapport tiers and unlocks

Rapport is tracked per buyer and climbs through five tiers; each tier opens new options rather than raw stats. Thresholds are starting points.

| Tier | Name      | Rapport needed | What opens                                                          |
| ---- | --------- | -------------- | ------------------------------------------------------------------- |
| 1    | Stranger  | 0              | Small orders for common items                                       |
| 2    | Regular   | 100            | Larger orders, one recipe, a gift preference revealed               |
| 3    | Trusted   | 300            | Orders for refined grades, a tool blueprint, a hint to a rare area  |
| 4    | Partner   | 700            | Rare special orders, a new area or biome, exclusive deals           |
| 5    | Confidant | 1,200          | Cosmetics, the buyer's story, cheaper endgame parts from this buyer |

**Earning rapport:** each order gives 10 to 40 by size, multiplied by its quality grade. Favourite items add 50%. A late delivery's rapport is cut by the same percent as its pay, down to half (question 245).

**Floors:** once reached, a tier is never lost. Rapport can dip inside a tier but never below that tier's threshold.

## Rival tension

Pairs of buyers want the same scarce thing, so helping one means slower progress with the other. Rivalry pauses progress; it never takes rapport away.

| Rival pair            | What they compete for                                           |
| --------------------- | --------------------------------------------------------------- |
| Jeweler and Collector | Large crystals: one wants them cut, the other wants them intact |
| Smith and Alchemist   | Unstable ore: one forges it, the other experiments with it      |

Two ways the tension shows up:

- **Shared scarce finds.** A rare vein or specimen is enough for one order, and both buyers have one open. The player chooses who gets it.
- **Exclusive deals.** From Partner tier, a buyer may offer a rich order on the condition that their rival's rare orders pause for 3 market days. The rival's common orders keep coming.

## Quality grades

Higher tiers ask for better grades, which gives mid-game processing a reason to exist. Grade comes from how carefully you mine, how you process and whether hazards damaged the haul.

| Grade    | How you get it                                          | Price | Rapport |
| -------- | ------------------------------------------------------- | ----- | ------- |
| Rough    | Mined normally                                          | ×1    | ×1      |
| Clean    | Smelted, washed or trimmed at a camp                    | ×1.5  | ×1.25   |
| Fine     | Careful mining (extra time or AP) plus processing       | ×2.5  | ×1.5    |
| Flawless | Fine, untouched by hazards, finished with a tier 3 tool | ×4    | ×2      |

A grade is shown on the item, and an order states the lowest grade it accepts. A higher grade than asked still counts, so careful players are never punished.

## Market saturation

Each buyer tracks how much of each item they have received lately; past a soft cap, price and rapport per unit drop, then recover on their own. This nudges players to spread across buyers instead of farming one.

```latex
\text{price} = \text{base} \times \max\left(\text{floor},\ 1 - k \cdot \frac{\text{recent} - \text{cap}}{\text{cap}}\right) \quad \text{when recent} > \text{cap}
```

Starting values: cap of 20 units per item per buyer, k of 0.5, floor of 0.4, and one third of the excess fading each market day. Rapport per unit halves past the cap.

The buyer says it in words before the player overdoes it, such as "I've plenty of copper for now, but I'd love some coal." That line doubles as a hint toward another order.

## Endgame commission chain

A Patron commissions the endgame item once the player is a Partner with any two buyers, and the item needs a Partner from each pair of suppliers.

(Diagram in the original doc: endgame commission chain, 2 parts, 4 possible suppliers.)

1. **Reach Partner with any two buyers.** The Patron arrives and offers the commission.
2. **Choose suppliers.** The Core comes from the Jeweler (a flawless cut crystal) or the Collector (an ancient geode). The Frame comes from the Smith (a forged frame) or the Builder (a carved stone frame).
3. **Fill their part orders.** Each supplier asks for raw materials at Fine or Flawless grade over a few market days.
4. **Finish it.** Mine one deep-band rare yourself, then bring both parts and the rare to the Patron.

Because each part has two possible suppliers, one neglected buyer can never block the endgame, and the rival pair makes the Core choice matter. The commission works as a final legendary contract: the deep rare is its keystone, and the run ends with the usual escape.

## Cosy failure rules

Mistakes slow the player down but never take progress away.

- **Missed due window:** the order stays open as late. Its pay and its rapport shrink together, down to half (question 245).
- **Abandoning an order:** free, as dropping a contract is today (question 245).
- **Declining an offer:** always free.
- **The run's end:** the run is the whole game. Contracts still held, and rapport, end with it; the next run starts fresh.
- **Rivals:** pause each other's rare orders; they never subtract rapport.
- **Saturation:** always recovers by itself within a few market days.
- **Buyers never leave.** No choice locks a buyer, or the endgame, out for the rest of the run.

## Tuning knobs and starting numbers

Every value below is a starting point for playtesting and belongs in data files, not code.

| Knob                     | Starting value                | What it shapes                        |
| ------------------------ | ----------------------------- | ------------------------------------- |
| Contract slots           | The best camp's level, 1 to 4 | How hard each accept or decline feels |
| Offers on the board      | 3 to 7, each market day       | How much choice there is              |
| Due window               | 10, 20 or 30 shifts by tier   | Planning pressure                     |
| Rapport per order        | 10 to 40 by size              | Overall pace                          |
| Tier thresholds          | 100, 300, 700, 1,200          | Length of the mid and late game       |
| Favourite item bonus     | +50% rapport                  | Reason to learn each buyer            |
| Gift rapport             | 5, once a buyer a market day  | Small catch-up lever                  |
| Late delivery rapport    | Cut like the pay, to half     | Softness of deadlines                 |
| Abandon cost             | None                          | Softness of quitting                  |
| Saturation cap, k, floor | 20 units, 0.5, 0.4            | How much farming one buyer pays       |
| Exclusive deal pause     | 3 market days                 | Strength of rivalry                   |
| Patron gate              | Partner with any 2 buyers     | When the endgame opens                |

**Pacing targets (within one run):** Regular with a first buyer by about shift 20, Trusted with one by about shift 45, Partner with two by about shift 70, leaving time to fill the Patron's commission before shift 100. The thresholds above were set for many runs and are too high for one: a careful simulated player delivered a median of 29 contracts a run in note 0062, which at 10 to 40 rapport each is roughly 600 to 700 rapport over all four buyers, not the 1,400 two Partners need. Set the thresholds and the per-contract rapport with the simulator before the tiers open anything (step 3).

## Open questions

1. How many contracts can one run carry before it feels crowded: 2, 3 or 4?
2. Can side orders be handed in at a camp mid-run, or only at the surface after the escape?
3. Should a missed contract carry over to the next run as late, or go back to the board?
4. Should rivalry ever subtract rapport, or only pause progress as proposed?
5. Four buyers at launch, or five?
6. What is the endgame item, and does finishing it end the game or open a postgame?
7. Can one delivery count toward two orders from different buyers?
8. Should rapport show as numbers, or only as hearts and dialogue?

## Conflicts with the current design

Found while reconciling this doc on 2026-12-13. Each needs a decision before the part it touches is built. The recommended answers are in the PR conversation.

1. **Pacing in runs.** Settled by the owner: every game is contained in a run, so the targets are now within one run (Tuning knobs). The thresholds still need setting with the simulator.
2. **"The run-start pick."** There is no pick at the start of a run. The board appears on market days (Core contract loop, step 1; "refreshed each run").
3. **Slots "2 at the start, up to 4 later, through unlocks".** The limit is the best camp's level: 1 at the start, up to 4.
4. **Settled (question 245): late rapport is cut like the pay.** Was: **Due window "3 runs" and late rapport.** Due windows are 10, 20 or 30 shifts by tier, and a late contract already pays less coin (down to half). The doc's "late pays full coin and half rapport" contradicts the coin rule. Decide whether rapport is cut too, and by the same curve or by half.
5. **Settled (question 245): dropping stays free.** Was: **Abandoning costs rapport.** Today dropping is free and gives nothing back. The playtests also found the code refuses Drop while the market is open, though the app offers it (bal-r1).
6. **Quality grades have no source.** There is no AP or "extra time"; every tap costs 1. Hazards don't damage items. Smelting turns ore into another item (an ingot), not a better grade. Items in the store are plain counts with no grade. "Finished with a tier 3 tool" has no meaning: the tools are the pickaxe, the drills, the auger and the lantern. Grades would be a new mechanic: a way to make them, a store that keeps them apart, and market prices for each.
7. **The Collector wants relics.** The family's heirlooms and keystones are never sold or asked for by a contract (owner, after the 0.28.0 build; design doc sections 0 and 8). Fossils, odd finds and caverns don't exist. The Collector needs a new want, or waits until such finds exist.
8. **The Alchemist wants unstable ore, gas samples and lava glass.** Unstable ore and lava are dropped (design doc section 10). Gas is a hazard, but nothing can be collected from it.
9. **No buyer for the surface's goods.** A third of today's contracts (17 of 51) ask for hay, apples, animals, crops, syrup, mushrooms or lumber. A fifth buyer (a Cook or Innkeeper, a placeholder) would cover them.
10. **"Unlocks lean toward…" names tools the game doesn't have:** cutting and polishing tools, supports (retired for good, question 153), scanners, haul carts, sealants. Each unlock must be chosen from what exists or is planned.
11. **Tier 5's "cheaper endgame parts"** and Partner's "exclusive deals" read as raw power, which section 9 rules out. They may be fine as options, but that needs saying.
12. **The commission's keystone and escape.** "Mine one deep-band rare yourself … the deep rare is its keystone, and the run ends with the usual escape": there is no escape, and keystones can't be asked for. Use another deep rare (such as a gem or a platinum bar) or one placed for the commission, and leave the run's end alone.
13. **Settled: replaced by "The run's end" in the cosy rules.** Was: **"A run that ends in death or salvage" and "what was carried on that run".** The crew is never lost, and everything goes straight into the store. That rule can go; the cosy rules already hold.
14. **Saturation counts "per run"** and recovers "each run". Count it over market days. It must also work with the price trends (market days only, design doc section 6a) and the rule that the market is no money pump.
15. **Price in the grades table.** Contracts pay fixed coins, and the market buys at fixed lot prices. Decide whether a grade multiplies the contract's pay, the market's price, or both. A ×4 grade could make the market a money pump, which section 8 forbids.
16. **"Mining Game" in the title.** The game is called Cosy Miner (note 0097).
