# Playtest: Expander, seed 23

- Interface: text (`npm run play -- --do`, choices in batches)
- Engine version / commit: 0.60.0 (branch claude/pricier-miners-1797015868)
- Outcome: partial. Played to the 60-shift limit, nothing lost. 2368 coins at the end of shift 60. The tier-3 silver contract was not filled.
- Shifts played: 60
- Deepest layer reached: depth 18, in one shaft at 20,1. Everywhere else stayed shallow (about 3 to 9).

Note on the log: early in shift 1 another playtester's script wrote 22 grass taps into `expander-23.json`; they were taken out again. From then on I played into a private log and copied it over at the end. The first 9 steps match what I played, and `--replay` reaches shift 61 with 2368 coins.

## What I was trying to do

Plan: put new camps down as fast as wood and grass allowed, light the whole 32 x 32 map, then build outbuildings (saw house, smelter, pen, prospector's hut, towers) and work camps (deep camps), and dig only for what those cost.

How it changed: the map was almost all lit by shift 2 and fully lit by shift 18. After that there was nothing left to push the light into, so "expanding" turned into upgrading camps and filling contracts. From shift 45 I left the persona to chase a tier-3 silver contract (steel drill, auger, a deep shaft), because there was nothing else for an Expander to do.

## Key moments

- **S1–S2, six camps in two shifts.** A camp costs 15 wood and 15 grass. One tap fells a tree for 2 wood, and grass is everywhere. By the end of shift 2 I had camps 1 to 6 and nearly the whole map lit. I expected expansion to be the hard, gated part. It was the easiest thing in the game.
- **S3–S4, clay is a puzzle.** The first clay showed at depth 1 (5–9,14–17), but every square was "Too steep". Stone at depth 0 next to the clay blocked it, and a level-1 camp cannot mine stone. It took about 60 taps over two shifts to get the 10 clay for the first upgrade. Camp 1 reached L2 at S3, camp 5 at S4. Camps 7, 8 and 9 were placed at S3–S4: 9 camps by shift 4.
- **S7–S16, out of wood.** I had felled every tree on the map by S7. They grow back 15 shifts later, and 9 camps cost about 3 wood a shift in upkeep (the upkeep line read "1 wood, 1 food, 1 wood x8" every fourth shift). Wood held the L3 upgrade back until the S15 market, where I bought 120 wood for 96 coins. This was the only stretch where something felt at risk, and only because of a choice I made (felling everything early).
- **S9, S12, S27… rain.** "It rained: 109 low square(s) filled" (S9), 87 (S12), and 56 to 90 most rainy nights after that. Wide, shallow digging (the Expander's style) keeps getting refilled. It cost taps but never stopped anything.
- **S15, first L3 camp.** Filled bricks (+70), bought 120 wood and 4 animals, and upgraded camp 1 to L3 and camps 4, 6, 8 to L2 in one shift.
- **S18, first deep camp (work camp).** Bought a camp kit (150), dug one square at 28,25 to depth 3 (25 taps), and placed deep camp 10. That lit the last fog. Deep camps 11 (2,29) and 12 (29,2) followed at S36: 12 camps in all.
- **S26, iron pickaxe; S48/S53, auger.** The pickaxe doubled yield (about 64 clay or 48 stone a shift). The auger (S48) is the change I noticed most: once I dug with its 2-level slope, almost no tap was wasted. Before that, 20 to 60 taps a shift went on "mined, nothing", just to open up the level rule. If I had known, I would have bought it far earlier.
- **S30, first miner.** 200 coins for 100 → 125 taps. See Miners below.
- **S50, the shaft stops at 18.** I worked out why: camp 7's ground at 25,5 sits at depth 0 and is never mined. Even with the auger, each square can be only 2 deeper than the one beside it, so 5 squares away the floor cannot go below 18. With 12 camps spread over the map, every square is within about 8 of some camp's ground. My expansion had put a ceiling on how deep I could dig. Going deeper meant demolishing camp 7, which an Expander would not do, so I stopped there. No silver ever showed, and the 625-coin silver contract (taken S45) is still open.
- **S54 night, the only real loss.** Two marauders came for camp 4, which is central. The thief reached it and stole 22 clay, 83 stone, 15 wood, 4 iron ingots and more, and tore down 2 upgrades: the tower and lantern I had built at S39/S47 (ring 24 → 18). I had no troops or defenses, so all I could do was type "round". I built palisades on camps 1, 3, 4 and 5 the next shift.

## How it ended

Not lost. I stopped at the 60-shift limit with 2368 coins, 12 camps (camps 1–5 and 7 at L4, camps 6, 8, 9 at L3, plus 3 deep camps), and 1 miner.

## Answers to the brief

1. **Decisions.** Shifts 1–4 had real choices: where to put a camp, wood or grass, which camp to upgrade. Most of the hard choices came on market days: whether to fill a contract now or wait for a trend, buy wood on an "in demand" day, spend on a camp kit, drill, miner or wood. Examples: S10 (wood in demand, so I didn't buy and stayed short), S27 (clay in demand, but I held only 100 of the 200 the road contract needed), S36 (856 coins: camp kits, steel drill or upgrades). Between markets the shifts were automatic: dig whatever the level rule allows, catch any animal, fell any regrown tree, end. S8–S14, and almost every shift from S40 to S60, played the same way.
2. **Challenge.** Not much was ever at risk. Upkeep was never unpaid. Dragons (S30, S31, S36, S51) ate wild animals and once set one fire, which I put out with a tap. Marauders at S32 and S41 spawned on the far edge from their target camp and ran out of the 12 rounds before they arrived ("turned away… Victory") without me doing anything. The one raid that cost something was S54, on a central camp. Gas pockets always "vented harmlessly" because I only ever dug with single taps. The game got easier as it went on: income grew much faster than costs.
3. **Miners.** I hired one, at S30, for 200 coins. It turned 100 taps into 125, and the miners' area dig saves at most 1 tap in 9. The next one cost 300 for +10 taps (135), so I never bought it. The pickaxe (60), the auger (120) and buying wood were all far better value. I don't think the miner was worth its price. Depth at S20: 5. At S40: 9 (pits at the north and west map edges). At S60: 18 (one shaft).
4. **Pacing.** Phase 2 at S3 (first L2). The phase display then jumped from "Phase 2" straight to "Phase 4 of 5: Tier-2 contracts" at S8, after the second tier-1 delivery, and I never saw a phase 3. First contracts taken at S5, first delivery S5 (firewood). First L3 camp at S15. First deep camp at S18. First tier-2 contracts offered at S24, first tier-2 delivered at S28. First ingot at S25 (night). Phase 5 at S30. Tier-3 contracts offered at S36. I never reached the ruins and never saw a hold or hoard square. The prospector's hut (S38) did not point at anything (see bugs). S8–S14 dragged: I waited on wood, and stone was scarce within reach.
5. **Money.** Coins at S20: 31. At S40: 238. At S60: 2368 (1968 at the start of S60). Spending: camp kits 3 × 150, drill 80, steel drill 250, auger 120, miner 200, about 400 on wood, and animals, apples and hay for L3 upgrades. Contracts brought in almost all the income: stone, clay, ingots and lumber. Up to about S40 there was always something worth buying. After S45, with every camp L3+ and the map lit, I had more coins than uses. The only thing left was tier-3 gear (steel drill) whose ore I could not reach.
6. **Anything that looked wrong.** See "Possible bugs".

## Confusing

- S5: "saw X,Y" said "Refused: growing" (on grass and on a stump) and "Refused: ground" (stone square). It took three tries to learn it needs bare, never-grown dirt.
- S24: "H" means both "saw house" and "hard rock" in the legend.
- S45: depths past 9 are shown as letters ("a" = 10, "b" = 11 …). The legend does not say so.
- S27: "take t2-stone" while I already held a t2-stone gave "The market does not trade that item that way."
- S33: delivered t2-town on a "clay plentiful" day, and it paid 285 instead of 380. That one was my mistake: the trend lasts the whole market day.
- S39: loading the smelter took coal I meant for blasting charges. Tin loaded with copper turned my copper into bronze.
- S39/S45: "blast X,Y: done." does not say what it dug. Blasts follow the level rule, so 5 charges on one spot mostly gave "Refused: nothing".
- S32: "area 10,10: done." did not say what it dug (2 squares).

## Tedious or automatic

- From S6, every shift between markets was the same loop: dig what the level rule lets you, catch animals, fell trees, make hay, end. Without the auger, working out which squares the level rule would let me mine took a lot of thinking for little return (S6–S13: often 40–60 of 100 taps gave "mined, nothing").
- Dragon and raid mornings: with no troops, I typed "round" 5 to 12 times and nothing else happened (S30, S31, S32, S36, S41, S51, S54).
- After the map was lit at S18, I had no more expansion choices to make. Another camp would only add upkeep.

## Interesting

- Market trends turned contract timing into a real decision: fill now with a +25% tip, or wait for "in demand".
- The S50 discovery that camp ground caps the depth of nearby pits. Spreading camps out has a real cost for anyone who wants to dig deep later. I found it out only by running into it.
- Choosing a deep-camp spot that lights fog (S18) or covers corners no L3 camp reached (S36).

## Possible bugs

- S30 (and every dragon morning): during a dragon attack, any tap or build answers "Marauders are on the map: … Nothing else can be done until they are gone." No marauders were there; it was a dragon.
- S32: the market's choice list (take/fill contract, close market) was shown while marauders were on the map, but each of those choices was refused with the "Marauders are on the map" message.
- S38: "prospector 16,19" ("build prospector 16,19: done.") cost 20 lumber, 30 stone and 5 copper ingots. The map then shows "Q0" there, which is not in the legend. "look 16,19" says "a sugar shack". "make syrup" says "Refused: noSugarShack". The view never said what the hut points at, though the rules say it should point at the nearest treasure and the old hold.
- S55: "load 1 copper" into a full smelter answered "That is full: a pen holds only so many animals, a barracks only so many troops."
- S10: "Iron ore (any camp mines it with a iron drill)": "a iron".
