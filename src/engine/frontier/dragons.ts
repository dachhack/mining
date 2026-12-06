// Dragons (docs/plans/hazards.md, section 4; as an encounter:
// docs/plans/encounters.md, section 4, and decision note 0112).
//
// The owner: "Wandering dragons can eat your sheep and apples and set fire to
// things." Until engine 0.43.0 a dragon attacked every 1 to 3 taps of the
// day and again at night, and a tap with a sword drove it off. Now (owner,
// asked on build 330: "Each morning", "Troops only", "3 attacks"):
//
// - At End shift (`nightOfDragons`), from shift FRONTIER_DRAGON.fromShift,
//   while fewer than FRONTIER_DRAGON.most are on the map, a new dragon flies
//   in at a square of the map's edge with a chance of FRONTIER_DRAGON.chance.
//   A dragon does nothing else at night, and nothing between taps.
// - Every morning a dragon is on the map, and no raid came, it attacks in an
//   encounter (`startDragonFight`): the shift is paused as in a raid, and the
//   player's troops are deployed, step and strike in the same way (troops.ts).
// - It makes FRONTIER_DRAGON.passes attacks. For each:
//   1. a round **circling** on its edge square with its target marked;
//   2. at the end of that round it flies to the target in a straight line,
//      over anything, and is **landed** on it for a round;
//   3. at the end of that round it breathes: a camp is set on fire and loses
//      an upgrade (fire.ts, `stripCamp`); an animal on the square is eaten.
//      Every troop on its square or one of the 8 round it takes
//      FRONTIER_DRAGON.strike hits. Then it flies back to the nearest edge
//      square and marks its next target.
// - The target: it is there for the animals (owner, on the build of pull
//   request 205: "It's there to eat all your sheep"). With a chance of
//   FRONTIER_DRAGON.campChance, the nearest camp; otherwise, inside the
//   camps' light and not burning, the nearest square with a roaming animal.
//   Ties are drawn. It does not go for trees or grass any more.
// - A troop strikes it as it would a marauder (`strikeDragon`): beside it
//   while it is landed; an archer from its range, and while it is circling
//   too. Its hits are kept from one morning to the next. With none left it
//   is beaten: gone for good, and the encounter is over at once.
// - After its last attack it stays on its edge square until the next morning.
// - It stays for the animals (owner, on the build of pull request 205: "The
//   dragon should fly off after only a few rounds if there are no animals or
//   animals in pens"). After a breath, with no roaming animal left in the
//   camps' light, it flies off the map. On a morning with none to begin
//   with, it has no target: it circles for FRONTIER_DRAGON.searchRounds
//   rounds (an archer in range can still strike it), then flies off. A
//   dragon that flew off is not beaten, and another may come as the first
//   did. Animals in a pen are not bait.
//
// The rolls use the night's generator (the first target) and the state's own
// (the later ones). The numbers are in src/data/frontier.ts.

import { FRONTIER_DRAGON, FRONTIER_TROOPS } from '../../data/frontier';
import { nextFloat, nextInt } from '../rng';
import type { RngState } from '../rng';
import { coverLevels } from './camps';
import { stripCamp, withFires } from './fire';
import type {
  DragonAttack,
  DragonFight,
  DragonTarget,
  FrontierDragon,
  FrontierEncounter,
  FrontierState,
  FrontierTroop,
} from './state';
import { woundTroop } from './troops';

export type { DragonAttack } from './state';

/** What a dragon's morning came to, once its encounter is over. */
export interface DragonMorning {
  dragonId: number;
  /** What it did, in order. */
  attacks: DragonAttack[];
  /** True if the troops beat it: it is gone for good. */
  beaten: boolean;
  /** True if it flew off the map, with no animal in the open to stay for. */
  left: boolean;
  /** Hits it can still take (0 if beaten). */
  hitsLeft: number;
  /** Troops it wounded. */
  wounded: number;
}

