// The deep camp's second level (owner, after the 0.31.0 build: "Let's have a
// second level deep camp that you can mine in"; asked: dig the camp's own
// ground; a bigger ring only; late-game materials).
//
// A deep camp's 3 x 3 is never dug by a tap (it is a camp's ground), so as
// the pit goes down round it, it is left standing as a pillar. Upgraded to
// level 2 (`upgradeDeep`: FRONTIER_DEEP_CAMP.level2.cost and 1 tap), its ring
// is FRONTIER_DEEP_CAMP.level2.radius, and its own ground can be dug:
// `sinkCamp` mines the top block of all nine of its squares at once, so the
// camp goes down a level with its floor and stays on level ground.
// - All nine or none: each block must be one the camps and tools there can
//   mine, and the level rule must allow it (the ground round the camp must
//   be at least as deep as the camp), or nothing is dug.
// - What the blocks yield is kept (the pickaxe doubles it, as a tap).
// - It is careful, as a single tap is: water under the camp seeps away and
//   gas vents. A camp's ground is never flooded.
// - It costs a tap a square, 9, or the miners' cap if less (crew.ts), as a
//   long-press dig does.
//
// The numbers are in src/data/frontier.ts.

import { FRONTIER_DEEP_CAMP } from '../../data/frontier';
import { depthAt, mayMine, topBlockAt } from '../heightmap';
import { labMine } from '../lab';
import { setGas } from '../state';
import type { GameState } from '../state';
import { canAfford, footprintOf, frontierMineCheck, pay, seenWith } from './camps';
import { areaCost } from './crew';
import { gained } from './surface';
import { miningGain } from './tap';
import { takeWaterOpened } from './water';
import type { FrontierState } from './state';

/**
 * Why deep camp `id` cannot be upgraded to level 2, or `null` if it can:
 * 'missing' (no such camp), 'notDeep' (it is not a deep camp), 'max' (it is
 * level 2 already), 'cost' (the store does not hold the cost).
 */
export type DeepUpgradeRefusal = 'missing' | 'notDeep' | 'max' | 'cost';

export function deepUpgradeRefusal(state: FrontierState, id: number): DeepUpgradeRefusal | null {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return 'missing';
  if (!camp.deep) return 'notDeep';
  if (camp.shaft) return 'max';
  return canAfford(state.inventory, FRONTIER_DEEP_CAMP.level2.cost) ? null : 'cost';
}

/** Upgrade deep camp `id` to level 2: its ring widens and what it now reaches is seen. If `deepUpgradeRefusal` says no, the very same state comes back. */
export function upgradeDeep(state: FrontierState, id: number): FrontierState {
  if (deepUpgradeRefusal(state, id) !== null) return state;
  const camps = state.camps.map((c) => (c.id === id ? { ...c, shaft: true } : c));
  return {
    ...state,
    camps,
    seen: seenWith(state.seen, camps, state.cube.size.x, state.cube.size.y),
    inventory: pay(state.inventory, FRONTIER_DEEP_CAMP.level2.cost),
  };
}

/** What digging deep camp `id`'s own ground down a level would do, or why it cannot be done. */
export type SinkRefusal = 'missing' | 'notShaft' | 'steep' | 'tooHard' | 'bottom' | 'noTaps';

export function sinkPlan(
  state: FrontierState,
  id: number,
): { state: FrontierState; cost: number } | { refusal: SinkRefusal } {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return { refusal: 'missing' };
  if (!camp.shaft) return { refusal: 'notShaft' };
  const squares = footprintOf(camp.x, camp.y);
  let cube: GameState = state.cube;
  let inventory = state.inventory;
  for (const sq of squares) {
    const check = mayMine(cube, sq.x, sq.y);
    if (!check.allowed) return { refusal: check.refusal === 'bottom' ? 'bottom' : 'steep' };
    const top = topBlockAt(cube, sq.x, sq.y);
    if (!frontierMineCheck(state.camps, state.inventory, sq.x, sq.y, top).ok) {
      return { refusal: 'tooHard' };
    }
    const z = depthAt(cube, sq.x, sq.y);
    const mined = labMine(cube, sq.x, sq.y);
    if (!mined.mined) return { refusal: 'steep' };
    cube = mined.state;
    // Careful: water under the camp seeps away, and gas vents (both are
    // taken out of the mine's own copy of the cube).
    takeWaterOpened(cube, state.camps, state.hazards.flooded, sq.x, sq.y, z);
    setGas(cube, { x: sq.x, y: sq.y, z }, 0);
    for (const stack of miningGain(state.inventory, mined.yields)) {
      inventory = gained(inventory, stack);
    }
  }
  const cost = Math.min(areaCost(state.inventory) ?? Infinity, squares.length);
  if (state.tapsLeft < cost) return { refusal: 'noTaps' };
  return {
    state: { ...state, cube, inventory, mined: state.mined + squares.length },
    cost,
  };
}

/** Why deep camp `id`'s ground cannot be dug down now, or `null` if it can. */
export function sinkRefusal(state: FrontierState, id: number): SinkRefusal | null {
  const plan = sinkPlan(state, id);
  return 'refusal' in plan ? plan.refusal : null;
}

/** Dig deep camp `id`'s own ground down a level, paying its taps. If `sinkRefusal` says no, the very same state comes back. */
export function sinkCamp(state: FrontierState, id: number): FrontierState {
  const plan = sinkPlan(state, id);
  if ('refusal' in plan) return state;
  return { ...plan.state, tapsLeft: state.tapsLeft - plan.cost };
}
