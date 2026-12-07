// The ground in a fight (owner: "Let's do it like a tactical RPG"; asked:
// "Terrain matters"). Shared by the troops (troops.ts) and the marauders
// (encounters.ts). The numbers are FRONTIER_TACTICS in src/data/frontier.ts.

import { FRONTIER_TACTICS } from '../../data/frontier';
import { depthAt } from '../heightmap';
import { isTree } from './state';
import type { FrontierState } from './state';

type Square = { x: number; y: number };

/**
 * What a step between the face neighbours `a` and `b` costs, in squares of
 * movement: 1 on the level, FRONTIER_TACTICS.climbSteps where their depths
 * differ (climbing into or out of a dig).
 */
export function stepCost(state: FrontierState, a: Square, b: Square): number {
  return depthAt(state.cube, a.x, a.y) === depthAt(state.cube, b.x, b.y)
    ? 1
    : FRONTIER_TACTICS.climbSteps;
}

/**
 * How hard a fighter on `from` whose kind strikes for `base` strikes one on
 * `to`: FRONTIER_TACTICS.highGround more from higher (shallower) ground.
 */
export function strikePower(state: FrontierState, from: Square, to: Square, base: number): number {
  const higher = depthAt(state.cube, from.x, from.y) < depthAt(state.cube, to.x, to.y);
  return base + (higher ? FRONTIER_TACTICS.highGround : 0);
}

/**
 * Is the line from `a` to `b` clear of trees? The squares strictly between
 * them, taken a step at a time along the longer side (the square whose
 * middle is nearest the line at each step). Neighbours always see each other.
 */
export function clearLine(state: FrontierState, a: Square, b: Square): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let k = 1; k < steps; k += 1) {
    const x = Math.round(a.x + (dx * k) / steps);
    const y = Math.round(a.y + (dy * k) / steps);
    if (isTree(state.features[x + state.cube.size.x * y])) return false;
  }
  return true;
}
