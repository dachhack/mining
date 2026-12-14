// Rapport with the buyers (docs/plans/contracts-and-rapport.md, step 2):
// delivering a buyer's contract earns rapport with them, by its size, more
// for their favourite, cut like the pay when late. Rapport belongs to the
// run: nothing is kept between runs (owner). Old saves carry on.
import { describe, expect, it } from 'vitest';
import { FRONTIER_RAPPORT } from '../../src/data/buyers';
import { FRONTIER_CONTRACTS } from '../../src/data/frontier';
import {
  contractRapport,
  createFrontier,
  frontierAct,
  hashFrontier,
  loadFrontier,
  noRapport,
  rapportFloor,
  rapportTier,
  saveFrontier,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { FRONTIER_STATE_VERSION } from '../../src/engine/frontier/state';
import { world } from './frontierHelpers';

/** A world on `shift` holding contract `id`, taken on shift 30, and everything it asks for. */
function holding(id: string, shift: number): FrontierState {
  const def = FRONTIER_CONTRACTS.find((c) => c.id === id);
  if (def === undefined) throw new Error(`no contract ${id}`);
  const inventory: Record<string, number> = {};
  for (const a of def.asks) inventory[a.item] = a.count;
  return { ...world({ inventory }), shift, contracts: [{ id, takenOn: 30 }] };
}

/** `state` after delivering `id`; throws if it is refused. */
function deliver(state: FrontierState, id: string): FrontierState {
  const outcome = frontierAct(state, { kind: 'deliver', id });
  if (!outcome.done) throw new Error(`delivering ${id} was refused`);
  return outcome.state;
}

describe('rapport', () => {
  it('a new run has none with anyone', () => {
    expect(createFrontier(7).rapport).toEqual({
      builder: 0,
      smith: 0,
      jeweler: 0,
      cook: 0,
      potter: 0,
      brewer: 0,
      mint: 0,
      quartermaster: 0,
    });
    expect(noRapport()).toEqual({
      builder: 0,
      smith: 0,
      jeweler: 0,
      cook: 0,
      potter: 0,
      brewer: 0,
      mint: 0,
      quartermaster: 0,
    });
  });

  it("delivering a tier-1 contract on its due shift earns 10 with its buyer, and no one else's changes", () => {
    const after = deliver(holding('t1-stone', 40), 't1-stone'); // the Builder's; due on 40
    expect(after.rapport).toEqual({ ...noRapport(), builder: 10 });
  });

  it('bigger contracts earn more: 10, 25 and 40 by tier', () => {
    expect(FRONTIER_RAPPORT.perContract).toEqual([10, 25, 40]);
    expect(deliver(holding('t2-coal', 50), 't2-coal').rapport.smith).toBe(25);
    expect(deliver(holding('t3-crystal', 60), 't3-crystal').rapport.jeweler).toBe(40);
  });

  it("a contract asking for the buyer's favourite earns 50% more", () => {
    // Lumber is the Builder's favourite.
    expect(deliver(holding('t1-lumber', 40), 't1-lumber').rapport.builder).toBe(15);
    expect(deliver(holding('t2-lumber', 50), 't2-lumber').rapport.builder).toBe(38); // 37.5, rounded
  });

  it('late, it earns less by the same percent as its pay; early, no more', () => {
    // Due on 40: 4 shifts late is 20% less; 10 or more is half.
    expect(deliver(holding('t1-stone', 44), 't1-stone').rapport.builder).toBe(8);
    expect(deliver(holding('t1-stone', 55), 't1-stone').rapport.builder).toBe(5);
    expect(deliver(holding('t1-stone', 31), 't1-stone').rapport.builder).toBe(10);
    expect(contractRapport(holding('t1-stone', 44), 't1-stone')).toBe(8);
  });

  it('dropping a contract costs nothing', () => {
    const state = { ...holding('t1-stone', 40), rapport: { ...noRapport(), builder: 120 } };
    const outcome = frontierAct(state, { kind: 'dropContract', id: 't1-stone' });
    expect(outcome.done).toBe(true);
    expect(outcome.state.rapport.builder).toBe(120);
  });
});

describe('selling cheap for rapport (owner, question 247)', () => {
  /** `state` after delivering `id` `off` percent cheaper; throws if it is refused. */
  function deliverCheap(state: FrontierState, id: string, off: number): FrontierState {
    const outcome = frontierAct(state, { kind: 'deliver', id, off });
    if (!outcome.done) throw new Error(`delivering ${id} at ${off}% off was refused`);
    return outcome.state;
  }
  const coins = (state: FrontierState): number => state.inventory.get('coin') ?? 0;

  it('25% off pays three quarters of the coins for half as much rapport again', () => {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === 't1-stone');
    const after = deliverCheap(holding('t1-stone', 40), 't1-stone', 25);
    expect(coins(after)).toBe(Math.round((def?.pays ?? 0) * 0.75));
    expect(after.rapport.builder).toBe(15);
  });

  it('50% off pays half the coins for double the rapport', () => {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === 't2-coal');
    const after = deliverCheap(holding('t2-coal', 50), 't2-coal', 50);
    expect(coins(after)).toBe(Math.round((def?.pays ?? 0) * 0.5));
    expect(after.rapport.smith).toBe(50);
  });

  it('it stacks with the rest: a late favourite sold at half price', () => {
    // t1-lumber: 10, +50% for the Builder's lumber, -20% for 4 shifts late, x2 for 50% off.
    expect(deliverCheap(holding('t1-lumber', 44), 't1-lumber', 50).rapport.builder).toBe(24);
  });

  it('only the listed cuts are allowed', () => {
    const outcome = frontierAct(holding('t1-stone', 40), {
      kind: 'deliver',
      id: 't1-stone',
      off: 10,
    });
    expect(outcome.done).toBe(false);
    expect(outcome.refusal).toBe('discount');
    expect(FRONTIER_RAPPORT.cheap.map((c) => c.offPercent)).toEqual([25, 50]);
  });
});

