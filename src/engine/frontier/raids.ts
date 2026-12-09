// Marauders and camp defenses (docs/plans/hazards.md, section 5; hazards PR 5).
//
// The owner: "Marauders can come and steal things from your camps and remove
// their upgrades and put them back to basic. If the camp has defenses
// though, they can be turned away. The strength of the marauders depends on
// how far you have dug. The damage they do depends on what level of defense
// your targeted camp has."
//
// - Defenses: a camp's `defense` goes up one level at a time (FRONTIER_DEFENSE,
//   up to 4) from its panel, for that level's cost and 1 tap (shift.ts
//   charges it), at a camp of level FRONTIER_DEFENSE_MIN_LEVEL or more, a
//   deep camp too. A raid never takes
//   them down.
// - A raid (`nightOfRaids`, at End shift after the dragons, before rain):
//   from shift FRONTIER_RAID.fromShift, with a chance of FRONTIER_RAID.chance,
//   marauders choose one camp at random. Their strength is drawn from 1 to 4
//   (`drawRaidStrength`, FRONTIER_RAID.strengthChances; owner, after the
//   0.25.0 build: "Let's get randomized strength back into marauders"). If the camp's defense level is
//   at least their strength they are turned away and nothing is lost.
//   Otherwise the shortfall (strength minus defense) sets the damage:
//   FRONTIER_RAID.stealShare of each goods stack in the store for each point,
//   rounded down (never coins or tools: FRONTIER_RAID.neverStolen), and FRONTIER_RAID.upgradesPerShortfall of the
//   camp's upgrades for each point, in the order fire takes them (fire.ts,
//   `stripCamp`): the lantern, the pen and its animals, the smelter, then
//   camp levels down to 1.
//
// The rolls use the state's own generator. The numbers are in
// src/data/frontier.ts.

import type { ItemStack } from '../../data';
import { FRONTIER_DEFENSE, FRONTIER_DEFENSE_MIN_LEVEL, FRONTIER_RAID } from '../../data/frontier';
import { depthAt } from '../heightmap';
import { nextFloat, nextInt } from '../rng';
import type { RngState } from '../rng';
import { canAfford, pay } from './camps';
import { stripCamp } from './fire';
import type { FrontierState } from './state';

/**
 * Why camp `id` cannot build its next level of defenses, or `null` if it can:
 * - 'none': no such camp;
 * - 'level': the camp is below FRONTIER_DEFENSE_MIN_LEVEL;
 * - 'max': it has every level already;
 * - 'cost': the store does not hold the next level's cost.
 */
export type DefenseRefusal = 'none' | 'level' | 'max' | 'cost';

/** The next level of defenses camp `id` would build, or `null` if it has them all or does not stand. */
export function nextDefense(
  state: FrontierState,
  id: number,
): (typeof FRONTIER_DEFENSE)[number] | null {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return null;
  return FRONTIER_DEFENSE[camp.defense] ?? null;
}

export function defenseRefusal(state: FrontierState, id: number): DefenseRefusal | null {
  const camp = state.camps.find((c) => c.id === id);
  if (camp === undefined) return 'none';
  if (camp.level < FRONTIER_DEFENSE_MIN_LEVEL) return 'level';
  const next = FRONTIER_DEFENSE[camp.defense];
  if (next === undefined) return 'max';
  return canAfford(state.inventory, next.cost) ? null : 'cost';
}

/** Build camp `id`'s next level of defenses. If `defenseRefusal` says no, the very same state comes back. */
export function buildDefense(state: FrontierState, id: number): FrontierState {
  const next = nextDefense(state, id);
  if (next === null || defenseRefusal(state, id) !== null) return state;
  return {
    ...state,
    inventory: pay(state.inventory, next.cost),
    camps: state.camps.map((c) => (c.id === id ? { ...c, defense: c.defense + 1 } : c)),
  };
}

/** The deepest any square on the map has been dug. */
export function deepestDug(state: FrontierState): number {
  let deepest = 0;
  for (let y = 0; y < state.cube.size.y; y += 1) {
    for (let x = 0; x < state.cube.size.x; x += 1) {
      deepest = Math.max(deepest, depthAt(state.cube, x, y));
    }
  }
  return deepest;
}

/** A raid's strength, 1 to 4, drawn with `rng` (which it advances) by FRONTIER_RAID.strengthChances. */
export function drawRaidStrength(rng: RngState): number {
  const roll = nextFloat(rng);
  let sum = 0;
  for (let k = 0; k < FRONTIER_RAID.strengthChances.length; k += 1) {
    sum += FRONTIER_RAID.strengthChances[k] ?? 0;
    if (roll < sum) return k + 1;
  }
  return FRONTIER_RAID.strengthChances.length;
}

