# Playtest: Greedy, seed 23

- Interface: text (`npm run play -- --log ... --do "..."`)
- Engine version / commit: 0.60.0, branch `claude/pricier-miners-1797015868` at bc5dda8. The log replays to hash 45b4999c2030ad04 (9,368 steps).
- Outcome: partial. The run did not end; I stopped at the 60-shift limit with 13,529 coins and nothing at risk.
- Shifts played: 60 (the log stops at the start of shift 61)
- Deepest layer reached: 28 (6,20 and 8,21, from shift 52 on)

A note on method: the level rule means each dig has to be planned square by square. So from shift 2 on I used small scripts in my scratch folder. They read the printed map (only what the view shows: symbol and depth per square), choose legal taps (shallowest first, deepest first, or toward a target symbol), and send them as one `--do` batch. All choices still went through the play interface. The scripts are a measure of how mechanical the digging was. See "Tedious or automatic".

## What I was trying to do

The plan was the Greedy one: upgrade camp 1 as fast as possible, hire every miner the moment I could pay for one, and dig one big pit as deep as it would go. I ignored defences and upkeep.

How the plan changed:

- **Shift 13.** The camp ground is a permanent pillar at depth 0, so a square at Manhattan distance k from it can be at most k deep. Iron at depth 8, eight squares from the camp, could not be reached. I moved the pit south-west, away from the camp.
- **Shift 18.** The edge of the lit ring was the next limit. With ring 15 the pit stalled at about depth 9.
- **Shifts 22 to 27.** I added a copper lantern (ring 18), then the level-4 upgrade (ring 21). The auger (bought at shift 27) let each step drop 2 levels. Together they took the pit from 9 to 24 by shift 40.
- **Shift 38.** The map's own edge does not count for the level rule, so I pushed the pit against the west edge.
- **Shift 45.** After a raid tore camp 1 down from level 4 to level 2 (shift 43), even this Greedy player built a palisade and a stone wall.

## Key moments

1. **Shifts 1 to 3: level 3 by the end of shift 3.** Shift 1 gave 10 trees (20 wood) and 4 animals caught next to the camp. Clay sat under surface stone, which level 1 cannot mine, so roughly a third of my taps were "Too steep" or "Too hard". Level 2 came at shift 2 (tap 3). Level 3 came at the end of shift 3 with 5 taps left: 30 grass made into 10 hay (1 tap each), 15 apples from 5 apple trees, and surface stone everywhere. Nothing was hard. It was a shopping list.
2. **Shift 6: first market and first contracts.** I filled the kiln contract (20 clay, 20 coins) and took stone (100 for 50) and hay (20 for 20). I delivered both the same shift: 90 coins. The phase line jumped to phase 4 without my buying the drill that phase 3 names.
3. **Shift 9 night: the first rain filled 64 low squares in my pit.** This was the first setback I felt. Rain came about every 4 to 6 shifts after that (shifts 13, 19, 27, 33, 43, 47, 57, 58), filling 27 to 42 squares each time. It slows the pit but also refills it with clay, which the clay contracts want.
4. **Shift 12: first miner (200 coins).** The money came from the 80-clay bricks contract (70). Miners followed at shift 18 (300), 24 (400), 30 (500), 33 (600) and 36 (700, the full crew). Each one was bought on the market day I could first afford it.
5. **Shift 20: iron pickaxe made from my first 3 ingots.** Yield per tap doubled. This and the auger (shift 27) made far more difference than any single miner. A shift's dig went from about 60 resources to about 180.
6. **Shift 27: auger, camp kit, deep camp.** I placed the deep camp at 25,5, away from the pit. It was only there to open stage 5 and to hold a second smelter. Then, using a "go for ore first" dig, 49 taps brought up 82 raw ore. I first saw silver at depth 12 that shift.
7. **Shift 33: a dragon burned camp 1.** It ate two wild animals, then landed on the camp. The lantern was lost (ring 21 to 18) and a fire was left on the camp's middle square (`*0` at 17,14). Only the map showed the fire. The summary lines did not mention it. I tapped it out. A dragon at shift 34 did the same to the deep camp and destroyed its smelter.
8. **Shift 43 night: the raid that hurt.** A raider and a brute reached camp 1 in round 12. They stole 10% of every stack: 456 stone, 2 raw platinum, 2 silver ingots, 2 crystal, 11 rations and more. They tore down 4 upgrades: lantern, smelter and two levels, so level 4 became level 2 and ring 21 became 12. Half my pit went out of range (`--`). One more marauder hit the undefended deep camp the next night (shift 44) and stole 10% again. The three earlier raids (shifts 26, 27 and 28 nights) never reached a camp before the 12-round limit, so I had decided raids were harmless.
9. **Shifts 44 to 46: rebuilding cost 3 shifts and about 200 coins.** I felled 30 trees and bought 2 animals, 20 hay, 100 wood and a lantern. Level 3 came back at shift 45 and level 4 at shift 46. Then I delivered platinum (15 raw, 1,125) at shift 46 and silver (20 ingots, 813) at shift 47. Coins went from 2,414 to 4,176.
10. **Shift 50 onward: money no longer meant anything.** The collector's order (1,500 plus tip) and cathedral stone (3,000 stone, 1,750 plus tip) together took me to 8,601 coins. By shift 60 I had 13,529, with nothing left to buy.

