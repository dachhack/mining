# Evaluation: playtest round bal-r1 (decisions and challenge)

Engine 0.60.0, branch `claude/pricier-miners-1797015868` (decision notes 0133 drag-to-size dig, 0134 pricier miners and a smaller dig discount). Four persona runs on seed 23, 60 shifts each, through the text interface: Cautious, Greedy, Expander, Newcomer. All four logs replay to the end of shift 60 on 0.60.0 with the coins the reports give (Cautious 7,292, hash 5e1219283ef24b5c; Greedy 13,529, 45b4999c2030ad04; Expander 2,368, ff3e0f2f7103bee4; Newcomer 3,121, 8866bc0425a9857a). Simulator: 200 runs a policy, 40 shifts, for random, gatherer, careful and digger.

Sources are marked: **[log]** a number read from a replayed play log (state at the end of the shift, before End shift); **[report]** what a playtester wrote; **[sim]** the simulator; **[code]** read from source. Four runs is a small sample: counts, not percentages.

## 1. Summary

The first 20 to 25 shifts work: every persona had real choices on market days (pickaxe, auger, drill or a miner; which contracts to hold), upgrades came quickly, and the iron pickaxe and the auger were the purchases everyone named as the ones that changed the game. From shift 30 to 50 on, every run reached a depth ceiling set by the level rule, the never-mined camp ground and the edge of the light (24, 28, 18 and 18 deep at shift 60), after which a working shift was automatic, taps went unused, and coins piled up with nothing to buy. Nothing put any run at risk: no persona ever went short of upkeep, and raids, dragons and trolls cost at most a few upgrades, rebuilt within three shifts. Note 0134's goal was met (no one reached the bottom or the ruins by shift 60), but by the geometry, not by the miners' price; miners after the first were judged poor value by all four, and the miners' area dig was almost never used. The one thing most worth fixing is the late game: after the depth ceiling there is no decision left between market days and nothing to spend on, so the second half of a 100-shift run would be the stretch every persona called the one that dragged.

## 2. Findings

### 1. Every run hits a hard depth ceiling between shift 30 and 50; after it, working shifts are automatic

- **Severity:** major. **Kind:** design.
- **Evidence:**
  - Deepest square [log], shifts 20 / 30 / 40 / 50 / 60: Cautious 12 / 21 / 22 / 22 / 24; Greedy 9 / 16 / 25 / 28 / 28; Expander 6 / 6 / 10 / 18 / 18; Newcomer 8 / 9 / 11 / 18 / 18. Greedy, with 6 miners and 200 taps, ended 4 deeper than Cautious with 2 miners and 135 taps.
  - Taps left unused at End shift once the ceiling was reached [log]: Cautious 112 (shift 41), 129 (48), 24 on six shifts from 44 to 58; Newcomer 149 (35), 159 (60); Expander 81 (60). Greedy: "by shift 50 I was ending shifts with my dig plans simply running out of legal squares" [report].
  - Cautious [report]: "Shift 49: the map was mined out. No stone or clay square anywhere in the light could be mined, because every square was at the slope limit." Shifts 49 to 60: "nothing to decide in a working shift."
  - The cause, worked out by three personas independently [report]: a camp's ground stays at depth 0 for good and unlit squares count as walls, so with the auger (2 levels a step) a square can be at most about twice its distance from camp ground or the light's edge. Greedy (shift 13, 18), Expander (shift 50: "My expansion had put a ceiling on how deep I could dig"), Newcomer ("Nothing in the game says so. I only worked it out from failed taps"), Cautious (shift 36: "about 22 on this map").
- **Observation vs inference:** the ceilings and the idle taps are observed. That the ceiling, not taps or coins, is now what limits depth is an inference; it fits Greedy's 6 miners buying only 4 more levels than Cautious's 2. Other explanations: the helpers' dig scripts (Newcomer's skipped hard rock from about shift 15 to 35), and that no persona demolished camp 1 or used deep camps to dig, which the rules allow.
- **Note:** the level rule and "a camp's own 3 × 3 is never mined" are [Decided]; the auger's 2-level step is [Default] (`FRONTIER_AUGER`). Whether the late game should open further (a way past the ceiling) or the run should be shorter is the owner's call: a design question, not a tuning value.

