// Encounters (docs/plans/encounters.md; owner, on build 305: "Marauders
// appear on the map and make for a building... The encounter should be on a
// different time scale than the daily taps. We don't want a day to end in the
// middle of an encounter.").
//
// An encounter is kept in `state.hazards.encounter`. While there is one the
// shift is paused: shift.ts refuses every action but `endRound`, which costs
// no tap. Each `endRound` moves the hazard's pieces once.
//
// A raid (`startRaid`): a marauder for each point of strength stands on a
// walkable square of the map's edge that has a way to the camp (if the camp
// is cut off: any open edge square). Each round a
// marauder steps up to its kind's `steps` squares (FRONTIER_MARAUDER_KINDS) along the
// shortest way of face neighbours over open ground (not a tree, a pit or
// water, nor a barricade).
// - Coming: when it is within FRONTIER_ENCOUNTER.reach of the camp's middle
//   it has arrived. The camp's defenses turn away one marauder for each
//   defense level (the first to arrive: they are taken off the map). Each one
//   after that loots (raids.ts, `plunder`): a share of each goods stack, which
//   it carries, and upgrades stripped from the camp. Then it is leaving.
// - Leaving: it makes for the nearest edge square, and on reaching one steps
//   off the map: what it carries is lost.
// - A marauder with no open way takes the shortest way through things
//   (`breach`), and where its next step is not open it spends its round on it
//   (`breakThrough`): a barricade loses hits and is gone at none; a pit, water
//   or a tree is bridged, open to every marauder for the rest of the raid.
// - A marauder that steps into a trench stops there for the round.
// The raid is over when no marauder is left, or after
// FRONTIER_ENCOUNTER.rounds rounds, when those left go (with what they carry).
//
// Nothing here draws from the generator after the raid has started, so the
// same raid always plays the same way on the same ground.

import type { ItemStack } from '../../data';
import {
  FRONTIER_BARRICADE,
  FRONTIER_ENCOUNTER,
  FRONTIER_MARAUDER_KINDS,
  FRONTIER_TROOPS,
} from '../../data/frontier';
import type { MarauderKind, MarauderKindDef } from '../../data/frontier';
import { nextInt } from '../rng';
import type { RngState } from '../rng';
import { walkable } from './generation';
import { plunder } from './raids';
import type { Raid } from './raids';
import { beside, woundTroop } from './troops';
import type { FrontierEncounter, FrontierMarauder, FrontierState, FrontierTroop } from './state';

/** The face neighbours, in the order ties are broken: north, east, south, west. */
const STEPS = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
];

/**
 * Can a marauder stand on (x, y)? Open ground: not a tree, a pit or water,
 * and no barricade; or a square the marauders have bridged this raid
 * (`bridged`: an encounter's list, or none).
 */
function open(state: FrontierState, x: number, y: number, bridged: number[]): boolean {
  if (x < 0 || y < 0 || x >= state.cube.size.x || y >= state.cube.size.y) return false;
  const i = x + state.cube.size.x * y;
  if (bridged.includes(i)) return true;
  if (!walkable(state.cube, state.features, [], x, y)) return false;
  if (state.hazards.flooded[i] === true) return false;
  return !state.buildings.some((b) => b.kind === 'barricade' && b.x === x && b.y === y);
}

function onEdge(state: FrontierState, x: number, y: number): boolean {
  return x === 0 || y === 0 || x === state.cube.size.x - 1 || y === state.cube.size.y - 1;
}

/**
 * How many steps each square is from the nearest square `goal` says yes to
 * (-1: no way). A table indexed x + width * y. Over open ground only; or,
 * with `breach`, over anything on the map: the way a marauder with no way
 * breaks through (the goal squares must still be open).
 */
function stepsTo(
  state: FrontierState,
  goal: (x: number, y: number) => boolean,
  bridged: number[],
  breach = false,
): number[] {
  const width = state.cube.size.x;
  const height = state.cube.size.y;
  const far = new Array<number>(width * height).fill(-1);
  const queue: number[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (goal(x, y) && open(state, x, y, bridged)) {
        far[x + width * y] = 0;
        queue.push(x + width * y);
      }
    }
  }
  // A breadth-first search: squares are taken in the order they were reached.
  for (let head = 0; head < queue.length; head += 1) {
    const i = queue[head] ?? 0;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const step of STEPS) {
      const nx = x + step.dx;
      const ny = y + step.dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = nx + width * ny;
      if (far[n] !== -1 || (!breach && !open(state, nx, ny, bridged))) continue;
      far[n] = (far[i] ?? 0) + 1;
      queue.push(n);
    }
  }
  return far;
}

/** The table of steps to camp `campId` (to a square within reach of its middle). */
function stepsToCamp(
  state: FrontierState,
  campId: number,
  bridged: number[],
  breach = false,
): number[] {
  const camp = state.camps.find((c) => c.id === campId);
  if (camp === undefined) return new Array<number>(state.cube.size.x * state.cube.size.y).fill(-1);
  const reach = FRONTIER_ENCOUNTER.reach;
  return stepsTo(
    state,
    (x, y) => Math.max(Math.abs(x - camp.x), Math.abs(y - camp.y)) <= reach,
    bridged,
    breach,
  );
}

