// Troops (docs/plans/encounters.md, PR 2; owner: "You need to deploy troops
// or defenses", "Maybe we add new resources you build for the battles like
// guards and knights").
//
// In the day, for 1 tap each (shift.ts charges it):
// - a camp of level FRONTIER_BARRACKS.minLevel or more builds a barracks
//   (`buildBarracks`), one a camp, for FRONTIER_BARRACKS.cost;
// - a barracks hires a guard (`hireGuard`) for FRONTIER_GUARD.coins and
//   FRONTIER_GUARD.cost (a sword, which the guard keeps), up to
//   FRONTIER_BARRACKS.capacity guards.
//
// In an encounter, for no tap, the player gives orders before ending the round:
// - `deployTroop`: a guard of a camp that is ready (not wounded, not on the
//   map already) is put on an open square within
//   FRONTIER_ENCOUNTER.deployReach of its camp's middle, with no troop or
//   marauder on it.
// - Each troop has FRONTIER_ENCOUNTER.troopActions actions a round (owner, on
//   build 345: "Two actions per turn. Move or attack or two of each"). A
//   move or a strike costs one; deploying is its first action of the round.
// - `moveTroop`: a troop walks to any square within its kind's `steps`
//   squares (owner: "Troops should have a radius of movement per turn"),
//   stepping between face neighbours that are open and have no troop or
//   marauder on them, round what is in its way (`troopReach`).
// - `strikeMarauder`: a troop strikes a marauder on one of the 8 squares
//   round it (an archer further). The marauder loses hits; at none it is
//   beaten: it is off the map, and what it carried is back in the store.
//
// When the round ends (encounters.ts, `endRound`), a marauder still coming
// for the camp that has a troop on one of the 8 squares round it strikes that
// troop (the one with the lowest number) and does not walk. A troop with no
// hits left is wounded: it is off the map and rests
// FRONTIER_GUARD.woundedShifts shifts (`restGuards`, each night) before it can
// be deployed again. A marauder leaving with loot does not stop to fight.
// When the encounter is over the troops left on the map go home, whole.

import { FRONTIER_BARRACKS, FRONTIER_ENCOUNTER, FRONTIER_TROOPS } from '../../data/frontier';
import type { TroopKind } from '../../data/frontier';
import { canAfford, coverLevelAt, pay } from './camps';
import { isTree } from './state';
import type { FrontierCamp, FrontierEncounter, FrontierState, FrontierTroop } from './state';

// ----- The barracks and hiring -----

/**
 * Why a barracks cannot be built at camp `id`, or `null` if it can:
 * - 'missing': there is no such camp;
 * - 'hasBarracks': the camp has one already;
 * - 'campLevel': the camp is below FRONTIER_BARRACKS.minLevel;
 * - 'cost': the store does not hold FRONTIER_BARRACKS.cost.
 */
export type BarracksRefusal = 'missing' | 'hasBarracks' | 'campLevel' | 'cost';

export function barracksRefusal(state: FrontierState, id: number): BarracksRefusal | null {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return 'missing';
  if (camp.barracks) return 'hasBarracks';
  if (camp.level < FRONTIER_BARRACKS.minLevel) return 'campLevel';
  if (!canAfford(state.inventory, FRONTIER_BARRACKS.cost)) return 'cost';
  return null;
}

/** Build a barracks at camp `id`. If `barracksRefusal` says no, the very same state comes back. */
export function buildBarracks(state: FrontierState, id: number): FrontierState {
  if (barracksRefusal(state, id) !== null) return state;
  return {
    ...state,
    camps: state.camps.map((c) => (c.id === id ? { ...c, barracks: true } : c)),
    inventory: pay(state.inventory, FRONTIER_BARRACKS.cost),
  };
}

/** How many troops of `kind` camp `camp` has hired, wounded ones too. */
export function troopsOf(camp: FrontierCamp, kind: TroopKind): number {
  if (kind === 'archer') return camp.archers;
  if (kind === 'knight') return camp.knights;
  return camp.guards;
}

/** For each wounded troop of `kind` at `camp`, the shifts it still rests. */
export function healingOf(camp: FrontierCamp, kind: TroopKind): number[] {
  if (kind === 'archer') return camp.archersHealing;
  if (kind === 'knight') return camp.knightsHealing;
  return camp.guardsHealing;
}

/** `camp` with `count` troops of `kind`, and `healing` for its wounded ones. */
function withTroops(
  camp: FrontierCamp,
  kind: TroopKind,
  count: number,
  healing: number[],
): FrontierCamp {
  if (kind === 'archer') return { ...camp, archers: count, archersHealing: healing };
  if (kind === 'knight') return { ...camp, knights: count, knightsHealing: healing };
  return { ...camp, guards: count, guardsHealing: healing };
}

