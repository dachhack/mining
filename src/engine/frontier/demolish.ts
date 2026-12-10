// Demolishing, and what comes back (owner, after the 0.31.0 build: "Need to
// make sure you can demolish all buildings and get some resources back";
// asked: half the cost; a camp keeps its rule; add-ons only with the camp).
//
// - Every building can be removed (`removeBuilding`, 1 tap): a saw house, a
//   sugar shack, a cider house, a prospector's hut, and the work
//   camps. Until engine 0.32.0 none could. A saw house that a lumberjack
//   camp leans on (it must touch one: buildings.ts) is refused until that
//   camp is gone or touches another.
// - A camp is demolished as before (camps.ts: another camp's ring must cover
//   its ground), and now gives a refund too.
// - What comes back is FRONTIER_DEMOLISH.refundShare of what was spent on
//   it, item by item, rounded down (`refundOf`):
//   - a building: its cost, and the coins its workers and horses were hired for;
//   - a camp: its own cost (not the free first camp's), every upgrade, and
//     its smelter (and the kits used on it), pen, defenses, lantern, watch
//     tower and second level. Half of one lantern or one kit rounds down to
//     nothing.
//   What a smelter holds (ore and coal loaded) comes back whole: it was
//   never spent. So do a pen's animals, as before.
// - A camp's guards, archers and knights move to other camps' barracks,
//   each to the one the player chooses (owner, after the 0.58.0 build: "I'd
//   like to move the troops to a new barracks if there is one", then "Let's
//   let players decide which barracks each troop goes to. If there is not
//   enough room, warn the player before demolishing the camp. Allow half
//   refund for troops with no new home"; `moveTroops`). One with no new
//   home is let go, for half what it was hired for. Until engine 0.59.0
//   they were all lost with the camp.
//
// The numbers are in src/data/frontier.ts.

import type { ItemStack } from '../../data';
import {
  FRONTIER_DEEP_CAMP,
  FRONTIER_DEFENSE,
  FRONTIER_DEMOLISH,
  FRONTIER_LANTERN,
  FRONTIER_NEW_CAMP_COST,
  FRONTIER_PEN,
  FRONTIER_SMELTER,
  FRONTIER_WATCH_TOWER,
  FRONTIER_BARRACKS,
  FRONTIER_TROOPS,
  FRONTIER_WORK_CAMPS,
  HIRED_KINDS,
} from '../../data/frontier';
import { BUILDING_COSTS, besideSawHouse, buildingAt } from './buildings';
import type { TroopKind } from '../../data/frontier';
import { upgradeCostFrom } from './camps';
import { isWorkCamp } from './state';
import { healingOf, troopsAt, troopsOf, withTroops } from './troops';
import type { FrontierBuilding, FrontierCamp, FrontierState } from './state';
import { gained } from './surface';

/** FRONTIER_DEMOLISH.refundShare of `spent`, like items added together, each rounded down; nothing for a stack that rounds to 0. */
export function refundOf(spent: ItemStack[]): ItemStack[] {
  const total = new Map<ItemStack['item'], number>();
  for (const st of spent) total.set(st.item, (total.get(st.item) ?? 0) + st.count);
  const back: ItemStack[] = [];
  for (const [item, count] of total) {
    const n = Math.floor(count * FRONTIER_DEMOLISH.refundShare);
    if (n > 0) back.push({ item, count: n });
  }
  return back;
}

/** Everything spent on building `b`: its cost, and the coins its workers and horses were hired for. */
export function buildingWorth(b: FrontierBuilding): ItemStack[] {
  const spent: ItemStack[] = [...BUILDING_COSTS[b.kind]];
  if (isWorkCamp(b.kind)) {
    const def = FRONTIER_WORK_CAMPS[b.kind];
    const coins = b.workers * def.hire + b.horses * (def.horse?.hire ?? 0);
    if (coins > 0) spent.push({ item: 'coin', count: coins });
  }
  return spent;
}

