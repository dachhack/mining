# Playtest: Cautious, seed 23

- Interface: text (`npm run play -- --log ... --do "..."`)
- Engine version / commit: 0.60.0 (log `cautious-23.json`); branch checkout at bc5dda8 when I started
- Outcome: partial. The run was still going at the shift limit. No crew lost, no blocker. Score 7,292 coins at the end of shift 60.
- Shifts played: 60 (the log stops at the start of shift 61)
- Deepest layer reached: 24. A few squares on the west edge reached 21 to 24. I never found the old hold.

Checkpoints:

| End of shift | Coins | Deepest square | Miners held |
|---|---|---|---|
| 20 | 55 | 10 | 1 (hired at shift 18) |
| 40 | 4,304 | 21 | 2 (second hired at shift 24) |
| 60 | 7,292 | 24 | 2 |

Note on method: after the first few shifts I drove the text interface through small helper scripts I wrote. They ran `look` on every square and tapped the ones that would mine something, and they planned the taps needed to free one target square under the level rule. They only sent normal choices, but they cost me some taps. My mistakes are marked "(my tooling)" below, so the evaluator can tell them apart from the game's.

## What I was trying to do

The plan at the start: keep 15 or more wood and some food in hand, upgrade only once the stock was there, take contracts I could already fill, and never put the crew at risk.

How it changed:
- Upkeep never threatened me. Money was a problem until shift 21, then never again.
- From shift 23 the run became a hunt for depth, crystal and silver for tier-3 contracts. Then it became a slow grind once the pit hit the depth limit set by the level rule.

## Key moments

- **Shifts 1–2, clay hunt.** The rules say clay is "just under the ground", so I expected it to be easy. It took about 60 taps to get 10 clay. Clay first shows at depth 1, but almost every clay square sat beside a layer-0 stone square. A level-1 camp cannot mine stone, so the level rule locked the clay in. I got 5 clay in shift 1 and had to search for a patch ringed by plain dirt (18–19,16–17) in shift 2. I upgraded to level 2 at shift 2, leaving 7 wood. I judged that safe with dozens of trees in reach. After the upgrade, stone was mineable and the whole clay blob opened up.
- **Shift 4: level 3 already.** I picked 4 apple trees, made 10 hay and mined to 40 clay and 57 stone, then upgraded. Level 3 by shift 4 felt very fast.
- **Shifts 6–9: first contracts.** At the market at shift 6 I filled t1-stone (100 stone for 75, stone in demand) and took and delivered t1-kiln. I sold 10 stone and an animal to scrape together the 80 coins for the iron drill. The phase jumped straight to 4 (tier-2) at shift 6.
- **Shifts 8–15: iron at depth 4, boxed in again.** The iron showed at depth 4 (10,15) but needed a cone around it. Ore came 2 squares at a time. At shift 12 I bought the iron pickaxe for 60. It doubles every mining tap, and it was the best buy of the run. At shift 15 I bought the auger for 120. Every boxed-in iron square became mineable at once, and I delivered t1-iron the same shift.
- **Shifts 18–23: tier 2, then money.** At shift 18 I took t2-quarry (1,000 stone), t2-town (400 clay) and t2-iron (60 raw iron), hired miner 1 (200) and upgraded to level 4. By shift 23 all three were delivered: 380 + 600 + 313. Coins went from 55 at shift 20 to 1,348 at shift 23. After that I never had to choose between two purchases again.
- **Shift 24.** I hired miner 2 for 300. It only took me from 125 to 135 taps a shift, which is poor value. I also bought the steel drill and an axe, built a saw house, made 20 lumber and built the prospector's hut (see Possible bugs).
- **Shifts 30 and 36: first tier-3 contracts.** At shift 30 I took t3-collection (20 crystal and 10 silver ingots) and t2-copper-ingots. At shift 36 I filled t3-crystal (10 crystal for 700), my first tier-3, and later delivered t3-silver at shift 48 (813). I never got near 20 crystal: I held 6 at shift 60, when the collection fell due.
- **Shift 34 night: first cave troll.** It came out of my 17-deep shaft at 3,15. Defences don't stop a troll, I had no troops, and nothing but "round" was allowed. It cost me the lantern and the smelter, which still held 20 copper ore and 10 coal. This was the first real loss, 34 shifts in. Next morning I built a barracks and hired 3 guards.
- **Shift 41 night: second troll.** At round 8 I deployed 3 guards beside it at 13,15–13,17. Three strikes took it from 8 hits to 3, and it struck back (one guard wounded, two left on 1 hit). In round 9, two more strikes beat it, for 60 coins and 2 crystal. This was the best decision of the run. The risk and the payoff were both visible.
- **Shift 49: the map was mined out.** No stone or clay square anywhere in the light could be mined, because every square was at the slope limit. The only legal taps left were grass on the rim. From then on, each shift went on cutting grass and re-digging dirt and clay that rain had put back.