/** `camp` with one more of its `kind` wounded, resting that kind's `woundedShifts` (encounters.ts). */
export function woundTroop(camp: FrontierCamp, kind: TroopKind): FrontierCamp {
  const healing = [...healingOf(camp, kind), FRONTIER_TROOPS[kind].woundedShifts];
  return withTroops(camp, kind, troopsOf(camp, kind), healing);
}

/** Every troop hired at `camp`, of any kind: a barracks holds FRONTIER_BARRACKS.capacity. */
export function troopsAt(camp: FrontierCamp): number {
  return camp.guards + camp.archers + camp.knights;
}

/**
 * Why a troop of `kind` cannot be hired at camp `id`, or `null` if one can:
 * - 'missing': there is no such camp;
 * - 'noBarracks': the camp has no barracks;
 * - 'full': the barracks holds FRONTIER_BARRACKS.capacity troops already;
 * - 'cost': the store does not hold the kind's coins and goods.
 */
export type GuardRefusal = 'missing' | 'noBarracks' | 'full' | 'cost';

export function troopRefusal(
  state: FrontierState,
  id: number,
  kind: TroopKind,
): GuardRefusal | null {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return 'missing';
  if (!camp.barracks) return 'noBarracks';
  if (troopsAt(camp) >= FRONTIER_BARRACKS.capacity) return 'full';
  const def = FRONTIER_TROOPS[kind];
  const coins = state.inventory.get('coin') ?? 0;
  if (coins < def.coins || !canAfford(state.inventory, def.cost)) return 'cost';
  return null;
}

/** Hire a troop of `kind` at camp `id`. If `troopRefusal` says no, the very same state comes back. */
export function hireTroop(state: FrontierState, id: number, kind: TroopKind): FrontierState {
  if (troopRefusal(state, id, kind) !== null) return state;
  const def = FRONTIER_TROOPS[kind];
  const cost = [...def.cost, { item: 'coin' as const, count: def.coins }];
  return {
    ...state,
    camps: state.camps.map((c) =>
      c.id === id ? withTroops(c, kind, troopsOf(c, kind) + 1, healingOf(c, kind)) : c,
    ),
    inventory: pay(state.inventory, cost),
  };
}

/** `troopRefusal` for a guard (the action `hireGuard`, from encounters PR 2). */
export function guardRefusal(state: FrontierState, id: number): GuardRefusal | null {
  return troopRefusal(state, id, 'guard');
}

/** `hireTroop` for a guard. */
export function hireGuard(state: FrontierState, id: number): FrontierState {
  return hireTroop(state, id, 'guard');
}

/** How many of `camp`'s troops of `kind` can be deployed now: not wounded, and not on the map already. */
export function readyTroops(
  camp: FrontierCamp,
  encounter: FrontierEncounter | null,
  kind: TroopKind,
): number {
  const out =
    encounter === null
      ? 0
      : encounter.troops.filter((t) => t.campId === camp.id && t.kind === kind).length;
  return Math.max(0, troopsOf(camp, kind) - healingOf(camp, kind).length - out);
}

/** `readyTroops` for guards. */
export function readyGuards(camp: FrontierCamp, encounter: FrontierEncounter | null): number {
  return readyTroops(camp, encounter, 'guard');
}

/** The night's rest: each wounded troop is a shift nearer to being ready; those at 0 are ready. */
export function restGuards(state: FrontierState): FrontierState {
  const resting = (c: FrontierCamp): number =>
    c.guardsHealing.length + c.archersHealing.length + c.knightsHealing.length;
  if (state.camps.every((c) => resting(c) === 0)) return state;
  const rest = (list: number[]): number[] => list.map((n) => n - 1).filter((n) => n > 0);
  return {
    ...state,
    camps: state.camps.map((c) => ({
      ...c,
      guardsHealing: rest(c.guardsHealing),
      archersHealing: rest(c.archersHealing),
      knightsHealing: rest(c.knightsHealing),
    })),
  };
}

// ----- Orders in an encounter -----

/** Is there a troop or a marauder on (x, y)? */
function taken(e: FrontierEncounter, x: number, y: number): boolean {
  return (
    e.troops.some((t) => t.x === x && t.y === y) || e.marauders.some((m) => m.x === x && m.y === y)
  );
}

/**
 * Is there footing on (x, y) for a troop or a marauder? On the map, with no
 * tree and no standing water. Mined ground is footing however deep (owner, on
 * the build of pull request 204: "Raiders should be able to go over mined
 * levels so should defenders"): they climb down and up again. Animals still
 * keep to ground level (generation.ts, `walkable`).
 */
export function footing(state: FrontierState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.cube.size.x || y >= state.cube.size.y) return false;
  const i = x + state.cube.size.x * y;
  return !isTree(state.features[i]) && state.hazards.flooded[i] !== true;
}

