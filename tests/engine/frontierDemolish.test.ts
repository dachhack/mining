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
  FRONTIER_GUARD,
} from '../../src/data/frontier';
import {
  buildingAt,
  campRefund,
  campWorth,
  frontierAct,
  refundOf,
  barracksFor,
  campTroops,
  letGoRefund,
  moveTroops,
  suggestedHomes,
  troopHomesRefusal,
  troopWorth,
  removeBuildingRefusal,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import type { FrontierCamp } from '../../src/engine/frontier/state';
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

describe("a demolished camp's troops go where the player says (owner, after the 0.58.0 build)", () => {
  // Owner: "Let's let players decide which barracks each troop goes to. If
  // there is not enough room, warn the player before demolishing the camp.
  // Allow half refund for troops with no new home."
  const camp = (over: Partial<FrontierCamp>): FrontierCamp => {
    const first = world().camps[0];
    if (first === undefined) throw new Error('the first camp');
    return { ...first, barracks: true, guards: 0, archers: 0, knights: 0, ...over };
  };

  it('lists its troops the dearest first, healthy before wounded', () => {
    const c = camp({ guards: 2, guardsHealing: [3], archers: 1, knights: 1, knightsHealing: [2] });
    expect(campTroops(c)).toEqual([
      { kind: 'knight', rest: 2 },
      { kind: 'archer', rest: 0 },
      { kind: 'guard', rest: 0 },
      { kind: 'guard', rest: 3 },
    ]);
  });

  it('suggests the nearest barracks with room, each filled before the next, else let go', () => {
    expect(FRONTIER_BARRACKS.capacity).toBe(3);
    const far = camp({ id: 1, x: 40, y: 10 });
    const near = camp({ id: 3, x: 16, y: 10, guards: 2 });
    const none = camp({ id: 4, x: 13, y: 10, barracks: false });
    const gone = camp({ id: 2, x: 14, y: 10, guards: 5 });
    const camps = [far, gone, near, none];
    expect(barracksFor(camps, 2).map((c) => c.id)).toEqual([3, 1]);
    expect(suggestedHomes(camps, 2)).toEqual([3, 1, 1, 1, null]);
  });

  it('refuses homes that do not fit', () => {
    const home = camp({ id: 1, x: 10, y: 10, guards: 2 });
    const plain = camp({ id: 3, x: 20, y: 10, barracks: false });
    const gone = camp({ id: 2, x: 14, y: 10, guards: 2 });
    const camps = [home, gone, plain];
    expect(troopHomesRefusal(camps, 2, [1])).toBe('count');
    expect(troopHomesRefusal(camps, 2, [3, null])).toBe('noBarracks');
    expect(troopHomesRefusal(camps, 2, [2, null])).toBe('noBarracks');
    expect(troopHomesRefusal(camps, 2, [1, 1])).toBe('full');
    expect(troopHomesRefusal(camps, 2, [1, null])).toBeNull();
    expect(troopHomesRefusal(camps, 2, [null, null])).toBeNull();
  });

  it('moves each to its home, a wounded one keeping its rest; those let go give back half', () => {
    const a = camp({ id: 1, x: 10, y: 10 });
    const b = camp({ id: 3, x: 20, y: 10 });
    const gone = camp({ id: 2, x: 14, y: 10, knights: 1, guards: 2, guardsHealing: [4] });
    // knight -> 3, healthy guard -> let go, wounded guard -> 1
    const { camps, letGo } = moveTroops([a, gone, b], 2, [3, null, 1]);
    expect(camps.map((c) => c.id)).toEqual([1, 3]);
    expect(camps[0]).toMatchObject({ guards: 1, guardsHealing: [4] });
    expect(camps[1]).toMatchObject({ knights: 1, knightsHealing: [] });
    expect(letGo).toEqual([{ kind: 'guard', rest: 0 }]);
    expect(letGoRefund(letGo)).toEqual(refundOf(troopWorth('guard')));
    expect(troopWorth('guard')).toEqual([
      { item: 'coin', count: FRONTIER_GUARD.coins },
      ...FRONTIER_GUARD.cost,
    ]);
    // Two guards let go: their coins together, then halved.
    expect(
      letGoRefund([letGo[0] ?? { kind: 'guard', rest: 0 }, { kind: 'guard', rest: 1 }]),
    ).toContainEqual({
      item: 'coin',
      count: FRONTIER_GUARD.coins,
    });
  });

  describe('on the whole state', () => {
    const setUp = (): FrontierState => {
      const base = world({ inventory: rich() });
      const second = act(base, { kind: 'place', x: NEXT, y: MID });
      return {
        ...second,
        camps: second.camps.map((c) =>
          c.id === 1
            ? { ...c, barracks: true, guards: 1 }
            : { ...c, barracks: true, guards: 2, knights: 1 },
        ),
      };
    };

    it('the homes chosen, and half back for one let go', () => {
      const state = setUp();
      const coins = state.inventory.get('coin') ?? 0;
      // knight -> 1, guard -> let go, guard -> 1
      const out = act(state, { kind: 'demolish', id: 2, homes: [1, null, 1] });
      expect(out.camps).toHaveLength(1);
      expect(out.camps[0]).toMatchObject({ id: 1, guards: 2, knights: 1 });
      expect(out.inventory.get('coin') ?? 0).toBe(coins + Math.floor(FRONTIER_GUARD.coins / 2));
    });

    it('homes that do not fit are refused, and nothing happens', () => {
      const state = setUp();
      const out = frontierAct(state, { kind: 'demolish', id: 2, homes: [1, 1, 1] });
      expect(out.done).toBe(false);
      expect(out.state).toBe(state);
    });

    it('without homes, each goes where suggested', () => {
      const state = setUp();
      const out = act(state, { kind: 'demolish', id: 2 });
      // Room for 2 at camp 1: the knight and a guard; the other guard is let go.
      expect(out.camps[0]).toMatchObject({ guards: 2, knights: 1 });
      expect(out.inventory.get('coin') ?? 0).toBe(
        (state.inventory.get('coin') ?? 0) + Math.floor(FRONTIER_GUARD.coins / 2),
      );
    });
  });
});
