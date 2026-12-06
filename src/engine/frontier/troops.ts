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
//   marauder on it. It has no steps left that round, but may strike.
// - `moveTroop`: a troop steps to a face neighbour that is open and has no
//   troop or marauder on it, up to FRONTIER_GUARD.steps squares a round.
// - `strikeMarauder`: a troop strikes a marauder on one of the 8 squares
//   round it, once a round. The marauder loses a hit; at none it is beaten:
//   it is off the map, and what it carried is back in the store.
//
// When the round ends (encounters.ts, `endRound`), a marauder still coming
// for the camp that has a troop on one of the 8 squares round it strikes that
// troop (the one with the lowest number) and does not walk. A troop with no
// hits left is wounded: it is off the map and rests
// FRONTIER_GUARD.woundedShifts shifts (`restGuards`, each night) before it can
// be deployed again. A marauder leaving with loot does not stop to fight.
// When the encounter is over the troops left on the map go home, whole.

import { FRONTIER_BARRACKS, FRONTIER_ENCOUNTER, FRONTIER_GUARD } from '../../data/frontier';
import { canAfford, pay } from './camps';
import { walkable } from './generation';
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

/**
 * Why a guard cannot be hired at camp `id`, or `null` if one can:
 * - 'missing': there is no such camp;
 * - 'noBarracks': the camp has no barracks;
 * - 'full': the barracks holds FRONTIER_BARRACKS.capacity guards already;
 * - 'cost': the store does not hold the coins and FRONTIER_GUARD.cost.
 */
export type GuardRefusal = 'missing' | 'noBarracks' | 'full' | 'cost';

export function guardRefusal(state: FrontierState, id: number): GuardRefusal | null {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return 'missing';
  if (!camp.barracks) return 'noBarracks';
  if (camp.guards >= FRONTIER_BARRACKS.capacity) return 'full';
  const coins = state.inventory.get('coin') ?? 0;
  if (coins < FRONTIER_GUARD.coins || !canAfford(state.inventory, FRONTIER_GUARD.cost)) {
    return 'cost';
  }
  return null;
}

/** Hire a guard at camp `id`. If `guardRefusal` says no, the very same state comes back. */
export function hireGuard(state: FrontierState, id: number): FrontierState {
  if (guardRefusal(state, id) !== null) return state;
  const cost = [...FRONTIER_GUARD.cost, { item: 'coin' as const, count: FRONTIER_GUARD.coins }];
  return {
    ...state,
    camps: state.camps.map((c) => (c.id === id ? { ...c, guards: c.guards + 1 } : c)),
    inventory: pay(state.inventory, cost),
  };
}

/** How many of `camp`'s guards can be deployed now: not wounded, and not on the map already. */
export function readyGuards(camp: FrontierCamp, encounter: FrontierEncounter | null): number {
  const out = encounter === null ? 0 : encounter.troops.filter((t) => t.campId === camp.id).length;
  return Math.max(0, camp.guards - camp.guardsHealing.length - out);
}

