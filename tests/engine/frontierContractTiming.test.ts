// Contract timing (owner, on build 289: "Let's add timing to contracts. With
// penalties for late delivery and tips for early."; asked: due by size, the
// pay shrinks when late, a tip for each shift early).
import { describe, expect, it } from 'vitest';
import { FRONTIER_CONTRACTS, FRONTIER_CONTRACT_TIMING } from '../../src/data/frontier';
import { contractDue, contractPay, frontierAct } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { world } from './frontierHelpers';

/** The first contract of `tier`, or a throw. */
function ofTier(tier: number): (typeof FRONTIER_CONTRACTS)[number] {
  const found = FRONTIER_CONTRACTS.find((c) => c.tier === tier);
  if (found === undefined) throw new Error(`no tier-${tier} contract`);
  return found;
}

/** A world on `shift` holding contract `id`, taken on shift 30, and everything it asks for. */
function holding(id: string, shift: number): FrontierState {
  const def = FRONTIER_CONTRACTS.find((c) => c.id === id);
  if (def === undefined) throw new Error('no such contract');
  const inventory: Record<string, number> = {};
  for (const a of def.asks) inventory[a.item] = a.count;
  return { ...world({ inventory }), shift, contracts: [{ id, takenOn: 30 }] };
}

describe('contract timing', () => {
  it('the numbers are the ones the owner chose', () => {
    expect(FRONTIER_CONTRACT_TIMING).toEqual({
      dueShifts: [10, 20, 30],
      latePercentPerShift: 5,
      lateMostPercent: 50,
      tipPercentPerShift: 2,
      tipMostPercent: 25,
      tipWhenMarketFills: false, // question 207
    });
  });

  it('a contract is due 10, 20 or 30 shifts after it is taken, by its tier', () => {
    expect(contractDue({ id: ofTier(1).id, takenOn: 30 })).toBe(40);
    expect(contractDue({ id: ofTier(2).id, takenOn: 30 })).toBe(50);
    expect(contractDue({ id: ofTier(3).id, takenOn: 30 })).toBe(60);
  });

  it('on the shift it is taken it pays its plain pay: no tip, as when filled from the board', () => {
    const c = ofTier(1);
    expect(contractPay(holding(c.id, 30), c.id)).toBe(c.pays);
  });

  it('early, it pays 2% more for each shift left, up to 25%', () => {
    const c = ofTier(2); // due on shift 50
    expect(contractPay(holding(c.id, 45), c.id)).toBe(Math.round(c.pays * 1.1)); // 5 left
    expect(contractPay(holding(c.id, 49), c.id)).toBe(Math.round(c.pays * 1.02)); // 1 left
    expect(contractPay(holding(c.id, 31), c.id)).toBe(Math.round(c.pays * 1.25)); // 19 left: the most
  });

  it('on its due shift it pays its plain pay', () => {
    const c = ofTier(1);
    expect(contractPay(holding(c.id, 40), c.id)).toBe(c.pays);
  });

  it('late, it pays 5% less for each shift late, down to half', () => {
    const c = ofTier(1); // due on shift 40
    expect(contractPay(holding(c.id, 41), c.id)).toBe(Math.round(c.pays * 0.95));
    expect(contractPay(holding(c.id, 44), c.id)).toBe(Math.round(c.pays * 0.8));
    expect(contractPay(holding(c.id, 50), c.id)).toBe(Math.round(c.pays * 0.5));
    expect(contractPay(holding(c.id, 90), c.id)).toBe(Math.round(c.pays * 0.5)); // never less
  });

  it('delivering pays what contractPay says, early and late', () => {
    const c = ofTier(1);
    for (const shift of [33, 40, 46]) {
      const before = holding(c.id, shift);
      const out = frontierAct(before, { kind: 'deliver', id: c.id });
      expect(out.done).toBe(true);
      expect(out.state.inventory.get('coin')).toBe(contractPay(before, c.id));
    }
  });

  it('a late contract can still be delivered and is never dropped by itself', () => {
    const c = ofTier(1);
    const late = holding(c.id, 99);
    expect(late.contracts).toHaveLength(1);
    expect(frontierAct(late, { kind: 'deliver', id: c.id }).done).toBe(true);
  });
});