/** What a raid did. */
export interface Raid {
  /** The camp they came for. */
  campId: number;
  strength: number;
  defense: number;
  /** True if the camp's defenses turned them away. */
  turnedAway: boolean;
  /** What they took from the store. */
  stolen: ItemStack[];
  /** Upgrades the camp lost. */
  upgradesLost: number;
  /** Penned animals they took. */
  animalsTaken: number;
  /** Marauders the troops beat, the loot won back from them, and guards wounded (troops.ts). */
  beaten: number;
  wonBack: ItemStack[];
  wounded: number;
  /** True if it was a cave troll's raid (trolls.ts): it steals nothing, and defenses do not turn it away. */
  troll: boolean;
  /** What the beaten dropped into the store (FRONTIER_MARAUDER_KINDS, `loot`). */
  loot: ItemStack[];
  /** Levels of defenses the camp lost to the marauders it turned away; `defense` is the level before. */
  defenseLost: number;
  /** True if the battle was won: no marauder got into the camp, or the troll was beaten. */
  won: boolean;
}

/**
 * The night's roll for marauders on `state`, with `rng` (which it advances):
 * the camp they come for and their strength, or `null` if none come. From
 * engine 0.38.0 the raid itself is an encounter on the map (encounters.ts).
 */
export function rollRaid(
  state: FrontierState,
  rng: RngState,
): { campId: number; strength: number } | null {
  // Never on a morning a dragon is on the map: that morning is the dragon's
  // (owner, on build 361: "Let's never have both happen"). No roll is made.
  if (state.hazards.dragons.length > 0) return null;
  // A combat playtest has a fight every morning from the first: the night's
  // dragons (dragons.ts `nightOfDragons`, which runs first) drew which, and
  // with no dragon on the map the morning is the marauders'.
  const combat = state.playtest === 'combat';
  const fromShift = combat ? 1 : FRONTIER_RAID.fromShift;
  if (state.shift < fromShift || state.camps.length === 0) return null;
  if (!combat && nextFloat(rng) >= FRONTIER_RAID.chance) return null;
  const camp = state.camps[nextInt(rng, state.camps.length)];
  if (camp === undefined) return null;
  return { campId: camp.id, strength: drawRaidStrength(rng) };
}

/**
 * Loot camp `campId` of `state` for `points` points: FRONTIER_RAID.stealShare
 * of each goods stack in the store for each point (never coins or tools), and
 * FRONTIER_RAID.upgradesPerShortfall of the camp's upgrades for each point.
 * One marauder that gets into a camp loots for 1 point (encounters.ts).
 */
export function plunder(
  state: FrontierState,
  campId: number,
  points: number,
): { state: FrontierState; stolen: ItemStack[]; upgradesLost: number; animalsTaken: number } {
  const camp = state.camps.find((c) => c.id === campId);
  if (camp === undefined) throw new Error(`no camp ${campId}`);
  const share = Math.min(1, points * FRONTIER_RAID.stealShare);
  const stolen: ItemStack[] = [];
  for (const [item, count] of [...state.inventory.entries()].sort((a, b) =>
    a[0] < b[0] ? -1 : 1,
  )) {
    if ((FRONTIER_RAID.neverStolen as string[]).includes(item)) continue;
    const take = Math.floor(count * share);
    // `as ItemStack['item']`: every key of the store is an item id.
    if (take > 0) stolen.push({ item: item as ItemStack['item'], count: take });
  }
  const inventory = stolen.length > 0 ? pay(state.inventory, stolen) : state.inventory;
  const stripped = stripCamp(camp, points * FRONTIER_RAID.upgradesPerShortfall);
  const camps = state.camps.map((c) => (c.id === camp.id ? stripped.camp : c));
  return {
    state: { ...state, inventory, camps },
    stolen,
    upgradesLost: stripped.taken,
    animalsTaken: stripped.animalsLost,
  };
}

/**
 * Marauders `strength` strong raid camp `campId` of `state`: turned away if
 * its defense level is at least their strength; otherwise the shortfall sets
 * what they take (see the top of this file). The camp must stand.
 */
export function raidCamp(
  state: FrontierState,
  campId: number,
  strength: number,
): { state: FrontierState; raid: Raid } {
  const camp = state.camps.find((c) => c.id === campId);
  if (camp === undefined) throw new Error(`no camp ${campId}`);
  const shortfall = strength - camp.defense;
  const base = {
    campId: camp.id,
    strength,
    defense: camp.defense,
    stolen: [] as ItemStack[],
    upgradesLost: 0,
    animalsTaken: 0,
    beaten: 0,
    wonBack: [],
    wounded: 0,
    troll: false,
    loot: [] as ItemStack[],
    defenseLost: 0,
  };
  if (shortfall <= 0) {
    return { state, raid: { ...base, turnedAway: true, won: true } };
  }
  const looted = plunder(state, campId, shortfall);
  return {
    state: looted.state,
    raid: {
      ...base,
      turnedAway: false,
      won: false,
      stolen: looted.stolen,
      upgradesLost: looted.upgradesLost,
      animalsTaken: looted.animalsTaken,
      beaten: 0,
      wonBack: [],
      wounded: 0,
    },
  };
}