## How it ended

The run was not lost. I stopped at the shift limit with 13,529 coins, 6 miners, camp 1 at level 4, the deep camp, and one open contract (20 raw gold ore). I never saw any gold. The old hold's ruins never appeared: no `M` square showed up. After I built a prospector's hut at shift 42, the text view showed no pointer to a treasure or to the hold (see Possible bugs).

The only real damage in 60 shifts was the shift-43 raid, and I can trace it to a decision of mine. I had no defences because three earlier raids had timed out at round 12 without reaching a camp. The warning was "2 marauder(s) are on the map, making for camp 1". It looked exactly like the three harmless raids before it.

## Answers to the brief

1. **Decisions.**
   - Shifts 1 to 5: one obvious move each shift (gather what the next upgrade lists).
   - The hard choices came on market days:
     - Shift 15: road or quarry, with the slots full.
     - Shift 27: auger plus camp kit, or save for miner 4.
     - Shift 30: steel drill plus miner 4.
     - Shift 33: buy 307 clay at 1 coin each to fill the 400-clay town contract for 380.
     - Shift 39: sell raw iron, tin and copper for about 635 coins.
   - Inside a shift the only real choice was where to point the dig: clay for clay contracts (shifts 16 and 17), coal for smelting (shift 33), rare ore (shifts 36 to 47). The rest was automatic.
   - From shift 48 nothing was hard. Every contract I could fill I filled, and coins piled up.
2. **Challenge.**
   - Real risk came only from raids (shift 43, shift 44) and dragon fires (shifts 33, 35). Rain was a nuisance.
   - Upkeep never bit. Grass ran out around shift 44, and the crew then ate my upgrade hay first (shift 44: 4 hay gone). I bought rations at 1 coin each and they were never touched, because rations come late in the food order. Wood dipped to 3 at shift 43 after making lumber, and 16 tree taps fixed it.
   - I never opened water or gas: careful single taps only, and miners' area digs did not fit the cone-shaped pit, so I stopped using them.
   - No cave troll came, even though squares were dug 12 or more deep from about shift 30.
   - The game got easier after shift 20 (pickaxe) and much easier after shift 27 (auger). The one raid was the exception.
3. **Miners.**
   - All 6 were hired, at shifts 12, 18, 24, 30, 33 and 36, for 2,700 coins in all. By the end each cost about as much as one tier-2 contract paid.
   - Each gave only +10 to +25 taps a shift, and the area dig saves about 1 tap in 9 (it digs only squares the level rule allows, which on a terraced pit is few). Compare the 60-coin iron pickaxe, which doubled every tap.
   - Were they worth it? The first two yes. The last three bought taps I barely needed: by shift 50 I was ending shifts with my dig plans simply running out of legal squares.
   - Depth: 9 at shift 20, 24 at shift 40, 28 at shift 60.
4. **Pacing.**
   | Milestone | Shift |
   |---|---|
   | Phase 2 (camp level 2) | 2 |
   | Phase 3 (level 3) | 3 |
   | Phase 4 | 6 |
   | Phase 5 | 18 |
   | First contract | 6 |
   | Smelter | 8 |
   | First ingot (smelted on the night of 19) | 20 |
   | Level 4 | 26 (lost at 43, back at 46) |
   | Deep camp | 27 |
   | First tier-3 contract delivered | 39 |
   | Ruins | never |

   The first 20 shifts moved fast. The stretch that dragged was shifts 48 to 60: the same dig, end shift and market every shift, with money that no longer mattered and depth stuck at 28.
5. **Money.**
   - Coins: 5 at shift 20, 1,798 at shift 40, 13,529 at the end of shift 60.
   - Spent on:
     - Miners: 2,700.
     - Tools: drill 80, auger 120, steel drill 250.
     - Camp kit 150.
     - Lanterns: 40 twice.
     - Clay to fill contracts: about 660.
     - Animals, hay, wood and rations: about 200.
   - Before shift 36 there was always something worth buying. After shift 36 there was nothing: all miners hired and tools held. "smelterKit2" was listed but could not be bought.
6. **Anything that looked wrong:** see Possible bugs.

## Confusing

