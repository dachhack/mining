# Playtest brief: decisions and challenge (round bal-r1)

The owner, after the 0.59.0 build: "Can we run some game play tests to evaluate decision making and challenge in the game?" Played on engine 0.60.0 (branch `claude/pricier-miners-1797015868`): the drag-to-size dig (`area X,Y X2,Y2` in the text interface), pricier miners (200 coins, then 100 more for each next one, one at a time) and a smaller miners' dig discount (decision notes 0133 and 0134). Playtesters follow `docs/agents/playtester.md` and report with the template in `docs/playtests/README.md`.

## Setup

- **Interface:** the text interface: `npm run play -- --seed 23 --log docs/playtests/bal-r1/<persona>-23.json --do "<choices>"`. Several choices can go in one `--do`, separated by ";". `npm run play -- --help` gives the rules and every choice.
- **Seed:** 23, the same for every persona, so the runs can be compared.
- **Personas:** Cautious, Greedy, Expander and Newcomer, one run each (a smaller round than the default 12).
- **Length:** 60 shifts, or until the run ends. The owner reached depth 32 and the old hold's ruins by shift 49 before this batch; 60 shifts shows whether that still happens.

## What we want to learn

1. **Decisions.** In a shift, were there several sensible things to do (gather, dig, build, upgrade, place a camp, trade, take a contract), or one obvious move? Note shifts where the choice was hard, and stretches where it was automatic.
2. **Challenge.** Was anything ever at risk: upkeep, hazards (water, gas, fire), dragons, marauders, trolls, running out of taps? Did a mistake cost something you felt? Did the game get easier or harder as it went on?
3. **Miners.** Did you hire miners? When, how many, and were they worth their rising price? How deep were you at shifts 20, 40 and 60?
4. **Pacing of the arc.** When did you reach each phase the goals panel names (if shown), the first contract, the first ingot, a level-3 camp, the deep camp, the ruins? Did any stretch drag?
5. **Money.** Coins at shifts 20, 40 and 60, and what you spent them on. Was there always something worth buying?
6. **Anything that looked wrong**, with the shift and what you typed.

Keep a line of notes for each shift or two: what you chose and why, and what you expected.
