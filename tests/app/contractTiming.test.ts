import { describe, expect, it } from 'vitest';
import { FRONTIER_CONTRACTS } from '../../src/data/frontier';
import { contractTiming } from '../../src/app/lab/contractTiming';
import { world } from '../engine/frontierHelpers';

const tier1 = FRONTIER_CONTRACTS.find((c) => c.tier === 1);
if (tier1 === undefined) throw new Error('no tier-1 contract');

/** A world on `shift` holding the tier-1 contract, taken on shift 30 (due on 40). */
const on = (shift: number) => ({
  ...world({}),
  shift,
  contracts: [{ id: tier1.id, takenOn: 30 }],
});

describe('what a contract row says about its timing', () => {
  it('on the board: how long it would have', () => {
    expect(contractTiming(world({}), tier1)).toEqual({
      text: 'Due 10 shifts after you take it',
      kind: 'plain',
    });
  });
  it('held and early: the shifts left and the tip today', () => {
    expect(contractTiming(on(35), tier1)).toEqual({
      text: 'Due in 5 shifts · +10% tip if delivered now',
      kind: 'early',
    });
    expect(contractTiming(on(39), tier1).text).toBe('Due in 1 shift · +2% tip if delivered now');
  });
  it('held on the shift it was taken, and on its due shift: no tip', () => {
    expect(contractTiming(on(30), tier1)).toEqual({ text: 'Due in 10 shifts', kind: 'plain' });
    expect(contractTiming(on(40), tier1)).toEqual({ text: 'Due today', kind: 'plain' });
  });
  it('held and late: how late, and the cut', () => {
    expect(contractTiming(on(43), tier1)).toEqual({
      text: '3 shifts late · 15% less pay',
      kind: 'late',
    });
    expect(contractTiming(on(41), tier1).text).toBe('1 shift late · 5% less pay');
  });
});