- **Shift 13: the camp's ground limits the pit.** The squares next to the camp can only go 1 deep, the next ring 2, and so on, so ore near the camp can never be reached. The rule text says "a camp's ground is never mined", but I only understood the effect after hitting it.
- **Shift 15: I could not drop a contract while the market was open.** The market text itself says `"drop t1-iron" gives it up`. When I tried, I got "The market is open: trade, then leave". Once I left, the board was gone, so I could not free a slot to take the 1,000-stone quarry. The same thing happened at shifts 21 and 39.
- **Shift 21: during a dragon attack on a market day, the choices list offered `1) closeMarket`.** "leave", "1" and every trade were refused with "Marauders are on the map ..." (it was a dragon), and "round" was not in the choices list at all.
- **Shifts 24 and 31: the smelter makes iron first and holds 20 ore.** Copper loaded behind iron waited a night. At shift 31 "load 1 tin" filled smelter 1 with 20 tin. Tin only smelts beside copper, there is no "unload", and no way to load fewer than the store holds. Smelter 1 sat useless until the shift-43 raid destroyed it. At shift 36 "load 2 copper" filled smelter 2 the same way, so the bronze contract (shift 30) was impossible and I dropped it.
- **The map legend does not list tin (`t`), silver (`s`, which is also the legend's sapling), platinum (`U`), the prospector's hut (`Q`), or gems.** I had to `look` each one.
- **The header row shifts as the ring grows** (it started at column 8, then 5, 2, 0), so the coordinates I had worked out went stale.
- **Shifts 26 to 28: "were turned away from camp N" was printed when the marauders simply ran out of rounds** without reaching a camp that had no defences. That taught me raids were harmless, which was wrong at shift 43.

## Tedious or automatic

- **Digging under the level rule.** Every pit is a cone, and a target needs a terraced cone dug round it. By hand this meant dozens of "Too steep" refusals per shift in shifts 1 to 4, which is why I scripted tap selection from the map. With the auger and 200 taps a shift it was entirely mechanical: 4 batches of about 50 taps, then end.
- **Area digs** (`area X,Y X2,Y2`) were no help on a terraced pit. At shift 12 a 7 × 7 dug 4 squares for 4 taps. They only pay off on flat ground.
- **Raids and dragons: typing "round" up to 12 times with nothing to decide** (no troops) at shifts 21, 22, 27, 28, 33, 35, 37, 44, 45, 55 and 59. Market days were blocked meanwhile.
- **Shifts 48 to 60:** fill whatever contract the store already covers, sell surplus, dig, end.

## Interesting

- **Shift 15 to 18: the road (200 clay) against the quarry (1,000 stone).** I had to plan which layer of the pit to dig (clay sits near the top and on the rim) to land the road by the next market. I made it with 2 clay bought.
- **Shift 27: auger plus camp kit (270) or saving for miner 4 (500).** I took the tools and they paid back within 3 shifts. That was a real trade-off between kinds of progress.
- **Shift 33: buying 307 clay at 1 coin to fill the 400-clay town contract.** It was a small, legal profit, and it felt clever.
- **The deep camp's second smelter and the iron-first queue.** Planning which smelter got which ore so the silver contract could be filled was the closest the game came to a puzzle (shifts 33 to 47).
- **Shift 43 and after.** The raid was the most memorable moment of the run. It cost me something real, and I could see exactly why.

## Possible bugs

- **Shift 42: after `prospector 30,22` (it succeeded, and 20 lumber, 30 stone and 5 copper ingots were taken), the map shows `Q0` at 30,22, but `look 30,22` says "a sugar shack".** The view never shows the pointer that the help promises ("the view then says what it points at ... the old hold"). I checked every line of the view on shifts 42 and 43.
- **Shifts 39, 42 and 45: the market's Buy list shows "1 smelterKit2 for 150"** (and smelterKit3 for 400), but `buy smelterKit2 1` answers `"buy smelterKit2 1" is not a choice`.
- **Shifts 31 and 36: loading into a full smelter answers "That is full: a pen holds only so many animals, a barracks only so many troops."** That is the wrong message for a smelter.
- **Shift 42: with 6 miners held, the market still lists "1 miner for 800".** Buying answers "You already have one, and another would add nothing", which reads oddly when you hold 6.
- **Shift 45: `fill t3-crystal` was refused with "The market does not trade that item that way".** I held 14 crystal. After the raid I held 4 contracts against a limit of 3 ("Contracts held: 4 of 3"), and that may be the real reason. The message does not say so.
- **Dragons came more often than "about 1 night in 12":** nights before shifts 21, 22, 33, 35, 37 and 59 (6 in the 40 shifts after shift 20). This may be chance.
- **Shift 21: the dragon encounter blocks the market with the message "Marauders are on the map".**
