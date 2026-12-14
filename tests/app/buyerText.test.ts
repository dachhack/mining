// The screen's words for buyers and rapport (buyerText.ts; plan step 3).
import { describe, expect, it } from 'vitest';
import {
  buyerOf,
  buyerSays,
  cheapChoices,
  cheapLabel,
  heartsText,
  nextTierText,
  tierName,
} from '../../src/app/lab/buyerText';

describe('buyer text', () => {
  it('shows a heart for each tier past Stranger', () => {
    expect(heartsText(0)).toBe('♡♡♡♡');
    expect(heartsText(30)).toBe('♥♡♡♡');
    expect(heartsText(100)).toBe('♥♥♡♡');
    expect(heartsText(999)).toBe('♥♥♥♥');
  });

  it('names the tier and how far it is to the next', () => {
    expect(tierName(0)).toBe('Stranger');
    expect(nextTierText(12)).toBe('12 of 30 to Regular');
    expect(nextTierText(90)).toBe('90 of 150 to Partner');
    expect(nextTierText(300)).toBe('Confidant');
  });

  it("speaks the buyer's line for the tier reached", () => {
    const builder = buyerOf('builder');
    if (builder === undefined) throw new Error('no builder');
    expect(buyerSays(builder, 0)).toBe(builder.lines[0]);
    expect(buyerSays(builder, 80)).toBe(builder.lines[2]);
  });

  it('labels the price choices: full price, then each cheap one', () => {
    expect(cheapChoices()).toEqual([0, 25, 50]);
    expect(cheapChoices().map(cheapLabel)).toEqual([
      'Full price',
      '25% off · +50% ♥',
      '50% off · ×2 ♥',
    ]);
  });
});