/** The dragon on square (x, y), or `null`. */
export function dragonAt(state: FrontierState, x: number, y: number): FrontierDragon | null {
  return state.hazards.dragons.find((d) => d.x === x && d.y === y) ?? null;
}

/**
 * The square nearest (cx, cy) that `wanted` says yes to, ties drawn with
 * `rng`, or `null` if there is none. Nearest is by straight-line distance.
 */
function nearestSquare(
  state: FrontierState,
  cx: number,
  cy: number,
  wanted: (x: number, y: number) => boolean,
  rng: RngState,
): { x: number; y: number } | null {
  let best: { x: number; y: number }[] = [];
  let bestD = Infinity;
  for (let y = 0; y < state.cube.size.y; y += 1) {
    for (let x = 0; x < state.cube.size.x; x += 1) {
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (d > bestD || !wanted(x, y)) continue;
      if (d < bestD) {
        bestD = d;
        best = [];
      }
      best.push({ x, y });
    }
  }
  if (best.length === 0) return null;
  return best[best.length === 1 ? 0 : nextInt(rng, best.length)] ?? null;
}

/** True if a roaming animal stands in the camps' light, not on a burning square: what a dragon stays for. */
export function dragonBait(state: FrontierState): boolean {
  const width = state.cube.size.x;
  const lit = coverLevels(state.camps, width, state.cube.size.y);
  return state.animals.some(
    (a) => state.hazards.fires[a.x + width * a.y] !== true && (lit[a.x + width * a.y] ?? 0) > 0,
  );
}

/** What `dragon` goes for next on `state` (see the top of this file), drawn with `rng`; `null`: nothing to attack. */
export function dragonTarget(
  state: FrontierState,
  dragon: FrontierDragon,
  rng: RngState,
): DragonTarget | null {
  const width = state.cube.size.x;
  // It is there for the animals (owner, on the build of pull request 205:
  // "It's there to eat all your sheep"): with none in the open, nothing.
  if (!dragonBait(state)) return null;
  if (state.camps.length > 0 && nextFloat(rng) < FRONTIER_DRAGON.campChance) {
    const far = (c: { x: number; y: number }): number =>
      (c.x - dragon.x) ** 2 + (c.y - dragon.y) ** 2;
    const camp = [...state.camps].sort((a, b) => far(a) - far(b) || a.id - b.id)[0];
    if (camp !== undefined) return { x: camp.x, y: camp.y, campId: camp.id };
  }
  // Only what the camps light, so every attack is seen (owner, after the
  // 0.26.0 build: "The dragon showed up but I couldn't see it").
  const lit = coverLevels(state.camps, width, state.cube.size.y);
  const prey = nearestSquare(
    state,
    dragon.x,
    dragon.y,
    (x, y) =>
      state.hazards.fires[x + width * y] !== true &&
      (lit[x + width * y] ?? 0) > 0 &&
      state.animals.some((a) => a.x === x && a.y === y),
    rng,
  );
  return prey === null ? null : { ...prey, campId: 0 };
}

/** The edge square nearest (x, y): the lowest-numbered of those as near. */
function nearestEdge(state: FrontierState, x: number, y: number): { x: number; y: number } {
  const w = state.cube.size.x;
  const h = state.cube.size.y;
  const options = [
    { x: 0, y },
    { x: w - 1, y },
    { x, y: 0 },
    { x, y: h - 1 },
  ];
  const far = (p: { x: number; y: number }): number => Math.abs(p.x - x) + Math.abs(p.y - y);
  return options.sort((a, b) => far(a) - far(b))[0] ?? { x, y };
}

/** An encounter with nothing in it yet but the dragon's side. */
function fightOf(dragon: DragonFight): FrontierEncounter {
  return {
    kind: 'dragon',
    dragon,
    round: 1,
    campId: 0,
    strength: 0,
    turnedAway: 0,
    looters: 0,
    marauders: [],
    stolen: [],
    upgradesLost: 0,
    animalsTaken: 0,
    troops: [],
    nextTroopId: 1,
    beaten: 0,
    wounded: 0,
    wonBack: [],
    bridged: [],
    breaking: [],
  };
}

