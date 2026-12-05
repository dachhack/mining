// Encounters (docs/plans/encounters.md; owner, on build 305): marauders come
// onto the map and make for a camp, in rounds, while the shift is paused.
import { describe, expect, it } from 'vitest';
import { FRONTIER_ENCOUNTER, FRONTIER_RAID } from '../../src/data/frontier';
import { frontierAct, marauderDef, startRaid } from '../../src/engine';
import type { FrontierState, Raid } from '../../src/engine';
import { MID, SIDE, world } from './frontierHelpers';

/** `w` with camp 1 changed. */
function campWith(w: FrontierState, change: { defense?: number; level?: number }): FrontierState {
  return { ...w, camps: w.camps.map((c) => (c.id === 1 ? { ...c, ...change } : c)) };
}

/** End rounds until the encounter is over: the state, the raid's summary, and the rounds played. */
function playOut(start: FrontierState): { state: FrontierState; raid: Raid; rounds: number } {
  let state = start;
  for (let rounds = 1; rounds <= FRONTIER_ENCOUNTER.rounds + 1; rounds += 1) {
    const out = frontierAct(state, { kind: 'endRound' });
    expect(out.done).toBe(true);
    state = out.state;
    if (out.raid !== undefined) return { state, raid: out.raid, rounds };
  }
  throw new Error('the encounter never ended');
}

describe('a raid is an encounter on the map', () => {
  it('puts a marauder for each point of strength on the edge, making for the camp', () => {
    const w = startRaid(world({ inventory: { wood: 50 } }), 1, 3, { s: 7 });
    const e = w.hazards.encounter;
    expect(e).not.toBeNull();
    expect(e?.campId).toBe(1);
    expect(e?.round).toBe(1);
    expect(e?.marauders).toHaveLength(3);
    for (const m of e?.marauders ?? []) {
      expect(m.x === 0 || m.y === 0 || m.x === SIDE - 1 || m.y === SIDE - 1).toBe(true);
      expect(m.leaving).toBe(false);
    }
  });

  it('pauses the shift: every other action is refused, and ending a round costs no tap', () => {
    const w = startRaid(world({ inventory: { wood: 50 } }), 1, 1, { s: 7 });
    expect(frontierAct(w, { kind: 'tap', x: MID + 3, y: MID }).refusal).toBe('encounter');
    expect(frontierAct(w, { kind: 'endShift' }).refusal).toBe('encounter');
    const out = frontierAct(w, { kind: 'endRound' });
    expect(out.done).toBe(true);
    expect(out.state.tapsLeft).toBe(w.tapsLeft);
    expect(out.state.shift).toBe(w.shift);
    // Outside an encounter there is no round to end.
    expect(frontierAct(world(), { kind: 'endRound' }).refusal).toBe('noEncounter');
  });

  it('marauders step towards the camp each round, by the shortest way over open ground', () => {
    const w = startRaid(world(), 1, 1, { s: 7 });
    const before = w.hazards.encounter?.marauders[0];
    const after = frontierAct(w, { kind: 'endRound' }).state.hazards.encounter?.marauders[0];
    if (before === undefined || after === undefined) throw new Error('no marauder');
    const far = (m: { x: number; y: number }): number => Math.abs(m.x - MID) + Math.abs(m.y - MID);
    expect(far(before) - far(after)).toBe(marauderDef(before.kind).steps);
    expect(frontierAct(w, { kind: 'endRound' }).state.hazards.encounter?.round).toBe(2);
  });

  it('with no defenses each marauder loots, carries it off the map, and the raid ends', () => {
    const w = startRaid(world({ inventory: { wood: 100, coin: 40 } }), 1, 2, { s: 7 });
    const { state, raid, rounds } = playOut(w);
    expect(state.hazards.encounter).toBeNull();
    expect(rounds).toBeLessThanOrEqual(FRONTIER_ENCOUNTER.rounds);
    expect(raid.turnedAway).toBe(false);
    expect(raid.strength).toBe(2);
    // Each takes its share of what is in the store when it gets there; never coins.
    const first = Math.floor(100 * FRONTIER_RAID.stealShare);
    const second = Math.floor((100 - first) * FRONTIER_RAID.stealShare);
    expect(raid.stolen).toEqual([{ item: 'wood', count: first + second }]);
    expect(state.inventory.get('wood')).toBe(100 - first - second);
    expect(state.inventory.get('coin')).toBe(40);
  });

  it('a camp turns away a marauder for each defense level; the rest get through', () => {
    const base = world({ inventory: { wood: 100 } });
    const walled = playOut(startRaid(campWith(base, { level: 2, defense: 2 }), 1, 2, { s: 7 }));
    expect(walled.raid.turnedAway).toBe(true);
    expect(walled.raid.stolen).toEqual([]);
    expect(walled.state.inventory.get('wood')).toBe(100);
    const short = playOut(startRaid(campWith(base, { level: 2, defense: 1 }), 1, 2, { s: 7 }));
    expect(short.raid.turnedAway).toBe(false);
    expect(short.raid.stolen).toEqual([{ item: 'wood', count: 10 }]);
  });

  it('a looting marauder strips upgrades from the camp', () => {
    const w = campWith(world({ inventory: { wood: 100 } }), { level: 3 });
    const { state, raid } = playOut(startRaid(w, 1, 1, { s: 7 }));
    expect(raid.upgradesLost).toBe(FRONTIER_RAID.upgradesPerShortfall);
    expect(state.camps[0]?.level).toBe(3 - FRONTIER_RAID.upgradesPerShortfall);
  });

  it('marauders cannot cross pits: a camp ringed by a pit is not reached, and they go', () => {
    // A ring of air 4 squares out from the camp, all the way round.
    const special: { x: number; y: number; char: string }[] = [];
    for (let d = -4; d <= 4; d += 1) {
      special.push({ x: MID + d, y: MID - 4, char: '.' }, { x: MID + d, y: MID + 4, char: '.' });
      special.push({ x: MID - 4, y: MID + d, char: '.' }, { x: MID + 4, y: MID + d, char: '.' });
    }
    const w = startRaid(world({ special, inventory: { wood: 100 } }), 1, 2, { s: 7 });
    // No way in: no encounter starts.
    expect(w.hazards.encounter).toBeNull();
    expect(w.inventory.get('wood')).toBe(100);
  });

  it('is over after the last round whatever is left on the map', () => {
    const w = startRaid(world({ inventory: { wood: 100 } }), 1, 4, { s: 3 });
    expect(playOut(w).rounds).toBeLessThanOrEqual(FRONTIER_ENCOUNTER.rounds);
  });
});
