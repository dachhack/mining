// Selling cheap for rapport in play logs and the rule checker: "deliver ID 25"
// is a step, and the checker accepts its coins and rapport (and only those).
import { describe, expect, it } from 'vitest';
import { FRONTIER_CONTRACTS } from '../../src/data/frontier';
import { frontierAct } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { checkStep } from '../../tools/frontierInvariants';
import { actionOf } from '../../tools/frontierRun';
import { world } from '../engine/frontierHelpers';

function holding(id: string, shift: number): FrontierState {
  const def = FRONTIER_CONTRACTS.find((c) => c.id === id);
  if (def === undefined) throw new Error(`no contract ${id}`);
  const inventory: Record<string, number> = {};
  for (const a of def.asks) inventory[a.item] = a.count;
  return { ...world({ inventory }), shift, contracts: [{ id, takenOn: 30 }] };
}

describe('selling cheap in a play log', () => {
  it('reads "deliver ID OFF" and "fillContract ID OFF"; without OFF it is full price', () => {
    expect(actionOf('deliver t1-stone 25')).toEqual({ kind: 'deliver', id: 't1-stone', off: 25 });
    expect(actionOf('fillContract t1-stone 50')).toEqual({
      kind: 'fillContract',
      id: 't1-stone',
      off: 50,
    });
    expect(actionOf('deliver t1-stone')).toEqual({ kind: 'deliver', id: 't1-stone' });
  });

  it('the rule checker accepts a cheap delivery, and catches one paid at full price', () => {
    const before = holding('t1-stone', 40);
    const step = 'deliver t1-stone 25';
    const outcome = frontierAct(before, actionOf(step));
    expect(checkStep(before, step, outcome)).toEqual([]);
    // The same outcome logged as a full-price delivery breaks the rules.
    expect(checkStep(before, 'deliver t1-stone', outcome).length).toBeGreaterThan(0);
  });
});
