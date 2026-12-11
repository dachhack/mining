# Playtest: Newcomer, seed 23

- Interface: text (`npm run play -- --log ... --do "..."`)
- Engine version / commit: 0.60.0 (as printed by `--help`; branch per round brief)
- Outcome: partial (alive and solvent at the shift limit; no tier-3 contract delivered)
- Shifts played: 60 (the log ends at the start of shift 61)
- Deepest layer reached: 18 (first reached around shift 45, still 18 at shift 60)

I learned only from `npm run play -- --help` and what the view printed. I did not read the design doc, src/, tests/, tools/ or data files.

**How I played, so the evaluator can weigh this report.** After shift 2 I wrote small helper scripts in my scratch folder. They read the printed map and sent batches of `tap`/`area` choices: "dig the shallowest diggable squares in this rectangle", "tap every square showing ore X", "fell N trees", "round until the raid is over". I chose every market purchase, contract, upgrade and building myself. The digging itself was automated because a real player cannot type 150-200 taps a shift by hand. Two consequences:
- My helper had a bug. From about shift 15 to shift 35 it skipped hard-rock (`H`) squares. Part of the depth stall in that stretch is my tool's fault, not the game's. Also, from shift 39 I found that depths of 10 and more print as letters (`a` = 10 ... `i` = 18), which my parser had read as 0.
- Process incident, not a game issue: the scratch folder is shared with the other playtesters. Early on, another persona's helper script had the same file name as mine. It overwrote mine, and one batch of 22 of my taps (shift 1) went into `expander-23.json`. I removed exactly those 22 steps from that file, leaving its own 9 steps, and checked that it replays. The Expander's run may still have been affected (its next view would have changed under it).

## Coins, depth and miners at the checkpoints

| Shift | Coins | Deepest | Miners | Taps per shift |
|---|---|---|---|---|
| 20 | 511 | 7 | 1 | 125 |
| 40 | 74 (just spent 2,200 on miners) | 10 | 6 | 200 |
| 60 | 3,121 | 18 | 6 | 200 |

Miners: #1 at shift 12 (200), #2 at shift 21 (300), #3 at shift 30 (400), #4 and #5 at shift 36 (500 + 600), #6 at shift 39 (700). That is 2,700 coins in all. Taps went 100 → 125 → 135 → 150 → 165 → 180 → 200.

Arc: phase 2 (camp level 2) at shift 2, level-3 camp at shift 4, first contract delivered at shift 6 (hay), phase 4 at shift 6, first ingots on the night of shift 20, phase 5 at shift 20, camp level 4 at shift 27. I never placed a deep camp, never built a prospector, and never saw the ruins. Contracts done by shift 60: tier 1 ×12, tier 2 ×15, tier 3 ×0.

## What I was trying to do

I started by following the goals line ("Next: Upgrade a camp to level 2 ..."). It was the only thing telling me what to do, so I treated it as the plan. Up to phase 4 it carried me: gather wood, grass and animals, find clay, upgrade, then take contracts at the market. After that the plan became "take every contract I can fill, dig a big pit to find ore, buy whatever gives more taps". In phase 5 ("tier-3 contracts ... a steel drill mines them") I bought a steel drill at shift 21 and dug deeper for silver, crystal and platinum. I never got enough of any of them for a tier-3 contract.

## Key moments

