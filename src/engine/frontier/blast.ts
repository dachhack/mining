// Blasting charges (owner, at shift 79 of a run: "it's just a slog of mining
// stone"; asked, blasting charges): the late game's way to move rock.
//
// A charge is made from the recipe book while a smelter stands
// (FRONTIER_RECIPES, 'blasting-charge'). `blast` sets one off on square
// (x, y): every square of the 5 x 5 centred there (FRONTIER_BLAST.radius)
// whose tap would mine its top block is mined once, row by row, exactly as
// a tap would mine it (its yields are kept, the pickaxe doubles them, the
// level rule and the camps' levels and tools hold). It costs 1 charge and 1
// tap, however many squares it clears. It is not careful (tap.ts): a water
// pocket it opens floods and a gas pocket may explode, as with a long-press
// dig. Nothing on the surface is gathered or harmed: a square whose tap
// would do anything but mine is left alone. An heirloom or a keystone it
// reaches is mined and kept like any block, never destroyed.
//
// The numbers are in src/data/frontier.ts.

import { FRONTIER_BLAST } from '../../data/frontier';
import { pay } from './camps';
import type { DigHazards } from './dig';
import { frontierTap, previewTap } from './tap';
import type { FrontierState } from './state';

/** What a charge set off on (x, y) would do: the state after (the charge and the tap not yet paid), the squares cleared, and the water and gas it sets off. */
export function blastPlan(
  state: FrontierState,
  x: number,
  y: number,
): { state: FrontierState; dug: { x: number; y: number }[]; hazards: DigHazards } {
  const r = FRONTIER_BLAST.radius;
  let next = state;
  const dug: { x: number; y: number }[] = [];
  const hazards: DigHazards = { flooded: [], exploded: 0, vented: 0, blown: [], fires: [] };
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      const sq = { x: x + dx, y: y + dy };
      if (previewTap(next, sq.x, sq.y).kind !== 'mined') continue;
      const tap = frontierTap(next, sq.x, sq.y, false);
      if (tap.kind !== 'mined') continue;
      next = tap.state;
      dug.push(sq);
      hazards.flooded.push(...tap.flooded);
      if (tap.gas === 'exploded') hazards.exploded += 1;
      if (tap.gas === 'vented') hazards.vented += 1;
      hazards.blown.push(...tap.blown);
      hazards.fires.push(...tap.fires);
    }
  }
  return { state: next, dug, hazards };
}

/**
 * Why a charge cannot be set off on (x, y), or `null` if it can:
 * - 'noCharge': the store holds none (FRONTIER_BLAST.item);
 * - 'nothing': no square of the 5 x 5 can be mined now.
 */
export type BlastRefusal = 'noCharge' | 'nothing';

export function blastRefusal(state: FrontierState, x: number, y: number): BlastRefusal | null {
  if ((state.inventory.get(FRONTIER_BLAST.item) ?? 0) < 1) return 'noCharge';
  return blastPlan(state, x, y).dug.length === 0 ? 'nothing' : null;
}

/** Set a charge off on (x, y): its charge is paid (its tap is shift.ts's to charge). If `blastRefusal` says no, the very same state comes back. */
export function blast(state: FrontierState, x: number, y: number): FrontierState {
  if (blastRefusal(state, x, y) !== null) return state;
  const plan = blastPlan(state, x, y);
  return {
    ...plan.state,
    inventory: pay(plan.state.inventory, [{ item: FRONTIER_BLAST.item, count: 1 }]),
  };
}