### 2. Money stops being a decision by shift 23 to 45, and coins pile up with nothing worth buying

- **Severity:** major. **Kind:** balance.
- **Evidence:**
  - Coins [log], shifts 20 / 40 / 60: Cautious 55 / 4,304 / 7,292; Greedy 5 / 1,798 / 13,529; Expander 31 / 438 / 2,368; Newcomer 699 / 74 / 3,121 (Newcomer had just spent 2,200 on miners at shift 40).
  - When it stopped [report]: Cautious "After shift 24 there was nothing" (1,348 coins at shift 23); Greedy "After shift 36 there was nothing: all miners hired and tools held"; Expander "After S45 ... I had more coins than uses"; Newcomer "After shift 45 there was nothing worth buying, and coins just piled up".
  - Where the money came from: tier-2 and tier-3 contracts. Contracts done by shift 60 [log]: Cautious 11 / 19 / 2 (tiers 1 / 2 / 3), Greedy 10 / 19 / 8, Expander 10 / 13 / 0, Newcomer 12 / 15 / 0. Greedy went from 2,238 coins at shift 45 to 8,601 at shift 50 on the collector's order and the 3,000-stone cathedral; Newcomer called the 1,000-stone contracts "filled almost for free from what the pit gave anyway, so they were automatic money".
