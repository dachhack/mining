// Cave trolls (owner, on build 373: "Let's have cave trolls demolish a mine
// able block at level 12 or lower and appear at night"; asked what it does
// once out: "Smash the camp"; and what becomes of the block: "Lost").
//
// - The night (`rollTroll`, at End shift, shift.ts): if some square is dug
//   FRONTIER_TROLL.fromDepth deep or more and no other fight is coming, a
//   troll comes with a chance of FRONTIER_TROLL.chance. It picks one such
//   square (`trollHoles`) and the nearest camp it can walk to.
// - `startTrollRaid`: the top block of that square is smashed: gone, with
//   nothing gained from it. The troll stands in the hole, and the morning is
//   a raid of one marauder of kind 'troll' (encounters.ts), with the hole
//   kept in the encounter (`hole`).
// - The rounds are the raid's own (`endRound`), but for a troll: the camp's
//   defenses do not turn it away; at the camp it tears down
//   FRONTIER_TROLL.upgradesTorn upgrades and steals nothing; then it walks
//   back to its hole, and is gone when it gets there.
// - Beaten by the troops, it drops FRONTIER_TROLL.loot into the store
//   (troops.ts, `strikeMarauder`).
//
// The rolls use the state's own generator. The numbers are in
// src/data/frontier.ts.

import { BLOCKS } from '../../data';
import { FRONTIER_MARAUDER_KINDS, FRONTIER_TROLL } from '../../data/frontier';
import { collapseSpaceUnder } from '../breach';
import { depthAt, mayMine, topBlockAt } from '../heightmap';
import { nextFloat, nextInt } from '../rng';
import type { RngState } from '../rng';
import { cloneState, setBlock, setGas, setLava, setWater } from '../state';
import type { GameState } from '../state';
import { footprintOf } from './camps';
import { wayToCamp } from './encounters';
import type { FrontierEncounter, FrontierState } from './state';
import { footing } from './troops';

/** `cube` with the top block of square (x, y) gone, and whatever it held: nothing is gained. */
export function smashTop(cube: GameState, x: number, y: number): GameState {
  const next = cloneState(cube);
  const top = { x, y, z: depthAt(next, x, y) };
  setBlock(next, top, BLOCKS.air.code);
  collapseSpaceUnder(next, top, []);
  setWater(next, top, 0);
  setLava(next, top, 0, false);
  setGas(next, top, 0);
  return next;
}

/**
 * The squares a troll could smash its way out of: dug FRONTIER_TROLL.fromDepth
 * deep or more, with a block left to smash that is not one it spares and
 * that the level rule would let be mined, with footing (no water), and not
 * under a camp. In row order.
 */
export function trollHoles(state: FrontierState): { x: number; y: number }[] {
  const holes: { x: number; y: number }[] = [];
  // The codes of the blocks it spares. (`BLOCKS` is a dict from a block's id to what it is.)
  const spared = new Set<number>();
  for (const [id, def] of Object.entries(BLOCKS)) {
    if (FRONTIER_TROLL.spares.includes(id)) spared.add(def.code);
  }
  const camped = new Set<number>();
  const width = state.cube.size.x;
  for (const camp of state.camps) {
    for (const s of footprintOf(camp.x, camp.y)) camped.add(s.x + width * s.y);
  }
  for (let y = 0; y < state.cube.size.y; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const depth = depthAt(state.cube, x, y);
      if (depth < FRONTIER_TROLL.fromDepth || depth >= state.cube.size.z) continue;
      if (camped.has(x + width * y) || !footing(state, x, y)) continue;
      if (spared.has(topBlockAt(state.cube, x, y))) continue;
      // A block that could be mined (owner: "a mine able block"): the level
      // rule allows it, so no face neighbour is shallower (heightmap.ts,
      // `mayMine`) and the square ends at most 1 deeper than each of them.
      if (!mayMine(state.cube, x, y).allowed) continue;
      holes.push({ x, y });
    }
  }
  return holes;
}

/**
 * The night's roll for a cave troll on `state`, with `rng` (which it
 * advances only if some square is deep enough): the hole it comes out of and
 * the camp it makes for, or `null` if none comes. None comes while a fight
 * is on or a dragon is on the map, or if no camp can be walked to from any
 * hole.
 */
export function rollTroll(
  state: FrontierState,
  rng: RngState,
): { x: number; y: number; campId: number } | null {
  if (state.hazards.encounter !== null || state.hazards.dragons.length > 0) return null;
  if (state.camps.length === 0) return null;
  const holes = trollHoles(state);
  if (holes.length === 0) return null;
  const chance =
    state.playtest === 'combat' ? FRONTIER_TROLL.playtestChance : FRONTIER_TROLL.chance;
  if (nextFloat(rng) >= chance) return null;
  const hole = holes[nextInt(rng, holes.length)];
  if (hole === undefined) return null;
  // The nearest camp it has a way to (fewest steps; the lower id on a tie).
  let best: { campId: number; steps: number } | null = null;
  for (const camp of state.camps) {
    const steps = wayToCamp(state, camp.id, hole.x, hole.y);
    if (steps < 0) continue;
    if (best === null || steps < best.steps) best = { campId: camp.id, steps };
  }
  return best === null ? null : { x: hole.x, y: hole.y, campId: best.campId };
}

/**
 * A cave troll smashes its way out at (x, y) and makes for camp `campId`:
 * `state` with that square's top block gone and the troll's raid as its
 * encounter (see the top of this file).
 */
export function startTrollRaid(
  state: FrontierState,
  at: { x: number; y: number; campId: number },
): FrontierState {
  const def = FRONTIER_MARAUDER_KINDS.find((d) => d.kind === 'troll');
  if (def === undefined) throw new Error('no troll kind');
  const encounter: FrontierEncounter = {
    kind: 'raid',
    dragon: null,
    round: 1,
    campId: at.campId,
    strength: 1,
    turnedAway: 0,
    looters: 0,
    marauders: [
      { id: 1, x: at.x, y: at.y, leaving: false, loot: [], kind: 'troll', hits: def.hits },
    ],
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
    hole: { x: at.x, y: at.y },
    loot: [],
    defenseLost: 0,
  };
  return {
    ...state,
    cube: smashTop(state.cube, at.x, at.y),
    hazards: { ...state.hazards, encounter },
  };
}