/**
 * The morning's dragon: `state` with the first dragon's encounter begun, its
 * first target drawn with `rng` (which it advances). With no dragon, or an
 * encounter already running (a raid came), the very same state comes back.
 */
export function startDragonFight(state: FrontierState, rng: RngState): FrontierState {
  const dragon = state.hazards.dragons[0];
  if (dragon === undefined || state.hazards.encounter !== null) return state;
  // With no animal in the open it only circles, then flies off (`endDragonRound`).
  const target = dragonTarget(state, dragon, rng);
  const encounter = fightOf({
    dragonId: dragon.id,
    phase: 'circling',
    target,
    searchLeft: target === null ? FRONTIER_DRAGON.searchRounds : 0,
    passesLeft: FRONTIER_DRAGON.passes,
    attacks: [],
  });
  return { ...state, hazards: { ...state.hazards, encounter } };
}

/** `state` with dragon `id` changed by `change`. */
function withDragon(
  state: FrontierState,
  id: number,
  change: (d: FrontierDragon) => FrontierDragon,
): FrontierState {
  const dragons = state.hazards.dragons.map((d) => (d.id === id ? change(d) : d));
  return { ...state, hazards: { ...state.hazards, dragons } };
}

/** What the morning came to. */
function morningOf(
  state: FrontierState,
  e: FrontierEncounter,
  fight: DragonFight,
  left = false,
): DragonMorning {
  const dragon = state.hazards.dragons.find((d) => d.id === fight.dragonId);
  return {
    dragonId: fight.dragonId,
    attacks: fight.attacks,
    beaten: dragon === undefined && !left,
    left,
    hitsLeft: dragon?.hits ?? 0,
    wounded: e.wounded,
  };
}

/**
 * End the round of `state`'s dragon encounter (see the top of this file).
 * `morning` is what it came to, once it is over; `null` while it goes on.
 * The later targets are drawn on a copy of the state's generator, kept in
 * the new state.
 */