- **Inference:** income from bulk contracts grows faster than anything to spend it on once the tools and miners are bought. The score is the coins held, so piling up is not wrong in itself; the brief's question was whether there was always something worth buying, and from mid-run there was not. Other explanation: the market's late items (smelter kit 2 and 3, the watch tower's inputs) were partly unreachable through the text tool (finding 9).
- **Data values and direction:** the late stone and clay contracts' pay in `FRONTIER_CONTRACTS` (down), or more late-game things to buy (a design question, not a value).

### 3. Miners after the first are poor value, and the miners' area dig (and the new drag-to-size) is hardly used

- **Severity:** major. **Kind:** balance.
- **Evidence:**
  - Hires [log]: Cautious 2 (shifts 18, 24), Greedy 6 (12 to 36), Expander 1 (30), Newcomer 6 (12 to 39). Greedy and Newcomer bought all six for 2,700 coins; Newcomer "bought them anyway because there was nothing else to spend on", Greedy: "The last three bought taps I barely needed".
  - Taps a shift: 100, then 125, 135, 150, 165, 180, 200 (`FRONTIER_MINERS.levels[].taps`): the second miner (300 coins) adds 10 taps, the sixth (700) adds 20. All four reports call miner 2 onward poor value; Cautious and Expander stopped buying for that reason.
  - Against the 60-coin iron pickaxe (doubles every yield) and the 120-coin auger: named the best purchase by Cautious ("the best buy of the run"; the auger "changed the game more than anything else"), Greedy ("far more difference than any single miner"), Expander ("If I had known, I would have bought it far earlier") and Newcomer.
  - Area digs in the logs [log]: 5 (Cautious), 1 (Greedy), 1 (Expander), 19 (Newcomer) of 31,079 steps in all; taps were 6,112 to 9,002 a run. Why [report]: on a terraced pit the area digs only the squares the level rule allows, and the cap is "the lesser of the cap and the squares dug", so it saves little: Greedy "a 7 × 7 dug 4 squares for 4 taps"; Cautious "a 7 × 7 cost about 43 taps", "mostly useless on the dirt plateau"; Newcomer "51 taps for 50 squares with 1 miner".
- **Observation vs inference:** the low use is observed; the text interface makes area digs a typed rectangle, not a drag, so this round says little about drag-to-size on a phone (section 4). That miners are now too dear for what they give is an inference; note 0134 wanted them pricier, and the owner may judge that two of four personas skipping most of them is the intended effect.
- **Data values and direction:** the extra taps of miners 2 to 6 (`FRONTIER_MINERS.levels[].taps`, up), or `FRONTIER_MINERS.priceStep` (down). The area dig's caps (`areaCost`) matter only on flat ground.

### 4. Nothing put a run at risk; the game got easier as it went on

- **Severity:** major. **Kind:** design.
- **Evidence:**
  - Upkeep: no persona went short once in 240 shifts [log: no End shift with unpaid upkeep]. All four reports: "Upkeep never threatened me", "never bit", "never unpaid".
  - Fights [log]: raids Cautious 5, Greedy 5, Expander 3, Newcomer 9; cave trolls Cautious 2, Newcomer 1; dragons Cautious 5, Greedy 6, Expander 4, Newcomer 0. Those that cost something: Cautious troll at shift 34 (lantern and smelter); Greedy raid at 43 and 44 (10% of every stack twice, camp 1 from level 4 to 2, rebuilt by shift 46 for "3 shifts and about 200 coins"); dragon fires at Greedy 33 and 35 (an upgrade each); Expander raid at 54 (tower and lantern); Newcomer troll at 42 and raid at 53 (smelter and a camp level each time, "rebuilt both in a few taps").
  - Every persona answered the brief's challenge question with "the game got easier as it went on".
  - Troops: only Cautious ever gave a troop an order (20 orders, two troll fights; "the best decision of the run"). Every other fight was "round" pressed with nothing to decide: 100, 79, 48 and 93 rounds typed [log].
  - Water and gas never mattered: all four dug only by single taps, and gas "vented harmlessly".
- **Inference:** the hazards cost upgrades, which coins replace within a few shifts once money stops mattering (finding 2), so a loss is felt only once per run. The one loss each persona did feel (Greedy 43, Newcomer 53, Cautious 34) came from skipping defenses or troops; that is a real choice with a visible cost, which is good, but it came once.
- Also see finding 12: the auger's steep pits rarely give a troll a square to come out of.

### 5. Light is not earned: a camp costs 15 wood and 15 grass, and the map is lit by shift 2 to 18

- **Severity:** major. **Kind:** balance.
- **Evidence:**
  - Expander [log]: 6 camps by the end of shift 2, 9 by shift 4, 10 by 20, 12 by 40; [report] "I expected expansion to be the hard, gated part. It was the easiest thing in the game." "The map was almost all lit by shift 2 and fully lit by shift 18. After that there was nothing left to push the light into."
  - The other three never placed a second ordinary camp [log: one camp all run; Greedy one deep camp at shift 27]: upgrading camp 1 to level 4 (ring 18, 21 with the lantern) lit nearly the whole 32 × 32 map.
  - The cost of expanding showed up only later, as the depth ceiling (finding 1): "every square is within about 8 of some camp's ground" (Expander, shift 50). The 9 camps' wood upkeep (about 3 wood a shift) was the one stretch Expander felt short (shifts 7 to 16), and it bought its way out (120 wood for 96 coins at shift 15).
- **Pillar 3** asks that where to put the next camp, and when to upgrade, decide what the player can reach. In this round placement was either trivial (Expander) or unnecessary (the others).
- **Data values and direction:** `FRONTIER_NEW_CAMP_COST` (up), and the level-4 ring and the lantern's +3 (down), so that one camp does not light most of the map. Other explanation: seed 23 may place camp 1 unusually centrally (17,14 on a 32-wide map); first camps are placed within 4 of the middle by rule, so this is likely common.

### 6. The text interface never shows what the prospector's hut points at, and `look` calls it a sugar shack

- **Severity:** major (it blocked the brief's question about the ruins). **Kind:** bug (play tool).
- **Evidence:** built by Cautious (shift 24, 14,3), Expander (38, 16,19) and Greedy (42, 30,22). None got a reading; all three report it; Cautious: "This is the main reason I never looked for the ruins."
- **Confirmed in the code:**
  - `tools/play/frontierCli.ts` never calls `prospects` (`src/engine/frontier/prospect.ts:38`): the view, the night's line and `look` have no prospector text. The phone app does show it (`src/app/lab/campScreen.ts:2146` rings the square; `:5165` the hut's panel).
  - `lookText` names any building that is not a saw house or a cider house "a sugar shack" (`tools/play/frontierCli.ts:1081-1088`), so a prospector's hut, a barricade and a trench all read as one.
  - The map draws the hut as `Q` (`:858`), which the legend (`:962-965`) leaves out.
- The engine's reading itself was not checked against a log.

### 7. A contract cannot be dropped while the market is open, though the design doc says the market card has Drop

- **Severity:** major. **Kind:** bug (engine and doc disagree).
- **Evidence:** Greedy, shifts 15, 21 and 39 [report]: "I could not drop a contract while the market was open ... Once I left, the board was gone, so I could not free a slot to take the 1,000-stone quarry." The market text itself prints `"drop t1-iron" gives it up` (`tools/play/frontierCli.ts:1005`).
- **Confirmed in the code:** `src/engine/frontier/shift.ts:841-864`: while the market is open only trades, take, fill, deliver and close are handled; every other action, `dropContract` included, is refused with 'market' (`:864`). The design doc, section 8, says the market card "shows ... the contract held (have/need for each item, Deliver and Drop)", and dropping is "free too" (owner: "Free, any time"). The app's market card offers a Drop button (`src/app/lab/campScreen.ts:4792`), which the engine would refuse.
- **Why it matters:** swapping contracts on market day is one of the few late decisions the reports valued (Cautious's "contract juggling", Greedy's road-or-quarry); this blocks it exactly when the board is visible. Per CLAUDE.md the code and the doc disagree, so this needs the owner's word on which is right.

### 8. The level rule is read as "before the dig", and clay at depth 1 is locked until a level-2 camp

- **Severity:** minor. **Kind:** design (clarity).
- **Evidence:** taps for the first 10 clay [report]: Cautious about 60, Expander about 60 over two shifts, Newcomer about 150 ("shift 1 and half of shift 2"); Greedy "roughly a third of my taps were 'Too steep' or 'Too hard'" in shifts 1 to 3. All four describe the same cause: clay sits at depth 1 beside layer-0 stone a level-1 camp cannot mine, so the level rule locks it.
- The rule as written (design doc section 2, "afterwards") is what the engine does; the play tool's refusal says "Too steep: a neighbour is more than 1 level higher" (`tools/play/frontierCli.ts:200`), which reads as the state before the tap, and it still says "1 level" with the auger held. That fog, unlit squares and camp ground act as walls is nowhere in the help (Newcomer).
- After the first two shifts this cost nothing; level 3 came at shift 3 or 4 for three of four personas [log], which Cautious and Newcomer called "very fast" after the slow clay start.

### 9. The encounter screen in the text tool: refused choices listed, "round" missing, no marauders on the map, a dragon called marauders

- **Severity:** minor. **Kind:** bug (play tool).
- **Evidence:** all four reports (Cautious 20, 31, 38; Greedy 21; Expander 30, 32; Newcomer 15, 16).
- **Confirmed in the code** (`tools/play/frontierCli.ts`):
  - `listedSteps` (`:726-742`) has no case for an encounter: it lists the market's or the day's choices, which the engine then refuses (`src/engine/frontier/shift.ts` refuses all but troop orders and `endRound` while an encounter is on), and never lists `endRound`.
  - `squareChars` (`:839-870`) draws a dragon (`D`) but no marauder, troll or troop.
  - The refusal for any encounter, a dragon's morning too, says "Marauders are on the map ..." (`:206-207`).
  - A raid on a market morning shows the market as OPEN while closing it is refused; by the design doc (section 4.8) the raid comes before the market, so the refusal is right and only the screen misleads.
  - The round that ends a fight prints where nobody is: the last round's walk is not shown. Cautious's shift-34 troll "at 14,15 after round 12, two squares short of camp ground" did reach the camp: replaying the log, it stood at 14,15 at the start of round 12 and arrived in that round's walk (it moved 1 square a round over dug ground). Not an engine bug: the arrival is within the rules (section 4.8, 2 squares of the camp's middle). Newcomer's shift-42 troll at 14,16 is very likely the same (not replayed).

