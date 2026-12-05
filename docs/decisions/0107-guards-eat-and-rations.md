# 0107: Guards eat, and rations

The owner, on build 320: "I think we should still have food upkeep, apples,
crops, bought rations, sheep." Engine 0.40.0 (no change to the state's shape).

Note 0106 gave guards no upkeep, on the grounds that "miners no longer eat".
That was wrong: the crew eats every 2nd shift and each miner eats with it
(design doc 4.2). So:

- **Each guard hired eats 1 food whenever the crew eats**
  (`FRONTIER_GUARD.foodEach`; `upkeepDue` in shift.ts), a wounded one resting
  at its barracks too. It is part of the crew's meal: paid from the same
  store in the same order, and each meal not paid costs 10 taps of the next
  shift, as for the crew and its miners.
- **Rations** (`ration`): a new food, bought at the market for 1 coin each
  from the start, 1 food each. They are eaten after crops and before an
  animal, and are good for nothing else, so they keep until wanted. Hay
  costs the same and is eaten sooner, but a pen and the level-3 upgrade also
  want it.
- The simulation's players count miners and guards when they keep food back
  (they counted only the crew's own meal before).
- Every golden hash but the idle run's changed (the food list is a rule, and
  the careful policy's guards now eat).

Open (question 217): whether guards should eat only "proper" food (apples,
crops, rations, sheep) and not grass or hay.