/** What marauders of kind `kind` can do (FRONTIER_MARAUDER_KINDS). */
export function marauderDef(kind: MarauderKind): MarauderKindDef {
  const def = FRONTIER_MARAUDER_KINDS.find((d) => d.kind === kind);
  if (def === undefined) throw new Error(`no marauder kind ${kind}`);
  return def;
}

/** A kind of marauder, drawn with `rng` by the kinds' weights. */
function drawKind(rng: RngState): MarauderKindDef {
  let total = 0;
  for (const d of FRONTIER_MARAUDER_KINDS) total += d.weight;
  let roll = nextInt(rng, total);
  for (const d of FRONTIER_MARAUDER_KINDS) {
    if (roll < d.weight) return d;
    roll -= d.weight;
  }
  return marauderDef('raider'); // never reached: the roll is under the total
}

/**
 * Marauders `strength` strong come for camp `campId`: `state` with the raid
 * as its encounter, each marauder on an edge square with a way to the camp,
 * drawn with `rng` (which it advances). If no edge square has a way in (the
 * camp is cut off by pits, water or trees), no raid starts and the very same
 * state comes back.
 */
export function startRaid(
  state: FrontierState,
  campId: number,
  strength: number,
  rng: RngState,
): FrontierState {
  const width = state.cube.size.x;
  // Where they come on: edge squares with a way to the camp; if the camp is
  // cut off (pits, water, trees, barricades), edge squares they can stand
  // on, from which they will break through.
  const edge: number[] = [];
  for (const breach of [false, true]) {
    if (edge.length > 0) break;
    stepsToCamp(state, campId, [], breach).forEach((steps, i) => {
      const x = i % width;
      const y = Math.floor(i / width);
      if (steps > 0 && onEdge(state, x, y) && open(state, x, y, [])) edge.push(i);
    });
  }
  if (edge.length === 0) return state;
  const marauders: FrontierMarauder[] = [];
  for (let id = 1; id <= strength && edge.length > 0; id += 1) {
    const [i] = edge.splice(nextInt(rng, edge.length), 1);
    if (i === undefined) break;
    const def = drawKind(rng);
    marauders.push({
      id,
      x: i % width,
      y: Math.floor(i / width),
      leaving: false,
      loot: [],
      kind: def.kind,
      hits: def.hits,
    });
  }
  const encounter: FrontierEncounter = {
    kind: 'raid',
    round: 1,
    campId,
    strength: marauders.length,
    turnedAway: 0,
    looters: 0,
    marauders,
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
  return { ...state, hazards: { ...state.hazards, encounter } };
}

/** `stacks` with `more` added, in item order. */
function addStacks(stacks: ItemStack[], more: ItemStack[]): ItemStack[] {
  const counts = new Map<string, number>();
  for (const s of [...stacks, ...more]) counts.set(s.item, (counts.get(s.item) ?? 0) + s.count);
  return [...counts.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([item, count]) => ({ item: item as ItemStack['item'], count }));
}

/**
 * End the round of `state`'s encounter: its pieces move (see the top of this
 * file). `raid` is what the raid came to, once it is over; `null` while it
 * goes on. The state must have an encounter.
 */
export function endRound(state: FrontierState): { state: FrontierState; raid: Raid | null } {
  const start = state.hazards.encounter;
  if (start === null) throw new Error('no encounter');
  let next = state;
  let e: FrontierEncounter = { ...start };
  const width = state.cube.size.x;
  const left: FrontierMarauder[] = [];
  let troops: FrontierTroop[] = start.troops;
  let wounded = 0;
  for (const marauder of start.marauders) {
    // A marauder coming for the camp with a troop beside it fights: it strikes
    // that troop (the lowest number) and does not walk (troops.ts). One
    // leaving with loot does not stop.
    const foe = marauder.leaving ? undefined : troops.find((t) => beside(marauder, t));
    if (foe !== undefined) {
      const strike = marauderDef(marauder.kind).strike;
      if (foe.hits > strike) {
        troops = troops.map((t) => (t.id === foe.id ? { ...t, hits: t.hits - strike } : t));
      } else {
        // Wounded: off the map, and resting at its camp for some shifts.
        troops = troops.filter((t) => t.id !== foe.id);
        wounded += 1;
        next = {
          ...next,
          camps: next.camps.map((c) => (c.id === foe.campId ? woundTroop(c, foe.kind) : c)),
        };
      }
      left.push(marauder);
      continue;
    }
    // The tables are worked out for each marauder: a looted camp is still the
    // same camp, but the one before may have bridged a pit or broken a barricade.
    const table = (breach: boolean): number[] =>
      marauder.leaving
        ? stepsTo(next, (gx, gy) => onEdge(next, gx, gy), e.bridged, breach)
        : stepsToCamp(next, e.campId, e.bridged, breach);
    let { x, y } = marauder;
    let far = table(false);
    let at = far[x + width * y] ?? -1;
    if (at === -1) {
      // No way over open ground: it breaks through whatever is in its way.
      far = table(true);
      at = far[x + width * y] ?? -1;
    }
    if (at === -1) {
      // Nowhere to go at all: it leaves the map where it stands, with what it carries.
      e = { ...e, stolen: addStacks(e.stolen, marauder.loot) };
      continue;
    }
    const def = marauderDef(marauder.kind);
    for (let k = 0; k < def.steps && at > 0; k += 1) {
      const step = STEPS.find(
        (s) => far[x + s.dx + width * (y + s.dy)] === at - 1 && inside(next, x + s.dx, y + s.dy),
      );
      if (step === undefined) break;
      const nx = x + step.dx;
      const ny = y + step.dy;
      if (!open(next, nx, ny, e.bridged)) {
        // Something in the way: it works at that for the rest of the round.
        const broke = breakThrough(next, e, nx, ny, def.strike);
        next = broke.state;
        e = broke.encounter;
        break;
      }
      x = nx;
      y = ny;
      at -= 1;
      // A trench stops it for the round.
      if (next.buildings.some((b) => b.kind === 'trench' && b.x === x && b.y === y)) break;
    }
    if (at > 0) {
      left.push({ ...marauder, x, y });
      continue;
    }
    if (marauder.leaving) {
      // On the edge: it steps off the map, and its loot is gone.
      e = { ...e, stolen: addStacks(e.stolen, marauder.loot) };
      continue;
    }
    // At the camp. Its defenses turn away one marauder for each level.
    const camp = next.camps.find((c) => c.id === e.campId);
    if (camp === undefined || e.turnedAway < camp.defense) {
      e = { ...e, turnedAway: e.turnedAway + 1 };
      continue;
    }
    const looted = plunder(next, e.campId, 1);
    next = looted.state;
    // A barracks it tore down takes its troops with it, those on the map too.
    const homes = new Set(next.camps.filter((c) => c.barracks).map((c) => c.id));
    troops = troops.filter((t) => homes.has(t.campId));
    e = {
      ...e,
      looters: e.looters + 1,
      upgradesLost: e.upgradesLost + looted.upgradesLost,
      animalsTaken: e.animalsTaken + looted.animalsTaken,
    };
    left.push({ ...marauder, x, y, leaving: true, loot: looted.stolen });
  }
  const over = left.length === 0 || e.round >= FRONTIER_ENCOUNTER.rounds;
  if (!over) {
    // A new round: every troop may step and strike again.
    troops = troops.map((t) => ({
      ...t,
      stepsLeft: FRONTIER_TROOPS[t.kind].steps,
      struck: false,
    }));
    e = { ...e, round: e.round + 1, marauders: left, troops, wounded: e.wounded + wounded };
    return { state: { ...next, hazards: { ...next.hazards, encounter: e } }, raid: null };
  }
  // Over: whoever is still on the map goes, with what they carry.
  let stolen = e.stolen;
  for (const marauder of left) stolen = addStacks(stolen, marauder.loot);
  const camp = next.camps.find((c) => c.id === e.campId);
  const raid: Raid = {
    campId: e.campId,
    strength: e.strength,
    defense: camp?.defense ?? 0,
    turnedAway: e.looters === 0,
    stolen,
    upgradesLost: e.upgradesLost,
    animalsTaken: e.animalsTaken,
    beaten: e.beaten,
    wonBack: e.wonBack,
    wounded: e.wounded + wounded,
  };
  return { state: { ...next, hazards: { ...next.hazards, encounter: null } }, raid };
}

/**
 * A marauder with no way works at the square (x, y) in its way: a barricade
 * loses `strike` hits and, with none left, is gone for good; a pit, water or
 * a tree is bridged or hacked through for the rest of the raid.
 */
function breakThrough(
  state: FrontierState,
  e: FrontierEncounter,
  x: number,
  y: number,
  strike: number,
): { state: FrontierState; encounter: FrontierEncounter } {
  const barricade = state.buildings.find((b) => b.kind === 'barricade' && b.x === x && b.y === y);
  if (barricade === undefined) {
    const i = x + state.cube.size.x * y;
    return { state, encounter: { ...e, bridged: [...e.bridged, i] } };
  }
  const was = e.breaking.find((b) => b.x === x && b.y === y)?.hits ?? FRONTIER_BARRICADE.hits;
  const others = e.breaking.filter((b) => b.x !== x || b.y !== y);
  if (was > strike) {
    return { state, encounter: { ...e, breaking: [...others, { x, y, hits: was - strike }] } };
  }
  return {
    state: { ...state, buildings: state.buildings.filter((b) => b !== barricade) },
    encounter: { ...e, breaking: others },
  };
}

/** Is (x, y) on the map? */
function inside(state: FrontierState, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < state.cube.size.x && y < state.cube.size.y;
}