### 10. "Turned away" is said of marauders who only ran out of rounds

- **Severity:** minor. **Kind:** bug (wording), with a real cost.
- **Evidence:** Greedy, shifts 26 to 28: "That taught me raids were harmless, which was wrong at shift 43." Cautious and Expander saw the same; Newcomer at shift 50: "turned away (2) with defenses at 1/4".
- **Confirmed in the code:** a raid's `turnedAway` is `e.looters === 0` (`src/engine/frontier/encounters.ts:485`): true when nobody got in, whether the walls turned them away or the 12 rounds ran out. The play tool prints "The marauders (N) were turned away from camp N" for both (`tools/play/frontierCli.ts:428`). Newcomer's shift 50 fits: the palisade turned one away, the other timed out. The feat already tells the two apart for trolls (`src/engine/frontier/shift.ts:752-753`), not for marauders.
- Related [report]: most raids timed out against a big pit or the far edge (Cautious shifts 20, 21, 26, 39; Expander 32, 41). Whether marauders should reach the camp more often is a balance question (`FRONTIER_ENCOUNTER.rounds`, `marauderSteps`), not assessed here.

### 11. A second sword is refused, though every guard needs its own

- **Severity:** minor. **Kind:** design (the doc contradicts itself).
- **Evidence:** Cautious shift 35 ("make one, hire, make one, hire"); Newcomer shift 57 (`buy sword 3` refused as "not a whole number of lots", a second `buy sword 1` as "another would add nothing").
- **Confirmed in the code:** the sword is in `FRONTIER_MARKET.uselessWhenHeld` (`src/data/frontier.ts:1060`), so the market and the recipe book refuse a second while one is held (`src/engine/frontier/market.ts:148`, 'owned') and more than one lot at a time (`:149`, 'lots'). A guard is hired with a sword it keeps (`src/engine/frontier/troops.ts:8-10`). The design doc lists the sword among items "a second of which adds nothing" (sections 6 and 6a) and also says the sword "is what a guard or a knight is hired with" (section 4.7). The first rule dates from when a sword drove off a dragon. Needs the owner's word.

