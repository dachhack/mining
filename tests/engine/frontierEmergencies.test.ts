// Emergency needs (owner, question 247: "emergency needs"; asked, all three
// kinds): set off by the night's events, by chance on a market day, or by a
// smaller chance on any night; due in a few shifts; double pay and rapport;
// one not delivered simply goes.
import { describe, expect, it } from 'vitest';
import { FRONTIER_EMERGENCIES } from '../../src/data/buyers';
import { FRONTIER_CONTRACTS } from '../../src/data/frontier';
import { createFrontier, frontierAct } from '../../src/engine';
import type { FrontierEmergency, FrontierState } from '../../src/engine';
import { nightOfEmergencies } from '../../src/engine/frontier/emergencies';
import type { NightEvents } from '../../src/engine/frontier/emergencies';

const QUIET: NightEvents = { raid: false, troll: false, dragon: false, fire: false, flood: false };

/** A new world on seed 110 at `shift`, its market shut. */
function morning(shift: number): FrontierState {
  return { ...createFrontier(110), shift, marketOpen: false };
}

function open(contract: string, due: number): FrontierEmergency {
  const def = FRONTIER_CONTRACTS.find((c) => c.id === contract);
  if (def === undefined) throw new Error(`no contract ${contract}`);
  return { contract, buyer: def.buyer, cause: 'night', cameOn: due - 3, due };
}

describe('what brings an emergency', () => {
  it("a fire sends the Builder, for one of the Builder's tier-1 orders, due in 3 shifts", () => {
    const { came } = nightOfEmergencies(morning(10), { ...QUIET, fire: true });
    expect(came?.buyer).toBe('builder');
    expect(came?.cause).toBe('fire');
    expect(came?.due).toBe(13);
    const def = FRONTIER_CONTRACTS.find((c) => c.id === came?.contract);
    expect(def?.tier).toBe(1);
  });

  it('raiders send the Quartermaster, but only once the Quartermaster has orders open (stage 3)', () => {
    // A new world is at stage 1: nothing the Quartermaster wants is open yet.
    expect(nightOfEmergencies(morning(10), { ...QUIET, raid: true }).came).toBeNull();
  });

  it('on quiet nights one comes now and then, from a buyer with orders open, the same on the same shift', () => {
    let count = 0;
    for (let shift = 2; shift <= 301; shift += 1) {
      const a = nightOfEmergencies(morning(shift), QUIET).came;
      if (shift % 50 === 0) expect(nightOfEmergencies(morning(shift), QUIET).came).toEqual(a);
      if (a !== null) {
        count += 1;
        expect(['builder', 'cook', 'potter']).toContain(a.buyer); // stage 1's buyers
        expect(a.cause).toBe('night');
      }
    }
    // 8% of 300 nights is 24: allow for chance.
    expect(count).toBeGreaterThan(8);
    expect(count).toBeLessThan(45);
  }, 60_000);

  it("a market day's night brings one more often", () => {
    let night = 0;
    let market = 0;
    for (let shift = 2; shift <= 101; shift += 1) {
      if (nightOfEmergencies(morning(shift), QUIET).came !== null) night += 1;
      const day = { ...morning(shift), marketOpen: true };
      const came = nightOfEmergencies(day, QUIET).came;
      if (came !== null) {
        market += 1;
        expect(came.cause).toBe('market');
      }
    }
    expect(market).toBeGreaterThan(night);
  }, 60_000);

  it(`never more than ${FRONTIER_EMERGENCIES.mostOpen} open, and never the same order twice`, () => {
    const full = { ...morning(10), emergencies: [open('t1-hay', 12), open('t1-kiln', 12)] };
    expect(nightOfEmergencies(full, { ...QUIET, fire: true }).came).toBeNull();
    const one = { ...morning(10), emergencies: [open('t1-hay', 12)] };
    for (let shift = 2; shift < 40; shift += 1) {
      const came = nightOfEmergencies({ ...one, shift }, { ...QUIET, fire: true }).came;
      expect(came?.contract).not.toBe('t1-hay');
    }
  }, 60_000);

  it('one past its due shift goes in the night; one due today stays', () => {
    const state = { ...morning(10), emergencies: [open('t1-hay', 9), open('t1-kiln', 10)] };
    const after = nightOfEmergencies(state, QUIET).state;
    expect(after.emergencies.map((e) => e.contract)).toContain('t1-kiln');
    expect(after.emergencies.map((e) => e.contract)).not.toContain('t1-hay');
  });
});

describe('delivering an emergency', () => {
  /** A world holding emergency `contract` and everything it asks for, with no taps left. */
  function holdingEmergency(contract: string): FrontierState {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === contract);
    if (def === undefined) throw new Error(`no contract ${contract}`);
    const inventory = new Map(def.asks.map((a) => [a.item, a.count] as [string, number]));
    return { ...morning(10), tapsLeft: 0, inventory, emergencies: [open(contract, 12)] };
  }

  it('pays double, earns double rapport, counts as delivered, and costs no tap', () => {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === 't1-stone');
    const outcome = frontierAct(holdingEmergency('t1-stone'), {
      kind: 'deliverEmergency',
      id: 't1-stone',
    });
    expect(outcome.done).toBe(true);
    expect(outcome.state.inventory.get('coin')).toBe((def?.pays ?? 0) * 2);
    expect(outcome.state.inventory.get('stone') ?? 0).toBe(0);
    expect(outcome.state.rapport.builder).toBe(20);
    expect(outcome.state.contractsDone[0]).toBe(1);
    expect(outcome.state.emergencies).toEqual([]);
    expect(outcome.state.tapsLeft).toBe(0);
  });

  it('can be sold cheap for more rapport too', () => {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === 't1-stone');
    const outcome = frontierAct(holdingEmergency('t1-stone'), {
      kind: 'deliverEmergency',
      id: 't1-stone',
      off: 50,
    });
    expect(outcome.state.inventory.get('coin')).toBe(def?.pays ?? 0);
    expect(outcome.state.rapport.builder).toBe(40);
  });

  it('is refused without everything it asks for, or when none is open', () => {
    const short = { ...holdingEmergency('t1-stone'), inventory: new Map<string, number>() };
    expect(frontierAct(short, { kind: 'deliverEmergency', id: 't1-stone' }).refusal).toBe('cost');
    expect(frontierAct(morning(10), { kind: 'deliverEmergency', id: 't1-stone' }).refusal).toBe(
      'none',
    );
  });
});
