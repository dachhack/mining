// Demolishing, and what comes back (owner, after the 0.31.0 build: "Need to
// make sure you can demolish all buildings and get some resources back";
// asked: half the cost; a camp keeps its rule; add-ons only with the camp).
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_DEFENSE,
  FRONTIER_DEMOLISH,
  FRONTIER_NEW_CAMP_COST,
  FRONTIER_PEN,
  FRONTIER_SMELTER,
  FRONTIER_WORK_CAMPS,
  FRONTIER_BARRACKS,
} from '../../src/data/frontier';
import {
  buildingAt,
  campRefund,
  campWorth,
  frontierAct,
  refundOf,
  rehouseTroops,
  removeBuildingRefusal,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { BUILDING_COSTS } from '../../src/engine/frontier/buildings';
import type { BuildingKind } from '../../src/engine/frontier/state';
import { MID, NEXT, rich, world } from './frontierHelpers';

/** Do `action` and expect it to be done. */
function act(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.done, `${action.kind}: ${out.refusal ?? ''}`).toBe(true);
  return out.state;
}

const PLENTY = { wood: 500, stone: 500, clay: 500, lumber: 500, copperIngot: 50, coin: 2000 };
const AT = { x: MID - 5, y: MID };

describe('what comes back', () => {
  it('is half of what was spent, like items together, rounded down', () => {
    expect(FRONTIER_DEMOLISH.refundShare).toBe(0.5);
    expect(
      refundOf([
        { item: 'wood', count: 15 },
        { item: 'stone', count: 10 },
        { item: 'wood', count: 6 },
        { item: 'copperLantern', count: 1 },
      ]),
    ).toEqual([
      { item: 'wood', count: 10 },
      { item: 'stone', count: 5 },
    ]);
  });
});

describe('every building can be removed, for 1 tap and half its cost', () => {
  const kinds: BuildingKind[] = [
    'sawHouse',
    'sugarShack',
    'ciderHouse',
    'prospector',
    'farmCamp',
    'hermitCamp',
  ];
  for (const kind of kinds) {
    it(`a ${kind}`, () => {
      const built = act(world({ inventory: PLENTY }), { kind: 'build', building: kind, ...AT });
      expect(buildingAt(built, AT.x, AT.y)?.kind).toBe(kind);
      const out = frontierAct(built, { kind: 'removeBuilding', ...AT });
      expect(out.done).toBe(true);
      expect(out.state.buildings).toEqual([]);
      expect(out.state.tapsLeft).toBe(built.tapsLeft - 1);
      for (const c of BUILDING_COSTS[kind]) {
        expect(out.state.inventory.get(c.item), `${kind}: ${c.item}`).toBe(
          (built.inventory.get(c.item) ?? 0) + Math.floor(c.count / 2),
        );
      }
      // The square is free again.
      expect(buildingAt(out.state, AT.x, AT.y)).toBe(null);
    });
  }

  it('a work camp gives back half the coins its workers were hired for', () => {
    let w = act(world({ inventory: PLENTY }), { kind: 'build', building: 'farmCamp', ...AT });
    w = act(w, { kind: 'hire', ...AT, who: 'worker' });
    w = act(w, { kind: 'hire', ...AT, who: 'worker' });
    const coins = w.inventory.get('coin') ?? 0;
    const out = act(w, { kind: 'removeBuilding', ...AT });
    expect(out.inventory.get('coin')).toBe(coins + FRONTIER_WORK_CAMPS.farmCamp.hire);
  });

  it('a saw house a lumberjack camp leans on stays until the camp is gone', () => {
    const SAW = { x: MID + 3, y: MID };
    const LUMBER = { x: MID + 4, y: MID };
    let w = act(world({ inventory: PLENTY }), { kind: 'build', building: 'sawHouse', ...SAW });
    w = act(w, { kind: 'build', building: 'lumberCamp', ...LUMBER });
    expect(removeBuildingRefusal(w, SAW.x, SAW.y)).toBe('lumberCamp');
    expect(frontierAct(w, { kind: 'removeBuilding', ...SAW }).done).toBe(false);
    const gone = act(w, { kind: 'removeBuilding', ...LUMBER });
    expect(removeBuildingRefusal(gone, SAW.x, SAW.y)).toBe(null);
  });

  it('is refused where no building stands', () => {
    const w = world({ inventory: PLENTY });
    expect(removeBuildingRefusal(w, AT.x, AT.y)).toBe('none');
    const out = frontierAct(w, { kind: 'removeBuilding', ...AT });
    expect(out.done).toBe(false);
    expect(out.state).toBe(w);
  });
});