### 12. With the auger, cave trolls seldom have a hole to come out of

- **Severity:** minor. **Kind:** watch.
- **Evidence** [log; `trollHoles` from `src/engine/frontier/trolls.ts` on the state after each night]: nights with at least one square a troll could come out of: Greedy 3 (shifts 28 to 30) though some square was 12 deep or more from about shift 26; Cautious 10; Newcomer 2; Expander 1. Greedy, the deepest digger, met no troll ("No cave troll came, even though squares were dug 12 or more deep from about shift 30").
- **Why** [code]: a troll's square must pass the 1-level rule with no shallower neighbour (`trollHoles`, `mayMine`); the auger's 2-level cones end in a single square with shallower neighbours, which never qualifies. The design doc (section 4.3) keeps the 1-level rule for trolls on purpose.
- **Inference:** steep auger pits are close to troll-proof; a player digging that way loses the one hazard tied to depth. Four runs on one seed; worth watching.

### 13. The old hold sits in the first camp's slope shadow on seed 23 (and on about 1 seed in 4)

- **Severity:** minor. **Kind:** watch.
- **Evidence:** nobody reached or saw the ruins in 240 shifts [report, log]. On seed 23 the hold is at x 15-23, y 17-23, roof at depth 23 [code: `holdBox(23)`], just south of camp 1's ground (x 16-18, y 13-15). With the auger a square can be at most 2 levels deeper per step from camp ground, so only the hold's far south-east corner (about 12 to 13 steps away) can be dug to its roof without demolishing camp 1. Expander's camp 4 at 16,21 stood on top of it [log].
- Over seeds 1 to 100 [code: the first camp of `createFrontier` against `holdBox`, counting only the first camp's ground, not the light or other camps]: on 77 some roof square is far enough from the first camp to be reached with the auger; on 5 without it. On seeds 1 and 4 the hold lies under or beside the first camp.
- **Inference:** finding the hold depends both on the prospector (finding 6, unreadable in this round) and on a layout the player cannot see until late. The owner's own 0.59.0 run reached it, so it is reachable on some seeds; whether a run should be able to miss it entirely is a design question.

### 14. Messages and the legend in the text tool (several small bugs)

- **Severity:** minor. **Kind:** bug (play tool). All confirmed in `tools/play/frontierCli.ts` unless noted:
  - `buy smelterKit2 1` is "not a choice" (Cautious 27, Greedy 39, 42, 45): the trade pattern `^(sell|buy) ([a-z]+) (\d+)$` (`:676`) takes letters only, so no item with a digit in its name can be traded. Whether the engine sells the kit was not checked.
  - Loading a full smelter answers "a pen holds only so many animals, a barracks only so many troops" (`:231`, one text for every 'full'; Cautious, Greedy, Expander).
  - An area dig that costs more than the taps left answers "No taps left this shift" (`src/engine/frontier/dig.ts:168` returns 'noTaps'; text at `:188`; Cautious 19, Newcomer 14).
  - Contract refusals 'unknown' (not on today's board, or already held) read "The market does not trade that item that way" (`:234`; `src/engine/frontier/contracts.ts:262-263, 301`; Expander 27, Newcomer 15 and 60, Greedy 45).
  - The miner is listed "for 800" with 6 held (Greedy 42): the Buy line filters only on `lotIsOpen` (`:1030`), not on `ownsUseful`.
  - "a iron drill" (`:352`); "Too steep ... more than 1 level" with the auger held (`:200`).
  - Legend (`:807-831`, `:962-965`): depths of 10 and more print as letters, not explained (all four); `H` is hard rock and the saw house; `s` silver ore and sapling; `y` ruby and a maple with no sap; `a` an apple tree with no apples and depth 10; `U` (unstable ore, which Greedy took for platinum) and `Q` (prospector) and tin `t` are missing. Newcomer's helper read depth letters as 0 until shift 39.
- **Only reported, not confirmed:** Cautious's "refused choices seem to be added to the play log" (shift 39): `act` (`:336-347`) returns a refused step without adding it to the log. Greedy's "Contracts held: 4 of 3" after the raid lowered camp 1's level, and the refused `fill t3-crystal` at shift 45, were not replayed. Newcomer's smelter making copper ingots and leaving the tin (shifts 57 to 60), which the doc's order (bronze before copper, section 6) says should not happen, was not checked.

### 15. The phase line names an iron drill, but phase 4 comes without one

- **Severity:** minor. **Kind:** design (wording).
- **Evidence:** Cautious, Greedy and Newcomer reached phase 4 at shift 6 without the drill; Expander never saw phase 3 [report]. The phase moves on a tier-1 delivery (design doc section 8, `runPhase`); the text of phase 3 (`FRONTIER_PHASES[2].next`, `src/data/frontier.ts:1806`) asks for a drill too. Newcomer: "it made me unsure the goals line meant what it said."

### 16. Rain refills dug ground on about 1 night in 4 to 5, 30 to 110 squares a time

- **Severity:** minor. **Kind:** watch.
- **Evidence** [log]: wet nights Cautious 15, Greedy 11, Expander 11, Newcomer 10 in 60; squares filled 27 to 109 a night. Reports call it "a nuisance", "a treadmill" (Newcomer), and Cautious spent most of shift 42 re-digging fill (partly his tooling). It also brings back clay, which the clay contracts want (Greedy). It never changed a plan. Works as designed (section 4.2, step 13); watch whether it is tedium or pressure once the late game has something else in it.

## 3. Numbers

### Persona runs (4, seed 23) [log]

| | Cautious | Greedy | Expander | Newcomer |
|---|---|---|---|---|
| Camp level 2 / 3 / 4 by shift | 2 / 4 / 18 | 2 / 3 / 26 | 3 / 15 / 33 | 2 / 4 / 27 |
| Camps at shift 60 | 1 | 1 + deep camp | 9 + 3 deep camps | 1 |
| Miners (shift hired) | 18, 24 | 12, 18, 24, 30, 33, 36 | 30 | 12, 21, 30, 36, 36, 39 |
| Deepest at 20 / 40 / 60 | 12 / 22 / 24 | 9 / 25 / 28 | 6 / 10 / 18 | 8 / 11 / 18 |
| Coins at 20 / 40 / 60 | 55 / 4,304 / 7,292 | 5 / 1,798 / 13,529 | 31 / 438 / 2,368 | 699 / 74 / 3,121 |
| Contracts done, tier 1 / 2 / 3 | 11 / 19 / 2 | 10 / 19 / 8 | 10 / 13 / 0 | 12 / 15 / 0 |
| Shifts short of upkeep | 0 | 0 | 0 | 0 |
| Raids / trolls / dragons | 5 / 2 / 5 | 5 / 0 / 6 | 3 / 0 / 4 | 9 / 1 / 0 |
| Fights that cost something | 1 | 4 | 1 | 2 |
| "round" typed | 100 | 79 | 48 | 93 |
| Troop orders | 20 | 0 | 0 | 0 |
| Steps / taps / area digs | 6,960 / 6,615 / 5 | 9,368 / 9,002 / 1 | 6,575 / 6,112 / 1 | 8,176 / 7,819 / 19 |
| Held at the end (selected) | 284 grass, 82 hay, 37 apples, 799 stone, 246 clay, 51 wood | 2 grass, 22 hay, 45 rations, 856 stone, 278 clay, 82 wood | 172 grass, 332 stone, 28 clay, 74 wood | 50 grass, 1,208 stone, 35 clay, 86 wood |

Depths read from the state can be 1 or 2 more than the reports' own (Cautious wrote 10 at shift 20); the reports read the printed map. Coins at 20 for Newcomer are before that shift's market spending as logged.

Taps a shift that did something: nearly all of them until the depth ceiling (0 to 4 left most shifts), then many unused (finding 1). How many choices differed: between market days the reports agree it was one move repeated (dig what the level rule allows), and three of four automated it with helper scripts, which is itself a measure of how mechanical it was.

### Simulator (200 runs a policy, 40 shifts) [sim]

| Policy | Short of upkeep (runs of 200; median first shift) | Taps lost, median [range] | Camps / top level (median) | Level 3 (runs; median shift) | Level 4 (runs) | Tier 1 / 2 / 3 delivered (runs) | Blocks mined, median | Deepest, median [range] | Coins at 40, median [range] |
|---|---|---|---|---|---|---|---|---|---|
| random | 156; 30 | 70 [0-310] | 1 / 1 | 14; 21 | 0 | 82 / 0 / 0 | 1,842 | 5 [2-7] | 2 [0-160] |
| gatherer | 113; 5 | 10 [0-210] | 3 / 3 | 200; 10 | 21 | 200 / 130 / 0 | 2,145 | 9 [6-18] | 115 [0-402] |
| careful | 6; 9 | 0 [0-80] | 3 / 3 | 200; 10 | 21 | 200 / 130 / 0 | 2,178 | 9 [6-17] | 118 [3-621] |
| digger | 27; 32 | 0 [0-160] | 1 / 1 | 0 | 0 | 0 / 0 / 0 | 733 | 3 [2-4] | 0 |

No run of any policy ended (all 800 "unfinished" at the 40-shift cap); none closed its mine. Pickaxe bought in 75 (gatherer) and 86 (careful) runs, median shift 33 to 35; steel drill in about 125, median shift 36; no policy delivered a tier-3 contract. Grass held at the end, median: 109, 39, 38, 48. The careful policy, which keeps upkeep back, was short in 6 runs of 200: as in section 12 of the design doc, upkeep is a threat only to a player who spends everything (gatherer, 113) or plays at random (156). The digger never upgrades its camp (level 1 all run, so it cannot mine stone) and stalls at depth 3: it is not a model of a deep digger in this game.

What the simulator can and cannot show this round: its policies stop at 40 shifts, buy the pickaxe late if at all (median shift 33 to 35) and never the auger, seldom hire miners (the gatherer and careful only, from a coin reserve), never drag an area dig (note 0133), never place a deep camp to dig, never fight, and do not report items held beyond grass, or miners. So they cannot show the depth ceiling (finding 1: it comes with the auger, after shift 30), the miners' value (finding 3) or the late money (finding 2). They do show upkeep (a threat only to a spend-everything or random player, which matches the personas' never going short) and the early pace (level 3 by shift 10 for gatherer and careful; the personas got there by shift 3 or 4, then Expander at 15).

## 4. Judged against the pillars

1. **Every tap counts.** Early, yes: shifts 1 to 20 had real trade-offs (where to dig for clay, when to upgrade, what to buy). From the depth ceiling on, taps went unspent, and between markets the move was always "dig what the level rule allows", automated by three of four personas. Not holding in the second half.
2. **The pit is the plan.** Partly. The pit's shape mattered more than ever: all four learned that camp ground and the light's edge cap depth, and Greedy moved his pit for it. But it was learned by failing, the text never says it, and once learned the plan has one answer (against the map's edge, far from camp ground) and then nothing more to do.
3. **Light is earned.** Not this round: camps are cheap, one level-4 camp lights most of the map, and the Expander lit everything by shift 18 (finding 5).
4. **Deterministic and seeded.** All four logs replay to the end and to the coins reported. Outcomes players could not explain: the prospector's silence (a tool bug), "turned away" for timed-out raids, and the troll that reached the camp from "two squares away" (the last round's walk is not printed). None is a determinism fault.

## 5. Compared with last round

The last evaluation on file is m1-r2, on the old game (engine 0.2.0: fuel, a single miner, ladders). Rounds prog-r1 and smelt-r1 have briefs but no evaluation, so most of m1-r2's findings (fuel, traces, falls, the pack) do not carry over.

- **Persists:** m1-r2 finding 1, "between the surface and the ore the game is one routine, repeated". It is the same complaint in a new game: between market days a shift is one move repeated (findings 1 and 3 here). m1-r2 finding 15, "nothing says what a haul is worth or what a run is for", is now answered (contracts, coins, the goals line); its new form is that money stops mattering mid-run (finding 2).
- **Resolved:** the owner's own complaint that led to note 0134 ("shift 49 and already hitting depth 32 and looting the ruins"): no persona passed depth 28 or found the ruins in 60 shifts, with 6 miners or without. But the limit that held them is the geometry, not the miners' price (finding 1).
- **New:** findings 1 to 16, all of them, as this is the first evaluation of the new game's economy and hazards.

## 6. What could not be assessed

- **Drag-to-size on a phone.** The text tool types the rectangle; nobody dragged. The low use of area digs (finding 3) may be the text interface as much as the rule.
- **The ruins and the deep camp's arc.** The prospector gave no reading in the text tool (finding 6), so nobody looked for the hold. Whether the hold is reachable in a normal run, and the pacing of the last phase, is untested.
- **Shifts 61 to 100.** The brief stopped at 60; runs are 100. Given findings 1 and 2, the second 40 shifts are where the problem would be largest, and they were not played.
- **One seed, one run each.** Seed 23's camp 1 is central and its hold sits south of it; other seeds may differ (finding 13 suggests about 1 in 4 is similar).
- **The Newcomer's depth and dig rate from shift 15 to 35.** Its helper skipped hard rock and read depth letters as 0, so its depth stall then is partly the tool's (its report says so).
- **The Expander's opening.** Another persona's helper wrote 22 taps into `expander-23.json` early in shift 1; they were removed and the log replays, but what the Expander saw at that moment may have differed. The shared scratch folder is a process problem for the coordinator, not a game finding.
- **Hazard frequency.** Dragons came 15 times in about 160 eligible nights (the rule's 1 in 12 gives about 13); Newcomer's 9 raids in 45 nights is high for 1 in 10 but within chance. Four runs cannot tell chance from a bug.
- **Whether any of this is fun.** The owner's call.
