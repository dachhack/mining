// Digging a 3 x 3 with one long press (owner, after the 0.20.0 build: with
// 2 miners, "long press allows you to dig all dig able squares in 3 by 3 and
// it takes the lesser of 4 or the number of squares dug moves"; 3 with 3
// miners, 2 with 4).
//
// `digArea` mines every square of the 3 x 3 centred on (x, y) whose tap
// would mine its top block, row by row, each once, exactly as a tap would
// (tap.ts: its yields, the pickaxe, the dragons' flight; and water and gas,
// which only a long press sets off). Where a tap would gather something on
// the surface instead (grass, a tree, an apple, sap, a mushroom, a ripe
// crop), it gathers that, one tap's worth, and does not dig the square
// (owner, after the 0.31.0 build: "long tap to dig should harvest surface
// resources"). A square whose tap would do anything else (catch an animal,
// put out a fire, set a pump, ...) is left alone. It needs as many taps as
// it costs: 1 for each square mined or gathered, or with 2 or more miners the lesser of the crew's
// `areaCost` (crew.ts) and the squares mined (owner, after the 0.21.0 build:
// "Long press should always be mine everything possible in 3 by 3 at the
// expense of one move for each square dug unless you have hired miners").
//
// A long press is the risky way to dig (owner, after the 0.31.0 build): a
// water pocket it opens floods, and a gas pocket may explode. A single tap
// is careful and does neither.
//
// The numbers are in src/data/frontier.ts.

import { areaCost } from './crew';
import { frontierTap, previewTap } from './tap';
import type { FrontierState } from './state';

/** The squares of the 3 x 3 centred on (x, y), row by row. */
function threeByThree(x: number, y: number): { x: number; y: number }[] {
  const squares: { x: number; y: number }[] = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) squares.push({ x: x + dx, y: y + dy });
  }
  return squares;
}

/** What a dig of a 3 x 3 met: the squares water flooded, the gas pockets that exploded or vented, and the squares blown and set on fire. */
export interface DigHazards {
  flooded: { x: number; y: number }[];
  exploded: number;
  vented: number;
  blown: { x: number; y: number }[];
  fires: { x: number; y: number }[];
}

/** What a long press on a 3 x 3 would do. */
export interface DigPlan {
  /** The state after it (its taps not yet paid). */
  state: FrontierState;
  /** The squares mined, row by row. */
  dug: { x: number; y: number }[];
  /** The squares where something on the surface was gathered instead: grass, a tree, an apple, sap, a mushroom, a ripe crop. */
  taken: { x: number; y: number }[];
  /** True if an apple was picked: Undo never takes a picked apple back (question 141). */
  pickedApple: boolean;
  /** The taps it costs: 1 for each square mined or gathered, or the miners' cap if less. */
  cost: number;
  /** The water and gas it sets off. */
  hazards: DigHazards;
}

/** What a long press on the 3 x 3 round (x, y) would do: see `DigPlan`. */
export function digAreaPlan(state: FrontierState, x: number, y: number): DigPlan {
  // Without the miners' discount, a tap a square.
  const most = areaCost(state.inventory) ?? Infinity;
  let next = state;
  const dug: { x: number; y: number }[] = [];
  const taken: { x: number; y: number }[] = [];
  let pickedApple = false;
  const hazards: DigHazards = { flooded: [], exploded: 0, vented: 0, blown: [], fires: [] };
  for (const sq of threeByThree(x, y)) {
    const kind = previewTap(next, sq.x, sq.y).kind;
    if (kind !== 'mined' && kind !== 'harvested') continue;
    // Not careful: a long press can flood and set off gas (tap.ts).
    const tap = frontierTap(next, sq.x, sq.y, false);
    if (tap.kind === 'harvested') {
      // What is on the surface is gathered, as one tap would (owner, after
      // the 0.31.0 build: "long tap to dig should harvest surface
      // resources"); the square is not dug by the same press. An animal is
      // never caught this way: it takes a tap of its own.
      if (tap.harvest === 'caught') continue;
      if (tap.harvest === 'apple') pickedApple = true;
      next = tap.state;
      taken.push(sq);
      continue;
    }
    if (tap.kind !== 'mined') continue;
    next = tap.state;
    dug.push(sq);
    hazards.flooded.push(...tap.flooded);
    if (tap.gas === 'exploded') hazards.exploded += 1;
    if (tap.gas === 'vented') hazards.vented += 1;
    hazards.blown.push(...tap.blown);
    hazards.fires.push(...tap.fires);
  }
  return {
    state: next,
    dug,
    taken,
    pickedApple,
    cost: Math.min(most, dug.length + taken.length),
    hazards,
  };
}

/**
 * Why the 3 x 3 round (x, y) cannot be dug now, or `null` if it can:
 * - 'nothing': no square of it can be mined now, and nothing on it can be gathered;
 * - 'noTaps': fewer taps are left than it would cost.
 */
export type DigAreaRefusal = 'nothing' | 'noTaps';

export function digAreaRefusal(state: FrontierState, x: number, y: number): DigAreaRefusal | null {
  const plan = digAreaPlan(state, x, y);
  if (plan.dug.length + plan.taken.length === 0) return 'nothing';
  return state.tapsLeft < plan.cost ? 'noTaps' : null;
}

/** Dig the 3 x 3 round (x, y), paying its taps. If `digAreaRefusal` says no, the very same state comes back. */
export function digArea(state: FrontierState, x: number, y: number): FrontierState {
  if (digAreaRefusal(state, x, y) !== null) return state;
  const plan = digAreaPlan(state, x, y);
  return { ...plan.state, tapsLeft: state.tapsLeft - plan.cost };
}
