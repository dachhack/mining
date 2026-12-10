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
// - Each round a troop may move once and then strike once, as in a
//   tactical RPG (owner: "Let's do it like a tactical RPG"; asked: "Move,
//   then act"). A strike ends its turn. A troop just deployed has its whole turn.
// - `moveTroop`: a troop walks to any square within its kind's `steps`
//   squares of movement (`troopReach`), stepping between face neighbours
//   that are open and have nobody on them, round what is in its way; a step
//   into or out of a dig costs more (tactics.ts, `stepCost`).
// - `unmoveTroop`: until it strikes, its move can be taken back.
// - `strikeMarauder`: a troop strikes a marauder on one of the 8 squares
//   round it; an archer further, if no tree is on the line between
//   (`clearLine`). From higher ground it strikes harder (`strikePower`).
//   The marauder loses hits; at none it is beaten: it is off the map, and
//   what it carried is back in the store. One struck from beside it and
//   still standing strikes back at once (`strikePreview` says what a strike
//   would do, before it is ordered).
//
// When the round ends (encounters.ts, `endRound`), a marauder still coming
// for the camp that has a troop on one of the 8 squares round it strikes that
// troop (the one with the lowest number) and does not walk. A troop with no
// hits left is wounded: it is off the map and rests
// FRONTIER_GUARD.woundedShifts shifts (`restGuards`, each night) before it can
// be deployed again. A marauder leaving with loot does not stop to fight.
// When the encounter is over the troops left on the map go home, whole.

import {
  FRONTIER_BARRACKS,
  FRONTIER_ENCOUNTER,
  FRONTIER_MARAUDER_KINDS,
  FRONTIER_TROOPS,
  FRONTIER_DOGS,
  HIRED_KINDS,
} from '../../data/frontier';
import type { TroopKind } from '../../data/frontier';
import { canAfford, pay } from './camps';
import { isTree } from './state';
import { clearLine, stepCost, strikePower } from './tactics';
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
  // Dogs are not hired: they come with the camp's defenses (FRONTIER_DOGS).
  if (kind === 'dog') return camp.defense >= FRONTIER_DOGS.defenseLevel ? FRONTIER_DOGS.count : 0;
  if (kind === 'archer') return camp.archers;
  if (kind === 'knight') return camp.knights;
  return camp.guards;
}

/** For each wounded troop of `kind` at `camp`, the shifts it still rests. */
export function healingOf(camp: FrontierCamp, kind: TroopKind): number[] {
  if (kind === 'dog') return camp.dogsHealing;
  if (kind === 'archer') return camp.archersHealing;
  if (kind === 'knight') return camp.knightsHealing;
  return camp.guardsHealing;
}

/** `camp` with `count` troops of `kind`, and `healing` for its wounded ones. */
export function withTroops(
  camp: FrontierCamp,
  kind: TroopKind,
  count: number,
  healing: number[],
): FrontierCamp {
  // A camp's dogs are not counted in its state: only those resting are.
  if (kind === 'dog') return { ...camp, dogsHealing: healing };
  if (kind === 'archer') return { ...camp, archers: count, archersHealing: healing };
  if (kind === 'knight') return { ...camp, knights: count, knightsHealing: healing };
  return { ...camp, guards: count, guardsHealing: healing };
}

/** `camp` with one more of its `kind` wounded, resting that kind's `woundedShifts` (encounters.ts). */
export function woundTroop(camp: FrontierCamp, kind: TroopKind): FrontierCamp {
  const healing = [...healingOf(camp, kind), FRONTIER_TROOPS[kind].woundedShifts];
  return withTroops(camp, kind, troopsOf(camp, kind), healing);
}

/**
 * Does a troop of `kind` from `camp` still have a home there? A hired troop's
 * is the barracks; a dog's is the camp's defenses. One without is off the map.
 */
export function hasHome(camp: FrontierCamp, kind: TroopKind): boolean {
  return kind === 'dog' ? troopsOf(camp, 'dog') > 0 : camp.barracks;
}