- **Shift 1, clay hunt.** The help says to mine the top block and that clay exists, but not where it is. Dirt gives nothing. Clay turned up under dirt at depth 1. Then most clay squares gave "Too steep: a neighbour is more than 1 level higher". Their neighbours were at 0 and the square was at 1, which I read as allowed. By trial I found the real rule: a square can only be dug if every neighbour is at least as deep as it is now. Stone at depth 0 (which a level-1 camp cannot mine), fog squares and camp ground all count as "higher" and block digging forever. About 150 taps (shift 1 and half of shift 2) went into 10 clay.
- **Shift 2 to shift 4, fast upgrades.** Once stone was mineable, the second upgrade took two shifts. Level 3 at shift 4 felt too quick after the slow clay start.
- **Shift 4 night, rain.** "It rained: 42 low square(s) filled." Half of the pit I had just dug came back as dirt and clay. The help does mention rain, but in a wall of text. Over the run it rained about 1 night in 5 and refilled 60-100 squares each time (shifts 17, 23, 24, 28, 29, 31, 45, 52, 57). In mid-game it felt like a treadmill: a good share of each shift went into re-digging fill.
- **Shift 6, first market.** Three tier-1 contracts (stone 100 for 50, clay 20 for 20, hay 20 for 20). I made 20 hay at once and delivered. The goals line skipped from phase 3 to phase 4 even though I had not done its "buy an iron drill" step. Nice, but surprising.
- **Shift 12, first miner (200).** I expected "+125 taps a shift" from "Miners ... give 125, 135, 150 ... taps a shift". I got 125 in total, so +25. The extra mouths showed up at once in the upkeep line (1 food per miner).
- **Shift 15, tools.** Pickaxe (60) and auger (120). The pickaxe doubled every yield. It was the best purchase of the run and the one that made stone and clay contracts pay. The auger (2-level steps) is what let the pit pass about depth 7. Filling a contract at that market refreshed the board, and my next `fill t1-hearth` failed with "The market does not trade that item that way". It took a re-read to see the contract had simply gone. The same thing happened at shift 60 with `take t3-stone`.
- **Shift 15 to shift 19, first raids.** The first marauder (a captain) arrived the night of shift 15. The view listed my normal choices (deliver, load ...), but every one was refused with "Marauders are on the map ... 'round' ends a round". The map showed no marauder and the list had no "round" choice. With no guards there was nothing to decide. I pressed `round` 9-12 times until "turned away". The palisade (15 wood) was gone after each turn-away, so every raid cost 15 wood and a lot of key presses.
- **Shift 20, phase 5 and the coal wall.** The smelter had stood since shift 5, but I had never loaded coal. The first night it made only 4 ingots. Coal was scarce for the rest of the run (the market does not sell it), and bronze stalled on it at the end.
- **Shift 42 night, cave troll.** "A cave troll smashed its way out at 8,23 (now 14 deep)." I had no troops, and defenses do not stop it. 12 rounds of `round`, then "tore down 2 upgrade(s)": the smelter and a camp level (4 → 3). I rebuilt both in a few taps with stock on hand (3,000 coins, ingots), so it stung but did not threaten the run.
- **Shift 53 night, 2 marauders got in.** They stole 10% of most stacks (100 stone, 22 clay, 6 copper ingots ...) and again tore down the smelter and a camp level. This was the only time a loss felt like a mistake of mine: I had 2,500 coins and no guards. I then built a barracks and 3 guards (shift 57).

## How it ended

Not lost. At shift 60 I had 3,121 coins, a level-4 camp, 6 miners, 3 guards, defenses 2/4, and plenty of food and wood. The run never came close to ending. Food and wood were never short for more than a moment. When wood ran low after the trees in reach were gone (about shift 43), the market sold 100 wood for 80 coins.

## Confusing

- **Shift 1-3: the level rule.** "a square can only be mined if none of its four neighbours is more than 1 level higher" reads as "a 1-level step is fine". In play, a square at depth 1 with neighbours at 0 cannot be dug. The rule seems to count the depth after the dig. That fog squares, camp ground and unmineable stone count as walls was nowhere stated. It cost me most of my first two shifts.
- **Shift 12: "Miners give 125, 135 ... taps a shift".** Total, not extra. With that known, miner #2 (300 coins for +10 taps) and #6 (700 for +20) are poor buys. I bought them anyway because there was nothing else to spend on.
- **Shift 15-16: raid screen.** The view shows no marauder on the map and offers no `round` in the numbered choices, but refuses every listed choice until you type `round`.
- **Shift 36 and 39: depth letters.** At depth 10+ the map prints `Ha`, `xf`, `Hi` .... The legend says "what is on it, then its depth" and never says that letters are depths. I first read `a` as a square with no apples (the legend uses `a` for that).
- **Map letters that overlap.** `H` is both hard rock and saw house. `a` is both "apple tree with no apples" and depth 10. `U` appeared at 11,12 deep in my pit (`Uc`), and the only `U` in the help is a trench, which I never built.
- **Shift 6: phases advance without their stated step.** Phase 3 said "Buy an iron drill ..., take a tier-1 contract, and deliver it". I reached phase 4 without a drill. (Fine, but it made me unsure the goals line meant what it said.)
- **Shift 14: "No taps left this shift" with 16 taps left.** The area dig I asked for cost more than 16. The message should not say "no taps left".
- **Shift 57: swords.** `buy sword 3` gave "Trade a whole number of lots, 1 or more". `buy sword 1` worked. A second `buy sword 1` gave "You already have one, and another would add nothing", yet each guard needs a sword. I worked around it with `make sword`.
- **Smelter order.** "Tin smelts only beside copper, half of each, into bronze". My smelter kept making copper ingots out of the copper ore and leaving the tin. From shift 57 to 60 I could not tell how to load it so it made bronze, and the bronze contract stalled at 29/40.
- **Where to find things.** The pit's possible depth is set by how far its centre is from fog, camp ground and the map edge (my west pit is boxed in by x = 0 and the camp at x = 16). Nothing in the game says so. I only worked it out from failed taps.