export function endDragonRound(state: FrontierState): {
  state: FrontierState;
  morning: DragonMorning | null;
} {
  const e = state.hazards.encounter;
  const fight = e?.dragon ?? null;
  if (e === null || fight === null) throw new Error('no dragon encounter');
  const dragon = state.hazards.dragons.find((d) => d.id === fight.dragonId);
  if (dragon === undefined) throw new Error('the dragon is gone');
  // A new round: every troop may step and strike again.
  const fresh = (troops: FrontierTroop[]): FrontierTroop[] =>
    troops.map((t) => ({ ...t, stepsLeft: FRONTIER_TROOPS[t.kind].steps, struck: false }));
  const going = (next: FrontierState, enc: FrontierEncounter): FrontierState => ({
    ...next,
    hazards: { ...next.hazards, encounter: { ...enc, round: enc.round + 1 } },
  });
  const flyOff = (from: FrontierState, enc: FrontierEncounter, side: DragonFight) => {
    const dragons = from.hazards.dragons.filter((d) => d.id !== dragon.id);
    const gone = { ...from, hazards: { ...from.hazards, dragons, encounter: null } };
    return { state: gone, morning: morningOf(gone, enc, side, true) };
  };
  const { target } = fight;
  if (target === null) {
    // Nothing to eat: it circles, and after its last such round flies off.
    const searchLeft = fight.searchLeft - 1;
    const side: DragonFight = { ...fight, searchLeft };
    if (searchLeft <= 0) return flyOff(state, e, side);
    return { state: going(state, { ...e, dragon: side, troops: fresh(e.troops) }), morning: null };
  }
  if (fight.phase === 'circling') {
    // It flies in and lands on its target.
    const landed = withDragon(state, dragon.id, (d) => ({
      ...d,
      x: target.x,
      y: target.y,
    }));
    const dragonSide: DragonFight = { ...fight, phase: 'landed' };
    return {
      state: going(landed, { ...e, dragon: dragonSide, troops: fresh(e.troops) }),
      morning: null,
    };
  }
  // Landed: it breathes. First what it came for.
  let next = state;
  let attack: DragonAttack | null = null;
  const camp = next.camps.find((c) => c.id === target.campId);
  const prey = next.animals
    .filter((a) => a.x === target.x && a.y === target.y)
    .sort((a, b) => a.id - b.id)[0];
  if (camp !== undefined) {
    const stripped = stripCamp(camp, 1);
    const camps = next.camps.map((c) => (c.id === camp.id ? stripped.camp : c));
    next = withFires({ ...next, camps }, [{ x: camp.x, y: camp.y }]);
    attack = {
      dragonId: dragon.id,
      kind: 'camp',
      x: camp.x,
      y: camp.y,
      campId: camp.id,
      upgradesLost: stripped.taken,
    };
  } else if (prey !== undefined) {
    next = { ...next, animals: next.animals.filter((a) => a.id !== prey.id) };
    attack = { dragonId: dragon.id, kind: 'eat', x: target.x, y: target.y };
  }
  // Then every troop on its square or beside it is scorched.
  let troops: FrontierTroop[] = [];
  let wounded = 0;
  for (const troop of e.troops) {
    const far = Math.max(Math.abs(troop.x - target.x), Math.abs(troop.y - target.y));
    if (far > 1) {
      troops.push(troop);
    } else if (troop.hits > FRONTIER_DRAGON.strike) {
      troops.push({ ...troop, hits: troop.hits - FRONTIER_DRAGON.strike });
    } else {
      wounded += 1;
      next = {
        ...next,
        camps: next.camps.map((c) => (c.id === troop.campId ? woundTroop(c, troop.kind) : c)),
      };
    }
  }
  // A camp that lost its barracks to the fire's first bite keeps only troops with a home.
  const homes = new Set(next.camps.filter((c) => c.barracks).map((c) => c.id));
  troops = troops.filter((t) => homes.has(t.campId));
  // It flies back to the edge.
  const edge = nearestEdge(next, target.x, target.y);
  next = withDragon(next, dragon.id, (d) => ({ ...d, x: edge.x, y: edge.y }));
  const attacks = attack === null ? fight.attacks : [...fight.attacks, attack];
  const after: FrontierEncounter = { ...e, troops: fresh(troops), wounded: e.wounded + wounded };
  const passesLeft = fight.passesLeft - 1;
  // With no animal left in the open to stay for, it flies off the map.
  if (!dragonBait(next)) return flyOff(next, after, { ...fight, passesLeft, attacks });
  const rng = { ...next.rng };
  const moved = next.hazards.dragons.find((d) => d.id === dragon.id) ?? dragon;
  const again = passesLeft > 0 ? dragonTarget(next, moved, rng) : null;
  if (again === null) {
    const done: DragonFight = { ...fight, passesLeft, attacks };
    return {
      state: { ...next, hazards: { ...next.hazards, encounter: null } },
      morning: morningOf(next, after, done),
    };
  }
  const dragonSide: DragonFight = {
    ...fight,
    phase: 'circling',
    target: again,
    passesLeft,
    attacks,
  };
  return { state: going({ ...next, rng }, { ...after, dragon: dragonSide }), morning: null };
}

/**
 * Why troop `troopId` cannot strike the dragon, or `null` if it can:
 * - 'noEncounter': there is no dragon encounter;
 * - 'missing': there is no such troop;
 * - 'struck': the troop has struck this round;
 * - 'flying': the dragon is circling, and only an archer reaches it in the air;
 * - 'notBeside': it is further off than the troop's kind strikes.
 */
export type DragonStrikeRefusal = 'noEncounter' | 'missing' | 'struck' | 'flying' | 'notBeside';