describe('a demolished camp gives half back too', () => {
  it('its own cost, its upgrades and its add-ons, and whole what its smelter held', () => {
    const base = world({ inventory: rich() });
    const second = act(base, { kind: 'place', x: NEXT, y: MID });
    const camp = second.camps[1];
    if (camp === undefined) throw new Error('the second camp');
    const built = {
      ...camp,
      level: 2,
      smelter: true,
      smelterLevel: 1,
      smeltIron: 7,
      smeltCoal: 3,
      pen: true,
      defense: 1,
    };
    const worth = campWorth(built);
    // The camp, its level-2 upgrade, the smelter, the pen and the palisade.
    const wood = (stacks: { item: string; count: number }[]): number =>
      stacks.filter((s) => s.item === 'wood').reduce((n, s) => n + s.count, 0);
    expect(wood(worth)).toBeGreaterThanOrEqual(
      wood(FRONTIER_NEW_CAMP_COST) +
        wood(FRONTIER_PEN.cost) +
        wood(FRONTIER_DEFENSE[0]?.cost ?? []),
    );
    const back = campRefund(built);
    expect(back).toContainEqual({ item: 'rawIronOre', count: 7 });
    expect(back).toContainEqual({ item: 'coal', count: 3 });
    const stone = FRONTIER_SMELTER.cost.find((c) => c.item === 'stone')?.count ?? 0;
    expect(back.find((s) => s.item === 'stone')?.count).toBe(Math.floor(stone / 2));
    expect(back.find((s) => s.item === 'wood')?.count).toBe(Math.floor(wood(worth) / 2));

    // On the whole state: the first camp covers the second, so it may go.
    const state = { ...second, camps: second.camps.map((c) => (c.id === camp.id ? built : c)) };
    const woodBefore = state.inventory.get('wood') ?? 0;
    const out = act(state, { kind: 'demolish', id: camp.id });
    expect(out.camps).toHaveLength(1);
    expect(out.inventory.get('wood')).toBe(woodBefore + Math.floor(wood(worth) / 2));
    expect(out.inventory.get('rawIronOre') ?? 0).toBe((state.inventory.get('rawIronOre') ?? 0) + 7);
  });

  it('the free first camp gives back nothing for itself', () => {
    const first = world().camps[0];
    if (first === undefined) throw new Error('the first camp');
    expect(campWorth(first)).toEqual([]);
    expect(campRefund(first)).toEqual([]);
  });
});

describe("a demolished camp's troops move to another barracks (owner, after the 0.58.0 build)", () => {
  // Owner: "I'd like to move the troops to a new barracks if there is one."
  const camp = (over: Record<string, unknown>): FrontierState['camps'][number] => {
    const first = world().camps[0];
    if (first === undefined) throw new Error('the first camp');
    return { ...first, barracks: true, guards: 0, archers: 0, knights: 0, ...over };
  };

  it('the dearest first, healthy before wounded, until the barracks is full; the rest are lost', () => {
    expect(FRONTIER_BARRACKS.capacity).toBe(3);
    const home = camp({ id: 1, x: 10, y: 10, guards: 1 });
    const gone = camp({ id: 2, x: 14, y: 10, guards: 2, guardsHealing: [3], knights: 1 });
    const { camps, moved } = rehouseTroops([home, gone], 2);
    expect(camps.map((c) => c.id)).toEqual([1]);
    // Room for 2: the knight, then the healthy guard. The wounded guard is lost.
    expect(camps[0]).toMatchObject({ guards: 2, guardsHealing: [], knights: 1 });
    expect(moved).toEqual([
      { kind: 'knight', count: 1, to: 1 },
      { kind: 'guard', count: 1, to: 1 },
      { kind: 'guard', count: 1, to: null },
    ]);
  });

  it('the nearest camp with a barracks first, and a wounded troop keeps its rest', () => {
    const far = camp({ id: 1, x: 40, y: 10 });
    const near = camp({ id: 3, x: 16, y: 10, guards: 2 });
    const none = camp({ id: 4, x: 13, y: 10, barracks: false });
    const gone = camp({ id: 2, x: 14, y: 10, archers: 2, archersHealing: [4] });
    const { camps, moved } = rehouseTroops([far, gone, near, none], 2);
    // The camp without a barracks is passed over; the near one has room for one.
    expect(camps.find((c) => c.id === 3)).toMatchObject({ archers: 1, archersHealing: [] });
    expect(camps.find((c) => c.id === 1)).toMatchObject({ archers: 1, archersHealing: [4] });
    expect(camps.find((c) => c.id === 4)).toMatchObject({ archers: 0 });
    expect(moved).toEqual([
      { kind: 'archer', count: 1, to: 3 },
      { kind: 'archer', count: 1, to: 1 },
    ]);
  });

  it('with no other barracks they are lost, as before', () => {
    const home = camp({ id: 1, barracks: false });
    const gone = camp({ id: 2, x: 14, guards: 2 });
    expect(rehouseTroops([home, gone], 2).moved).toEqual([{ kind: 'guard', count: 2, to: null }]);
  });

  it('on the whole state, demolishing moves them', () => {
    const base = world({ inventory: rich() });
    const second = act(base, { kind: 'place', x: NEXT, y: MID });
    const state: FrontierState = {
      ...second,
      camps: second.camps.map((c) =>
        c.id === 1
          ? { ...c, barracks: true, guards: 1 }
          : { ...c, barracks: true, guards: 1, knights: 1 },
      ),
    };
    const out = act(state, { kind: 'demolish', id: 2 });
    expect(out.camps).toHaveLength(1);
    expect(out.camps[0]).toMatchObject({ id: 1, guards: 2, knights: 1 });
  });
});
