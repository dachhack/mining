// Encounters (docs/plans/encounters.md; owner, on build 305): marauders come
// onto the map and make for a camp, in rounds, while the shift is paused.
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_BARRICADE,
  FRONTIER_ENCOUNTER,
  FRONTIER_RAID,
  FRONTIER_TACTICS,
} from '../../src/data/frontier';
import { frontierAct, marauderDef, startRaid } from '../../src/engine';
import type { FrontierState, Raid } from '../../src/engine';
import { GRASS, NO_FEATURE } from '../../src/engine/frontier/state';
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

  /** A ring of pits 4 squares out from the camp, all the way round, less the squares in `gaps`. */
  const moat = (
    gaps: { x: number; y: number }[] = [],
  ): { x: number; y: number; char: string }[] => {
    const ring: { x: number; y: number; char: string }[] = [];
    for (let d = -4; d <= 4; d += 1) {
      ring.push({ x: MID + d, y: MID - 4, char: '.' }, { x: MID + d, y: MID + 4, char: '.' });
      ring.push({ x: MID - 4, y: MID + d, char: '.' }, { x: MID + 4, y: MID + d, char: '.' });
    }
    return ring.filter((p) => !gaps.some((g) => g.x === p.x && g.y === p.y));
  };
  /** `w` with a building of `kind` on (x, y). */
  const withBuilding = (
    w: FrontierState,
    kind: 'barricade' | 'trench',
    x: number,
    y: number,
  ): FrontierState => ({
    ...w,
    buildings: [...w.buildings, { kind, x, y, workers: 0, horses: 0 }],
  });
  /** `w`'s raid with its one marauder a plain raider on (x, y). */
  const raiderAt = (w: FrontierState, x: number, y: number): FrontierState => {
    const e = w.hazards.encounter;
    if (e === null) throw new Error('no raid');
    const marauders = e.marauders.map((m) => ({ ...m, kind: 'raider' as const, hits: 2, x, y }));
    return { ...w, hazards: { ...w.hazards, encounter: { ...e, marauders } } };
  };
  const end = (w: FrontierState): FrontierState => frontierAct(w, { kind: 'endRound' }).state;
  /** `w` with water standing in every square of `squares`. */
  const flood = (w: FrontierState, squares: { x: number; y: number }[]): FrontierState => {
    const flooded = w.hazards.flooded.slice();
    for (const p of squares) flooded[p.x + w.cube.size.x * p.y] = true;
    return { ...w, hazards: { ...w.hazards, flooded } };
  };

  // Owner, on the build of pull request 204: "Raiders should be able to go
  // over mined levels so should defenders."
  it('a dry pit is no obstacle: marauders walk down into mined ground and on', () => {
    const start = startRaid(world({ special: moat() }), 1, 1, { s: 7 });
    let w = end(raiderAt(start, MID + 5, MID));
    // Down into the pit at MID + 4: a climb costs FRONTIER_TACTICS.climbSteps of its 3 squares of
    // movement, and the climb out would cost more than it has left. Nothing was bridged.
    expect(FRONTIER_TACTICS.climbSteps).toBe(2);
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 4, y: MID });
    expect(w.hazards.encounter?.bridged).toEqual([]);
    // Next round: out of the pit, and one more step on the level.
    w = end(w);
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 2, y: MID });
  });

  // Encounters PR 3 (it was: no way in, no raid; a moat was a perfect defense).
  it('a camp ringed by water is still raided: a marauder bridges the water, which costs it a round', () => {
    const start = startRaid(flood(world({ special: moat() }), moat()), 1, 1, { s: 7 });
    expect(start.hazards.encounter?.marauders).toHaveLength(1);
    // Beside the moat, east of the camp: the water at MID + 4 is in its way.
    let w = raiderAt(start, MID + 5, MID);
    w = end(w);
    // It has not moved: it bridged the water.
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 5, y: MID });
    expect(w.hazards.encounter?.bridged).toEqual([MID + 4 + 25 * MID]);
    // Next round it steps down onto the bridge (a climb), and the round after it is out and at
    // the camp (2 from its middle).
    w = end(w);
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 4, y: MID });
    w = end(w);
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 2, y: MID });
    // The water itself is as it was: the bridge lasts only as long as the raid.
    expect(w.hazards.flooded).toBe(start.hazards.flooded);
  });

  it('marauders go round a barricade while there is a way, and break one when there is none', () => {
    // A moat with one gap east of the camp, and a barricade in the gap.
    const gap = { x: MID + 4, y: MID };
    const open = startRaid(flood(world({ special: moat([gap]) }), moat([gap])), 1, 1, { s: 7 });
    const shut = withBuilding(open, 'barricade', gap.x, gap.y);
    // With the gap open, a raider beside it walks through.
    expect(end(raiderAt(open, MID + 5, MID)).hazards.encounter?.marauders[0]?.x).toBe(MID + 2);
    // With a barricade in it there is no way: it strikes the barricade, a hit a round.
    let w = raiderAt(shut, MID + 5, MID);
    for (let hit = 1; hit < FRONTIER_BARRICADE.hits; hit += 1) {
      w = end(w);
      expect(w.hazards.encounter?.marauders[0]?.x).toBe(MID + 5);
      expect(w.hazards.encounter?.breaking).toEqual([
        { x: gap.x, y: gap.y, hits: FRONTIER_BARRICADE.hits - hit },
      ]);
    }
    // The last hit breaks it: the barricade is gone for good.
    w = end(w);
    expect(w.buildings).toEqual([]);
    expect(w.hazards.encounter?.breaking).toEqual([]);
    // On open ground, a barricade in the straight way is simply walked round.
    const field = withBuilding(startRaid(world(), 1, 1, { s: 7 }), 'barricade', MID + 4, MID);
    const round = end(raiderAt(field, MID + 5, MID));
    expect(round.buildings).toHaveLength(1);
    expect(round.hazards.encounter?.marauders[0]).not.toMatchObject({ x: MID + 5, y: MID });
  });

  it('a trench stops a marauder for the round', () => {
    const plain = raiderAt(startRaid(world(), 1, 1, { s: 7 }), MID + 6, MID);
    // Three steps a round: from MID + 6 to MID + 3.
    expect(end(plain).hazards.encounter?.marauders[0]?.x).toBe(MID + 3);
    // A trench on its first step: it stops there.
    const dug = withBuilding(plain, 'trench', MID + 5, MID);
    const w = end(dug);
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 5, y: MID });
    // And walks on from it the round after.
    expect(end(w).hazards.encounter?.marauders[0]?.x).toBe(MID + 2);
  });

  it('is over after the last round whatever is left on the map', () => {
    const w = startRaid(world({ inventory: { wood: 100 } }), 1, 4, { s: 3 });
    expect(playOut(w).rounds).toBeLessThanOrEqual(FRONTIER_ENCOUNTER.rounds);
  });

  it('fieldworks are built on grass or stone as well as bare dirt; a troop cannot stand on a barricade', () => {
    const stock = { wood: 50, stone: 50 };
    const grassy = world({ everywhere: GRASS, inventory: stock });
    // A saw house needs bare ground; a barricade clears the grass.
    expect(
      frontierAct(grassy, { kind: 'build', building: 'sawHouse', x: MID + 3, y: MID }).refusal,
    ).toBe('growing');
    const built = frontierAct(grassy, { kind: 'build', building: 'barricade', x: MID + 3, y: MID });
    expect(built.refusal).toBeNull();
    expect(built.state.buildings).toEqual([
      { kind: 'barricade', x: MID + 3, y: MID, workers: 0, horses: 0 },
    ]);
    expect(built.state.features[MID + 3 + 25 * MID]).toBe(NO_FEATURE);
    expect(built.state.inventory.get('wood')).toBe(50 - (FRONTIER_BARRICADE.cost[0]?.count ?? 0));
    // Stone ground takes a trench; a pit takes nothing.
    const stony = world({ top: '#', inventory: stock });
    expect(
      frontierAct(stony, { kind: 'build', building: 'trench', x: MID + 3, y: MID }).refusal,
    ).toBeNull();
    const pit = world({ special: [{ x: MID + 3, y: MID, char: '.' }], inventory: stock });
    expect(
      frontierAct(pit, { kind: 'build', building: 'barricade', x: MID + 3, y: MID }).refusal,
    ).toBe('ground');
  });
});
