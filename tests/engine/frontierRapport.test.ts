// Rapport with the buyers (docs/plans/contracts-and-rapport.md, step 2):
// delivering a buyer's contract earns rapport with them, by its size, more
// for their favourite, cut like the pay when late; a tier once reached is
// handed on to the next run; old saves carry on.
import { describe, expect, it } from 'vitest';
import { FRONTIER_RAPPORT } from '../../src/data/buyers';
import { FRONTIER_CONTRACTS } from '../../src/data/frontier';
import {
  contractRapport,
  createFrontier,
  frontierAct,
  hashFrontier,
  keptRapport,
  loadFrontier,
  noRapport,
  rapportFloor,
  rapportTier,
  readRapport,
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
    expect(createFrontier(7).rapport).toEqual({ builder: 0, smith: 0, jeweler: 0, cook: 0 });
    expect(noRapport()).toEqual({ builder: 0, smith: 0, jeweler: 0, cook: 0 });
  });

  it("delivering a tier-1 contract on its due shift earns 10 with its buyer, and no one else's changes", () => {
    const after = deliver(holding('t1-stone', 40), 't1-stone'); // the Builder's; due on 40
    expect(after.rapport).toEqual({ builder: 10, smith: 0, jeweler: 0, cook: 0 });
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

describe('rapport tiers', () => {
  it('Stranger, Regular, Trusted, Partner, Confidant at 0, 100, 300, 700 and 1,200', () => {
    expect([0, 99, 100, 299, 300, 700, 1199, 1200, 5000].map(rapportTier)).toEqual([
      0, 0, 1, 1, 2, 3, 3, 4, 4,
    ]);
    expect(rapportFloor(250)).toBe(100);
    expect(rapportFloor(99)).toBe(0);
  });

  it("a run hands on each buyer's tier floor, and never less than earlier runs did", () => {
    const run = { builder: 250, smith: 40, jeweler: 0, cook: 1300 };
    expect(keptRapport(run)).toEqual({ builder: 100, smith: 0, jeweler: 0, cook: 1200 });
    const before = { builder: 300, smith: 0, jeweler: 0, cook: 0 };
    expect(keptRapport(run, before)).toEqual({ builder: 300, smith: 0, jeweler: 0, cook: 1200 });
  });

  it('a new run starts with what was handed on, in the same world', () => {
    const kept = { builder: 100, smith: 0, jeweler: 0, cook: 300 };
    const plain = createFrontier(7);
    const handed = createFrontier(7, kept);
    expect(handed.rapport).toEqual(kept);
    expect({ ...handed, rapport: plain.rapport }).toEqual(plain);
  });

  it('the same seed, rapport and steps give the same hash; other rapport gives another', () => {
    const kept = { builder: 100, smith: 0, jeweler: 0, cook: 0 };
    expect(hashFrontier(createFrontier(7, kept))).toBe(hashFrontier(createFrontier(7, kept)));
    expect(hashFrontier(createFrontier(7, kept))).not.toBe(hashFrontier(createFrontier(7)));
  });

  it('reads rapport kept in storage or a play log, and refuses anything else', () => {
    expect(readRapport({ builder: 100 })).toEqual({ builder: 100, smith: 0, jeweler: 0, cook: 0 });
    expect(readRapport({ builder: -1 })).toBeNull();
    expect(readRapport({ builder: 1.5 })).toBeNull();
    expect(readRapport('lots')).toBeNull();
    expect(readRapport(null)).toBeNull();
  });
});

describe('saves', () => {
  it('a save keeps the rapport', () => {
    const state = { ...createFrontier(3), rapport: { builder: 5, smith: 6, jeweler: 7, cook: 8 } };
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
