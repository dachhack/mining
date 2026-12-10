# 0131: A short night card

No engine change: the app alone.

The owner, with a screenshot of night 41 (ten lines: upkeep, a lamb, ripe
crops, the smelters, the lumberjacks, two price trends with their contracts,
the market, and two prospector finds): "Too much text."

## What changed

The night card no longer shows the whole shift report, a sentence a line.
It shows a few short lines (src/app/lab/nightText.ts, `nightLines`):

- First, a short line each for what needs doing: upkeep not paid ("⚠️ No
  wood for upkeep: 4 fewer taps."), marauders, a cave troll, a dragon, fire,
  water spreading, a smelter empty or out of coal, a pen full, work camps
  that went unfed.
- Then what the night brought, on one line: "🐑 +1 · 🌾 5 ripe · 🔥 +20
  iron ingot · 🪓 +24 wood". An item never breaks across two lines.
- A market day and its price news on one line: "🏪 Market day · 📉 Iron
  ingot · 📈 Raw iron ore".
- Nothing else: "A quiet night."

Upkeep paid as due, the prospectors' finds, and the words on what a trend
does to prices and contracts are left out of the night. The whole report
still goes to the hint line once it is morning, as before, and the market
card says what each trend does.

## Tests

tests/app/nightText.test.ts (night 41 in two lines, warnings first, a quiet
night, the last night); the night checks in tests/e2e/lab2.spec.ts and
tests/e2e/smelting.spec.ts.

## Unfed work camps (owner, on night 48)

The first short card said only "A work camp went unfed and did no work." The owner: "Still need more info on this" (as after the 0.31.0 build). Each unfed camp now gets its own line (`unfedLines`, unfedText.ts): which kind, what ran short, and what it needs, e.g. "🪓 Lumberjack camp did no work: out of syrup. It needs 2 food and 1 syrup each time the crew eats."