/** Every troop hired at `camp`, of any hired kind (not its dogs): a barracks holds FRONTIER_BARRACKS.capacity. */
export function troopsAt(camp: FrontierCamp): number {
  return camp.guards + camp.archers + camp.knights;
}

/**
 * Why a troop of `kind` cannot be hired at camp `id`, or `null` if one can:
 * - 'missing': there is no such camp;
 * - 'noBarracks': the camp has no barracks;
 * - 'full': the barracks holds FRONTIER_BARRACKS.capacity troops already;
 * - 'cost': the store does not hold the kind's coins and goods;
 * - 'notHired': the kind is not one a barracks hires (a guard dog).
 */
export type GuardRefusal = 'missing' | 'noBarracks' | 'full' | 'cost' | 'notHired';

export function troopRefusal(
  state: FrontierState,
  id: number,
  kind: TroopKind,
): GuardRefusal | null {
  if (!HIRED_KINDS.includes(kind)) return 'notHired';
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
    c.guardsHealing.length +
    c.archersHealing.length +
    c.knightsHealing.length +
    c.dogsHealing.length;
  if (state.camps.every((c) => resting(c) === 0)) return state;
  const rest = (list: number[]): number[] => list.map((n) => n - 1).filter((n) => n > 0);
  return {
    ...state,
    camps: state.camps.map((c) => ({
      ...c,
      guardsHealing: rest(c.guardsHealing),
      archersHealing: rest(c.archersHealing),
      knightsHealing: rest(c.knightsHealing),
      dogsHealing: rest(c.dogsHealing),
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
 * - 'far': the square is more than FRONTIER_ENCOUNTER.deployReach from the camp's middle;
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
  // Near its own camp, in a raid and against a dragon alike (owner, on build
  // 356: "you can deploy them to any square withing two of their camp. Then
  // they move on their turn"): the camp is 3 squares across, so the reach
  // from its middle is 2 squares past its edge.
  const far = Math.max(Math.abs(x - camp.x), Math.abs(y - camp.y));
  if (far > FRONTIER_ENCOUNTER.deployReach) return 'far';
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
    // Deployed, it has its whole turn: it may move and strike this round
    // (owner, on build 349: "Once you have deployed your troops, you take
    // your combat turn"). A deployment itself cannot be taken back.
    moved: false,
    acted: false,
    from: null,
  };
  return withEncounter(state, {
    ...e,
    troops: [...e.troops, troop],
    nextTroopId: e.nextTroopId + 1,
  });
}

/**
 * Every square a ready troop of `kind` can be deployed on, from any camp
 * (`deployRefusal`), row by row: for the deploy card's shaded squares.
 * Empty if no camp has one ready.
 */
export function deploySquares(state: FrontierState, kind: TroopKind): { x: number; y: number }[] {
  const e = state.hazards.encounter;
  if (e === null) return [];
  const camps = state.camps.filter((c) => readyTroops(c, e, kind) > 0);
  const squares: { x: number; y: number }[] = [];
  if (camps.length === 0) return squares;
  for (let y = 0; y < state.cube.size.y; y += 1) {
    for (let x = 0; x < state.cube.size.x; x += 1) {
      if (camps.some((c) => deployRefusal(state, c.id, x, y, kind) === null))
        squares.push({ x, y });
    }
  }
  return squares;
}

/**
 * Where troop `troopId` can walk in a move: for each square in reach (by its
 * index, x + width * y), the least movement that gets there (`spent`) and the
 * square it is stepped onto from on that cheapest way (`from`). `null` if
 * there is no such troop. See `troopReach` for what a step is.
 */
function troopWalk(
  state: FrontierState,
  troopId: number,
): { spent: Map<number, number>; from: Map<number, number>; start: number } | null {
  const e = state.hazards.encounter;
  const troop = e?.troops.find((t) => t.id === troopId);
  if (e === null || troop === undefined) return null;
  const width = state.cube.size.x;
  const most = FRONTIER_TROOPS[troop.kind].steps;
  const start = troop.x + width * troop.y;
  // `spent` is the least movement that reaches each square found so far. A
  // square is looked at again whenever a cheaper way to it turns up, so the
  // costs settle (steps cost 1 or more, and there are few squares in reach).
  const spent = new Map<number, number>([[start, 0]]);
  const from = new Map<number, number>();
  const queue = [{ x: troop.x, y: troop.y }];
  for (let k = 0; k < queue.length; k += 1) {
    const at = queue[k];
    if (at === undefined) break;
    const here = spent.get(at.x + width * at.y) ?? 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const to = { x: at.x + (dx ?? 0), y: at.y + (dy ?? 0) };
      if (!free(state, e, to.x, to.y)) continue;
      const cost = here + stepCost(state, at, to);
      const known = spent.get(to.x + width * to.y);
      if (cost > most || (known !== undefined && known <= cost)) continue;
      spent.set(to.x + width * to.y, cost);
      from.set(to.x + width * to.y, at.x + width * at.y);
      queue.push(to);
    }
  }
  return { spent, from, start };
}

/**
 * The squares troop `troopId` can walk to in a move: every square it can
 * reach for no more than its kind's `steps` squares of movement, stepping
 * between face neighbours that a troop can stand on (`free`), so a tree,
 * water, a barricade, another troop or a marauder is walked round, not
 * through. A level step costs 1, a climb more (tactics.ts, `stepCost`). Its
 * own square is not one. Row by row. Empty if there is no such troop.
 */
export function troopReach(state: FrontierState, troopId: number): { x: number; y: number }[] {
  const walk = troopWalk(state, troopId);
  if (walk === null) return [];
  const width = state.cube.size.x;
  return [...walk.spent.keys()]
    .filter((i) => i !== walk.start)
    .map((i) => ({ x: i % width, y: Math.floor(i / width) }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

/**
 * The way troop `troopId` walks to (x, y): the squares it steps onto, in
 * order, each a face neighbour of the one before, ending on (x, y). It is
 * the cheapest way there (the fewest squares on level ground), round
 * whatever is in the way; of two equally cheap ways, the one found first
 * (east, west, south, north at each square). `null` if (x, y) is not in its
 * reach. The rules do not use it (a move is still one order, `moveTroop`);
 * the screen walks the troop along it (owner, on build 367).
 */
export function troopPath(
  state: FrontierState,
  troopId: number,
  x: number,
  y: number,
): { x: number; y: number }[] | null {
  const walk = troopWalk(state, troopId);
  if (walk === null) return null;
  const width = state.cube.size.x;
  if (x < 0 || x >= width) return null;
  let at = x + width * y;
  if (at === walk.start || !walk.spent.has(at)) return null;
  const path: { x: number; y: number }[] = [];
  while (at !== walk.start) {
    path.push({ x: at % width, y: Math.floor(at / width) });
    const back = walk.from.get(at);
    if (back === undefined) return null;
    at = back;
  }
  return path.reverse();
}

/**
 * Why troop `troopId` cannot move to (x, y), or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop on the map;
 * - 'acted': it has struck this round, and its turn is over;
 * - 'moved': it has moved this round (take the move back to move again);
 * - 'blocked': the square is not open ground, or somebody stands on it;
 * - 'far': it cannot walk there within its kind's `steps` squares (`troopReach`).
 */
export type MoveRefusal = 'noEncounter' | 'missing' | 'acted' | 'moved' | 'blocked' | 'far';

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
  if (troop.acted) return 'acted';
  if (troop.moved) return 'moved';
  if (!free(state, e, x, y)) return 'blocked';
  if (!troopReach(state, troopId).some((sq) => sq.x === x && sq.y === y)) return 'far';
  return null;
}

/** Move troop `troopId` to (x, y): its move for the round. If `moveRefusal` says no, the very same state comes back. */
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
      t.id === troopId ? { ...t, x, y, moved: true, from: { x: t.x, y: t.y } } : t,
    ),
  });
}