export function dragonStrikeRefusal(
  state: FrontierState,
  troopId: number,
): DragonStrikeRefusal | null {
  const e = state.hazards.encounter;
  const fight = e?.dragon ?? null;
  if (e === null || fight === null) return 'noEncounter';
  const troop = e.troops.find((t) => t.id === troopId);
  const dragon = state.hazards.dragons.find((d) => d.id === fight.dragonId);
  if (troop === undefined || dragon === undefined) return 'missing';
  if (troop.struck) return 'struck';
  const range = FRONTIER_TROOPS[troop.kind].range;
  if (fight.phase === 'circling' && range <= 1) return 'flying';
  const far = Math.max(Math.abs(troop.x - dragon.x), Math.abs(troop.y - dragon.y));
  return far > range ? 'notBeside' : null;
}

/**
 * Troop `troopId` strikes the dragon: it loses the hits the troop's kind
 * strikes for. With none left it is beaten: off the map for good, and the
 * encounter is over (`morning` says what it came to). If
 * `dragonStrikeRefusal` says no, the very same state comes back.
 */
export function strikeDragon(
  state: FrontierState,
  troopId: number,
): { state: FrontierState; morning: DragonMorning | null } {
  const e = state.hazards.encounter;
  const fight = e?.dragon ?? null;
  if (e === null || fight === null || dragonStrikeRefusal(state, troopId) !== null) {
    return { state, morning: null };
  }
  const striker = e.troops.find((t) => t.id === troopId);
  const dragon = state.hazards.dragons.find((d) => d.id === fight.dragonId);
  if (striker === undefined || dragon === undefined) return { state, morning: null };
  const strike = FRONTIER_TROOPS[striker.kind].strike;
  const troops = e.troops.map((t) => (t.id === troopId ? { ...t, struck: true } : t));
  if (dragon.hits > strike) {
    const hurt = withDragon(state, dragon.id, (d) => ({ ...d, hits: d.hits - strike }));
    return {
      state: { ...hurt, hazards: { ...hurt.hazards, encounter: { ...e, troops } } },
      morning: null,
    };
  }
  const dragons = state.hazards.dragons.filter((d) => d.id !== dragon.id);
  const gone = { ...state, hazards: { ...state.hazards, dragons, encounter: null } };
  return { state: gone, morning: morningOf(gone, { ...e, troops, beaten: 1 }, fight) };
}

/** What the dragons did in a night: the state after it, and whether a new one flew in. */
export interface DragonNight {
  state: FrontierState;
  came: boolean;
}

/** The night's dragons on `state`, rolled with `rng` (which it advances): a new one may fly in at the edge. */
export function nightOfDragons(state: FrontierState, rng: RngState): DragonNight {
  const width = state.cube.size.x;
  const height = state.cube.size.y;
  const { dragons, nextDragonId } = state.hazards;
  if (
    state.shift < FRONTIER_DRAGON.fromShift ||
    dragons.length >= FRONTIER_DRAGON.most ||
    nextFloat(rng) >= FRONTIER_DRAGON.chance
  ) {
    return { state, came: false };
  }
  const edge = 2 * width + 2 * (height - 2);
  const k = nextInt(rng, edge);
  // The edge squares in order: the top row, the bottom row, then the left
  // and right columns between them.
  let at: { x: number; y: number };
  if (k < width) at = { x: k, y: 0 };
  else if (k < 2 * width) at = { x: k - width, y: height - 1 };
  else {
    const j = k - 2 * width;
    at = { x: j % 2 === 0 ? 0 : width - 1, y: 1 + Math.floor(j / 2) };
  }
  const came: FrontierDragon = { id: nextDragonId, x: at.x, y: at.y, hits: FRONTIER_DRAGON.hits };
  return {
    state: {
      ...state,
      hazards: { ...state.hazards, dragons: [...dragons, came], nextDragonId: nextDragonId + 1 },
    },
    came: true,
  };
}