## How it ended

The run was not lost. At the shift limit I held 7,292 coins and 3 contracts:
- t3-collection, due on shift 60, at 6 of 20 crystal. It will be late.
- t3-stone, at 799 of 3,000 stone.
- t2-town, at 246 of 400 clay.

The crew was never hungry and wood never ran out. The lowest wood after shift 4 was 13. At the end I held 284 grass, 82 hay and 37 apples for 6 mouths.

## Confusing

- **Shift 1:** I expected the level rule to judge the square as it is now. It judges the result. A square at depth 1 beside depth-0 squares says "Too steep: a neighbour is more than 1 level higher" before you tap it.
- **Shift 1:** I did not see that a level-1 camp's clay is mostly unreachable until layer-0 stone can be mined (level 2). Nothing in the view hints at this.
- **From shift 15:** the "Too steep" text still says "more than 1 level higher" with the auger held, though the limit is then 2.
- **Shift 17:** depth past 9 is shown as a letter (a = 10, ... o = 24). It is not explained in the legend.
- **Map letters that clash with the legend:**
  - `H` is both hard rock and the saw house.
  - Silver ore shows as `s` (legend: sapling).
  - Rubies show as `y` (legend: maple with no sap).
  - The prospector's hut is `Q`, which is not in the legend at all.
- **Shift 20, my first raid:** the opening view said nothing about the marauders until I typed "round". The choice list still offered buildDefense, loadSmelter and so on, which were all refused ("Nothing else can be done until they are gone"), and it did not list "round".
- **Shift 21 (raid on a market morning):** the market showed OPEN, but "leave" was refused because of the marauders. At shift 39, "fill" was refused too until the raid ended.
- **Dragon mornings (shifts 31 and 38):** a tap said "Marauders are on the map: ..." when it was a dragon.
- **Troop movement (shift 39, shift 41):** a dug square costs 2 to step into, so a guard's 5-square move is often far shorter. I found legal squares only by trial and error ("Too far"). "Too far" also covered a deploy square 4 away from the camp.
- **Taps left (shift 19):** "area 25,18 31,24" with 37 taps left said "No taps left this shift". The area needed more taps than I had, but the message said I had none.

## Tedious or automatic

- **Shifts 1–4:** finding which clay squares the level rule lets you mine meant `look`-ing squares one by one. Without a helper this would be dozens of looks.
- **Shifts 8–30:** digging the cone was the same move again and again: tap whatever would mine something, closest to the target. Once a helper did it, there was no decision in it.
- **Raids and dragons:**
  - Most raids (shifts 20, 21, 26, 39) never reached the camp. My big pit slowed the marauders, they ran out at round 12, and nothing was lost.
  - Each raid was 12 to 13 "round" commands of watching.
  - The five dragons (shifts 30, 37, 46, 49, 55) each ate 1 to 3 roaming animals far from my camp and flew off. I never had a reason to fight one.
- **Rain:** about 1 night in 5. From shift 36 each wet night put dirt or clay back on 50 to 87 pit squares. At shift 42 I spent most of a shift re-digging rain dirt for 2 stone and 4 clay (partly my tooling).
- **Shifts 49–60:** with the pit at its depth limit everywhere, there was nothing to decide in a working shift. I cut regrown grass, dug the rim down a level and cleared rain fill. The market every 3 shifts was the only real choice.
- **Money from shift 23 on:** I had 1,348 coins at shift 23 and 7,292 at shift 60. Nothing in the market was worth buying beyond hay for food. Miner 3 cost 400 for +15 taps. The coins just piled up.

## Interesting

- **Shift 2:** upgrading with 7 wood left. Was the stock to spare? Yes, there were 26 trees in reach, but I had to count them.
- **Shift 6:** selling an animal and 10 stone to reach the drill's 80 coins, against waiting 3 shifts for the next market.
- **Shift 15: auger (120) or miner (200).** I chose the auger. It changed the game more than anything else: it halves the cone the level rule needs.
- **Contract juggling at shifts 18 to 30.** Up to 4 slots, due dates, early tips and demand days changed which contracts were worth holding. For example:
  - At shift 21, stone was in demand and the quarry would have paid 840, but I was 343 stone short.
  - At shift 36, copper ingots were in demand and I held 31 of the 40 needed.
  - At shift 48, I filled a fresh t2-quarry for 480 now rather than save the stone for the bigger t3-stone.