/**
 * Why troop `troopId`'s move cannot be taken back, or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop on the map;
 * - 'notMoved': it has not moved this round, or it was deployed this round, or it has struck since;
 * - 'blocked': somebody stands where it came from.
 */
export type UnmoveRefusal = 'noEncounter' | 'missing' | 'notMoved' | 'blocked';

export function unmoveRefusal(state: FrontierState, troopId: number): UnmoveRefusal | null {
  const e = state.hazards.encounter;
  if (e === null) return 'noEncounter';
  const troop = e.troops.find((t) => t.id === troopId);
  if (troop === undefined) return 'missing';
  if (troop.from === null || troop.acted) return 'notMoved';
  if (!free(state, e, troop.from.x, troop.from.y)) return 'blocked';
  return null;
}

/** Take back troop `troopId`'s move: it stands where it came from and may move again. If `unmoveRefusal` says no, the very same state comes back. */
export function unmoveTroop(state: FrontierState, troopId: number): FrontierState {
  const e = state.hazards.encounter;
  if (e === null || unmoveRefusal(state, troopId) !== null) return state;
  return withEncounter(state, {
    ...e,
    troops: e.troops.map((t) =>
      t.id === troopId && t.from !== null
        ? { ...t, x: t.from.x, y: t.from.y, moved: false, from: null }
        : t,
    ),
  });
}