/** Everything spent on camp `camp`: see the top of this file. */
export function campWorth(camp: FrontierCamp): ItemStack[] {
  const spent: ItemStack[] = [];
  if (camp.deep) {
    spent.push(...FRONTIER_DEEP_CAMP.cost);
    if (camp.shaft) spent.push(...FRONTIER_DEEP_CAMP.level2.cost);
  } else {
    // The first camp was free.
    if (camp.id !== 1) spent.push(...FRONTIER_NEW_CAMP_COST);
    for (let level = 1; level < camp.level; level += 1) {
      spent.push(...(upgradeCostFrom(level) ?? []));
    }
  }
  if (camp.smelter) {
    spent.push(...FRONTIER_SMELTER.cost);
    for (let level = 1; level < camp.smelterLevel; level += 1) {
      const kit = FRONTIER_SMELTER.kits[level - 1];
      if (kit !== undefined) spent.push({ item: kit, count: 1 });
    }
  }
  if (camp.pen) spent.push(...FRONTIER_PEN.cost);
  for (let level = 0; level < camp.defense; level += 1) {
    spent.push(...(FRONTIER_DEFENSE[level]?.cost ?? []));
  }
  if (camp.lantern) spent.push({ item: FRONTIER_LANTERN.item, count: 1 });
  if (camp.tower) spent.push(...FRONTIER_WATCH_TOWER.cost);
  if (camp.barracks) spent.push(...FRONTIER_BARRACKS.cost);
  return spent;
}

/** What demolishing camp `camp` gives back: its refund, and whole what its smelter holds. (Its pen's animals are camps.ts's to return.) */
export function campRefund(camp: FrontierCamp): ItemStack[] {
  const back = refundOf(campWorth(camp));
  const held: [ItemStack['item'], number][] = [
    ['rawIronOre', camp.smeltIron],
    ['rawCopperOre', camp.smeltCopper],
    ['rawTinOre', camp.smeltTin],
    ['rawSilverOre', camp.smeltSilver],
    ['rawGoldOre', camp.smeltGold],
    ['coal', camp.smeltCoal],
  ];
  for (const [item, count] of held) if (count > 0) back.push({ item, count });
  return back;
}

/**
 * Why the building on square (x, y) cannot be removed, or `null` if it can:
 * - 'none': no building stands there;
 * - 'lumberCamp': it is a saw house, and a lumberjack camp touches no other.
 */
export type RemoveRefusal = 'none' | 'lumberCamp';

export function removeBuildingRefusal(
  state: FrontierState,
  x: number,
  y: number,
): RemoveRefusal | null {
  const b = buildingAt(state, x, y);
  if (b === null) return 'none';
  if (b.kind === 'sawHouse') {
    const without = { buildings: state.buildings.filter((o) => o !== b) };
    const leans = state.buildings.some(
      (o) => o.kind === 'lumberCamp' && !besideSawHouse(without, o.x, o.y),
    );
    if (leans) return 'lumberCamp';
  }
  return null;
}

/** Remove the building on (x, y): it goes, and its refund comes back. If `removeBuildingRefusal` says no, the very same state comes back. */
export function removeBuilding(state: FrontierState, x: number, y: number): FrontierState {
  const b = buildingAt(state, x, y);
  if (b === null || removeBuildingRefusal(state, x, y) !== null) return state;
  let inventory = state.inventory;
  for (const stack of refundOf(buildingWorth(b))) inventory = gained(inventory, stack);
  return { ...state, buildings: state.buildings.filter((o) => o !== b), inventory };
}

/** One hired troop of a camp: its kind, and the shifts it still rests (0 if it is not wounded). */
export interface CampTroop {
  kind: TroopKind;
  rest: number;
}

/**
 * Every guard, archer and knight hired at `camp`, in the order a demolish
 * names their new homes (`homes`): knights, then archers, then guards (the
 * dearest first), and of a kind the healthy ones before the wounded.
 */
export function campTroops(camp: FrontierCamp): CampTroop[] {
  const list: CampTroop[] = [];
  // HIRED_KINDS lists guard, archer, knight: the dearest first is the other way.
  for (const kind of [...HIRED_KINDS].reverse()) {
    const wounded = healingOf(camp, kind);
    const healthy = troopsOf(camp, kind) - wounded.length;
    for (let n = 0; n < healthy; n += 1) list.push({ kind, rest: 0 });
    for (const rest of wounded) list.push({ kind, rest });
  }
  return list;
}