/** Can a troop stand on (x, y)? Footing (not a tree or water), no barricade, and nobody there. */
function free(state: FrontierState, e: FrontierEncounter, x: number, y: number): boolean {
  if (!footing(state, x, y)) return false;
  // A barricade is in troops' way too.
  if (state.buildings.some((b) => b.kind === 'barricade' && b.x === x && b.y === y)) return false;
  return !taken(e, x, y);
}

/** `state` with its encounter changed to `e`. */
function withEncounter(state: FrontierState, e: FrontierEncounter): FrontierState {
  return { ...state, hazards: { ...state.hazards, encounter: e } };
}

/**
 * Why a troop of `kind` of camp `campId` cannot be deployed on (x, y), or `null` if it can:
 * - 'noEncounter': there is no encounter;
 * - 'missing': there is no such camp;
 * - 'noTroops': the camp has none of that kind ready (none hired, all wounded or all on the map);
 * - 'far': the square is more than FRONTIER_ENCOUNTER.deployReach from the camp's middle (in a
 *   dragon encounter: no camp lights it);
 * - 'blocked': the square is not open ground, or somebody stands on it.
 */
export type DeployRefusal = 'noEncounter' | 'missing' | 'noTroops' | 'far' | 'blocked';

export function deployRefusal(
  state: FrontierState,
  campId: number,
  x: number,
  y: number,
  kind: TroopKind = 'guard',
): DeployRefusal | null {
  const e = state.hazards.encounter;
  if (e === null) return 'noEncounter';
  const camp = state.camps.find((c) => c.id === campId);
  if (camp === undefined) return 'missing';
  if (readyTroops(camp, e, kind) === 0) return 'noTroops';
  if (e.kind === 'dragon') {
    // Against a dragon, anywhere the camps light: it lands where it likes,
    // and a troop that had to walk from its camp would never meet it.
    if (coverLevelAt(state.camps, x, y) <= 0) return 'far';
  } else {
    const far = Math.max(Math.abs(x - camp.x), Math.abs(y - camp.y));
    if (far > FRONTIER_ENCOUNTER.deployReach) return 'far';
  }
  if (!free(state, e, x, y)) return 'blocked';
  return null;
}

/** Deploy a troop of `kind` of camp `campId` on (x, y). If `deployRefusal` says no, the very same state comes back. */
export function deployTroop(
  state: FrontierState,
  campId: number,
  x: number,
  y: number,
  kind: TroopKind = 'guard',
): FrontierState {
  const e = state.hazards.encounter;
  if (e === null || deployRefusal(state, campId, x, y, kind) !== null) return state;
  const troop: FrontierTroop = {
    id: e.nextTroopId,
    kind,
    campId,
    x,
    y,
    hits: FRONTIER_TROOPS[kind].hits,
    // Deploying is its first action of the round.
    actionsLeft: FRONTIER_ENCOUNTER.troopActions - 1,
  };
  return withEncounter(state, {
    ...e,
    troops: [...e.troops, troop],
    nextTroopId: e.nextTroopId + 1,
  });
}

/**
 * The squares troop `troopId` can walk to in one move: every square within
 * its kind's `steps` squares of it, counting steps between face neighbours
 * that a troop can stand on (`free`), so a tree, water, a barricade, another
 * troop or a marauder is walked round, not through. Its own square is not
 * one. Row by row. Empty if there is no such troop.
 */
export function troopReach(state: FrontierState, troopId: number): { x: number; y: number }[] {
  const e = state.hazards.encounter;
  const troop = e?.troops.find((t) => t.id === troopId);
  if (e === null || troop === undefined) return [];
  const width = state.cube.size.x;
  const most = FRONTIER_TROOPS[troop.kind].steps;
  // A flood from its square: `far` is the steps taken to reach each square.
  const far = new Map<number, number>([[troop.x + width * troop.y, 0]]);
  const queue = [{ x: troop.x, y: troop.y }];
  for (let k = 0; k < queue.length; k += 1) {
    const at = queue[k];
    if (at === undefined) break;
    const steps = far.get(at.x + width * at.y) ?? 0;
    if (steps >= most) continue;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = at.x + (dx ?? 0);
      const y = at.y + (dy ?? 0);
      if (far.has(x + width * y) || !free(state, e, x, y)) continue;
      far.set(x + width * y, steps + 1);
      queue.push({ x, y });
    }
  }
  return queue.slice(1).sort((a, b) => a.y - b.y || a.x - b.x);
}

/**
 * Why troop `troopId` cannot move to (x, y), or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop on the map;
 * - 'noActions': it has used its actions this round;
 * - 'blocked': the square is not open ground, or somebody stands on it;
 * - 'far': it cannot walk there within its kind's `steps` squares (`troopReach`).
 */