describe('rapport tiers', () => {
  it('Stranger, Regular, Trusted, Partner, Confidant at 0, 30, 80, 150 and 250 (one run)', () => {
    expect([0, 29, 30, 79, 80, 150, 249, 250, 5000].map(rapportTier)).toEqual([
      0, 0, 1, 1, 2, 3, 3, 4, 4,
    ]);
    expect(rapportFloor(100)).toBe(80);
    expect(rapportFloor(29)).toBe(0);
  });

  it('a run hands nothing on: every new run starts with no rapport (owner)', () => {
    expect(createFrontier(7).rapport).toEqual(noRapport());
    expect(createFrontier.length).toBe(1); // only a seed: no rapport can be passed in
  });

  it('rapport is part of the state the hash covers', () => {
    const state = createFrontier(7);
    const more = { ...state, rapport: { ...noRapport(), builder: 100 } };
    expect(hashFrontier(more)).not.toBe(hashFrontier(state));
  });
});

describe('saves', () => {
  it('a save keeps the rapport', () => {
    const state = {
      ...createFrontier(3),
      rapport: { ...noRapport(), builder: 5, smith: 6, jeweler: 7, cook: 8, mint: 9 },
    };
    expect(loadFrontier(saveFrontier(state))?.rapport).toEqual(state.rapport);
  });

  it('a run saved by the build before rapport carries on, with none', () => {
    const state = createFrontier(3);
    const old = JSON.parse(saveFrontier(state)) as Record<string, unknown>;
    delete old.rapport;
    old.version = FRONTIER_STATE_VERSION - 1;
    const loaded = loadFrontier(JSON.stringify(old));
    expect(loaded?.version).toBe(FRONTIER_STATE_VERSION);
    expect(loaded?.rapport).toEqual(noRapport());
    expect(hashFrontier(loaded as FrontierState)).toBe(hashFrontier(state));
  });

  it('an older save than that is still not loaded', () => {
    const old = JSON.parse(saveFrontier(createFrontier(3))) as Record<string, unknown>;
    delete old.rapport;
    old.version = FRONTIER_STATE_VERSION - 2;
    expect(loadFrontier(JSON.stringify(old))).toBeNull();
  });
});
