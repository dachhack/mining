# Mining game: contracts and buyer rapport

Dec 12, 2026 · Matt

## Goals and the problem

Once the player can mine anything they need, the mid and late game lose their decisions. Buyers with different tastes, limited contract slots and rapport that gates the endgame turn "what do I take on next" into the main choice.

- **Make contract choice the core mid-game decision.** Each accepted order means turning another down.
- **Give every part of the mine a second life.** Each depth band and each processing step is some buyer's favourite.
- **Earn the endgame item through relationships.** It comes from a chain of favours built over many runs, not one long grind.
- **Stay cosy.** Progress is never lost. Mistakes slow you down; they never set you back.

## How this fits the game

The contract system plugs into the existing Mining Game, the turn-based roguelike on a 32×32×32 cube. Today each run takes 1 of 3 anonymous contracts, ends with a deep keystone and an escape, and pays credits for unlocks between runs.

- **Named buyers on the board:** the run-start pick shows offers from buyers instead of anonymous contracts, and a run can carry 2 to 4 of them instead of 1.
- **One main contract still ends the run:** the contract with the keystone triggers the escape; the others are side orders filled on the way.
- **Rapport persists between runs:** it sits beside credits and unlocks as meta-progression.
- **Buyers map to depth bands:** the Builder to the upper band, the Smith to the middle, the Jeweler and Collector to the deep band and its caverns.

Rewards follow the existing rule that unlocks add options, never raw power.

## Core contract loop

The key decision each run is which buyer to advance, not how much to mine.

1. **Read the board.** It shows 4 to 6 offers from buyers you have met. Each offer names the buyer, items, quantity, quality grade, reward and a soft due window.
2. **Fill your slots.** Accept up to your slot limit (2 at the start, up to 4 later). Declining is free, and declined offers can return.
3. **Plan the run.** Orders that share a depth band are efficient together. Scattered orders cost extra runs.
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
- **Gifts:** handing over a liked item outside a contract gives a little rapport, capped at once per buyer per run.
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

**Earning rapport:** each order gives 10 to 40 by size, multiplied by its quality grade. Favourite items add 50%. Late deliveries give half.

**Floors:** once reached, a tier is never lost. Rapport can dip inside a tier but never below that tier's threshold.

## Rival tension

Pairs of buyers want the same scarce thing, so helping one means slower progress with the other. Rivalry pauses progress; it never takes rapport away.

| Rival pair            | What they compete for                                           |
| --------------------- | --------------------------------------------------------------- |
| Jeweler and Collector | Large crystals: one wants them cut, the other wants them intact |
| Smith and Alchemist   | Unstable ore: one forges it, the other experiments with it      |

Two ways the tension shows up:

- **Shared scarce finds.** A rare vein or specimen is enough for one order, and both buyers have one open. The player chooses who gets it.
- **Exclusive deals.** From Partner tier, a buyer may offer a rich order on the condition that their rival's rare orders pause for 3 runs. The rival's common orders keep coming.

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

Starting values: cap of 20 units per item per buyer, k of 0.5, floor of 0.4, and one third of the excess fading each run. Rapport per unit halves past the cap.

The buyer says it in words before the player overdoes it, such as "I've plenty of copper for now, but I'd love some coal." That line doubles as a hint toward another order.

## Endgame commission chain

A Patron commissions the endgame item once the player is a Partner with any two buyers, and the item needs a Partner from each pair of suppliers.

(Diagram in the original doc: endgame commission chain, 2 parts, 4 possible suppliers.)

1. **Reach Partner with any two buyers.** The Patron arrives and offers the commission.
2. **Choose suppliers.** The Core comes from the Jeweler (a flawless cut crystal) or the Collector (an ancient geode). The Frame comes from the Smith (a forged frame) or the Builder (a carved stone frame).
3. **Fill their part orders.** Each supplier asks for raw materials at Fine or Flawless grade over a few runs.
4. **Finish it.** Mine one deep-band rare yourself, then bring both parts and the rare to the Patron.

Because each part has two possible suppliers, one neglected buyer can never block the endgame, and the rival pair makes the Core choice matter. The commission works as a final legendary contract: the deep rare is its keystone, and the run ends with the usual escape.

## Cosy failure rules

Mistakes slow the player down but never take progress away.

- **Missed due window:** the order stays open as late. Delivering it pays full coin and half rapport.
- **Abandoning an order:** costs 5% of the rapport needed for the next tier, never below the current tier's floor.
- **Declining an offer:** always free.
- **A run that ends in death or salvage:** accepted contracts stay accepted and rapport is unchanged. Only what was carried on that run is lost, as the existing outcome rules say. A partial delivery earns rapport for the items that made it out.
- **Rivals:** pause each other's rare orders; they never subtract rapport.
- **Saturation:** always recovers by itself within a few runs.
- **Buyers never leave.** No choice locks a buyer, or the endgame, out for good.

## Tuning knobs and starting numbers

Every value below is a starting point for playtesting and belongs in data files, not code.

| Knob                     | Starting value                 | What it shapes                        |
| ------------------------ | ------------------------------ | ------------------------------------- |
| Contract slots           | 2, rising to 4 through unlocks | How hard each accept or decline feels |
| Offers on the board      | 4 to 6, refreshed each run     | How much choice there is              |
| Due window               | 3 runs                         | Planning pressure                     |
| Rapport per order        | 10 to 40 by size               | Overall pace                          |
| Tier thresholds          | 100, 300, 700, 1,200           | Length of the mid and late game       |
| Favourite item bonus     | +50% rapport                   | Reason to learn each buyer            |
| Gift rapport             | 5, once per buyer per run      | Small catch-up lever                  |
| Late delivery rapport    | ×0.5                           | Softness of deadlines                 |
| Abandon cost             | 5% of next tier, floored       | Softness of quitting                  |
| Saturation cap, k, floor | 20 units, 0.5, 0.4             | How much farming one buyer pays       |
| Exclusive deal pause     | 3 runs                         | Strength of rivalry                   |
| Patron gate              | Partner with any 2 buyers      | When the endgame opens                |

**Pacing targets:** Regular with a first buyer by run 2 to 4, Trusted by run 8 to 12, Partner with two buyers by run 25 to 35. At the current run length of 20 to 40 minutes, that puts the endgame between about 8 and 23 hours, near 15 in the middle.

## Open questions

1. How many contracts can one run carry before it feels crowded: 2, 3 or 4?
2. Can side orders be handed in at a camp mid-run, or only at the surface after the escape?
3. Should a missed contract carry over to the next run as late, or go back to the board?
4. Should rivalry ever subtract rapport, or only pause progress as proposed?
5. Four buyers at launch, or five?
6. What is the endgame item, and does finishing it end the game or open a postgame?
7. Can one delivery count toward two orders from different buyers?
8. Should rapport show as numbers, or only as hearts and dialogue?