export type MoveRefusal = 'noEncounter' | 'missing' | 'noActions' | 'blocked' | 'far';

export function moveRefusal(
  state: FrontierState,
  troopId: number,
  x: number,
  y: number,
): MoveRefusal | null {
  const e = state.hazards.encounter;
  if (e === null) return 'noEncounter';
  const troop = e.troops.find((t) => t.id === troopId);
  if (troop === undefined) return 'missing';
  if (troop.actionsLeft <= 0) return 'noActions';
  if (!free(state, e, x, y)) return 'blocked';
  if (!troopReach(state, troopId).some((sq) => sq.x === x && sq.y === y)) return 'far';
  return null;
}

/** Move troop `troopId` to (x, y), for one action. If `moveRefusal` says no, the very same state comes back. */
export function moveTroop(
  state: FrontierState,
  troopId: number,
  x: number,
  y: number,
): FrontierState {
  const e = state.hazards.encounter;
  if (e === null || moveRefusal(state, troopId, x, y) !== null) return state;
  return withEncounter(state, {
    ...e,
    troops: e.troops.map((t) =>
      t.id === troopId ? { ...t, x, y, actionsLeft: t.actionsLeft - 1 } : t,
    ),
  });
}

/**
 * Why troop `troopId` cannot strike marauder `marauderId`, or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop, or no such marauder, on the map;
 * - 'noActions': the troop has used its actions this round;
 * - 'notBeside': the marauder is further off than the troop's kind strikes (`range`: 1 is the
 *   8 squares round it; an archer reaches further).
 */
export type StrikeRefusal = 'noEncounter' | 'missing' | 'noActions' | 'notBeside';

export function strikeRefusal(
  state: FrontierState,
  troopId: number,
  marauderId: number,
): StrikeRefusal | null {
  const e = state.hazards.encounter;
  if (e === null) return 'noEncounter';
  const troop = e.troops.find((t) => t.id === troopId);
  const marauder = e.marauders.find((m) => m.id === marauderId);
  if (troop === undefined || marauder === undefined) return 'missing';
  if (troop.actionsLeft <= 0) return 'noActions';
  const far = Math.max(Math.abs(troop.x - marauder.x), Math.abs(troop.y - marauder.y));
  if (far > FRONTIER_TROOPS[troop.kind].range) return 'notBeside';
  return null;
}

/** Is `b` on one of the 8 squares round `a`? */
export function beside(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const far = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  return far === 1;
}

/**
 * Troop `troopId` strikes marauder `marauderId`, for one action: the marauder loses the hits
 * the troop's kind strikes for (`strike`), and with none left it is beaten: off the map, and what it carried is back
 * in the store. If `strikeRefusal` says no, the very same state comes back.
 */
export function strikeMarauder(
  state: FrontierState,
  troopId: number,
  marauderId: number,
): FrontierState {
  const e = state.hazards.encounter;
  if (e === null || strikeRefusal(state, troopId, marauderId) !== null) return state;
  const troops = e.troops.map((t) =>
    t.id === troopId ? { ...t, actionsLeft: t.actionsLeft - 1 } : t,
  );
  const marauder = e.marauders.find((m) => m.id === marauderId);
  const striker = e.troops.find((t) => t.id === troopId);
  if (marauder === undefined || striker === undefined) return state;
  const strike = FRONTIER_TROOPS[striker.kind].strike;
  if (marauder.hits > strike) {
    const marauders = e.marauders.map((m) =>
      m.id === marauderId ? { ...m, hits: m.hits - strike } : m,
    );
    return withEncounter(state, { ...e, troops, marauders });
  }
  // Beaten: its loot goes back into the store.
  const inventory = new Map(state.inventory);
  const wonBack = new Map(e.wonBack.map((s) => [s.item as string, s.count]));
  for (const stack of marauder.loot) {
    inventory.set(stack.item, (inventory.get(stack.item) ?? 0) + stack.count);
    wonBack.set(stack.item, (wonBack.get(stack.item) ?? 0) + stack.count);
  }
  const next: FrontierEncounter = {
    ...e,
    troops,
    marauders: e.marauders.filter((m) => m.id !== marauderId),
    beaten: e.beaten + 1,
    wonBack: [...wonBack.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([item, count]) => ({
        item: item as FrontierEncounter['wonBack'][number]['item'],
        count,
      })),
  };
  return withEncounter({ ...state, inventory }, next);
}

/** Every troop hired at any camp's barracks, resting ones too: each eats when the crew eats (shift.ts, `upkeepDue`). */
export function guardsHired(state: FrontierState): number {
  let n = 0;
  for (const camp of state.camps) n += troopsAt(camp);
  return n;
}
