# Cosy Miner — Game Design Doc (v0.3)

Title: **Cosy Miner** (owner, 2026-12-03; note 0097; "Mining Game" was the working title, and the old game under Other versions keeps it). A turn-based roguelike for Android and iOS. The player looks down on a 32×32×32 cube from above. Camps light the ground around them; the rest is fog. Shift by shift, the player gathers from the surface, digs a terraced pit under the level rule, and pushes camps out into the dark, while feeding the crew.

**How to read this doc**
- **[Decided]** marks a choice the designer (Matt) has made. Do not change these without asking.
- **[Default]** marks a proposed starting value or rule. These are expected to change in playtesting, and every number here must live in data files, not in code. The new game's numbers are in `src/data/frontier.ts`.
- Numbered questions ("question 147") are rows in `docs/owner-questions.md`.

**What changed from v0.2** (owner, 2026-11-22: "Lab 2 becomes the game", "Keep shifts", "Remove both"; plan `docs/plans/lab2-becomes-the-game.md`; decision notes 0053 to 0056). The game is UI lab 2, made the game:
- **Fog of war:** camps light a circle, ground once lit stays greyed, the rest is dark.
- **The surface:** grass, trees, apple trees and roaming animals, gathered with a tap; clay just under the ground.
- **Camps** are placed on level ground, upgraded to see further and dig harder rock, and demolished; a recipe book shows what things cost.
- **Shifts of 100 taps**, every tap costing 1, with upkeep in wood and food; hunger is the only harm.
- **The old hazards** (slumps, water, lava, gas, explosions), tells, AP, fuel and crafting are gone for now. Wall slumps and supports are gone for good (question 153, decision note 0053). Fuel and depth bands come back first.

v0.2 is in the git history, as v0.1 is.

**Coming next: progression in five phases** (owner, 2026-11-23; plan `docs/plans/progression-phases.md`, decision note 0061). A run of 100 shifts, from placing camps on the surface, through farming and planning the pit, to contracts in three tiers paid in coins at a market. It changes, with the owner's approval, what each camp level mines and where camps may stand (sections 2 and 6), what the smelter is for (section 6), and how a run ends (sections 5.1 and 8). This doc's rules below are what is built; each section changes as its part of the plan is built.

---

## 0. The story: the Old Hold [Decided]

The owner, after the 0.26.0 build: "Let's go with old hold. On your grandpa's death bed he relates the story of lost treasures and beseeches you to reclaim the lost glory of the family."

- **The story** (the owner's own words, after the first draft): when the player's grandfather was young the family lived in the valley past the last town, and found many treasures and valuable ores in its fertile soil. Then floods washed the valley away and buried everything in soil and rock; the family ran with what they could carry, and left the family's relics and the keystones of the old hall in the deep. On his last night the grandfather asks the player to go back, light the camps again, dig until they find what is theirs, and bring back the family's name. The player has one camp, a rusty shovel, and the run's 100 shifts before winter closes the pass.
- **What it explains:** everything is buried because the floods buried it (and rain and water are still hazards: sections 4.4, 4.5); the heirlooms and keystones are the family's own (never sold, never asked for by a contract: section 3.5); the run's length is the season. Dragons and marauders are the valley's dangers now, not what drove the family out.
- **On screen** (`src/app/lab/story.ts`): a brand-new run opens with the story, four short pages over the whole screen: a tap turns the page, the last tap starts the run, Skip ends it. It is told on the first launch and after New run, not when a saved run is carried on. The relic's and the keystone's info lines name them as the family's. The story changes no rule.

## 0a. Accomplishments and family glory [Decided; the list and numbers Default]

The owner, after the 0.26.0 build: "We also need a accomplishment system." Asked, the owner chose **per run**, each worth **family glory**.

- **The list** (`FRONTIER_FEATS`, 24 of them; a hoard of the old hold opened is 30, since engine 0.36.0): a second camp (5 glory); a camp at level 2, 3, 4 (5, 10, 20); a smelter (5); 1, 5, 15 contracts delivered (5, 10, 20); a square dug 10 or 20 deep (10, 25); a deep camp (15); a worker hired (10); 6 miners, a full crew (15; it was 4 miners until engine 0.35.0); a dragon beaten with troops (15); marauders turned away (10); a fortress (20); 500 or 2,000 coins held (10, 30); an heirloom brought up (20); a keystone brought up (40); both keystones (40); all 8 heirlooms brought up (60); the run seen through to its last shift (20). 420 glory in all.
- **Earning:** each is earned once a run, by the action that does it; the run's state keeps them (`feats`; the engine's feats.ts), so they are saved with the run and a new run starts with none.
- **Glory and standing:** a run's glory is the sum of its accomplishments'. The family's standing follows it (`FRONTIER_STANDINGS`): Forgotten (0), Remembered (30), Respected (90), Renowned (170), Restored (260).
- **On screen:** a gold toast over the map when one is earned (a tap, or 4.5 s, sends it away); the contracts card lists them all, earned or not, with the run's glory and standing; the end-of-run banner gives the glory and standing with the coins. The best glory of any run is kept on the phone and shown in the card.

## 0b. The tutorial [Decided; the words Default]

The owner, after the 0.26.0 build: "we need a short tutorial mode." Asked, the owner chose a **guided first run** that teaches **the basics**, with a one-time tip when each later thing first shows up.

- **The steps** (`TUTORIAL_STEPS`, src/app/lab/tutorial.ts), on the player's own first run, one at a time in a card over the map: gather; dig; press and hold to dig a 3 × 3; End shift (and upkeep); save up for a camp; place it; upgrade a camp; take a contract. A step is done when the run says so, and a step already done is passed over, so the tutorial never takes the game over. The button a step is about (End shift, ⊕, 🎯) has a pulsing gold ring.
- **When:** it starts when the story ends on the first run ever. Skip ends it; "Replay the tutorial" in the contracts card starts it again. Its step is kept on the phone.
- **Tips** (`TUTORIAL_TIPS`): one sentence, once ever, with "Got it", the first time there is a dragon, a fire in the light, a flood, a raid, or a level-2 camp with no smelter.
- **Options** [Default] (owner, after the 335 build: "Let's add an options chip with more info, tutorial, and change log summarized"): an ⚙ Options chip, first in the row of counts, opens a card with three parts. **About:** the version and build, the seed, the shift, and how to play in five lines. **Tutorial:** "Replay the tutorial" (also still in the goals card) and the rotating tips, one at a time with "Another tip". **What's new:** each engine version's changes in a few short lines, newest first (`src/app/lab/changeLog.ts`; a test fails until the newest entry names `ENGINE_VERSION`). It changes no rules.
- **Minimize, and the ?** (owner, after the 0.27.0 build: "Need to be able to minimize the tutorial card into a ? above the end shift button. It becomes just a tip rotation after the tutorial"): the card's – button folds it into a round ? just above End shift; the ? brings it back, and it stays minimized over a reload. Once the tutorial is over (finished or skipped) the ? stays, and opens the tips (`ROTATING_TIPS`, 13 of them): one at a time, "Next tip" for the next, round and round, starting where it was left. A one-time tip still opens the card by itself.
- It is the game only (not Lab 2), and it changes no rule.

## 1. Pillars

1. **Every tap counts.** A shift has only so many taps, and the crew must eat. Each tap is a choice between gathering, digging and building.
2. **The pit is the plan.** No square may be mined more than one level below its neighbours, so every level down costs a wider pit. The shape the player digs is the strategy.
3. **Light is earned.** The world is dark until a camp lights it. Where to put the next camp, and when to upgrade one, decides what the player can reach.
4. **Deterministic and seeded.** The same seed and the same inputs always produce the same run.

## 2. Core decisions [Decided]