## Tedious or automatic

- **Digging.** Most of every shift was the same job: dig the shallowest diggable squares of a big rectangle, again and again, to keep the cone open and re-dig rain fill. By hand that is 100-200 `tap X,Y` per shift. I automated it. Area digs help with typing, but they cost about 1 tap per square until there are several miners (51 taps for 50 squares with 1 miner).
- **Raids.** Each raid was 8-12 `round` presses with nothing to decide (shifts 16, 20, 36, 40, 42, 43, 51, 54, 56). With no troops there is no choice to make. I only hired guards at shift 57.
- **Stone contracts.** Stone 1 per tap (2 with the pickaxe) for 0.5-0.7 coins each. Delivering 100 stone at shift 7 meant 100 taps of the same thing. Later the 1,000-stone "city wall" contracts (shifts 18, 33, 42, 45, 57) were filled almost for free from what the pit gave anyway, so they were automatic money.
- **Shifts 45-60.** Once the cone hit its limit (depth 18) the shifts were all the same: dig, raid, sell, repeat. Silver stayed at 15/30 for the last 8 shifts because no reachable square held more. I let that contract run out.

## Interesting

- **Shift 15: pickaxe vs. auger vs. saving for a miner** (214 coins). This was a real choice, and the tools were clearly right.
- **Shift 24: fill the 300-stone contract now (200 coins) or keep the stone for the 1,000-stone one (600 coins).** I filled it and was still on time for the big one at shift 33.
- **Shift 48: fill the road (200 clay) or keep the clay for the town contract due in 5 shifts.** I filled the road and just made the town at shift 51 by digging clay on purpose.
- **Shift 30-39: spend on miners or keep coins as score.** The help says the score is the coins held at the end. Each miner cost more for less (+15/+15/+20 taps for 400/500/600/700). I bought them all to see. By shift 60 I doubt miners #4-#6 paid back their 1,800 coins.
- **Shift 53: losing 10% of every stack to two marauders.** This was the one moment that made me rethink: barracks and guards, not just palisades.

Brief questions, in short:
1. **Decisions:** real choices came at market days (about every 3 shifts) and in tool and contract picks. Between markets, digging was one obvious move repeated.
2. **Challenge:** upkeep never bit. Rain was a nuisance, not a threat. Raids and the troll cost upgrades and stock but were easy to repair with the coins I had. Nothing threatened the run. It got easier as money piled up.
3. **Miners:** see the table. #1 felt fine. #2 onward felt overpriced for +10-20 taps.
4. **Pacing:** shifts 1-6 were fast (aside from the clay hunt). Shifts 7-20 were steady contract work. Shifts 45-60 dragged (no depth gain, no tier-3).
5. **Money:** 511 / 74 / 3,121 at shifts 20/40/60. Spent on drill, pickaxe, auger, steel drill, 6 miners, wood and swords. After shift 45 there was nothing worth buying, and coins just piled up.
6. **Wrong-looking:** see below.

## Possible bugs

- **Shift 16 (and every raid).** While marauders are on the map, the view does not show them and does not list `round`, but it lists choices that are then refused.
- **Shift 42 night.** The troll's last reported position was 14,16, two squares from camp 1's ground (x 16-18). It still "tore down 2 upgrade(s)" when the 12 rounds ran out.
- **Shift 50 night.** "The marauders (2) were turned away" with defenses at 1/4. The help says defenses turn away one per level.
- **Shift 57.** `buy sword 3` was refused as "not a whole number of lots". A second `buy sword 1` was refused as "would add nothing", although guards each need a sword.
- **Shifts 15 and 60.** After a `fill` refreshed the contract board, a `fill`/`take` for a contract that had just disappeared gave "The market does not trade that item that way" instead of saying the contract is gone.
- **Shift 14.** "No taps left this shift" when 16 of 125 taps were left (the requested area cost more).
