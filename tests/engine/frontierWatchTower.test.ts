// The watch tower (owner, after the 0.31.0 build: "Let's add a second level
// of the lantern which is a watch tower. Takes a lot to build it."; asked:
// ring +6 in all; 40 lumber, 60 stone and 10 iron ingots).
import { describe, expect, it } from 'vitest';
import { FRONTIER_LANTERN, FRONTIER_WATCH_TOWER } from '../../src/data/frontier';
import { campRadius, campRing, frontierAct, towerRefusal } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { stripCamp } from '../../src/engine/frontier/fire';
import { world } from './frontierHelpers';

const COST = { lumber: 40, stone: 60, ironIngot: 10 };

/** A world whose first camp is at `level`, with a lantern or not, holding `inventory`. */
function camp(level: number, lantern: boolean, inventory: Record<string, number>): FrontierState {
  const w = world({ inventory });
  return { ...w, camps: w.camps.map((c) => ({ ...c, level, lantern })) };
}

describe('the watch tower', () => {
  it('costs a lot: 40 lumber, 60 stone and 10 iron ingots, at a level-3 camp with a lantern', () => {
    expect(FRONTIER_WATCH_TOWER.cost).toEqual([
      { item: 'lumber', count: 40 },
      { item: 'stone', count: 60 },
      { item: 'ironIngot', count: 10 },
    ]);
    expect(FRONTIER_WATCH_TOWER.minLevel).toBe(3);
    expect(FRONTIER_WATCH_TOWER.ringBonus).toBe(6);
    expect(FRONTIER_WATCH_TOWER.ringBonus).toBeGreaterThan(FRONTIER_LANTERN.ringBonus);
  });

  it('is built for its cost and 1 tap, and takes the ring from +3 to +6', () => {
    const w = camp(3, true, COST);
    const before = w.camps[0];
    if (before === undefined) throw new Error('a camp');
    expect(campRing(before)).toBe(campRadius(3) + FRONTIER_LANTERN.ringBonus);
    const out = frontierAct(w, { kind: 'buildTower', id: 1 });
    expect(out.done).toBe(true);
    const after = out.state.camps[0];
    if (after === undefined) throw new Error('a camp');
    expect(after.tower).toBe(true);
    expect(after.lantern).toBe(true);
    // +6 in all, not +3 and +6.
    expect(campRing(after)).toBe(campRadius(3) + FRONTIER_WATCH_TOWER.ringBonus);
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 1);
    for (const [item, count] of Object.entries(COST)) {
      expect(out.state.inventory.get(item) ?? 0, item).toBe(0);
      expect(count).toBeGreaterThan(0);
    }
    // The squares it now reaches are seen.
    const seen = (s: FrontierState): number => s.seen.filter((x) => x).length;
    expect(seen(out.state)).toBeGreaterThanOrEqual(seen(w));
    // One per camp.
    expect(towerRefusal(out.state, 1)).toBe('hasTower');
  });

  it('is refused without a lantern, below level 3, without its cost, or at no camp', () => {
    expect(towerRefusal(camp(3, false, COST), 1)).toBe('noLantern');
    expect(towerRefusal(camp(2, true, COST), 1)).toBe('campLevel');
    expect(towerRefusal(camp(3, true, { ...COST, lumber: 39 }), 1)).toBe('cost');
    expect(towerRefusal(camp(3, true, COST), 9)).toBe('missing');
    const poor = camp(3, true, {});
    const out = frontierAct(poor, { kind: 'buildTower', id: 1 });
    expect(out.done).toBe(false);
    expect(out.state).toBe(poor);
  });

  it('is the first upgrade a fire or a raid takes, before the lantern under it', () => {
    const w = camp(3, true, COST);
    const built = frontierAct(w, { kind: 'buildTower', id: 1 }).state.camps[0];
    if (built === undefined) throw new Error('a camp');
    const one = stripCamp(built, 1);
    expect(one.taken).toBe(1);
    expect(one.camp.tower).toBe(false);
    expect(one.camp.lantern).toBe(true);
    const two = stripCamp(built, 2);
    expect(two.camp.tower).toBe(false);
    expect(two.camp.lantern).toBe(false);
  });
});