| Topic | Decision |
|---|---|
| World | One 32×32×32 cube, seen only from above: each of the 32×32 squares shows what is on it and its top block. The player mines from the top down by tapping a square (section 3) |
| Level rule | A square's top block may be mined only if, afterwards, that square is no more than 1 level lower than each of its 4 face neighbours (section 4.3) |
| Visibility | **Fog of war** (owner: "Lab 2 becomes the game"). Camps light a circle around them. A square once lit and now outside every circle is shown greyed and cannot be mined; a square never lit is dark (section 3.4) |
| Genre | Resource gathering and management; roguelike |
| Pacing | **Turn-based, in shifts of [Default] 100 taps.** Every tap that does something costs 1 (owner, questions 145 and 146: "Fixed number of taps"). End shift moves the world on (section 4) |
| Player | No avatar. A tap on a lit square takes what is on it (an animal, grass, an apple, a tree) or mines its top block. An abstract **crew** does the work (section 5) |
| Hazards | **Coming back** (owner, 2026-11-24; plan `docs/plans/hazards.md`, decision note 0064): rain fills low spots, water and gas from depth 4 (a pump drains water; gas blasts and starts fires, put out with a tap), dragons (troops beat them in a morning encounter), marauders (camp defenses turn them away). Until each is built, none is in play. Wall slumps and supports stay retired (question 153, section 10) |
| Harm | **Going short only**: each item of upkeep that cannot be paid costs [Default] 10 taps of the next shift (owner, after the 0.22.0 build: "We don't need crew life anymore"; section 5). There is no crew health |
| Base | **Camps** (Lab 2's): placed on a level 3×3 of lit ground **in the top three levels** (depth 0 to 2; owner, 2026-11-23), upgraded to see further and dig harder rock, demolished once other camps cover them. A base camp mines only dirt and clay; ore, crystal and relics need tools (section 6). The recipe book shows what each costs |
| Win condition | **A run lasts 100 shifts** (owner, 2026-11-23: "100 shifts or crew lost"), or ends sooner when the player closes the mine (question 152); the crew is never lost (owner, after the 0.22.0 build). The coins held at the end are the score [Default; question 170]; contracts in three tiers pay most of them (section 8) |
| Meta-progression | Unlocks only (new options between runs); no permanent stat upgrades. **Nothing is kept between runs** (owner, on the contracts plan: "every game is contained in a run"; section 9, note 0136) |
| Platforms | Android and iOS |

The level rule, the cube, determinism and meta-progression rows are unchanged from v0.2. The Visibility, Pacing, Player, Hazards and Base rows changed with the owner's "Lab 2 becomes the game" and the answers to questions 145 to 153; Harm is new.

## 3. The cube and the surface

### 3.1 Cube, squares and depth

- **Coordinates:** `(x, y, z)`, each 0–31. `z = 0` is the top layer and `z = 31` the bottom. "Down" means increasing `z`.
- **Generation:** fully determined by a seed, once at the start of a run. The cube is fully three-dimensional under the surface: rock, ore veins, caverns and pockets are placed in 3D as before.
- **Squares** are the 32×32 columns `(x, y)`. The player acts on squares only.
- **Depth:** how many blocks have been removed from a square. Every square starts at depth 0; its **top block** is the block in layer `z = depth`. Mining removes the top block and lowers the square by 1.
- **Breaking into a cavern or pocket:** the space under the mined block collapses to rubble, so the square still goes down exactly 1 level.
- **The sides** are not squares: an edge square has 3 face neighbours, a corner 2, and the level rule ignores the wall.

### 3.2 The surface [Default]

- **Plants grow only on dirt** at the surface: never on stone, coal or other rock (owner, after the PR #126 playtest).
  - **Trees stand in forests** (owner, on build 293: "make trees more clumped together like forests"; note 0100; engine 0.34.0; every number [Default], `FRONTIER_SURFACE`): 7 forests, each grown a square at a time from a random square to between 20 and 38 squares, a ragged solid shape; each of its squares holds a tree with chance 0.92. 6 more trees stand alone. About 165 trees a world, as before. (Until engine 0.34.0: 22 clumps of radius 2, a tree on each square with chance 0.55.)
  - **Bare dirt is paths** (owner: "Plain dirt should be like paths across the landscape"): 3 paths cross the map from one edge to the opposite one (left to right, top to bottom, left to right), each step a square on or, 1 time in 4, a square sideways. Nothing grows on a path at the start, and a path cuts through a forest. Every other square of dirt is grass with chance 0.98 (it was 0.65, bare dirt speckled everywhere). **A path stays bare** (owner, on build 294, question 208: "Stay bare for good"; note 0101; engine 0.35.0; `FRONTIER_SURFACE.grassOnPaths`): the world keeps which squares are path, and the grass that spreads onto open dirt (section 4.3) never spreads onto one. A sapling or a crop may still be planted on a path, and it is dug like any other square. (In engine 0.34.0 paths greened over in a few dozen shifts.)
  - **Forests and paths make their ground soil:** stone on top under a forest or a path becomes dirt, so a forest is whole and a path unbroken (about 85 of a world's 310 squares of surface stone). Ore and other rock stay.
  - **Apple trees:** [Default] 10 are scattered, each with 3 apples: every world has all 10 (owner, after the 0.23.0 build: "Let's do a floor of 10"), drawn until each stands on a free square of dirt off the first camp. Until engine 0.24.0, 10 draws placed one only where the square was free, so a world had 2 to 9.
  - **Grass** grows on most of what is left (chance 0.65).
- **Animals:** 8 roam the open ground at the start. They never stand on a tree, in a pit, or on another animal. They move only at End shift (section 4.2).
- **No timber-root and no coal at the surface:** timber-root became dirt (owner: "Let's get rid of the roots square"; "Wood is timber"), and the game places no coal in layer 0 (question 140).
- **Clay** lies in blobs in layers 1–3, in place of dirt and stone.
- **The first camp** is free. It stands on the 3×3 within 4 squares of the middle whose ring holds enough wood and grass for a second camp; among those, the one with the most dirt on top wins, then the one nearest the middle.
- **Wood at the start** [Decided: at least 25; how it is met Default]: a new map has at least 25 wood standing within reach of the first camp, counted at 2 a tree (owner, on build 341: "Let's make sure there is at least 25 wood available within the range of the first camp"). Where the map has less, trees are added to the ring until it does, beside the trees already there first; the camp does not move. `FRONTIER_START_WOOD`; note 0114, question 226.

### 3.3 Depth bands [Default]

The cube keeps its bands; they shape where things lie. Ore, crystal, gems and the family's heirlooms lie deep, behind the higher camp levels.

| Band | Layers | Materials |
|---|---|---|
| Upper | 0–3 | Dirt, stone, coal (none in layer 0), clay (layers 1–3) |
| Middle | 4–11 | Stone and hard rock, iron, copper |
| Deep | 12–31 | Hard rock, crystal, platinum, silver, gold, rubies, sapphires, emeralds, heirlooms, keystones |

The old bands' hazards (water and gas pockets, lava, unstable ore) are not in play for now (section 10).

### 3.4 What the player knows

- **Lit squares** (inside some camp's circle) are shown: their depth, their top block, what grows on them, and any animal.
- **Greyed squares** were lit once and are outside every circle now. They are shown as last seen, greyed, and cannot be mined.
- **Dark squares** were never lit: nothing is known of them.
- **Under the top**, nothing is known until it becomes the top.
- No legal action or forecast depends on something the player has not been shown.

### 3.5 Block types [Default]

| Block | Yields | Mined by |
|---|---|---|
| Dirt | — | a camp of level 1 |
| Rubble | — | a camp of level 1 |
| Clay | Clay | a camp of level 1 |
| Stone | Stone | a camp of level 2 |
| Coal seam | Coal | a camp of level 2 |
| Hard rock | Stone | a camp of level 3 |
| Iron / copper ore | Raw iron / raw copper | any camp, with an iron drill (or a steel drill) |
| Crystal | Crystal | any camp, with a steel drill |
| Platinum ore (`unstableOre`; owner, after the 0.31.0 build: "Rare ore needs a name"; asked, platinum) | Raw platinum (`rareOre`) | any camp, with a steel drill |
| Tin ore | Raw tin | any camp, with an iron drill (or a steel drill) |
| Silver / gold ore | Raw silver / raw gold | any camp, with a steel drill |
| Ruby / sapphire / emerald | The gem | any camp, with a steel drill |
| Heirloom (`relic`) / keystone | The family's own: a goal, never sold | any camp, with a steel drill |
| Sealed rock, bedrock | — | never |

**More ores and three gems** (owner, after the 0.28.0 build: "Let's do the ores and three gems. Don't change the tool ladder, just fit the new ores and gems into the existing. They should sell for contracts."; `FRONTIER_ORES`, every number [Default]). Each world gets, grown through plain rock with a generator of their own:

| Block | Veins | Cells a vein | Depth |
|---|---|---|---|
| Tin ore | 30 | 4 to 8 | 4 to 11 (with iron and copper) |
| Silver ore | 20 | 3 to 6 | 12 to 24 |
| Gold ore | 14 | 2 to 5 | 16 to 31 |
| Ruby | 14 | 1 | 14 to 31 |
| Sapphire | 12 | 1 | 18 to 31 |
| Emerald | 10 | 1 | 22 to 31 |

**Deeper veins** (owner, on build 387, after a count of what a run mines: "Do the suggested and even more coal at the deeper depths. We need more coal for smelting all the ore."; `FRONTIER_DEEP_VEINS`, every number [Default]; question 243, decision note 0126). Each world gets these as well, grown the same way with a generator of their own, so nothing above moves:

| Block | Veins | Cells a vein | Depth |
|---|---|---|---|
| Coal seam | 80 | 4 to 9 | 12 to 24 |
| Crystal | 5 | 2 to 3 | 9 to 11 |
| Silver ore | 5 | 2 to 3 | 9 to 11 |
| Crystal | 25 | 2 to 5 | 12 to 19 |
| Silver ore | 14 | 3 to 6 | 12 to 19 |
| Platinum ore | 12 | 2 to 4 | 12 to 19 |

A smelter burns 1 coal for every 2 ore, so a world's coal now covers its iron, copper and tin.

The tool ladder is unchanged (owner's choice, "Split by depth"): the iron drill mines tin; the steel drill mines the rest. All of them are sold at the market and asked for by contracts (sections 7 and 8).

**The family's heirlooms** (owner, after the 0.28.0 build: "Family heirlooms are good with the key stones and no contracts for those, they are just game goals"; asked, "The relics, renamed"; "Glory only"). The 8 relics are the family's 8 heirlooms, each with a name (`FRONTIER_HEIRLOOMS`: Grandfather's pocket watch, the family seal, ...), named in the order they are brought up; the item's id is still `relic`. With the 2 keystones they are goals: bringing them up earns glory (section 0), the hint names each one found, and the contracts card lists those found. They are never sold, no contract asks for them, marauders never take them, a gas blast never destroys them, and a pickaxe never doubles them.

(Progression plan section 2.2, owner 2026-11-23: "You can't dig hard rock or ore unless your camp is upgraded"; the base camp mines neither rock nor coal.)

Every block costs one tap, whatever it is.

## 4. Shifts

A run is a sequence of **shifts** (owner: "Keep shifts").

### 4.1 The player's turn

- **Taps:** [Default] 100 a shift (`FRONTIER_SHIFT.taps`; owner, after the playtest of PR #146: "100 turns per shift").
- **What costs a tap:** every action that does something costs 1 tap. That covers mining, cutting grass, felling a tree, picking an apple, catching an animal, and placing, upgrading or demolishing a camp. An action that does nothing (a tap in the fog, a block too hard or too steep) costs nothing.
- **No taps left:** every action is refused until End shift.
- **End shift** can be pressed with taps left; they are lost.

| Tap on a lit square | Gives |
|---|---|
| An animal on it (even on a camp's ground) | 1 animal |
| Grass | 1 grass |
| An apple tree with apples | 1 apple a tap |
| A tree, or an apple tree with no apples | 2 wood |
| Nothing growing, and the level rule and the camps allow it | The top block's yield (section 3.5) |
| Flooded (hazards plan section 2), with a pump in the store | Sets the pump there |
| A pump | Picks it up again |
| A fire (section 4.6) | Puts it out |
| A dragon (section 4.7) | Nothing: only troops beat one, in its morning encounter |

### 4.2 End shift [Default]

In this order:

1. **Animals:** each takes 3 steps to an open face neighbour (and in the day each wanders: it rests for 1 to 4 taps of any kind, then steps to an open face neighbour and rests again; owner, on build 302). Every 3rd shift a new one walks in at the map's edge, while there are fewer than 8 (question 149).
2. **Apples:** an apple tree picked bare has its 3 apples back 5 shifts later (question 150).
3. **Trees** (owner, question 157: "Trees regrow slowly"): a felled tree leaves a stump, and the same kind of tree grows back on it 15 shifts later; an apple tree comes back with its 3 apples. A tree grows back unless the ground directly under it is mined (owner, after the playtest of PR #146): nothing grows back on a square mined since, because mining digs the stump out, and its ring goes from the map at once (owner, after the playtest of 8842e83). A camp built over a tree leaves a stump, and a stump under a camp waits: it grows back once the camp is demolished. Where an animal stands on the stump, it waits a shift more (decision note 0058).
4. **Grass** (owner, after the 0.20.0 build: "Grass should grow on any open dirt space"): a square whose grass was cut grows grass again [Default] 4 shifts later (`FRONTIER_SHIFT.grassRegrowShifts`), if it is still open then; otherwise it waits a shift more. Every other open square comes up in grass with a [Default] 10% chance a night (`FRONTIER_SURFACE.grassSpreadChance`). Open means dirt never dug with nothing on it: no plant, stump or sapling, crop, mushroom, building or camp (an animal may stand on grass). Mining a square ends its wait. (Until engine 0.21.0 cut grass needed grass beside it, so a patch cut bare stayed bare: question 174.) Grass burns, so a fire in a meadow spreads further.
5. **Saplings** planted grow like a felled tree's stump (section 7a).
6. **Upkeep** (owner, question 147: "Food and wood"):
   - 1 wood every shift;
   - 1 food every 2nd shift, and 1 more for each miner and each guard: 3 grass, else 1 hay, else an apple, else a crop, else a ration (bought at the market, [Default] 1 coin; owner, on build 320: "apples, crops, bought rations, sheep"; note 0107), else an animal from the store, never one in a pen (questions 155, 158, 175 and 217; decision note 0057);
   - 1 more wood every 4th shift for each camp after the first.
7. **Pens breed** (section 7b), once the upkeep is paid: the crew eats first.
8. **Going short:** each item of upkeep that cannot be paid costs [Default] 10 taps of the next shift (`FRONTIER_SHIFT.tapsLostPerUnpaid`; section 5).
9. **Fires** spread and burn out their squares (section 4.6).
10. **Pumps** drain [Default] up to 12 squares of their flood each: a whole flood (section 4.5).
11. **Dragons**: a new one may come (section 4.7). One on the map attacks in the morning, in rounds, not in the night.
12. **Marauders** may come for a camp (section 4.8): the raid is played in rounds in the morning.
13. **Rain** (hazards plan section 1; owner, 2026-11-24): on [Default] 1 night in 5 it rains (`FRONTIER_RAIN`). Each **low spot** (a dug square that no face neighbour is deeper than, and that at least one is shallower than) is filled with a [Default] 1 in 2 chance: one block of clay (1 in 3) or dirt goes back on top, so it is 1 shallower. What was on top is buried, not lost. A camp's ground, flooded squares and burning squares are never filled. The level rule still holds after it. Dug does not go down.
14. The next shift starts with a full set of taps.

### 4.3 Mining and the level rule [Decided; numbers Default]

- Only a square's top block can be mined, and only once nothing grows on it.
- **The level rule** (owner: "After mining, at most 1 step"): after the mine, the square must be no more than 1 level lower than each of its face neighbours. Going deep means digging a terraced pit, about one more ring of squares a level. **The auger** (owner, after the 0.58.0 build: "Can we add a drill that lets you go down two blocks?"; asked, "Steeper pits"): while the store holds one, the player's own digging (a tap, the miners' 3×3 dig, a blast) may leave a square up to 2 levels lower than each face neighbour, so pits can be narrower. One tap still digs one block. Gas, a cave troll and a deep camp's sink keep the 1-level rule. It is made in the recipe book at a smelter, or bought at the market once a camp is level 3 (asked, "Market and recipe"); its cost, price and step are [Default] in `FRONTIER_AUGER` and `FRONTIER_RECIPES`. Filling still refuses a square with a deeper face neighbour. On the map, a drop of 2 levels gets a deeper shadow than a 1-level step.
- **The camps' levels and the tools:** a block can be mined only if a camp whose circle covers the square has a level that mines it (section 3.5). Where several camps cover a square, the best level counts. A block no camp level mines (ore, crystal, relics) can be mined on any camp's lit ground while the store holds a tool that mines it; a tool does not help with a block a camp level mines. A refused tap names one thing: the camp level, or the tool.
- **A camp's own 3×3 is never mined.**
- **Filling with dirt** (owner, after the 0.17.0 build: "Fill any square with dirt as a move. No resource restrictions. Height restrictions still apply."): the 🔨 tool's 🟫 Dirt choice puts one block of dirt on top of a lit, dug square, for 1 tap and nothing else. The level rule holds: a square cannot be filled while a face neighbour is deeper than it (fill that one first). Not on a camp's ground, a building, water, fire or a dragon. What was on top is buried, not lost.
- **The order of the checks:** a tap the level rule forbids says so ("too steep") before saying a block is too hard, so an upgrade never promises a block the level rule still forbids.

### 4.4 Undo

Undo takes back the player's own actions within the current shift, newest first, and gives each one's tap back (question 151). Catching an animal and picking an apple cannot be undone (owner, question 141: "animal and apple harvest cannot be undone"). End shift and closing the mine cannot be undone, and nothing before them can.

### 4.5 Water and the pump [Decided: depth 4; numbers Default]

The owner (2026-11-24): "You can hit water starting at level 3. It fills the area and you need to purchase a pump to remove it by clicking it and waiting." Water starts at depth 4 (question 181). Plan: `docs/plans/hazards.md`, section 2.

- **Showing depths** (owner, after the 0.31.0 build: "Need a mode that prints the level depth of each square"): the # button above ⛏ prints on every lit, dug square how many levels below the surface it is (nothing on undug ground), and the hint gives the deepest. Tap it again to hide them. Screen only.
- **Showing what can be dug** (owner, after the 0.31.0 build: "Let's have a mode that highlights all dig able squares"): the ⛏ button above Undo edges in gold every lit square a tap would mine now (what a camp or a tool can mine, and not too steep); a square with a plant, an animal, a fire or water on it is not one, since a tap there does that first. Tap it again to hide them. Screen only.
- **A long press gathers too** (owner, after the 0.31.0 build: "long tap to dig should harvest surface resources"): where a tap would gather something on the surface (grass, a tree, an apple, sap, a mushroom, a ripe crop), the long-press dig of a 3 × 3 gathers it, one tap's worth, and does not dig that square in the same press. Each such square costs a tap as a dug one does, under the miners' cap. It never catches an animal. A press that picked an apple cannot be undone (question 141). Its preview washes those squares green.
- **A single tap is careful** (owner, after the 0.31.0 build: "only have water hazards when you are long press mining. Single press is careful. Same for explosions"): a single tap that opens a water pocket lets the water seep away (it is gone, and floods nothing), and one that opens a gas pocket only vents it. Only the long-press dig of a 3 × 3 floods and can explode; its hint says what it set off. Until engine 0.32.0 every mine could.
- **Hitting water:** the cube's middle band (depth 4 and down) holds water pockets. A mine (of a long-press dig) that opens one, leaving its square at depth 4 or more, floods that square and the dug squares joined to it through face neighbours at the same depth or deeper, up to [Default] 12, nearest first (`FRONTIER_WATER`). A camp's ground is never flooded. A pocket opened higher up collapses to rubble, as before.
- **A flooded square** cannot be mined, a camp cannot stand on it, and rain does not fill it. **Water left alone spreads** (owner, on the build of pull request 204: "Water should spread if you don't pump it"; engine 0.42.0; `FRONTIER_WATER.spreadPerShift`, [Default] 1): at each End shift, after the pumps have drained, every flooded square of a flood with no pump on it floods the dug squares beside it (face neighbours) that are as deep as it or deeper, one ring a night; the night's report says how many. A camp's ground is never flooded, and water does not climb to shallower ground (question 221).
- **The pump** (`FRONTIER_PUMP`): [Default] 30 coins at the market, from the start. A tap on a flooded square sets one from the store there (1 tap); a tap on it picks it up (1 tap). At each End shift a pump drains [Default] up to 12 squares of its flood, a whole flood (owner, on the hazards build: "Pump takes too long") (the flooded squares joined to its own), the farthest from it first so what is left stays joined to it, its own square last. Then it comes back to the store (question 184).

### 4.6 Gas and fire [Decided: depth 4; numbers Default]

The owner (2026-11-24): "Pockets of gas can explode starting at level 4. This blows away blocks and starts fires on combustable squares. You need to put out each fire with a click." Plan: `docs/plans/hazards.md`, section 3.

- **Hitting gas:** a mine of a long-press dig (a single tap is careful, and its gas only vents: section 4.5) that opens one of the cube's gas pockets, leaving its square at depth 4 or more, explodes with a [Default] 1 in 2 chance (question 185; `FRONTIER_GAS`); otherwise the gas vents. A pocket opened higher up collapses, as before.
- **The blast** takes the top block off every other square in the 3×3 round the mined square, row by row, where the level rule allows it then (question 193), giving nothing. Camps' ground, flooded squares, and squares with plants or stumps are not dug. A blast that opens water floods as a mine would.
- **Fires** start on everything that can burn within [Default] 3 squares: grass, trees, apple trees, stumps, saplings and camps' ground.
- **Putting a fire out:** a tap on it, 1 tap, before anything else on the square.
- **A fire left burning** at End shift spreads to what can burn beside it, then burns its own square out: grass grows back as cut grass does; a tree or apple tree leaves a stump that grows back as a felled tree's does; a stump or sapling starts its wait again; a camp loses one upgrade a night (the lantern, the pen and its animals, the smelter, then a level; a deep camp keeps its level). A fire on a square no camp lights cannot be put out, so it burns out without spreading (question 195).

### 4.7 Dragons [Decided; numbers Default]

The owner (2026-11-24): "Wandering dragons can eat your sheep and apples and set fire to things. They don't go away until you get a sword and drive them away." Since engine 0.43.0 (encounters PR 4; plan `docs/plans/encounters.md`, section 4; decision note 0112) a dragon is an **encounter**, like a raid (section 4.8), and it is beaten by troops, not by a tap with a sword. The owner chose, asked: it attacks "Each morning", it is beaten by "Troops only", and it makes "3 attacks" a morning.

- **When it comes:** from [Default] shift 20, at End shift, a dragon flies in at the map's edge on [Default] 1 night in 12, while fewer than [Default] 1 are on the map (`FRONTIER_DRAGON`). It does nothing in the night and nothing between taps of the day.
- **Each morning** [Decided] a dragon is on the map (marauders never raid on such a morning [Decided]: owner, on build 361: "Let's never have both happen"; until engine 0.51.0 the raid went first and the dragon waited a day), the day waits and the dragon's encounter is played in rounds, ended with "Next round". It makes [Decided] 3 attacks (`passes`), each of two rounds, and after the third it **flies off the map** [Decided] (owner, on build 361: "Dragon encounter should last until it is defeated or flys away. Sitting in the map noninteractive is weird."; asked when it flies away: "After its 3 attacks"; until engine 0.51.0 it waited at the map's edge for the next morning). So a dragon is on the map only during its own encounter:
  1. **Waiting at the edge** (`circling` in the code). It sits on a square of the map's edge and its target square is marked with a ring. This is the round to deploy troops beside the ring. It is never out of reach "in the air" [Decided]: a troop beside it here strikes it as when it has landed (owner, on build 365: "Let's have the dragon never in the air and always attackable from adjacent ground troops"; until engine 0.52.0 only an archer could).
  2. **Landed.** It lands on the marked square. Troops on the 8 squares round it strike it with a tap on the dragon (an archer from its range). At "Next round" it **breathes**: a roaming animal is eaten; a pen loses one animal; a camp is set on fire and loses one upgrade at once; anything else that can burn is set on fire. Every troop on or beside the square takes [Default] 1 hit from the breath (`strike`), and one with no hits left is wounded as in a raid. Then it flies to the nearest edge and marks its next square.
- **What it goes for** [Decided] (owner, on the build of pull request 205: "It's there to eat all your sheep"; "it should still cause other mischief, it just loses interest after a bit if there are no animals wandering or the animals in camps are heavily protected. Sometimes it still goes for protected animals, but the chance is a lot less."). Each attack, in this order:
  1. **An animal in the open:** while one roams in the camps' light, the nearest (not on a burning square; ties drawn).
  2. **A pen:** with none in the open, it may go for the least protected camp with penned animals, and eats one from the pen. The chance is [Default] 0.4 divided by (1 + the camp's protection) (`penChance`), where protection is the camp's levels of defenses plus its guards, archers and knights at home: 40% at an unprotected camp, 10% with 3 points, 5% with 7.
  3. In either case, [Default] 1 attack in 20 (`campChance`) is the nearest camp itself instead: set on fire, one upgrade lost.
  4. **Mischief:** otherwise it has lost interest. It sets the nearest lit tree or grass on fire, once, and flies off (below).
- **It loses interest** [Decided]: after every breath (its third of a morning too) it looks again for an animal it wants, by the rules above. With none in the open and no pen it dares, it flies off the map at once. On a morning that starts that way it makes one attack of mischief (two rounds: it burns a tree or grass) and then flies off; with nothing even to burn it circles [Default] 2 rounds (`searchRounds`) and goes. So with animals penned at a well-defended camp it costs a patch of fire and is gone; with animals in the open it eats up to 3 and is gone. A dragon that flew off is not beaten (no feat), and another may come as the first did [Default].
- **Beating it** [Decided]: a dragon takes [Default] 6 hits (`hits`). A troop strikes it once a round, for its own strike (section 4.8's table). Hits are shown as pips on the dragon; a dragon that flies off takes its wounds with it, and the next one comes whole. At no hits left it is beaten and gone for good, at once, and the day goes on; the feat is "Dragon-slayer". A beaten dragon **drops loot** straight into the store [Decided: owner, on build 373, "Let's make the dragon drop some loot"]: [Default] 100 coins, 2 gold ingots and a ruby (`FRONTIER_DRAGON.loot`; question 236). One that flies off drops nothing.
- **Troops against a dragon** deploy as in a raid, within 2 squares of their own camp (3 of its middle), and walk to the dragon on their turn [Decided] (owner, on build 356: "It should be you can deploy them to any square withing two of their camp. Then they move on their turn"; note 0119, question 231). Before engine 0.50.0 they deployed on any open square the camps light.
- **A tap on a dragon** in the day does nothing and costs nothing; the hint says only troops can beat it. On the map a dragon is drawn wherever it is, over the fog too, and one off the screen gets a pointer at the map's edge.
- **The sword** (question 187): made at a camp with a smelter from 3 iron ingots and 2 wood, or [Default] 60 coins at the market from a level-3 camp. It no longer drives a dragon off: it is what a guard or a knight is hired with (section 4.8).
- **Before engine 0.43.0** a dragon flew and ate in the night, attacked every 1 to 3 taps of the day, and a tap with a sword drove it off.

### 4.8 Marauders and defenses [Decided; numbers Default]

The owner (2026-11-24): "Marauders can come and steal things from your camps and remove their upgrades and put them back to basic. If the camp has defenses though, they can be turned away. The strength of the marauders depends on how far you have dug. The damage they do depends on what level of defense your targeted camp has." Plan: `docs/plans/hazards.md`, section 5.

- **Defenses** (`FRONTIER_DEFENSE`; question 189): four levels, built one at a time from a camp's panel for 1 tap each, at a camp of level 2 or more (question 194), deep camps too: [Default] a palisade (15 wood), a stone wall (20 stone, 10 wood), a gatehouse (10 iron ingots, 20 stone), and a fortress (40 stone, 20 wood, 10 iron ingots; owner, after the 0.25.0 build: "Even completely repelled if the camp is fortified enough"; asked, "Add a 4th defense level"). A marauder they turn away takes one level with it [Decided: owner, on build 385: "Maybe marauders damage your defenses or downgrade your camp if they reach it. There still should be a reason to turn marauders away before they reach your camp"; the number Default, `FRONTIER_RAID.defenseLostPerTurnedAway`; question 241; engine 0.56.0]. Until then a raid never took them down (question 191).
- **When:** from [Default] shift 15, at End shift, on [Default] 1 night in 10, marauders come for one camp drawn at random (question 188; `FRONTIER_RAID`). Never on a morning a dragon is on the map (one that flew in that night) [Decided]: that morning is the dragon's, and no roll is made (owner, on build 361: "Let's never have both happen"; note 0120).
- **Strength:** drawn for each raid, 1 to 4, with [Default] chances 50%, 30%, 15% and 5% (owner, after the 0.25.0 build: "Let's get randomized strength back into marauders. 1-4 strength with declining probability as strength goes up"; `FRONTIER_RAID.strengthChances`). A fortified camp, with all 4 levels, turns every raid away. (Until engine 0.26.0 strength came from the deepest square dug, 1 to 3.)
- **What is said:** the night says how many are coming and for which camp; each round the hint says the round and how many are coming, leaving and turned away; the round that ends the raid says both numbers (owner, after the 0.28.0 build: "Show strength vs defense in the night message"), what was taken, and the defense that would have turned them away.
- **The raid is an encounter on the map** (owner, on build 305: "Marauders appear on the map and make for a building. You need to deploy troops or defenses... The encounter should be on a different time scale than the daily taps. We don't want a day to end in the middle of an encounter."; plan `docs/plans/encounters.md`, decision note 0105; engine 0.38.0). In the morning after the night's roll, before the market and the day, a marauder for each point of strength stands on an open square of the map's edge that has a way to the camp. The shift is paused: the only thing to do is **Next round** (`endRound`), which costs no tap. Each round every marauder walks [Default] 3 squares (`FRONTIER_ENCOUNTER.marauderSteps`) by the shortest way over open ground (not a tree or water, nor a barricade; mined ground is open however deep, for marauders and troops alike: owner, on the build of pull request 204, "Raiders should be able to go over mined levels so should defenders". On the map one down a pit is drawn smaller and dimmer, and one on ground level has a shadow at its feet). From engine 0.42.0 a camp with no open way to it is raided all the same: the marauders start on open edge squares and get through whatever is in the way (see **Barricades and trenches** below).
- **Turned away:** a marauder that comes within [Default] 2 squares of the camp's middle has arrived. If the camp has any defenses it is turned away, and the camp loses [Default] 1 level of them: so a camp turns away one marauder for each level it had, the first to arrive (a camp with defenses at least their strength still turns the whole raid away; question 211), and is left that many levels lower. Troops that beat marauders before they arrive keep the walls whole. A camp whose defenses fall below the stone wall has no guard dogs until it is built again.
- **Loot** [Decided: owner, on build 385: "you should earn loot for every battle won"; asked: "Each marauder beaten"; the numbers Default, question 240; engine 0.56.0]: each marauder the troops beat drops coins into the store, by its kind: a thief 10, a raider 15, a brute 30, a captain 40 (`loot` in `FRONTIER_MARAUDER_KINDS`). One the defenses turn away drops nothing. A cave troll's and a dragon's loot are in their own sections.
- **Won, and the card** [Decided: owner, on build 385: "We need a victory card after battle"; question 242]: a raid is won if no marauder got into the camp; a troll's raid or a dragon's morning is won if it was beaten. When a battle is over a card says so ("Victory!" when won), with who was beaten, how many the walls turned away and what that cost, the loot, what was won back, what was lost, and who was wounded. Continue, or a tap on the map, puts it away; the tutorial's tip and the market wait behind it.
- **Otherwise** each marauder that gets in steals [Default] 10% of each goods stack in the store as it stands then, rounded down, never coins or tools (question 190; `FRONTIER_RAID.neverStolen`), and tears down [Default] 2 of the camp's upgrades: the lantern, the pen and its animals, the smelter, then levels down to 1. A deep camp keeps its level. It then carries its loot to the nearest edge and off the map. The raid is over when no marauder is left, or after [Default] 12 rounds (`FRONTIER_ENCOUNTER.rounds`), when those left go with what they carry. The strike that beats the last marauder ends the raid there and then, with no round left to end (owner, on build 371: "Marauders are finished but it still says next round and waits"; engine 0.54.0).
- **The barracks and guards** (encounters PR 2; decision note 0106; engine 0.39.0; `FRONTIER_BARRACKS`, `FRONTIER_GUARD`): a camp of level 2 or more builds a barracks from its panel for [Default] 30 wood and 30 stone and 1 tap; it holds [Default] 3 guards, each hired there for [Default] 30 coins and a sword, and 1 tap. Each guard hired, a wounded one too, eats [Default] 1 food whenever the crew eats, as a miner does (owner, on build 320: "I think we should still have food upkeep"; question 213; note 0107; engine 0.40.0). A fire or a raid takes the barracks after the lantern, and its guards with it (question 216).
- **Kinds of marauder** (owner, on build 320: "Let's use the existing images as strengths and multiple raiders can appear in a raid"; note 0108; engine 0.40.0; `FRONTIER_MARAUDER_KINDS`): a raid of strength N brings N marauders (1 to 4, as before), and each is one of four kinds, drawn by weight, with its own picture. All [Default]:

  | Kind | Picture | Strikes to beat | Steps a round | Its strike takes | Weight |
  | --- | --- | --- | --- | --- | --- |
  | Thief | hooded | 1 | 4 | 1 | 4 |
  | Raider | red scarf | 2 | 3 | 1 | 4 |
  | Brute | bearded, with a club | 4 | 2 | 2 | 2 |
  | Captain | hat and eye patch | 3 | 3 | 2 | 1 |

  What each steals, and how a camp's defenses turn them away, is the same for every kind (question 218).

- **Orders in a raid** cost no tap and cannot be undone. A guard that is ready is **deployed** on open ground within [Default] 3 squares of its camp's middle; a fight opens with a **deploy card** that lists the kinds of troop ready and how many of each; the player picks one, the card goes out of the way, the squares it can be deployed on are outlined in light blue, and a tap on one deploys it (a tap anywhere else puts the troop down); then the card is back for the next. The card is a narrow column on the map's left side, so the map stays in view (owner, on build 351). When every troop is out, or the player presses Fight, the combat turn begins; troops held back can be deployed in a later round from the same card (owner, on build 349: "When combat begins, we need a deploy troops card that lists available troops. You select the troop and you can see the squares where you can deploy them. Once you have deployed your troops, you take your combat turn"; note 0118, question 230). A troop just deployed has its whole turn: it may move and strike that round. **A fight is played like a tactical RPG** [Decided] (owner, after build 347: "Let's do it like a tactical RPG"; asked, the owner chose "Move, then act" and all of "Ranges and threat", "Preview and confirm", "Counterattacks" and "Terrain matters"; note 0117, question 229; this replaces the 2 actions a round of note 0116). **Each round a troop moves once, then strikes once**; a strike ends its turn, so it cannot strike and then move. When the round ends the marauders take their turn. A **move** goes to any square it can walk to within its kind's movement ([Default] 5 squares for a guard), stepping between face neighbours and round whatever is in the way. Until the troop strikes, its move can be **taken back** (it stands where it stood, and may move again); a deployment cannot. A **strike** hits a marauder on one of the 8 squares round it (an archer: within its reach). On the screen a picked troop's squares to move to are blue and the squares it could strike are red, with a foe it can strike now in strong red; a tap on such a foe shows what the strike would do (damage, hits left, and what comes back) and a second tap or Strike orders it; a tap on any other marauder shows its way this round and the squares it threatens. Over a troop's head a blue pip shows it can still move and a red one that it can still strike; a troop with neither is done for the round (it is no longer drawn faded: owner, on build 371, "Why are they transparent?"). **Counterattacks** [Decided]: a fighter struck from one of the 8 squares round it, and still standing, strikes back at once, troop or marauder (one leaving with loot too); a strike from further off is not answered, and the dragon neither answers nor is answered. **Terrain** [Decided; numbers Default] (`FRONTIER_TACTICS`): a step between squares of different depth costs 2 squares of movement, for troops and marauders (a marauder's first step of a round is always taken); a fighter on higher ground than its target strikes for 1 more; a tree on the line blocks an archer's shot at anything more than a square off. A marauder out of hits (its kind says how many) is beaten: it is off the map, and what it carried is back in the store. A marauder still coming for the camp that starts its turn with a guard beside it strikes the guard and does not walk; one leaving with loot does not stop. A guard that takes [Default] 3 hits is **wounded**: off the map, and resting [Default] 3 shifts before it can be deployed again (question 210). Guards left when the raid ends go home whole. Troops and marauders do not block each other's way (questions 214, 215).
- **Barricades and trenches** (encounters PR 3, second half; decision note 0110; engine 0.42.0; `FRONTIER_BARRICADE`, `FRONTIER_TRENCH`): two fieldworks, built from the build tool on any square of the surface that is not dug, a tree or water (on grass and stone too: the grass is cleared), and not on another building or a camp. They cost no upkeep and stay until broken. All [Default] (question 220):
  - A **barricade** (6 wood) cannot be walked through, by marauders or troops. Marauders go round it if any open way is left. If none is, a marauder walks up to it and strikes it instead of stepping: it takes 3 hits (a brute or a captain strikes for 2), then it is gone for good.
  - A **trench** (2 stone) can be walked over, but a marauder that steps into one stops there for the round. Troops are not slowed.
  - **Marauders bridge gaps.** A marauder with no open way to where it is going takes the shortest way through things, and where its next step is water or a tree it spends the rest of its round laying planks (or cutting through): from then to the end of the raid that square is open to every marauder. So a moat of water no longer keeps a raid out; it costs each gap one marauder's round. A dry pit costs them nothing. The ground itself is not changed.
- **Archers and knights** (encounters PR 3; decision note 0109; engine 0.41.0; `FRONTIER_ARCHER`, `FRONTIER_KNIGHT`): two more kinds of troop, hired at the barracks, which holds 3 troops of any kinds. All [Default]:

  | Troop | Costs | Hits it takes | Moves (squares a round) | Strikes for | Reach |
  | --- | --- | --- | --- | --- | --- |
  | Guard | 30 coins, a sword | 3 | 5 | 1 | the 8 squares round it |
  | Archer | 40 coins, 10 wood, 2 iron ingots | 1 | 5 | 1 | 3 squares, in any direction |
  | Knight | 80 coins, a sword, 4 iron ingots | 5 | 7 | 2 | the 8 squares round it |

  Each eats 1 food when the crew eats and rests 3 shifts when wounded. A marauder strikes only a troop beside it, so an archer out of reach is safe. In a raid a button in Undo's place says which kind the next tap deploys, and a tap on it goes to the next kind that is ready (question 219).

- **Guard dogs** (owner, on build 367: "Let's have a level of camp defenses come with guard dogs"; decision note 0121; engine 0.53.0; `FRONTIER_DOGS`, `FRONTIER_DOG`): a camp whose defenses are at level 2, the **stone wall**, or more has guard dogs [Decided: asked, "Stone wall, level 2"]. They **fight as free troops** [Decided: asked, "Fight as free troops"]: deployed and ordered like a guard in a raid or a dragon's morning, with no barracks, no hiring and no food. They do not count against the barracks' 3. A raid that wears the defenses below the stone wall takes the dogs with it, until the wall is built again (engine 0.56.0; before that a raid never took defenses down). All [Default] (question 235): [Default] 2 dogs a camp; a dog takes 2 hits, moves 7 squares a round, and strikes for 1 on the 8 squares round it; a beaten dog rests 2 shifts and is then back.

### 4.9 Cave trolls [Decided; numbers Default]

The owner (2026-12-08, on build 373): "Let's have cave trolls demolish a mine able block at level 12 or lower and appear at night." Decision note 0122; engine 0.55.0; `FRONTIER_TROLL` and the `troll` kind of `FRONTIER_MARAUDER_KINDS`; code in `src/engine/frontier/trolls.ts`.

- **When** [Decided: at night, from a square dug 12 deep or more]: at End shift, if some square is dug [Default] 12 deep or more (`fromDepth`), and no dragon or marauders are coming, a cave troll comes on [Default] 1 night in 8 (`chance`; question 238). The troll is rolled for first: on its night no dragon or raid is rolled, so a morning still has one fight or none. Not on the run's last night.
- **The block** [Decided: asked, "Lost"]: it smashes the top block of one such square, drawn at random, and stands in the hole. The block is gone with whatever it held: nothing goes to the store. It never smashes the old hold's masonry, a hoard, a keystone or an heirloom (`spares`; question 239), nor a square under water or under a camp. It smashes only a block that could be mined ("a mine able block"): the level rule must allow it, so no neighbour of the square is shallower and the square ends at most 1 deeper than each of them.
- **The fight** [Decided: asked, "Smash the camp"]: in the morning it is fought in rounds like a raid of one (section 4.8), with the same troops, orders and counterattacks. A troll takes [Default] 8 hits, steps 2 squares a round and strikes for 2. It walks to the nearest camp it has a way to.
- **Defenses do not turn it away** [Default; question 237]: only troops stop it.
- **At the camp** it tears down [Default] 2 of the camp's upgrades (`upgradesTorn`), in the order a raid takes them, and steals nothing. Then it walks back to its hole, and is gone when it gets there (or when the rounds run out).
- **Beaten**, it drops [Default] 60 coins and 2 crystal into the store (`loot`).
- **The combat playtest** has a pit 7 squares square dug 12 deep, 8 squares from its camp, and there a troll comes on 1 night in 3 (`playtestChance`), drawn before the raid or the dragon.

## 5. The crew

There is no avatar. The crew is abstract: it has no position, and it does the work the player taps.

- **No health, no rest** (owner, after the 0.22.0 build: "We don't need crew life anymore. Let's scrap that and the resting."): the crew cannot be lost. Each item of upkeep that cannot be paid costs [Default] 10 taps of the next shift (`FRONTIER_SHIFT.tapsLostPerUnpaid`; owner's choice, "Fewer taps next shift"), never below 0. (Until engine 0.22.0 the crew had 10 health, lost 1 for each unpaid item, rested at a camp to heal, and at 0 the run was lost.)
- **Miners** (owner, after the 0.20.0 build: "Let's add miners to the market. You can hire a miner to add to the crew. You just pay them a annual salary when you hire them. They just need food upkeep."): hired at the market for 200 coins each (owner, after the 0.21.0 build: "Miners should be expensive. Like 200."; they were 80), the salary paid once, up to 6 (`FRONTIER_MINERS`; owner, on build 294: "Let's add two more levels of available miner hires"; it was 4; note 0102; engine 0.35.0); never sold or stolen. Each eats [Default] 1 food whenever the crew eats. The miners held set the crew's level. A miner hired on a market day adds its taps to that day at once (owner, after the 0.30.0 build: "Buying a miner did not increase my turns"; the day's taps are set before the market opens, so until engine 0.31.0 they counted only from the next shift):

  | Miners | Taps a shift | Long press |
  |---|---|---|
  | 0 | 100 | digs the 3 × 3 round the square: 1 tap a square dug |
  | 1 | 125 | digs the 3 × 3 round the square: the lesser of [Default] 5 taps and the squares dug (owner, after the 0.30.0 build: a miner "did not ... make long tap mining less expensive"; until engine 0.31.0, 1 tap a square) |
  | 2 | 135 | digs the 3 × 3 round the square: the lesser of 4 taps and the squares dug |
  | 3 | 150 | the same, the lesser of 3 and the squares dug |
  | 4 | 165 | the same, the lesser of 2 and the squares dug |
  | 5 | [Default] 180 | the same, the lesser of [Default] 2 and the squares dug |
  | 6 | [Default] 200 | the same, [Default] 1 tap for the whole 3 × 3 |

  The long-press dig mines each square of the 3 × 3 whose tap would mine it, row by row, exactly as taps would (yields, water, gas, dragons); a square whose tap would do anything else is left alone. It needs as many taps as it costs. A long press always digs (owner, after the 0.21.0 build: "Long press should always be mine everything possible in 3 by 3 at the expense of one move for each square dug unless you have hired miners"); a camp is placed from ⊕ Place. On screen the dig happens on release (owner, after the 0.22.0 build: "Long press, it highlights squares that will get dug and tells you cost. Release and it digs."): while held, the squares it would dig are washed orange, the 3 × 3 is outlined, its cost shows above it (⚡N, red if the shift has too few taps) and in the hint; the 3 × 3 follows the finger; letting go off the map, or a second finger, digs nothing.

### 5.1 How a run ends, and saving

- A run ends after its last shift, [Default] 100 (`FRONTIER_RUN.shifts`; owner, 2026-11-23): when the End shift of that shift is done, the run is **finished**, short of upkeep or not. It ends sooner only when the player closes the mine (question 152).
- **The score** is the coins held when the run ends [Default; question 170]. The end banner shows it.
- **The run's last screen** (owner, on the banner that ended a 100-shift run: "Fuller end please"): after the last night, or when a run that is over is opened, the whole screen says how it went: the family's standing, the glory, the coins and the shifts played; whether it is the best run yet; the heirlooms brought up by name and the keystones; every accomplishment, earned or missed (a missed one says how it is earned); and totals (squares dug, deepest dig, contracts delivered, camps standing, trees felled). "Look at the map" closes it, and a tap on the banner over the map opens it again; "New run" starts again. The HUD says "Run over" in place of a shift that will not be played.
- **Saving:** the run is saved at the start of every shift, a moment after each action, and at once when the app is hidden or left; it is carried on when the app opens again, mid-shift too. (Until the 0.31.0 build it was saved only at the start of a shift, and what was done in a shift was lost if the app closed before End shift: owner, "The defense math isn't correct. This camp was a fortress" — the defenses built that shift were gone.) Undo does not reach back past a reopening.

## 6. Camps [Decided: Lab 2's camps]

- **A camp** stands on a 3×3 patch. Its circle covers the squares with `dx² + dy² ≤ r² + r` around its middle, where `r` is its ring. Its ground is never mined.
- **Placing** a new camp needs:
  - a 3×3 that is all lit;
  - level ground (all nine squares at one depth), at a depth of [Default] 2 or less (`FRONTIER_CAMP_PLACE.maxDepth`; owner: "Camps can only be placed in the top three levels");
  - no other camp's ground in the 3×3;
  - the cost, [Default] 15 wood and 15 grass (question 139).

  What grows on the 3×3 is cleared and gives nothing.
- **Upgrading** widens the ring and adds the blocks the camp can mine:

  | Level | Ring | Mines | Upgrade to this level costs | Market every |
  |---|---|---|---|---|
  | 1 | 9 | Dirt, rubble, clay | — (the first camp is free) | 10 shifts |
  | 2 | 12 | + stone, coal | 20 wood, 10 clay, 10 grass, 2 animals | 5 shifts |
  | 3 | 15 | + hard rock | 40 wood, 20 clay, 40 stone, 3 animals, 10 apples, 10 hay | 3 shifts |
  | 4 | 18 | nothing new | 40 wood, 8 iron ingots, 6 copper ingots, 20 stone | 3 shifts |

  What each level mines is the owner's (progression plan section 2.2); the costs, rings and level 4 are [Default]. The level-2 upgrade costs no stone, since a base camp cannot mine it. Level 4's ingots need a smelter somewhere first.

- **The deep camp** (progression plan section 2.4; owner: "New camp type can be placed down in deeper areas so now the entire depth is unlocked") is placed on any lit 3×3 and comes with a **concrete foundation** that digs the 3×3 level, down to its deepest square (owner, on the hazards build: "The deep mine should come with a concrete foundation that levels any spot you place it into 3by3"; the dug blocks give nothing, and it is not placed where an animal stands on a square it would dig). That depth must be [Default] **3 or more**, deeper than any other camp may stand (owner, question 178: "min depth required on the deep camp"), for [Default] a camp kit, 20 wood and 20 stone (`FRONTIER_DEEP_CAMP`); only the market sells the kit, after a tier-1 contract. Its ring is [Default] 12; it mines what a level-3 camp mines and counts as level 3 for the market; it is never upgraded (question 168). It can be demolished, and have a smelter, a pen and a lantern, as any camp. On the map its tag says D. The camp tool switches to it ("⛏ Deep") while a kit is held. The recipe book lists it as a camp of its own, after the new camp and not among the upgrades, with its cost (owner: "The deep camp isn't an upgrade. It's a stand alone camp but it still takes advanced resources to build"); its pin opens the camp tool switched to it.
  - **Its second level** (owner, after the 0.31.0 build: "Let's have a second level deep camp that you can mine in"; asked: dig the camp's own ground; a bigger ring only; late-game materials): from the deep camp's panel, for [Default] 40 lumber, 100 stone, 20 iron ingots, 10 bronze ingots and 1 tap. Its ring is then 16 (it was 12); it still mines as level 3. And its own ground can be dug: "⛏ Dig down" in its panel mines the top block of all nine of its squares at once, so the camp goes down a level with its floor (a deep camp's ground was never dug, so it was left as a pillar as the pit went down). All nine or none: the ground round the camp must be at least as deep as the camp (the level rule), and the camps and tools must be able to mine each block. The yield is kept. It costs a tap a square, 9, or the miners' cap if less. It is careful, as a single tap: water under it seeps away, gas vents.
- **Demolishing** a camp needs other camps' circles to cover its whole 3×3 (question 134). It gives nothing back; its ground can then be mined, and what only it lit turns grey.
- **A smelter** (owner, question 161) can be built at a camp of level 2 or more, from its panel, for [Default] 20 stone and 10 clay and 1 tap. One per camp; it is lost with the camp. (`docs/plans/smelting-and-crafting.md`.)
- **Smelting** (owner, after the 0.27.0 build: "Let's have you can load up to 20 ore and 10 coal into a smelter and each smelter produces 10 ingots per turn. Smelters can be upgraded with level 2 and 3 kits you purchase at the market."; `FRONTIER_SMELTER`):
  - **Loading:** from the camp's panel, "Load iron" or "Load copper" moves as much of that raw ore as the smelter has room for, and as much coal as it has room for, from the store into it, for 1 tap (owner's choice). Iron and copper share the ore's room.
  - **Each night** a smelter makes up to its level's number of ingots from its load, iron first, at the old ratio (owner: "Same as today"; question 162): 2 raw ore and 1 coal for 2 ingots (an odd last ingot burns a whole coal). The ingots go to the store, and the night says so.
  - **Levels** (owner's choice, "Bigger and faster"):

    | Level | Holds | Makes a night | Kit |
    |---|---|---|---|
    | 1 | 20 ore, 10 coal | 10 ingots | built |
    | 2 | 40 ore, 20 coal | 20 ingots | Smelter kit II: [Default] 150 coins, from a level-3 camp |
    | 3 | 60 ore, 30 coal | 30 ingots | Smelter kit III: [Default] 400 coins, from contract stage 4 |

    A kit is used from the camp's panel, for 1 tap. Marauders never take kits.
  - The smelter's load and its upgrades are lost with it (a camp demolished, a fire or a raid that takes the smelter).
  - **More ores** (owner, after the 0.28.0 build; asked, "Bars and bronze"): a smelter is also loaded with raw tin, silver and gold ore ("Load tin" and so on, shown once some is held); every ore shares its room. Silver and gold smelt into silver and gold ingots at the same ratio. **Bronze** takes tin and copper ore loaded in the same smelter, half of each: 1 tin, 1 copper and 1 coal for 2 bronze ingots. Tin alone smelts into nothing and stays loaded. A night smelts iron first, then bronze, copper, silver, gold.
  - The tap-to-smelt recipes are gone (owner's choice, "Remove it"): until engine 0.28.0 the recipe book smelted 2 ore and 1 coal into 2 ingots for 1 tap.
- **Made from ingots** (question 163), in the recipe book while a smelter stands anywhere, 1 tap each:
  - **The iron pickaxe**, [Default] 3 iron ingots + 2 wood. While the store holds one, every mining tap yields [Default] twice as much. Taking from the surface is unchanged. It does not wear out, and a second one adds nothing.
  - **The copper lantern**, [Default] 2 copper ingots + 1 coal (coal, not crystal: question 165). Hung at a camp from its panel (1 tap), it widens that camp's ring by [Default] 3 squares on top of its level. One per camp; it is lost with the camp.
  - **The watch tower** (owner, after the 0.31.0 build: "Let's add a second level of the lantern which is a watch tower. Takes a lot to build it."; asked: ring +6 in all; lumber, stone and iron) is the lantern's second level: built from the panel of a camp of level 3 or more that has a lantern, for [Default] 40 lumber, 60 stone and 10 iron ingots, and 1 tap. The camp's ring is then 6 wider than its level's, in place of the lantern's 3 (a level-4 camp reaches 24). One per camp; a fire or a raid takes the tower before the lantern under it.
  - **The iron drill**, [Default] 4 iron ingots + 2 copper ingots + 2 wood, or bought at the market. While the store holds one, iron and copper ore can be mined on any camp's lit ground (progression plan section 4; until engine 0.9.0 it lifted every camp one level). The first one has to be bought: ingots need ore. It does not wear out, and a second one adds nothing.
  - **The axe** (owner, after the 0.17.0 build: "Let's add an axe that gets you 3 wood from trees instead of 2"), [Default] 2 iron ingots + 2 wood, or [Default] 25 coins at the market from the start. While the store holds one, felling a tree or an emptied apple tree gives 3 wood, not 2. It does not wear out, a second one adds nothing, and marauders never take it.
- **One-square buildings** are built from the 🔨 tool in the tray (choose which, then tap a square), each for its cost and 1 tap, on one lit square of ground never dug with nothing on it (no camp, plant, stump, animal, water, fire, dragon or other building). Its square is never mined, planted or built on, and a gas blast passes it by. They cannot be removed, and fire and marauders leave them be [Default].
- **The saw house** (owner, after the 0.17.0 build: "you can build a one-square building saw house that increases the harvest of all trees within a camp level 1 radius by 1") is one of them, for [Default] 15 wood and 10 stone and 1 tap, on one lit square of ground never dug with nothing on it (no camp, plant, stump, animal, water, fire or dragon). Every tree felled inside the circle of a level-1 camp's radius (9) round it gives 1 more wood: 3 without an axe, 4 with one. A tree in reach of two saw houses gets the bonus [Default] once. Its square is never mined, planted or built on, and a gas blast passes it by. It cannot be removed. While one stands, **lumber** is made in the recipe book from [Default] 2 wood, for 1 tap (owner, after the 0.22.0 build: "Let's make lumber productable if you have a saw house"; asked, 2 wood a lumber); it sells for 2 coins and lumber contracts ask for it.
- **The sugar shack** (owner, after the 0.17.0 build: "Let's add maple tree saplings and a one square sugar shack where you can produce syrup if you harvest sap") is the other, for [Default] 15 wood and 10 clay. While one stands anywhere, the recipe book boils [Default] 3 sap into 1 syrup, for 1 tap. Syrup sells for [Default] 8 coins; sap for 1 coin a 2.
- **The cider house** (owner, after the 0.29.0 build: "Let's add a cider house one square building"; asked: as the sugar shack, cider to sell and for contracts, 15 wood and 10 stone) is another, for 15 wood and 10 stone and 1 tap. While one stands anywhere, the recipe book presses [Default] 3 apples into 1 cider, 1 tap each. Cider sells for [Default] 4 coins (its 3 apples fetch 1.5), and two surface contracts ask for it: 6 cider for 40 coins at stage 2, 30 for 220 at stage 4 (both [Default]). Apples still feed the crew, so cider is what spare apples are for.
- **Demolishing** (owner, after the 0.31.0 build: "Need to make sure you can demolish all buildings and get some resources back"; asked: half the cost; a camp keeps its rule; add-ons only with the camp). Every building can be demolished: a tap on it opens its panel, and Demolish removes it for 1 tap (until engine 0.32.0 a building could never be removed). A saw house that a lumberjack camp leans on stays until that camp is gone. A camp is demolished as before, once another camp's ring covers its ground. Either way [Default] half of what was spent comes back, item by item, rounded down: a building's cost and the coins its workers and horses were hired for; a camp's own cost (not the free first camp's), its upgrades, and its smelter, pen, defenses, lantern, watch tower and second level. What a smelter held (ore and coal) and a pen's animals come back whole. A camp's guards, archers and knights go to other camps' barracks, each where the player chooses (owner, after the 0.58.0 build: "Let's let players decide which barracks each troop goes to. If there is not enough room, warn the player before demolishing the camp. Allow half refund for troops with no new home."; note 0130). Demolish on a camp with troops first shows a row for each troop, with a button for each other camp with a barracks that has room and Let go; the nearest barracks with room is chosen to start (knights first, then archers, then guards; healthy before wounded). If any has no new home, a warning says so before the camp goes. One let go gives back [Default] half what it was hired for (its coins and goods, `FRONTIER_DEMOLISH.refundShare`); a wounded one that moves keeps its rest. Its guard dogs go with its defenses.
- **The prospector's hut** (owner, at shift 79 of a run: "it's just a slog of mining stone"; asked, a prospector) is another one-square building, for [Default] 20 lumber, 30 stone and 5 copper ingots. While it stands it points at the nearest find still in the ground and out of sight: an heirloom, a keystone, a gem, gold, silver, platinum or crystal (not tin, iron, copper or coal: they are everywhere), nearest by straight distance from the hut counting depth. The map rings that square in gold with its depth; a tap on the hut, and each night's news, say what it is, how far east or west and north or south of the hut, and how deep. A find that is already the top block of a lit square is not pointed at.
- **Blasting charges** (owner, at shift 79 of a run; asked, blasting charges): made in the recipe book while a smelter stands, [Default] 5 coal and 2 iron ingots each. From ⊕, 💣 Blast, a tap sets one off: every square of the 5 × 5 round it that a tap would mine is mined once, one level down, and what it digs is kept (a pickaxe doubles it), for 1 charge and 1 tap. The level rule and what the camps and tools can mine still hold; nothing on the surface is touched; an heirloom or a keystone it reaches is kept. It is not careful: water it opens floods and gas may explode. Marauders never take charges.
- **Work camps** (owner, after the 0.20.0 build), built from the 🔨 tray on one square, like every other building (2 × 2 until engine 0.58.0; owner, after the helmet-icon build: "Let's have all of the outbuildings be one square"). Workers are hired from the camp's panel (tap the camp), for coins paid once and 1 tap; each worker adds [Default] 3 to the camp's reach (round its square). Every night (End shift, after the crops ripen) each camp's workers work within reach:
  - **Lumberjack camp** ("2 by 2 must be placed next to saw house. You can hire a lumber jack to auto-collect wood each shift. Each lumber jack adds 3 to the radius. After 3 you need to buy a horse and lumber jack for further increases. Food upkeep and syrup upkeep required for the lumber jacks and horses."): must touch a saw house; [Default] 20 wood and 10 stone. Lumberjacks [Default] 60 coins each, up to 6; past 3 each needs a horse ([Default] 80 coins) hired first. Each lumberjack fells one plain tree a night (never an apple or maple tree), nearest first, for a felled tree's wood (axe and saw house included); it leaves a stump.
  - **Farm camp** ("2 by 2 that allows you to hire farmers to auto-harvest crops (planted)"): [Default] 20 wood and 10 clay; farmers [Default] 50 coins, up to 3. They harvest **every** ripe crop in reach (owner's choice: "Everything in reach"), with the seed back half the time.
  - **Hermit camp** ("Hire a gatherer to auto harvest sap, mushrooms, apples"): [Default] 15 wood and 5 stone; gatherers [Default] 50 coins, up to 3. They take every apple, every maple's sap and every mushroom in reach.
  - **Upkeep**, on the nights the crew eats: [Default] 1 food for each worker and horse, and at the lumberjack camp 1 syrup for each lumberjack and horse too. **When they work** (owner, after the 0.31.0 build: "Let's let things grow and populate on the shift so you can see them, then after the shift they get harvested. You just don't have to spend taps."): at End shift the crew's upkeep is paid, then the workers work on the world as it stood during the shift, and only then does the night grow things (apples and sap come back, trees regrow, crops ripen, mushrooms come up). So what grows in a night is there to see, and to tap, for the whole next shift, and the workers take what is left the night after. Until engine 0.32.0 they worked last and took in the same night what had just grown. They eat on the same nights as the crew. If the store cannot pay a camp's whole upkeep, nothing is paid and its workers skip that night (owner's choice: "They skip that night"). The night's news says what the workers brought in, and for each camp that went unfed: which camp it is, what it needs on the nights the crew eats, and whether the store was short of syrup or of food (owner, after the 0.31.0 build: "Need more details on the unfed camp"; it said only "A work camp went unfed").
- **The steel drill** (bought only, question 172): mines what the iron drill does (iron, copper and tin ore), and crystal, unstable ore, silver and gold ore, the three gems, heirlooms and keystones.
- **The old hold, buried in every world** (owner, on build 297: "Let's bury the old hold in each run. A stone ruin with treasure inside."; note 0103; engine 0.36.0; `FRONTIER_HOLD`, every number [Default]; `hold.ts`).
  - **Where:** very deep (asked: "about 22-28"): its roof at depth 22 or 23, its floor 5 levels below. It is 9 × 7 squares, at least 3 squares from the map's edge, placed from the seed. Nothing on the surface shows where it is.
  - **What it is:** a box of **hold stone**, old masonry: a roof, four levels of rooms and a floor, with a cross wall and a doorway that make two rooms. It is a ruin: each block of the roof and the walls has fallen to rubble 12 times in 100 (never the floor). The flood filled the rooms with silt: dirt, 3 parts in 10 clay.
  - **What is inside** (asked: "Keystones + some heirlooms + a hoard"): both keystones, one low in each end wall; 4 of the 8 heirlooms; 2 **hoards**, on the lowest level of rooms, each 150 coins when mined (never doubled by the pickaxe); and a ruby, a sapphire and an emerald. The other 4 heirlooms are scattered through the rock from depth 12 as before; no keystone is. Scattered treasure, coal and ore never lie in the hold's box, and it holds no water, gas or lava.
  - **Mining it** (asked: "Old masonry, needs a drill"): hold stone and a hoard are mined only with a drill, iron or steel, on any camp's lit ground; hold stone gives 3 stone. The silt is dug as any dirt or clay. Heirlooms, keystones and gems inside still need the steel drill.
  - **Finding it** (asked: "Prospector's hut only"): the first prospector's hut also points at the nearest hold stone out of sight ("senses old masonry, the old hold"), on the map, in its panel and in the night's news, until some hold stone is the top block of a lit square. A hoard is one of the prospector's finds.
  - **Opening a hoard** is an accomplishment, "The hold's hoard" (30 glory).
- **One is enough** (owner, after the 0.17.0 build: "Recipe book can hide items where it doesn't help to have a second"): while the store holds an item a second of which adds nothing (the pickaxe, the drills, the axe, the sword; `FRONTIER_MARKET.uselessWhenHeld`), the recipe book leaves out its recipe and it cannot be made, as the market leaves it out.
- **The recipe book** lists what a new camp and each upgrade cost, and what is made with a smelter (with a Make button). Pinned recipes show, in the tray, how much of each item the player holds against what is needed. Pins are saved (question 143).

## 6a. The market [Decided cadence; prices Default]

(Progression plan section 3, `docs/plans/progression-phases.md`; built in its PR 1.)

- **When:** a market day comes every **10** shifts while the best camp standing is level 1, every **5** at level 2, every **3** at level 3 (owner, 2026-11-23), and [Default] 3 at level 4 (question 167). The market opens **after the night that starts a market day, before the day** (owner, decision note 0063): the night says "Market day", the market's card opens, the player trades, and closing it starts the day. That is the only time it is open.
- **Money** is an item, **coins** (question 170). A run starts with none.
- **Trading:** while the market is open, the player sells or buys any whole number of one item's lots, and takes a contract; none of it costs a tap. Nothing else can be done until the market is closed. A lot is [Default] (`FRONTIER_MARKET`):
  - sold: 5 grass, 2 wood, 2 apples or 2 clay for 1 coin; 10 stone for 1 coin; 1 animal for 3; 1 coal for 1; 1 raw iron or copper ore for 2; 1 ingot for 5; 1 crystal for 20; 1 raw platinum for 15; 1 raw tin for 2, 1 bronze ingot for 6; 1 raw silver for 6, 1 silver ingot for 14; 1 raw gold for 10, 1 gold ingot for 22; 1 ruby for 30, 1 sapphire for 35, 1 emerald for 40 (all [Default]); heirlooms and keystones are not sold;
  - bought: 1 animal for 8 coins; 1 clay for 1 coin; 1 sapling for 3, 1 apple sapling for 6; 1 hay for 1; 10 wood for 8 and 5 apples for 5 (from the start: owner, after the 0.17.0 build; until then after a tier-1 contract); once a tier-1 contract is done, a camp kit for 150; and, while the best camp is level 3 or more, an iron drill for 80, a steel drill for 250, an iron pickaxe for 60 and a copper lantern for 40; an axe for 25 and a maple sapling for 6 from the start. Saplings and hay join with farming (plan section 6).
  - grains and vegetables (section 7d): seeds bought from the start; the crops sold.
  - Nothing can be bought and sold back at a profit.
  - An item a second of which adds nothing is not on sale while one is held, and is bought one at a time (owner, after the 0.17.0 build: "If you own an item and it doesn't help to buy another one, remove that item from the market"): the iron pickaxe, the drills (the iron drill also while a steel drill is held), the axe and the sword (`FRONTIER_MARKET.uselessWhenHeld`). Pumps, lanterns, camp kits and saplings stay on sale: more of them help.
- A trade can be undone while the market is open; closing it starts a new Undo history.
- **Interface:** the market's card opens by itself after a market day's night (and when a run saved with its market open is opened); × or the back button closes it and starts the day. The card has three tabs, each with a count (owner, after the smaller-APK build: "Lets make the market three separate menus (contacts, buy, sell) so they don't crowd the screen"): **Contracts** (the market's picture, the word at the market, urgent orders, your contracts and the board; it opens on this one), **Sell** (only what the store holds) and **Buy** (what is on sale). The tab chosen is kept while the app is open. A goals card (🎯) beside the recipe book shows the phase and its goal, the contract held (Deliver, Drop) and when the market opens next. Coins are shown next to Dug in the counter.

## 7a. Saplings [Decided; numbers Default]

(Progression plan section 6.2; built in its PR 3.)

- **Where saplings come from:** only the market, which sells saplings and apple saplings (owner, decision note 0063). Felled trees give none, and the recipe book makes none.
- **Planting** costs 1 tap and one sapling, on a lit square of surface dirt that was never mined, with nothing growing on it, no camp and no animal; a stump may be planted over (the new sapling replaces it). Cut grass waiting there no longer grows.
- **Pulling one up** (owner, after the 0.20.0 build: "Click on a block with growing saplings and it removes the sapling, but does not dig the block"): a tap on a planted sapling pulls it up, for 1 tap, and puts it back in the store [Default]; the ground is not dug. The next tap digs. On the map a maple sapling has red-orange maple leaves, unlike the others (owner: "Make the maple sapling look different").
- **Growing:** a sapling becomes a tree [Default] 5 shifts later, an apple or maple sapling a tree full of apples or sap [Default] 8 shifts later (owner, after the 0.20.0 build: "Saplings take way too long"; they were 15 and 20), by the stump rules (section 4.2): it waits under an animal or a camp; a tap on it pulls it up (see above).
- **Maple trees** (owner, after the 0.17.0 build) grow only from maple saplings ([Default] 6 coins at the market from the start; a maple tree [Default] 20 shifts after planting). A maple holds [Default] 3 sap; a tap takes 1, and tapped dry it fills again as an apple tree's apples come back. A dry maple is felled for wood by the next tap, as an emptied apple tree is. Sap is boiled into syrup at a sugar shack (section 6). On the map a maple is red-orange, with a sap bucket while it holds sap.
- **Interface:** while a sapling is held, a 🌱 button in the tray opens the planting mode: choose a sapling, an apple sapling or a maple sapling, then each tap on the map plants one, or the hint says why it cannot. A planted sapling is drawn as a small sprout. Planting can be undone.

## 7c. Mushrooms [Decided; numbers Default]

Owner, after the 0.17.0 build: "If a (non-maple) tree is standing when rain happens, 3-7 days later a mushroom has a chance of emerging. The chance increases for every adjacent space where there is another tree. Contracts for mushrooms in the market and mushrooms sell for gold."

- **When:** on a night it rains, every plain tree (not a maple, nor an apple tree: owner, after the 0.18.0 build: "Let's omit apple trees from mushroom generation") with no mushroom on it or coming gets one coming with a chance of [Default] 2%, plus [Default] 3% for each of the 8 squares round it with a tree of any kind, at most [Default] 30% (`FRONTIER_MUSHROOM`).
- **Where and when it comes up:** on the tree's square, after [Default] 3 to 7 nights (drawn), if the tree still stands there (owner, after the 0.20.0 build: "Mushrooms need uncut trees to grow and appear"); otherwise it is lost. A standing mushroom whose tree is gone (burnt, or cleared for a camp) is lost at the next night too. The night's news says how many came up in sight of a camp (inside a camp's circle); those out of sight come up untold (owner, after the 0.22.0 build: "Only tell me about a mushroom if it is in range of a camp").
- **Picking:** a tap on the square picks the mushroom (1 mushroom) before anything else there; the tree is untouched. On the map it is a small mushroom with a short stalk, in one of 7 looks (red with white spots, brown bolete, golden funnel, white button, violet, orange cone, a little yellow pair), at a spot of its square; the look and spot are fixed by the square, so they never change from frame to frame (owner, after the 0.22.0 build).
- **Use:** sold at the market for [Default] 3 coins each; contracts ask for them: tier 1, 10 mushrooms for 60 coins; tier 2, 30 for 220. The board offers them only once the mushrooms standing, coming and held add up to what they ask.

## 7d. Grains and vegetables [Decided; numbers Default]

Owner, after the 0.19.0 build: "Let's add seeds to the market for a few grains and vegetables. You can plant these in soil and they grow and you can harvest."

| Crop | Seed (market, from the start) | Ripe after | A harvest gives | Food | Sells |
|---|---|---|---|---|---|
| Wheat | 2 coins | 6 shifts | 4 wheat | 2 a meal | 2 for 1 coin |
| Corn | 3 coins | 8 shifts | 3 corn | 1 a meal | 1 coin |
| Carrot | 2 coins | 5 shifts | 3 carrots | 1 a meal | 1 coin |
| Potato | 3 coins | 7 shifts | 4 potatoes | 1 a meal | 1 coin |

(`FRONTIER_CROPS`; every number a [Default].)

- **Sowing:** from the 🌱 tool, as a sapling is planted, for 1 tap: on lit surface dirt never dug, with nothing growing on it and no stump, sapling, mushroom, building, camp or animal. The tool offers only what is held; its row scrolls sideways.
- **Growing:** each End shift brings it a shift nearer ripe; the night's news says when crops ripen. While it grows, a tap on it does nothing and costs nothing, so a stray tap never digs it up.
- **Harvest:** a tap on a ripe crop puts its harvest in the store and leaves bare dirt, ready for another seed. Half the time (owner, after the 0.20.0 build: "When you harvest plants get one seed as well 50% of the time"; `FRONTIER_SEED_BACK`) one of its seeds comes with it.
- **Food:** eaten after apples and before an animal (section 4.2).
- On the map a sown square is dark, furrowed earth with sprouts; a ripe one shows its wheat, corn, carrots or potatoes.

## 7b. Hay and animal pens [Decided; numbers Default]

(Progression plan section 6.3; built in its PR 4.)

- **Hay** is made in the recipe book from [Default] 3 grass, for 1 tap, with no smelter. It is food for the crew (after grass, before apples; question 175), it feeds a pen's new animals, and level 3 costs 10. The market sells it, 1 coin each.
- **A pen** is built at a camp of level [Default] 2 or more (as the smelter), from its panel, for [Default] 10 wood and 1 tap (`FRONTIER_PEN`). One per camp; it goes with the camp, and its animals go back to the store.
- **Animals** are put in from the store, or taken out to it, 1 tap each, up to [Default] 4 in a pen. Upkeep never eats a penned animal.
- **Breeding:** at End shift, after upkeep, a pen with at least 2 animals and room for one more counts down [Default] 4 shifts, then gains an animal and the store gives up [Default] 2 hay. With too little hay it waits, trying again each shift. A pen that may not breed keeps no count.
- **Interface:** a camp's panel has "🐑 Build pen", then the pen's count, when the next animal is due, and In and Out buttons. The night says when an animal is born.
- **The camp's panel** (owner, on build 294, question 180: "One row of buttons"; note 0101): four rows, whatever the camp has: one size for every part, so it never jumps as you switch parts. Since the helmet-icon build (owner: "Bigger expanded card when you select a camp"; note 0129) the card opens taller than the tray, with bigger text and buttons, and the map gives up rows at its bottom while it is open (its top and its squares stay put); the open camp is kept clear of the map's edges, and the map goes back when the card closes. The rows are: the title; one row of buttons, Camp, Smelter, Pen, Defense and Lantern (or Tower), only those the camp has or could build, with a dashed edge on the ones not built; the camp's ring and what it mines; and the open part alone, its words or cost beside its buttons. The open part is kept from camp to camp.

### Price trends [Decided: on market days only, for that day, and only on what the player can act on; they touch contract pay and market prices; the numbers Default]

Owner, after build 339: "Daily there is a chance that you hear a resource demand is trending up or down. The demand change is in effect for 1 to 7 days and effects contract prices and availability of goods in the market." Note 0113, question 225. Then, after the helmet-icon build (engine 0.58.0, note 0127): "Market trends only on market days. They don't really make sense or are actionable other days. Tips on products you can buy at the market are okey, just price those items higher. If an item is not unlocked in the market for whatever reason, just don't show it. For the increased demand, just say x is in demand this day and fetching higher prices. Contract values for that item go up."

- **The night before a market day**, [Default] twice (`FRONTIER_TRENDS.most`), there is a [Default] 50% chance (`chance`) that a trend starts, up or down with equal odds, for that market day only. Its resource is one from `FRONTIER_TRENDS.items` the player can act on that day: one the store holds, or one the market sells and has open. Never two on one resource. No other night brings one. The shift report says it in plain words ("Coal is in demand today and fetching higher prices. Contracts for it pay more."); the market and the goals card list it.
- **Demand up:** the market pays [Default] twice the coins for a lot of it, and asks [Default] twice the coins to sell you a lot of it (until engine 0.58.0 it had none to sell). A contract that asks for it pays [Default] 50% more.
- **Demand down** ("plentiful"): the market wants twice as much of it for the same coins. Its buying price does not change (so nothing can be bought low and sold high on the same day). A contract that asks for it pays 25% less.
- **Contracts** delivered on the market day are paid at its prices. A contract that asks for two trending resources adds both.
- **The market** leaves out a lot that is not open yet (until engine 0.58.0 it showed it with a lock and when it would open).

### The combat playtest [Decided: a ready army and a fight every morning, from a button in Options; the numbers Default]

Owner, on build 341: "We need a combat playtest APK"; asked, the owner chose "Ready army, fights daily" and "Button in Options". Note 0115, question 227. It is a tool for trying fights, not part of the game proper.

- **Starting it:** ⚙ Options → Start the combat playtest, tapped twice (it replaces the run). New run goes back to the game.
- **The world** (`FRONTIER_PLAYTEST`): an ordinary new map whose first camp is level 3 with a barracks holding a guard, an archer and a knight, a lantern, a watch tower, a pen of 4 animals and 4 barricades 3 squares out; the store holds plenty of everything a fight or a rebuild needs, and 1,500 coins.
- **Every morning brings a fight, from the first night:** each night draws one of the two at random [Decided] (owner, on build 361: "let's just randomly pick one each shift"): marauders with chance 1 in 2 [Default] (`FRONTIER_PLAYTEST.raidChance`), else a dragon. A dragon never stays past its own morning (section 4.7), so the two never meet. Everything else is the game's own rules.

## 7. Resources

- **Items:** wood, grass, apples, animals, clay, stone, coal, the ores, and coins (section 6a). Everything gathered goes into one store with no limit.
- **What uses them:** camps and upgrades (section 6), and upkeep (section 4.2): wood, and grass, apples or animals as food. Stone and clay build smelters; raw ore and coal smelt into iron and copper ingots; iron ingots and wood make the pickaxe; copper ingots and coal make the lantern; both ingots and wood make the drill; ingots pay for camp level 4 (section 6).
- **Coal and raw iron and copper are smelted into ingots** at a smelter. Ingots make the pickaxe, the lantern and the drill, and pay for camp level 4; the first contract asks for ingots (questions 163 and 164). Crystal and the rare ores have no use yet; a later contract may ask for crystal.
- **There is no crafting for now:** the recipe book replaces it, and recipes can be added to it later.

## 8. Contracts [Decided: tiers and delivery; the list Default]

(Progression plan sections 1 and 5; built in its PR 5. This replaces v0.2's single contract that won the run.)

- **The board:** on a market day the market's card shows [Default] 3 to 7 contracts (owner, after the 0.20.0 build: "Contract management. Only 3-7 available to take"), the number drawn for the day: up to [Default] 4 of each open stage are drawn, then taken in turn from each stage, the newest first, so the newest stage is always offered (`FRONTIER_BOARD.perStage`). **Fewer small contracts later** (owner, on build 294, question 179: "Fewer once tier 2 opens"; note 0101; engine 0.35.0): once the board has reached the first stage with a contract bigger than tier 1 (stage 4), a day's board offers at most [Default] 1 tier-1 contract (`FRONTIER_BOARD.tier1Most`), and a stage's whole pool is drawn, not 4 of it, so the board still shows 3 to 7; clay and stone (below) come before this limit. All of it is drawn from the run's seed and the shift: the same seed and shift always show the same board, and the next market day shows another. **Only contracts the world can fill are offered** (owner, on the hazards build: "Let's inventory the entire board so that the contracts offered are not unfillable"; `worldStock`): what is still in the ground under every square down to [Default] 4 levels below the deepest square dug (owner: "Gauge on how deep the player has dug, no keystone or relics etc if they are still far away"; `reachBelowDeepest`), what the store holds, and the ingots its ore and coal could be smelted into must cover every ask. Every world holds [Default] 8 relics (depth 12 and down) and 2 keystones (depth 20 and down), placed from the seed (`FRONTIER_TREASURE`; owner, question 197: "Add relics and key stones"), so the tier-3 contracts can be filled; tier 2's coal contract asks for 40 (owner, question 197: "Lower the contract"), which every world holds. Every world also gets [Default] 25 extra seams of 4 to 9 coal at depth 1 to 11 (`FRONTIER_COAL`; owner: "We need to add more coal. It takes a lot to smelt all the ingots you need for things"), about 160 more: 208 to 265 in all.
- **Stages** (owner, after the 0.25.0 build: "A player won't have spare sheep or crops until later early game or mid game. Let's stay heavy on clay stone wood and hay in early game. Then coal and common ores mix in. Then crops, sheep, syrup mix in. Then more refined ore products and larger contracts. Then special ores and items."; asked, each stage opens with a milestone and a count of contracts delivered, **both** needed): every contract has a stage, and the board offers only the stages open (`contractStage`, `FRONTIER_STAGES`); earlier stages stay in the mix. Tiers no longer open the board; they say how big a contract is.

  | Stage | Adds | Opens with |
  |---|---|---|
  | 1 | clay, stone, wood, hay: 20 clay (20 coins), 40 clay (40), 80 clay (70), 30 stone (20), 100 stone (50), 30 wood (22), 20 hay (20) | the start (stone ones from a level-2 camp: `fromLevel`) |
  | 2 | coal, raw iron and copper, apples, lumber | a level-2 camp and 2 contracts delivered |
  | 3 | crops, animals, syrup, mushrooms | a level-3 camp and 5 delivered |
  | 4 | ingots, and every tier-2 contract (the bigger ones) | a smelter and 9 delivered |
  | 5 | crystal, platinum, silver, gold, gems (tier 3) | a steel drill held or a deep camp, and 14 delivered |

  At every stage (owner, after the 0.31.0 build: "Let's make sure there are stone and clay contracts always"; it was through stage 4), every board has a contract asking for clay and one asking for stone, whichever it could offer (stone from a level-2 camp; owner, after the 0.26.0 build: "There are no clay or stone contracts but I am at the phase of the game where I should be filling a lot of them"; asked, "A clay AND a stone every board"; `FRONTIER_BOARD.alwaysOffer`). At the day's most, one takes the place of the last contract that asks for neither.

- **Surface contracts** (`surface: true`, for the goods the surface gives): 30 wood (22 coins), 20 hay (20), 3 animals (20), 20 apples (18), 5 syrup (60), 10 mushrooms (60), 20 wheat (25), 15 corn (30), 10 carrots and 10 potatoes (40), or 10 lumber (40); and bigger: 30 mushrooms (220), 40 lumber (220), 20 syrup (260), provisions (30 apples, 20 corn, 10 hay: 200) or 10 animals (80). What grows back, or is bought and made (wood, hay, animals, apples, syrup, lumber, crops: `FRONTIER_BOARD.renewable`), always counts as to be had; mushrooms are counted. (From engine 0.23.0 they and two small clay and stone ones were on the board from the start; since 0.26.0 the stages decide.)
- **One of each a market day:** a contract taken or filled leaves that day's board (`boardUsed`, emptied every night), so the same one cannot be filled again and again. **No money pump:** where the market sells everything a contract asks for, it pays no more than buying it would cost (so the firewood, hay, apple and flock contracts pay less than the plan's tier ranges).
- **The contracts** (`FRONTIER_CONTRACTS`, every one [Default]): tier 1 asks for coal, stone, raw ore, ingots or clay, for 40 to 120 coins; tier 2 for the same in bulk, clay too (200 or 400 for a road or a town, owner: "high volume clay contracts for bricks and pottery and roads"), for 150 to 450; and stone by the thousand late on (1,000 for 480 coins at stage 4, 3,000 for 1,400 at stage 5; owner, at shift 79 of a run: asked, bigger stone contracts); tier 3 for crystal, platinum, silver and gold (raw or in bars) and gems, for 500 to 1,500. Tin is asked for raw at stage 2 and as bronze at stage 4. No contract asks for an heirloom or a keystone (owner, after the 0.28.0 build: "no contracts for those, they are just game goals"). Each pays more than its items fetch at the market. The surface contracts are above.
- **Taking** one is done only while the market is open, for no tap. As many may be held at once as the best camp's level (owner, after the market-scene build: "Let's allow multiple contracts at a time. As many as your highest camp level"; a deep camp counts as level 3); each is delivered or dropped by itself. **Delivering** is done on any shift once the store holds everything it asks for, for no tap, even with no taps left (owner, after the 0.20.0 build: "Free, any time"; it cost 1 tap until engine 0.21.0): the items leave the store and its coins arrive ("Done on delivery", question 89). **Dropping** it is free too and gives nothing back. A contract never ends the run, and is never lost by being late.
- **Timing** (owner, on build 289: "Let's add timing to contracts. With penalties for late delivery and tips for early."; asked: due by size, the pay shrinks, a tip per shift early; note 0099; engine 0.33.0; `FRONTIER_CONTRACT_TIMING`, every number [Default]). A contract is **due** [Default] 10 shifts after it is taken at tier 1, 20 at tier 2, 30 at tier 3. Delivered **early**, it pays [Default] 2% more for each shift left before its due shift, [Default] 25% at the most. Delivered **late**, it pays [Default] 5% less for each shift past it, down to [Default] half its pay; it can always still be delivered. On its due shift it pays its plain pay, as it does on the shift it is taken and when it is filled straight from the board (so Take-then-Deliver at the market earns no more than Fill). **A contract the market can fill outright pays no tip** (owner, on build 294, question 207: "No tip on those"; note 0101; engine 0.35.0; `tipWhenMarketFills`): if the market sells every item it asks for (wood, hay, apples, animals, clay), early delivery pays its plain pay, since the goods could be bought and handed over for a small gain; late, it is cut as any other. The pay is rounded to the nearest coin. (Until engine 0.33.0 there was no deadline.)
- **Filling at the market** (owner, on the hazards build: "Should be able to immediately fill contracts if you have the materials"; engine 0.14.0): while the market is open, a contract on the board whose asks the store already holds can be filled at once: it is delivered without being held, so it needs no free place, for no tap. Contracts held can be delivered at the market too, for no tap. The market's card shows Fill instead of Take for those, and lists the contracts held with Deliver.
- **Buyers and rapport** (plan `docs/plans/contracts-and-rapport.md`; owner, question 245; notes 0135 and 0136; engine 0.60.0). Every contract comes from one of eight buyers (`FRONTIER_BUYERS`, `src/data/buyers.ts`; the last four added by the owner, question 247: "Let's add more buyers"): the Builder (stone, wood, lumber, and clay for roads and towns), the Smith (coal, raw ore, ingots), the Cook (hay, apples, animals, vegetables, syrup, mushrooms), the Jeweler (crystal, gems, platinum), the Potter (clay, and coal for the kiln), the Brewer (cider, apples, wheat, corn), the Mint (copper and bronze for coin, silver, gold) and the Quartermaster (rations and iron for the garrison). Where two want the same goods (the Builder and the Potter clay, the Cook and the Brewer apples, the Smith, the Mint and the Quartermaster ingots, the Jeweler and the Mint gold) they are rivals for them. Nine contracts came with the new buyers (`t1-kiln-coal`, `t1-press`, `t1-pennies`, `t1-rations`, `t1-spearheads`, `t2-tiles`, `t2-ale`, `t2-coins`, `t2-garrison`; 60 in all). Delivering a buyer's contract earns rapport with them (`FRONTIER_RAPPORT`, every number [Default]): 10, 25 or 40 by the contract's tier, 50% more when it asks for the buyer's favourite (the Builder's lumber, the Smith's bronze, the Jeweler's emeralds, the Cook's syrup, the Potter's coal, the Brewer's cider, the Mint's gold bars, the Quartermaster's potatoes), and, when late, cut by the same percent as its pay; an early tip adds none. Dropping costs none. **Selling cheap** (owner, question 247: "under cutting other buyers for repore"; asked: take less coin for more rapport; note 0138): any delivery, held or filled at the market, may be made [Default] 25% cheaper for 50% more rapport, or 50% cheaper for double (`FRONTIER_RAPPORT.cheap`), after every other change to its pay and rapport. **Emergency needs** (owner, question 247, all three kinds offered; note 0139; numbers [Default] in `FRONTIER_EMERGENCIES`): now and then a buyer urgently needs one of their tier-1 orders that the world can fill, due 3 shifts after it comes, deliverable on any shift for no taps, for double pay and double rapport; missed, it simply goes. A raid or a troll sends the Quartermaster's, a dragon the Smith's, a fire or spreading water the Builder's; otherwise the night a market day starts has a 35% chance of one and any other night 8%. At most one comes a night and at most 2 are open. Rapport climbs through five tiers, set for one run (note 0140): Stranger (0), Regular (30), Trusted (80), Partner (150), Confidant (250). A tier once reached is never lost within the run. Rapport belongs to the run: a new run starts with none (owner, on step 2: "Nothing should be tracked between runs. Let's alter the plan so that every game is contained in a run"). Every contract row, on the market's card and the goals card, shows its buyer's face, name and hearts (one per tier past Stranger) and the rapport delivering it would earn; a price chip on any row that can be delivered or filled goes round full price, 25% off and 50% off. The goals card lists the buyers met, with their tier, how far to the next, their line for that tier and their favourite (plan step 3, note 0140). Tiers open nothing yet.
- **Phases** (plan section 1): the run is in phase 1 until a camp reaches level 2, phase 2 until one reaches level 3, phase 3 until a tier-1 contract is delivered, phase 4 until a tier-2 one is, then phase 5 (`runPhase`). The market's card names the phase and what moves it on (`FRONTIER_PHASES`).
- **Interface:** the top of the market's card shows the phase and its goal, the contract held (have/need for each item, Deliver and Drop), and the board (Take). The market's button glows when the contract held can be delivered.

Unchanged from v0.2 in intent, and not built yet: a contract asks for deliverables (ore, relics); the run is won the moment the last one reaches the store (owner, question 89: "Done on delivery"). Until contracts exist, a run ends only as in section 5.1.

## 9. Meta-progression: unlocks [Decided]

Payouts are **credits**, spent between runs. Unlocks add options; they never raise base stats. Tools, contract tiers, cube biomes and loadouts, as in v0.2. **Rule:** a fresh save must be able to complete a tier-1 contract.

**Nothing is kept between runs** (owner, on the contracts plan's step 2: "Nothing should be tracked between runs. Let's alter the plan so that every game is contained in a run"; note 0136). Rapport with the buyers (section 8) lasts for the run only. The paragraph above (credits and unlocks between runs) is not built and, by this answer, is not planned; the one thing the phone still keeps across runs is the best glory, shown beside the run's own (section 0a).

## 10. The old game's rules

| Rule | Now |
|---|---|
| Wall slumps, cracks and supports | **Retired** (question 153: the level rule leaves no steep walls; decision note 0053) |
| Smelting, and crafting with ingots | **Built** (engine 0.8.0; owner, questions 159 and 161 to 164): a smelter at a camp, ingots from raw ore and coal, an iron pickaxe, a copper lantern, an iron drill and camp level 4. The plan: `docs/plans/smelting-and-crafting.md`. The simulator's numbers: decision note 0060; tuning questions 165 and 166 answered (the lantern takes coal; the drill is unchanged) |
| Fuel and coal-fuelled digging; the deeper bands' ore | Later: it was first back (question 153) until smelting took its place (question 159) |
| Water and gas; pumps | **Coming back** in the frontier's own form: `docs/plans/hazards.md` |
| Lava; unstable ore and explosives; tells and scanning; vents, sealant | Dropped for now; they come back one at a time, in an order the owner chooses then |
| AP and per-block mining costs | Replaced by taps, every tap costing 1 |
| The old camps (camp kit, mining discount, decommission) and field crafting | Replaced by Lab 2's camps and the recipe book |

Each rule that comes back is its own small batch, playtested before the next.

## 11. Interface (mobile first)

- **Primary view:** the ground from above. Lit squares show their top block and what grows on them, shaded by depth so the terraces read at a glance. Greyed squares are drained of colour, and the fog is dark. Animals slide to their new squares when a shift ends.
- **Tap:** a tap on a lit square takes or mines (one action, no menu). A tap on a camp opens its panel (upgrade, demolish). A refused tap says why.
- **Three buttons along the map's top-right edge** (owner, UI rework: "Don't need the close mine button. ... Three small buttons where close mine used to be: Contracts, Recipe book/Craft, Place button"; after the 0.22.0 build: "horizontal across the top and a bit larger"), in a row, 42 px each, left to right: ⊕ **Place**, 📖 **Craft** (the recipe book), 🎯 **Contracts** (the goals card; lit gold, as the old tray button was, when a contract held can be delivered). There is no Close mine button any more; a run ends after its last shift.
- **Place** opens a tray of everything that can be placed (owner's choice): ⛺ Camp, 🌱 Plant (while a sapling or a seed is held), each building, and 🟫 Dirt, in a row that scrolls sideways. Each opens its own tray. **The camp tool** previews the ring and the squares it would light, says what is missing, and shows the cost; a press on the chosen 3 × 3 **drags it** across the map (owner: "When placing a camp, you should be able to drag the square around the map"); a press anywhere else still pans.
- **The recipe book** opens as a card over the whole screen, inside the system bars; × or the phone's back button closes it (owner, after the playtest of PR #146). It shows what the store holds, in a row under its title (owner: "When crafting, we need to show inventory").
- **The tray under the map:** the pinned recipes' bar, then the square legend at the bottom (owner: "Square Legend at bottom", the pinned bar above it).
- **HUD**, over the map so it never moves it: shift and taps left. **End shift** at the bottom-left, by the thumb; **Undo** at the bottom-right.
- **Night** (owner, after the playtest of PR #146): when a shift ends, the screen fades to black and white, then to dark, and shows the moon, whose phase steps once a shift through 8 phases from the shift number, with a line on what the shift's end paid and cost. About 2.6 s; a tap skips it; with reduced motion it is a still moon and a quick fade. The game has already moved on when it starts.
- **The resource counter** is one row above the map (owner, UI rework: "Inventory scroll bar - still at top").
- **Orientation:** portrait, with a landscape layout for phones on their side. One-handed play should be possible.

**Pictures** (note 0092). Where the owner has sent a picture (files in `public/art`), the screen uses it in place of the code's drawing: buildings and camps on the map, and the story's pages. The code's drawing shows wherever there is no picture yet.

**The map alone** (note 0093). The ⛶ button on the map hides the title, the counts and the idle tray so the map is larger; a panel still opens when something is selected.

## 12. Run length targets [Default]

Not set for the new game yet. The simulator (`npm run sim`) measures runs; at the default numbers (100 taps a shift), with scripted players over 40 shifts (1,000 runs each, decision note 0058):
- a player who keeps wood and food back for upkeep places 3 camps, has one at level 3, digs 11 levels down and is short in only 19 runs of 1,000; none lost its crew;
- one who spends everything as it comes is short in 115 runs, and lost its crew in none;
- a player who stays at one camp and digs lost its crew in 10 runs, for want of wood once its ring's ground was mined;
- a random player loses its crew in 8 runs of 1,000.

With 100 taps, upkeep takes about 2 taps a shift: close to trivial, and the owner wants it left that way (question 160).

**With the progression batch** (engine 0.9.0, 100 shifts a run, 100 runs; decision note 0062): a careful player finishes all 100 runs, reaches phase 3 at a median shift of 12, phase 4 at 21 and phase 5 at 42 (97 runs in 100), delivers a median of 29 contracts and ends with a median of about 3,200 coins. Apples are enough for level 3 when apple trees are left standing (question 177); wood is bought at the market late in a run.

## 13. Open questions

1. Run length targets and the contracts (sections 8 and 12): a run is now 100 shifts (owner, 2026-11-23); the progression plan's defaults are questions 167 to 176.
2. Art direction and audio: pixel art chosen (decision note 0004); details open.
3. Monetisation: not yet discussed.
4. ~~Game title.~~ Decided: Cosy Miner (note 0097).

Answered by the owner on 2026-11-23, to be built next: smelting and crafting (questions 159 and 161 to 164; `docs/plans/smelting-and-crafting.md`), and upkeep stays easy at 100 taps (question 160).

Answered by the owner on 2026-11-22, and built (sections 4.2, 5 and 11; decision note 0057): trees regrow slowly (question 157), grass is food (158), animals stay food (155), and the crew rests only at a camp (156).
