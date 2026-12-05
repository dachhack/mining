// Wandering animals (owner, on build 302: "the wandering animals should move
// squares every 1-4 taps"). In the day every tap spent on anything counts
// each animal's `restTaps` down; an animal whose rest runs out steps to an
// open face neighbour, chosen with the run's generator (it stays if it is
// boxed in), and rests again for a count drawn from
// FRONTIER_SURFACE.animalRestTaps. At night they still take their steps of
// End shift (shift.ts).

import { FRONTIER_SURFACE } from '../../data/frontier';
import { nextFloat, nextInt } from '../rng';
import type { RngState } from '../rng';
import { walkable } from './generation';
import type { FrontierState } from './state';

/** A new rest, in taps: a whole number in FRONTIER_SURFACE.animalRestTaps, drawn with `rng`. */
export function drawAnimalRest(rng: RngState): number {
  const [low, high] = FRONTIER_SURFACE.animalRestTaps;
  return low + nextInt(rng, high - low + 1);
}

/**
 * `state` after `taps` taps were spent on something: each tap counts every
 * animal's rest down, and an animal whose rest runs out steps and rests
 * again. The rolls are drawn on a copy of the state's generator, kept in the
 * new state.
 */
export function animalsOnTaps(state: FrontierState, taps: number): FrontierState {
  if (state.animals.length === 0 || taps <= 0) return state;
  const rng = { ...state.rng };
  const animals = state.animals.map((a) => ({ ...a }));
  for (let k = 0; k < taps; k += 1) {
    for (const animal of animals) {
      if (animal.restTaps > 1) {
        animal.restTaps -= 1;
        continue;
      }
      const others = animals.filter((a) => a.id !== animal.id);
      const choices = [
        { x: animal.x, y: animal.y - 1 },
        { x: animal.x + 1, y: animal.y },
        { x: animal.x, y: animal.y + 1 },
        { x: animal.x - 1, y: animal.y },
      ].filter((s) => walkable(state.cube, state.features, others, s.x, s.y));
      const choice = choices[Math.floor(nextFloat(rng) * choices.length)];
      if (choice !== undefined) {
        animal.x = choice.x;
        animal.y = choice.y;
      }
      animal.restTaps = drawAnimalRest(rng);
    }
  }
  return { ...state, animals, rng };
}
