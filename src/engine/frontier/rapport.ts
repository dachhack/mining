// Rapport with the buyers (docs/plans/contracts-and-rapport.md, step 2).
//
// Each buyer (src/data/buyers.ts) keeps a count of rapport with the player.
// Delivering one of their contracts adds to it: more for a bigger contract,
// more again when it asks for their favourite item, and less when it is late
// (cut by the same percent as its pay). A rapport tier once reached is never
// lost, and a new run starts at the tier each buyer had reached: that is the
// one thing a run hands on to the next (`keptRapport`).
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
 * percent as its pay. A tip for being early adds nothing. Rounded to the
 * nearest whole number; 0 for a contract not known.
 */
export function contractRapport(state: FrontierState, id: string): number {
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
  return Math.round(points);
}

/** `state` with `points` more rapport with `buyer`. */
export function withRapport(state: FrontierState, buyer: BuyerId, points: number): FrontierState {
  if (points === 0) return state;
  return { ...state, rapport: { ...state.rapport, [buyer]: state.rapport[buyer] + points } };
}

/**
 * What a run hands on to the next: for each buyer, the floor of the tier
 * reached (`rapportFloor`), never less than `before` (what earlier runs
 * handed on). A new run starts from this (`createFrontier`).
 */
export function keptRapport(rapport: FrontierRapport, before?: FrontierRapport): FrontierRapport {
  const kept = noRapport();
  for (const buyer of FRONTIER_BUYERS) {
    kept[buyer.id] = Math.max(rapportFloor(rapport[buyer.id]), before?.[buyer.id] ?? 0);
  }
  return kept;
}

/**
 * `value` read as rapport, if it is one (from storage or a play log): an
 * object with a whole number of at least 0 for each buyer. Missing buyers
 * count as 0; anything else gives `null`.
 */
export function readRapport(value: unknown): FrontierRapport | null {
  if (typeof value !== 'object' || value === null) return null;
  const rapport = noRapport();
  for (const buyer of FRONTIER_BUYERS) {
    const n: unknown = (value as Record<string, unknown>)[buyer.id];
    if (n === undefined) continue;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) return null;
    rapport[buyer.id] = n;
  }
  return rapport;
}
