// Rapport with the buyers (docs/plans/contracts-and-rapport.md, step 2).
//
// Each buyer (src/data/buyers.ts) keeps a count of rapport with the player.
// Delivering one of their contracts adds to it: more for a bigger contract,
// more again when it asks for their favourite item, and less when it is late
// (cut by the same percent as its pay). A rapport tier once reached is never
// lost. Rapport belongs to the run: a new run starts with none (owner, on
// step 2: "Nothing should be tracked between runs").
//
// Nothing shows rapport yet: step 3 puts the buyers on the board.

import { FRONTIER_BUYERS, FRONTIER_RAPPORT } from '../../data/buyers';
import type { BuyerId } from '../../data/buyers';
import { contractById, contractPayPercent } from './contracts';
import type { FrontierState } from './state';

/**
 * Rapport with each buyer, by buyer id: `{ builder: 0, smith: 0, ... }`.
 * (`Record<BuyerId, number>` is TypeScript for "an object with one number
 * for each BuyerId", like a dict whose keys are fixed.)
 */
export type FrontierRapport = Record<BuyerId, number>;

/** No rapport with anyone: how a first run starts. */
export function noRapport(): FrontierRapport {
  const rapport = {} as FrontierRapport; // `as`: every key is filled in just below
  for (const buyer of FRONTIER_BUYERS) rapport[buyer.id] = 0;
  return rapport;
}

/**
 * The rapport tier `points` reaches: 0 for Stranger up to 4 for Confidant
 * (FRONTIER_RAPPORT.tiers).
 */
export function rapportTier(points: number): number {
  let tier = 0;
  FRONTIER_RAPPORT.tiers.forEach((t, i) => {
    if (points >= t.needs) tier = i;
  });
  return tier;
}

/** The least rapport the tier `points` reaches needs: rapport never falls below it. */
export function rapportFloor(points: number): number {
  return FRONTIER_RAPPORT.tiers[rapportTier(points)]?.needs ?? 0;
}

/**
 * The rapport delivering contract `id` now would earn with its buyer: the
 * tier's rapport (FRONTIER_RAPPORT.perContract), `favouriteBonusPercent` more
 * if it asks for that buyer's favourite item, and, when late, cut by the same
 * percent as its pay; sold cheap (`off` percent less coin), more again by
 * FRONTIER_RAPPORT.cheap. A tip for being early adds nothing. Rounded to the
 * nearest whole number; 0 for a contract not known.
 */
export function contractRapport(state: FrontierState, id: string, off = 0): number {
  const def = contractById(id);
  if (def === null) return 0;
  const per = FRONTIER_RAPPORT.perContract;
  let points = per[def.tier - 1] ?? per[per.length - 1] ?? 0;
  const buyer = FRONTIER_BUYERS.find((b) => b.id === def.buyer);
  if (buyer !== undefined && def.asks.some((a) => a.item === buyer.favourite)) {
    points = (points * (100 + FRONTIER_RAPPORT.favouriteBonusPercent)) / 100;
  }
  const percent = contractPayPercent(state, id);
  if (FRONTIER_RAPPORT.lateFollowsPay && percent < 0) {
    points = (points * (100 + percent)) / 100;
  }
  const cheap = FRONTIER_RAPPORT.cheap.find((c) => c.offPercent === off);
  if (cheap !== undefined) points = (points * (100 + cheap.rapportPercent)) / 100;
  return Math.round(points);
}

/** `state` with `points` more rapport with `buyer`. */
export function withRapport(state: FrontierState, buyer: BuyerId, points: number): FrontierState {
  if (points === 0) return state;
  return { ...state, rapport: { ...state.rapport, [buyer]: state.rapport[buyer] + points } };
}
