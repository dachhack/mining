# 0104: Animals wander in the day

The owner, on build 302: "the wandering animals should move squares every
1-4 taps." Until now animals moved only at End shift (3 steps each,
question 149).

- **The rule** (`src/engine/frontier/animals.ts`, engine 0.37.0). Each animal
  has a rest, `restTaps`, a whole number from 1 to 4
  (`FRONTIER_SURFACE.animalRestTaps`). Every tap spent on anything counts each
  rest down; an animal whose rest runs out steps to an open face neighbour
  chosen with the run's generator (never a tree, a pit or another animal; it
  stays if boxed in) and draws a new rest. A long-press dig that spends
  several taps moves them that many times. They still take their 3 steps at
  End shift. The animals move before the dragons.
- **State.** `FrontierAnimal.restTaps` (state version 33). Runs saved before
  0.37.0 do not load.
- **Undo.** Undo plays the shift again without the newest undoable action.
  With animals moving on every tap, a catch played again after one tap fewer
  would find the animal on another square. So a catch now starts a new undo
  log, as End shift does: nothing done before a catch can be undone. What
  follows the action left out can then only be apple picks, which do not
  depend on where the animals are. Undoing an action also puts the animals
  back where they were before it.
- **The screen.** After a tap the animals slide to where they stepped, as
  they do in the morning.
- **Checks.** `tests/engine/frontierWander.test.ts`; the undo tests; the
  simulator's rule that a 3 x 3 dig is the taps it stands for now includes the
  animals' steps. Every golden run was recorded again: the animals' first
  rests and their steps use the run's generator.

The moon keeps its plain disc (owner, on build 302: "I like the old moon
animation"): the seas and craters of PR 197 were taken out again.
