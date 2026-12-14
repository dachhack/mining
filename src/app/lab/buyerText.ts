// What the screen says about a contract's buyer and the rapport you have
// with them (the engine's rapport.ts; plan docs/plans/contracts-and-rapport.md,
// step 3). Plain text only, so it can be tested without a page.

import { FRONTIER_BUYERS, FRONTIER_RAPPORT } from '../../data/buyers';
import type { BuyerDef, BuyerId } from '../../data/buyers';
import { rapportTier } from '../../engine';

/** The buyer with this id, or undefined. */
export function buyerOf(id: BuyerId): BuyerDef | undefined {
  return FRONTIER_BUYERS.find((b) => b.id === id);
}

/**
 * One heart for each rapport tier past Stranger, filled up to the tier
 * reached: "♥♥♡♡" is Trusted (the third of five tiers).
 */
export function heartsText(points: number): string {
  const most = FRONTIER_RAPPORT.tiers.length - 1;
  const tier = rapportTier(points);
  return '♥'.repeat(tier) + '♡'.repeat(Math.max(0, most - tier));
}

/** The tier's name: "Stranger", "Regular" and so on. */
export function tierName(points: number): string {
  return FRONTIER_RAPPORT.tiers[rapportTier(points)]?.name ?? '';
}

/**
 * How far to the next tier: "40 of 80 to Trusted", or, at the last tier,
 * "Confidant" alone.
 */
export function nextTierText(points: number): string {
  const next = FRONTIER_RAPPORT.tiers[rapportTier(points) + 1];
  if (next === undefined) return tierName(points);
  return `${points} of ${next.needs} to ${next.name}`;
}

/** What the buyer says at the tier reached (their `lines`, one a tier). */
export function buyerSays(buyer: BuyerDef, points: number): string {
  const lines = buyer.lines;
  return lines[Math.min(rapportTier(points), lines.length - 1)] ?? '';
}

/**
 * The price choice's label: "Full price", or for selling cheap (question 247)
 * "25% off · +50% ♥".
 */
export function cheapLabel(off: number): string {
  if (off === 0) return 'Full price';
  const choice = FRONTIER_RAPPORT.cheap.find((c) => c.offPercent === off);
  if (choice === undefined) return 'Full price';
  return choice.rapportPercent === 100
    ? `${off}% off · ×2 ♥`
    : `${off}% off · +${choice.rapportPercent}% ♥`;
}

/** The price choices in order: 0 (full price) and each cheap one. */
export function cheapChoices(): number[] {
  return [0, ...FRONTIER_RAPPORT.cheap.map((c) => c.offPercent)];
}
