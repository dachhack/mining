# 0108: Kinds of marauder

The owner, on build 320, asked "Do we have different strengths of
marauders?" (no: all were alike), then: "Let's use the existing images as
strengths and multiple raiders can appear in a raid." Engine 0.40.0, state
version 36 (a marauder's `kind`).

- **Four kinds, one for each picture** (`FRONTIER_MARAUDER_KINDS`): the
  hooded **thief** (1 strike beats it, 4 steps a round), the **raider** in
  the red scarf (2, 3: what every marauder was), the bearded **brute** (4
  strikes, 2 steps, and its strike takes 2 hits, which wounds a guard at
  once) and the **captain** in the hat (3 strikes, 3 steps, strikes for 2).
- **A raid's make-up.** A raid of strength N still brings N marauders, 1 to
  4 (it always did; `FRONTIER_RAID.strengthChances`). Each one's kind is
  drawn by weight: thief 4, raider 4, brute 2, captain 1. Until now a
  marauder's picture went by its number, so the same four pictures showed
  but meant nothing.
- **Unchanged:** what a marauder steals when it gets in, and a camp's
  defenses turning away one marauder for each level, whatever its kind
  (question 218 asks whether a brute should count for more).
- **Screen:** the picture is the kind; the raid's line names who is coming
  ("Thief, Brute making for camp 1"); a hit and a beating name the kind;
  pips show hits left out of the kind's own.
- **Golden runs:** every hash changed (the new field, and the kind is drawn
  from the run's dice). Two runs moved to seeds that still show what they
  are for: `careful-seed-28-guards` (was seed 18) and
  `careful-seed-79-defended` (was seed 12).