/**
 * Why troop `troopId` cannot strike marauder `marauderId`, or `null` if it can:
 * - 'noEncounter'; 'missing': no such troop, or no such marauder, on the map;
 * - 'acted': the troop has struck this round;
 * - 'notBeside': the marauder is further off than the troop's kind strikes (`range`: 1 is the
 *   8 squares round it; an archer reaches further);
 * - 'noSight': it is in range but more than a square off, and a tree is on the line between.
 */
export type StrikeRefusal = 'noEncounter' | 'missing' | 'acted' | 'notBeside' | 'noSight';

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
  if (troop.acted) return 'acted';
  const far = Math.max(Math.abs(troop.x - marauder.x), Math.abs(troop.y - marauder.y));
  if (far > FRONTIER_TROOPS[troop.kind].range) return 'notBeside';
  if (far > 1 && !clearLine(state, troop, marauder)) return 'noSight';
  return null;
}

/**
 * The squares troop `troopId` could strike from where it stands, whoever is
 * on them: within its kind's range, and (beyond the 8 round it) with no tree
 * on the line. For the screen's red squares. Empty once it has struck.
 */
export function strikeSquares(state: FrontierState, troopId: number): { x: number; y: number }[] {
  const e = state.hazards.encounter;
  const troop = e?.troops.find((t) => t.id === troopId);
  if (troop === undefined || troop.acted) return [];
  const range = FRONTIER_TROOPS[troop.kind].range;
  const squares: { x: number; y: number }[] = [];
  for (let dy = -range; dy <= range; dy += 1) {
    for (let dx = -range; dx <= range; dx += 1) {
      const at = { x: troop.x + dx, y: troop.y + dy };
      if (dx === 0 && dy === 0) continue;
      if (at.x < 0 || at.y < 0 || at.x >= state.cube.size.x || at.y >= state.cube.size.y) continue;
      const far = Math.max(Math.abs(dx), Math.abs(dy));
      if (far > 1 && !clearLine(state, troop, at)) continue;
      squares.push(at);
    }
  }
  return squares;
}

/** Is `b` on one of the 8 squares round `a`? */
export function beside(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const far = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  return far === 1;
}

/** What a strike would do (`strikePreview`), or did. */
export interface StrikeResult {
  /** Hits the marauder loses. */
  damage: number;
  /** Hits the marauder has left: at 0 it is beaten. */
  foeLeft: number;
  beaten: boolean;
  /** Hits the troop loses to the marauder striking back: 0 if it does not (beaten, or not beside). */
  counter: number;
  /** Hits the troop has left: at 0 it is wounded and off the map. */
  troopLeft: number;
  wounded: boolean;
}

/**
 * What troop `troopId` striking marauder `marauderId` would do, for the
 * player to see before ordering it. `null` if `strikeRefusal` says no.
 */