- **Shift 41:** fighting the troll beside its hole was a real tactical choice, with guards on 1 hit left against a strike-back of 2.
- **Shift 36: where to put the deep shaft.** I worked out that camp ground stays at depth 0 and the unlit rim cannot be dug. With the auger allowing 2 levels a square, every square is capped at about 2 × its distance to camp ground or to the edge of the light. On this map that meant about 22. A Cautious player won't demolish the level-4 camp, so the cap held. I thought this through, but no choice I had beat it.

## Possible bugs

- **Shift 24, prospector's hut** (`prospector 14,3`):
  - In the text interface it never said what it pointed at: not in the view, not in the night's news.
  - `tap 14,3` answers "Refused: building."
  - `look 14,3` calls it "a sugar shack".
  - On the map it shows as `Q`, which the legend lacks.
  - So I never learned where the old hold is. This is the main reason I never looked for the ruins.
- **Shift 27:** `buy smelterKit2 1` and `buy smelterkit2 1` both answer "is not a choice", though the market lists "1 smelterKit2 for 150". `buy copperLantern 1` worked the same shift.
- **Shift 34:** the cave troll was at 14,15 after round 12, two squares short of camp ground at x=16. The result was still "tore down 2 upgrade(s)" (I lost the lantern and the smelter). Marauders still short of the camp at round 12 were always "turned away".
- **Shift 35:** after one `make sword`, a second gives "You already have one, and another would add nothing". Each guard needs its own sword, so I had to make one, hire, make one, hire.
- **Shift 43:** `load 1 iron` with a full smelter says "That is full: a pen holds only so many animals, a barracks only so many troops."
- **Shifts 20, 31, 38:** see Confusing above. During a raid or a dragon morning, the choice list offers actions that are refused and leaves out "round". A dragon morning is described as marauders.
- **Shift 39 (minor):** refused choices seem to be added to the play log. The step count went up on each refused `move` (4,381, then 4,382, then 4,383).

## Answers to the brief

1. **Decisions:**
   - Shifts 1 to 30 had real choices every market (drill, pickaxe, auger, miner, which contracts to hold) and some in the field (when to upgrade, where to dig).
   - From shift 23, money stopped being a limit.
   - From shift 36 to 60 a working shift was automatic. The level rule had capped depth, and the only choices left were at the market every 3 shifts and in two troll fights.
2. **Challenge:**
   - Upkeep was never at risk for this persona.
   - Raids timed out against the pit (shifts 20, 21, 26, 39). One thief (shift 32) knocked a level off my defences.
   - Dragons took only roaming animals.
   - The cave trolls (shifts 34 and 41) were the only real threat, and the first one cost me the lantern and smelter.
   - Water and gas never mattered: I made single taps only, and one gas pocket "vented harmlessly" at shift 39.
   - The game got easier as it went on.
3. **Miners:**
   - Miner 1 at shift 18 (200) took me from 100 to 125 taps.
   - Miner 2 at shift 24 (300) only added 10 taps (to 135). It was not worth 300, and miner 3 at 400 for +15 was not worth buying.
   - Area digs saved only a few taps (a 7×7 cost about 43 taps), and they were mostly useless on the dirt plateau (shift 19).
   - Depth was 10 at shift 20, 21 at shift 40, and 24 at shift 60.
4. **Pacing:**
   - Level 2 at shift 2, level 3 at shift 4, level 4 at shift 18.
   - First contract at shift 6; phase 4 at shift 6; first tier-2 delivered at shift 21 (phase 5 the same shift).
   - First ingots at shift 15 (night); first tier-3 at shift 36.
   - No deep camp; the ruins were never found.
   - Shifts 1 to 21 moved fast. Shifts 40 to 60 dragged.
5. **Money:**
   - Coins were 55 at shift 20, 4,304 at shift 40 and 7,292 at shift 60.
   - Spent on: drill 80, pickaxe 60, auger 120, miner 200, miner 300, steel drill 250, axe 25, lanterns 80, guards 90, hay and apples about 100.
   - Before shift 23 there was always something worth buying. After shift 24 there was nothing.
6. **Anything that looked wrong:** see Possible bugs. The prospector's hut gave me no reading (shift 24), and `buy smelterKit2` failed (shift 27).
