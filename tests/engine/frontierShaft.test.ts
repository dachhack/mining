// The deep camp's second level (owner, after the 0.31.0 build: "Let's have a
// second level deep camp that you can mine in"; asked: dig the camp's own
// ground; a bigger ring only; late-game materials).
import { describe, expect, it } from 'vitest';
import { FRONTIER_DEEP_CAMP } from '../../src/data/frontier';
import {
  campRing,
  deepUpgradeRefusal,
  frontierAct,
  previewTap,
  sinkPlan,
  sinkRefusal,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { depthAt } from '../../src/engine/heightmap';
import { buildState } from './helpers';
import { MID, SIDE, world } from './frontierHelpers';

/** The pit's middle: north of the first camp, inside its ring. */
const PX = MID;
const PY = MID - 6;
const KIT = { campKit: 1, wood: 20, stone: 20 };
const UPGRADE = { lumber: 40, stone: 100, ironIngot: 20, bronzeIngot: 10 };

/**
 * A world of dirt, 8 layers deep, with a pit north of the camp: the 5 x 5
 * round (PX, PY) dug `floor` deep, and rings 1 shallower out to the surface.
 * A deep camp is placed in its middle (id 2), at level 2 if `shaft`.
 */
function pit(floor: number, shaft: boolean, inventory: Record<string, number>): FrontierState {
  const depthOf = (x: number, y: number): number => {
    const ring = Math.max(Math.abs(x - PX), Math.abs(y - PY));
    return Math.max(0, floor - Math.max(0, ring - 2));
  };
  const layers: string[][] = [];
  for (let z = 0; z < 8; z += 1) {
    const rows: string[] = [];
    for (let y = 0; y < SIDE; y += 1) {
      let row = '';
      for (let x = 0; x < SIDE; x += 1) row += z < depthOf(x, y) ? '.' : 'd';
      rows.push(row);
    }
    layers.push(rows);
  }
  const base = { ...world({ inventory: KIT }), cube: buildState({ layers }) };
  const placed = frontierAct(base, { kind: 'placeDeep', x: PX, y: PY });
  expect(placed.done, placed.refusal ?? '').toBe(true);
  return {
    ...placed.state,
    inventory: new Map(Object.entries(inventory)),
    camps: placed.state.camps.map((c) => (c.id === 2 ? { ...c, shaft } : c)),
  };
}

describe('the deep camp’s second level', () => {
  it('costs late-game materials, from the deep camp’s panel, and widens its ring to 16', () => {
    expect(FRONTIER_DEEP_CAMP.level2.cost).toEqual([
      { item: 'lumber', count: 40 },
      { item: 'stone', count: 100 },
      { item: 'ironIngot', count: 20 },
      { item: 'bronzeIngot', count: 10 },
    ]);
    expect(FRONTIER_DEEP_CAMP.level2.radius).toBe(16);
    const w = pit(3, false, UPGRADE);
    const before = w.camps[1];
    if (before === undefined) throw new Error('the deep camp');
    expect(campRing(before)).toBe(FRONTIER_DEEP_CAMP.radius);
    const out = frontierAct(w, { kind: 'upgradeDeep', id: 2 });
    expect(out.done).toBe(true);
    const after = out.state.camps[1];
    if (after === undefined) throw new Error('the deep camp');
    expect(after.shaft).toBe(true);
    expect(campRing(after)).toBe(16);
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 1);
    for (const item of Object.keys(UPGRADE)) expect(out.state.inventory.get(item) ?? 0).toBe(0);
    // Once only; never an ordinary camp; not without its cost.
    expect(deepUpgradeRefusal(out.state, 2)).toBe('max');
    expect(deepUpgradeRefusal(w, 1)).toBe('notDeep');
    expect(deepUpgradeRefusal(pit(3, false, {}), 2)).toBe('cost');
    expect(deepUpgradeRefusal(w, 9)).toBe('missing');
  });

  it('at level 2 its own ground is dug down a level, all nine squares at once, and the yield kept', () => {
    const w = pit(3, true, {});
    // A tap on its ground still does not dig it: the panel's button does.
    expect(previewTap(w, PX, PY).kind).toBe('camp');
    const out = frontierAct(w, { kind: 'sinkCamp', id: 2 });
    expect(out.done).toBe(true);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        expect(depthAt(out.state.cube, PX + dx, PY + dy)).toBe(4);
      }
    }
    // The floor round it is as it was; the camp stands where it stood, a level down.
    expect(depthAt(out.state.cube, PX + 2, PY)).toBe(3);
    expect(out.state.camps[1]).toMatchObject({ x: PX, y: PY, deep: true, shaft: true });
    expect(out.state.mined).toBe(w.mined + 9);
    // A tap a square without miners.
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 9);
  });

  it('costs the miners’ cap with miners, and is refused with too few taps', () => {
    const w = pit(3, true, { miner: 2 });
    const plan = sinkPlan(w, 2);
    expect('cost' in plan && plan.cost).toBe(7);
    expect(sinkRefusal({ ...w, tapsLeft: 6 }, 2)).toBe('noTaps');
    expect(frontierAct({ ...w, tapsLeft: 6 }, { kind: 'sinkCamp', id: 2 }).done).toBe(false);
  });

  it('cannot go more than a level below the floor round it', () => {
    const once = frontierAct(pit(3, true, {}), { kind: 'sinkCamp', id: 2 }).state;
    // The camp is at 4, the floor round it at 3: a second level down is too steep.
    expect(sinkRefusal(once, 2)).toBe('steep');
    const refused = frontierAct(once, { kind: 'sinkCamp', id: 2 });
    expect(refused.done).toBe(false);
    expect(refused.state).toBe(once);
  });

  it('is only for a level-2 deep camp', () => {
    expect(sinkRefusal(pit(3, false, {}), 2)).toBe('notShaft');
    expect(sinkRefusal(pit(3, true, {}), 1)).toBe('notShaft');
    expect(sinkRefusal(pit(3, true, {}), 9)).toBe('missing');
  });
});
