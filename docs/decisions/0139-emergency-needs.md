# 0139: Emergency needs

The owner asked for "emergency needs" (question 247) and, offered three kinds,
chose all of them: needs set off by events, a random urgent order on any night,
and an urgent order on a market day.

## What was decided

- An emergency need is one of a buyer's tier-1 orders that the world can fill
  and whose stage and camp level are open, posted urgently. It is not taken
  from the board: it simply arrives, on the night card ("🚨 The Builder
  urgently needs 100 stone by shift 15: double pay.").
- At most one arrives a night, and at most 2 are open at once.
- What sets one off, first that applies:
  - a raid or a troll: the Quartermaster;
  - a dragon: the Smith;
  - a fire or spreading water: the Builder;
  - otherwise, on the night a market day starts, a 35% chance, from any buyer;
  - otherwise an 8% chance on any night, from any buyer.
- It can be delivered on any shift, market day or not, for no taps, from the
  goals card's or the market card's "Urgent" section, or "urgent ID" in the
  text play tool. It may be sold cheap like any delivery (note 0138).
- It pays double its order's plain pay and earns double its rapport, and
  counts as a contract done. Missed (past its due shift, 3 shifts after it
  came) it simply goes, with no penalty.
- Every number is [Default] in `FRONTIER_EMERGENCIES` (`src/data/buyers.ts`).

## Why

Events already cost the player; an urgent need turns a raid or a fire into a
short chance as well, and a reason to keep a little stock. Missing one costs
nothing, so it never punishes a player who is busy elsewhere.

## Golden runs

The draw uses its own generator from the seed and the shift, so the world's
draws are unchanged; but the state now holds `emergencies` (in its hash) and
the simulator's players deliver what they can, so every frontier golden run
was re-recorded (engine 0.60.0, not yet released).