/** The other camps with a barracks that troops of a demolished camp `id` may move to, the nearest first (then the lower id). */
export function barracksFor(camps: FrontierCamp[], id: number): FrontierCamp[] {
  const gone = camps.find((c) => c.id === id);
  if (gone === undefined) return [];
  const dist = (c: FrontierCamp): number => (c.x - gone.x) ** 2 + (c.y - gone.y) ** 2;
  return camps
    .filter((c) => c.id !== id && c.barracks)
    .sort((a, b) => dist(a) - dist(b) || a.id - b.id);
}

/**
 * Where each of camp `id`'s troops (`campTroops`) goes if the player does not
 * say: the nearest barracks with room, each filled before the next; `null`
 * (let go, for half its cost) where none has room. The screen starts from it.
 */
export function suggestedHomes(camps: FrontierCamp[], id: number): (number | null)[] {
  const gone = camps.find((c) => c.id === id);
  if (gone === undefined) return [];
  const room = new Map(
    barracksFor(camps, id).map((c) => [c.id, FRONTIER_BARRACKS.capacity - troopsAt(c)]),
  );
  return campTroops(gone).map(() => {
    for (const [to, left] of room) {
      if (left > 0) {
        room.set(to, left - 1);
        return to;
      }
    }
    return null;
  });
}

/**
 * Why `homes` cannot be the new homes of camp `id`'s troops, or `null` if it can:
 * - 'count': it does not name one home (or `null`) for each of its troops;
 * - 'noBarracks': a home is not another camp with a barracks;
 * - 'full': more would go to a barracks than it has room for (FRONTIER_BARRACKS.capacity).
 */
export type TroopHomesRefusal = 'count' | 'noBarracks' | 'full';

export function troopHomesRefusal(
  camps: FrontierCamp[],
  id: number,
  homes: (number | null)[],
): TroopHomesRefusal | null {
  const gone = camps.find((c) => c.id === id);
  if (gone === undefined || homes.length !== campTroops(gone).length) return 'count';
  const open = barracksFor(camps, id);
  for (const to of homes) {
    if (to !== null && !open.some((c) => c.id === to)) return 'noBarracks';
  }
  for (const c of open) {
    const coming = homes.filter((to) => to === c.id).length;
    if (troopsAt(c) + coming > FRONTIER_BARRACKS.capacity) return 'full';
  }
  return null;
}

/** What hiring a troop of `kind` cost: its coins and its goods (FRONTIER_TROOPS). */
export function troopWorth(kind: TroopKind): ItemStack[] {
  const def = FRONTIER_TROOPS[kind];
  return def.coins > 0 ? [{ item: 'coin', count: def.coins }, ...def.cost] : [...def.cost];
}

/** What letting `troops` go gives back: half of what they were hired for, like items together, rounded down. */
export function letGoRefund(troops: CampTroop[]): ItemStack[] {
  return refundOf(troops.flatMap((t) => troopWorth(t.kind)));
}

/**
 * Move camp `id`'s troops to their new `homes` (owner, after the 0.58.0
 * build: "Let's let players decide which barracks each troop goes to. If
 * there is not enough room, warn the player before demolishing the camp.
 * Allow half refund for troops with no new home."). A wounded one keeps the
 * shifts it still rests. Returns the other camps, with the troops added, and
 * the troops let go (`null` homes). `troopHomesRefusal` must say yes first.
 */
export function moveTroops(
  camps: FrontierCamp[],
  id: number,
  homes: (number | null)[],
): { camps: FrontierCamp[]; letGo: CampTroop[] } {
  const gone = camps.find((c) => c.id === id);
  const others = camps.filter((c) => c.id !== id);
  if (gone === undefined) return { camps: others, letGo: [] };
  const byId = new Map(others.map((c) => [c.id, c]));
  const letGo: CampTroop[] = [];
  campTroops(gone).forEach((troop, i) => {
    const to = homes[i] ?? null;
    const home = to === null ? undefined : byId.get(to);
    if (to === null || home === undefined) {
      letGo.push(troop);
      return;
    }
    const healing =
      troop.rest > 0 ? [...healingOf(home, troop.kind), troop.rest] : healingOf(home, troop.kind);
    byId.set(to, withTroops(home, troop.kind, troopsOf(home, troop.kind) + 1, healing));
  });
  return { camps: others.map((c) => byId.get(c.id) ?? c), letGo };
}