/** The night's rest: each wounded guard is a shift nearer to being ready; those at 0 are ready. */
export function restGuards(state: FrontierState): FrontierState {
  if (state.camps.every((c) => c.guardsHealing.length === 0)) return state;
  return {
    ...state,
    camps: state.camps.map((c) => ({
      ...c,
      guardsHealing: c.guardsHealing.map((shifts) => shifts - 1).filter((shifts) => shifts > 0),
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

/** Can a troop stand on (x, y)? On the map, open ground (not a tree, a pit or water), and nobody there. */
function free(state: FrontierState, e: FrontierEncounter, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.cube.size.x || y >= state.cube.size.y) return false;
  if (!walkable(state.cube, state.features, [], x, y)) return false;
  if (state.hazards.flooded[x + state.cube.size.x * y] === true) return false;
  return !taken(e, x, y);
}

/** `state` with its encounter changed to `e`. */
function withEncounter(state: FrontierState, e: FrontierEncounter): FrontierState {
  return { ...state, hazards: { ...state.hazards, encounter: e } };
}

/**
 * Why a guard of camp `campId` cannot be deployed on (x, y), or `null` if it can:
 * - 'noEncounter': there is no encounter;
 * - 'missing': there is no such camp;
 * - 'noTroops': the camp has no guard ready (none hired, all wounded or all on the map);
 * - 'far': the square is more than FRONTIER_ENCOUNTER.deployReach from the camp's middle;
 * - 'blocked': the square is not open ground, or somebody stands on it.
 */
export type DeployRefusal = 'noEncounter' | 'missing' | 'noTroops' | 'far' | 'blocked';

export function deployRefusal(
  state: FrontierState,
  campId: number,
  x: number,
  y: number,
): DeployRefusal | null {
  const e = state.hazards.encounter;
  if (e === null) return 'noEncounter';
  const camp = state.camps.find((c) => c.id === campId);
  if (camp === undefined) return 'missing';
  if (readyGuards(camp, e) === 0) return 'noTroops';
  const far = Math.max(Math.abs(x - camp.x), Math.abs(y - camp.y));
  if (far > FRONTIER_ENCOUNTER.deployReach) return 'far';
  if (!free(state, e, x, y)) return 'blocked';
  return null;
}

/** Deploy a guard of camp `campId` on (x, y). If `deployRefusal` says no, the very same state comes back. */
export function deployTroop(
  state: FrontierState,
  campId: number,
  x: number,
  y: number,
): FrontierState {
  const e = state.hazards.encounter;
  if (e === null || deployRefusal(state, campId, x, y) !== null) return state;
  const troop: FrontierTroop = {
    id: e.nextTroopId,
    kind: 'guard',
    campId,
    x,
    y,
    hits: FRONTIER_GUARD.hits,
    stepsLeft: 0,
    struck: false,
  };
  return withEncounter(state, {
    ...e,
    troops: [...e.troops, troop],
    nextTroopId: e.nextTroopId + 1,
  });
}

/**
 * Why troop `troopId` cannot step to (x, y), or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop on the map;
 * - 'noSteps': it has stepped all it may this round;
 * - 'notBeside': the square is not one of its 4 face neighbours;
 * - 'blocked': the square is not open ground, or somebody stands on it.
 */
export type MoveRefusal = 'noEncounter' | 'missing' | 'noSteps' | 'notBeside' | 'blocked';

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
  if (troop.stepsLeft <= 0) return 'noSteps';
  if (Math.abs(x - troop.x) + Math.abs(y - troop.y) !== 1) return 'notBeside';
  if (!free(state, e, x, y)) return 'blocked';
  return null;
}

/** Step troop `troopId` to (x, y). If `moveRefusal` says no, the very same state comes back. */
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
      t.id === troopId ? { ...t, x, y, stepsLeft: t.stepsLeft - 1 } : t,
    ),
  });
}

/**
 * Why troop `troopId` cannot strike marauder `marauderId`, or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop, or no such marauder, on the map;
 * - 'struck': the troop has struck this round;
 * - 'notBeside': the marauder is not on one of the 8 squares round the troop.
 */
export type StrikeRefusal = 'noEncounter' | 'missing' | 'struck' | 'notBeside';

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
  if (troop.struck) return 'struck';
  if (!beside(troop, marauder)) return 'notBeside';
  return null;
}

/** Is `b` on one of the 8 squares round `a`? */
export function beside(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const far = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  return far === 1;
}

/**
 * Troop `troopId` strikes marauder `marauderId`: the marauder loses a hit,
 * and with none left it is beaten: off the map, and what it carried is back
 * in the store. If `strikeRefusal` says no, the very same state comes back.
 */
export function strikeMarauder(
  state: FrontierState,
  troopId: number,
  marauderId: number,
): FrontierState {
  const e = state.hazards.encounter;
  if (e === null || strikeRefusal(state, troopId, marauderId) !== null) return state;
  const troops = e.troops.map((t) => (t.id === troopId ? { ...t, struck: true } : t));
  const marauder = e.marauders.find((m) => m.id === marauderId);
  if (marauder === undefined) return state;
  if (marauder.hits > 1) {
    const marauders = e.marauders.map((m) =>
      m.id === marauderId ? { ...m, hits: m.hits - 1 } : m,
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

/** Every guard hired at any camp's barracks, resting ones too: each eats when the crew eats (shift.ts, `upkeepDue`). */
export function guardsHired(state: FrontierState): number {
  let n = 0;
  for (const camp of state.camps) n += camp.guards;
  return n;
}