export function strikePreview(
  state: FrontierState,
  troopId: number,
  marauderId: number,
): StrikeResult | null {
  const e = state.hazards.encounter;
  if (e === null || strikeRefusal(state, troopId, marauderId) !== null) return null;
  const troop = e.troops.find((t) => t.id === troopId);
  const marauder = e.marauders.find((m) => m.id === marauderId);
  if (troop === undefined || marauder === undefined) return null;
  const damage = strikePower(state, troop, marauder, FRONTIER_TROOPS[troop.kind].strike);
  const foeLeft = Math.max(0, marauder.hits - damage);
  const beaten = foeLeft === 0;
  // Struck from beside it and still standing, it strikes back.
  const counter =
    !beaten && beside(troop, marauder)
      ? strikePower(
          state,
          marauder,
          troop,
          FRONTIER_MARAUDER_KINDS.find((d) => d.kind === marauder.kind)?.strike ?? 0,
        )
      : 0;
  const troopLeft = Math.max(0, troop.hits - counter);
  return { damage, foeLeft, beaten, counter, troopLeft, wounded: troopLeft === 0 };
}

/**
 * Troop `troopId` strikes marauder `marauderId`, and its turn is over: the
 * marauder loses hits (`strikePreview`), and with none left it is beaten: off
 * the map, and what it carried is back in the store. One struck from beside
 * it and still standing strikes back; a troop with no hits left is wounded
 * (off the map, resting at its camp). If `strikeRefusal` says no, the very
 * same state comes back.
 */
export function strikeMarauder(
  state: FrontierState,
  troopId: number,
  marauderId: number,
): FrontierState {
  const e = state.hazards.encounter;
  const result = strikePreview(state, troopId, marauderId);
  if (e === null || result === null) return state;
  const marauder = e.marauders.find((m) => m.id === marauderId);
  const striker = e.troops.find((t) => t.id === troopId);
  if (marauder === undefined || striker === undefined) return state;
  let camps = state.camps;
  let wounded = e.wounded;
  let troops: FrontierTroop[];
  if (result.wounded) {
    troops = e.troops.filter((t) => t.id !== troopId);
    wounded += 1;
    camps = camps.map((c) => (c.id === striker.campId ? woundTroop(c, striker.kind) : c));
  } else {
    troops = e.troops.map((t) =>
      t.id === troopId ? { ...t, hits: result.troopLeft, moved: true, acted: true, from: null } : t,
    );
  }
  if (!result.beaten) {
    const marauders = e.marauders.map((m) =>
      m.id === marauderId ? { ...m, hits: result.foeLeft } : m,
    );
    return withEncounter({ ...state, camps }, { ...e, troops, marauders, wounded });
  }
  // Beaten: its loot goes back into the store.
  const inventory = new Map(state.inventory);
  // And it drops its own loot there (FRONTIER_MARAUDER_KINDS, `loot`).
  const dropped = new Map(e.loot.map((s) => [s.item as string, s.count]));
  const kindLoot = FRONTIER_MARAUDER_KINDS.find((d) => d.kind === marauder.kind)?.loot ?? [];
  for (const stack of kindLoot) {
    inventory.set(stack.item, (inventory.get(stack.item) ?? 0) + stack.count);
    dropped.set(stack.item, (dropped.get(stack.item) ?? 0) + stack.count);
  }
  const wonBack = new Map(e.wonBack.map((s) => [s.item as string, s.count]));
  for (const stack of marauder.loot) {
    inventory.set(stack.item, (inventory.get(stack.item) ?? 0) + stack.count);
    wonBack.set(stack.item, (wonBack.get(stack.item) ?? 0) + stack.count);
  }
  const next: FrontierEncounter = {
    ...e,
    troops,
    wounded,
    marauders: e.marauders.filter((m) => m.id !== marauderId),
    beaten: e.beaten + 1,
    loot: [...dropped.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([item, count]) => ({ item: item as FrontierEncounter['loot'][number]['item'], count })),
    wonBack: [...wonBack.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([item, count]) => ({
        item: item as FrontierEncounter['wonBack'][number]['item'],
        count,
      })),
  };
  return withEncounter({ ...state, inventory, camps }, next);
}

/** Every troop hired at any camp's barracks, resting ones too: each eats when the crew eats (shift.ts, `upkeepDue`). */
export function guardsHired(state: FrontierState): number {
  let n = 0;
  for (const camp of state.camps) n += troopsAt(camp);
  return n;
}
