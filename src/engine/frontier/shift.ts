// Shifts in the new game (plan A4, section 2). A shift is one turn:
//
// 1. The player's turn: FRONTIER_SHIFT.taps taps. Every action that does
//    something costs 1 tap: mining, cutting grass, felling a tree, picking an
//    apple, catching an animal, and placing, upgrading or demolishing a camp
//    (owner, questions 145 and 146). An action that does nothing costs nothing.
// 2. End shift. It can be pressed with taps left; they are lost. Then, in order:
//    - each animal takes its steps, and every few shifts a new one walks in;
//    - apples come back on trees picked bare long enough ago, felled trees
//      and planted saplings grow on their stumps (question 157), and cut
//      grass grows back beside grass (progression plan section 6.1);
//    - upkeep is paid in wood and food (question 147): food is an apple,
//      else 2 grass, else an animal (questions 155 and 158);
//    - animals in pens breed, eating hay (pens.ts; plan section 6.3);
//    - each item of upkeep that cannot be paid costs FRONTIER_SHIFT.
//      tapsLostPerUnpaid taps of the next shift (owner, after the 0.21.0
//      build: "We don't need crew life anymore. Let's scrap that and the
//      resting"; asked, "Fewer taps next shift"). Until then it cost 1 health,
//      and at 0 health the run was lost;
//    - fires spread and burn out their squares (fire.ts; hazards plan section 3);
//    - pumps drain their floods (water.ts; hazards plan section 2);
//    - dragons fly, eat and set fires, and a new one may come (dragons.ts;
//      hazards plan section 4);
//    - marauders may raid a camp (raids.ts; hazards plan section 5);
//    - it may rain, filling low spots (rain.ts; hazards plan section 1).
//
// There is no resting any more (it restored the crew's health). Closing the
// mine ends the run (no button does it now; saved runs and the tools may).
//
// A run lasts FRONTIER_RUN.shifts shifts: when the last one ends, the run
// is 'finished'. On a market day (market.ts) the player may
// sell and buy, 1 tap a trade. The numbers are in src/data/frontier.ts.

import { deliverEmergency, emergencyRefusal, nightOfEmergencies } from './emergencies';
import type { FrontierEmergency } from './emergencies';
import { BLOCKS } from '../../data';
import type { TroopKind } from '../../data/frontier';
import type { ItemStack } from '../../data';
import {
  FRONTIER_BLAST,
  FRONTIER_FOODS,
  FRONTIER_GUARD,
  FRONTIER_MINERS,
  FRONTIER_RUN,
  FRONTIER_SHIFT,
  FRONTIER_SURFACE,
} from '../../data/frontier';
import { nextFloat } from '../rng';
import type { RngState } from '../rng';
import { depthAt } from '../heightmap';
import { blockAt } from '../state';
import { campAt, demolishFrontierCamp, placeFrontierCamp, upgradeFrontierCamp } from './camps';
import { walkable } from './generation';
import {
  deliverContract,
  deliverRefusal,
  dropContract,
  dropRefusal,
  fillContract,
  fillRefusal,
  takeContract,
  takeRefusal,
} from './contracts';
import { plant, plantRefusal } from './farming';
import { rainfall } from './rain';
import { drainPumps, isFlooded, spreadWater } from './water';
import { burnFires } from './fire';
import { animalsOnTaps, drawAnimalRest } from './animals';
import {
  dragonStrikeRefusal,
  endDragonRound,
  nightOfDragons,
  startDragonFight,
  strikeDragon,
} from './dragons';
import type { DragonMorning } from './dragons';
import { earnFeats } from './feats';
import { endRound, startRaid } from './encounters';
import {
  barracksRefusal,
  buildBarracks,
  deployRefusal,
  deployTroop,
  guardRefusal,
  hireGuard,
  hireTroop,
  troopRefusal,
  moveRefusal,
  moveTroop,
  unmoveRefusal,
  unmoveTroop,
  guardsHired,
  restGuards,
  strikeMarauder,
  strikeRefusal,
} from './troops';
import { buildDefense, defenseRefusal, rollRaid } from './raids';
import { rollTroll, startTrollRaid } from './trolls';
import type { Raid } from './raids';
import { breedPens, penAct, penRefusal } from './pens';
import { isMarketDay, trade, tradeRefusal } from './market';
import { animalAt, fullCrop } from './surface';
import {
  buildSmelter,
  buildTower,
  hangLantern,
  lanternRefusal,
  towerRefusal,
  loadRefusal,
  loadSmelter,
  makeRecipe,
  makeRefusal,
  nightOfSmelters,
  smelterRefusal,
  smelterUpgradeRefusal,
  upgradeSmelter,
} from './smelting';
import { build, buildRefusal, buildingAt } from './buildings';
import { fillSquare, fillSquareRefusal } from './fill';
import { minersHeld, tapsPerShift } from './crew';
import { blast, blastRefusal } from './blast';
import { removeBuilding, removeBuildingRefusal } from './demolish';
import { deepUpgradeRefusal, sinkCamp, sinkRefusal, upgradeDeep } from './shaft';
import { digArea, digAreaPlan, digAreaRefusal } from './dig';
import { nightOfMushrooms } from './mushrooms';
import { growCrops } from './crops';
import { hire, hireRefusal, nightOfWorkers } from './workers';
import type { Hire, UnfedCamp } from './workers';
import { frontierTap } from './tap';
import type { FrontierTap } from './tap';
import { GRASS, NO_FEATURE } from './state';
import type { Feature, FrontierAnimal, FrontierState, FrontierTrend } from './state';
import { nightOfTrends } from './trends';

/** Something the player can do. */
export type FrontierAction =
  | { kind: 'tap'; x: number; y: number }
  | { kind: 'place'; x: number; y: number }
  // Place a deep camp (FRONTIER_DEEP_CAMP) at any depth (progression PR 6).
  | { kind: 'placeDeep'; x: number; y: number }
  | { kind: 'upgrade'; id: number }
  // `homes`: the new barracks of each of its troops, in `campTroops` order (null: let go); left out, `suggestedHomes`.
  | { kind: 'demolish'; id: number; homes?: (number | null)[] }
  | { kind: 'endShift' }
  // End a round of the encounter (encounters.ts): its pieces move. No tap.
  | { kind: 'endRound' }
  // Orders in an encounter (troops.ts), for no tap: put a guard of camp `id` on
  // (x, y); step troop `troop` to (x, y); troop `troop` strikes marauder `marauder`.
  // `troop`: which kind to deploy (a guard if it is left out).
  | { kind: 'deployTroop'; id: number; x: number; y: number; troop?: TroopKind }
  | { kind: 'moveTroop'; troop: number; x: number; y: number }
  | { kind: 'unmoveTroop'; troop: number }
  | { kind: 'strikeMarauder'; troop: number; marauder: number }
  // The same against the dragon of a dragon encounter (dragons.ts).
  | { kind: 'strikeDragon'; troop: number }
  // Build a barracks at camp `id`; hire a guard there (troops.ts).
  | { kind: 'buildBarracks'; id: number }
  | { kind: 'hireGuard'; id: number }
  // An archer or a knight (or a guard) hired at camp `id`'s barracks (encounters PR 3).
  | { kind: 'hireTroop'; id: number; troop: TroopKind }
  // Build a smelter at camp `id`; make recipe `recipe` (smelting.ts).
  | { kind: 'buildSmelter'; id: number }
  // Load camp `id`'s smelter with raw ore `ore` and coal; upgrade it with a kit (smelting.ts).
  | { kind: 'loadSmelter'; id: number; ore: string }
  | { kind: 'upgradeSmelter'; id: number }
  | { kind: 'make'; recipe: string }
  // Hang a lantern from the store at camp `id` (smelting.ts).
  | { kind: 'hangLantern'; id: number }
  // Build a watch tower at camp `id`, over its lantern (smelting.ts).
  | { kind: 'buildTower'; id: number }
  // Upgrade deep camp `id` to its second level; dig its own ground down a level (shaft.ts).
  // Remove the building on (x, y), for half of what was spent on it (demolish.ts).
  | { kind: 'removeBuilding'; x: number; y: number }
  | { kind: 'upgradeDeep'; id: number }
  | { kind: 'sinkCamp'; id: number }
  // Sell or buy `lots` lots of `item` at the market, on a market day (market.ts).
  | { kind: 'sell'; item: string; lots: number }
  // Close the market and start the day (market.ts).
  | { kind: 'closeMarket' }
  // Take contract `id` from today's board, deliver the one held, or drop it (contracts.ts).
  | { kind: 'takeContract'; id: string }
  // Fill contract `id` from today's board at once, holding its asks (market only).
  | { kind: 'fillContract'; id: string; off?: number }
  | { kind: 'deliver'; id: string; off?: number }
  // Deliver an emergency need (emergencies.ts), by its contract's id.
  | { kind: 'deliverEmergency'; id: string; off?: number }
  | { kind: 'dropContract'; id: string }
  // Build a pen at camp `id`, or put an animal in or take one out (pens.ts).
  | { kind: 'buildPen'; id: number }
  | { kind: 'penIn'; id: number }
  | { kind: 'penOut'; id: number }
  // Build camp `id`'s next level of defenses (raids.ts).
  | { kind: 'buildDefense'; id: number }
  // Plant a sapling or an apple sapling from the store on square (x, y) (farming.ts).
  | { kind: 'plant'; x: number; y: number; item: string }
  // Build a one-square building, a saw house or a sugar shack, on square (x, y) (buildings.ts).
  | { kind: 'build'; building: string; x: number; y: number }
  // Fill square (x, y) with one block of dirt (fill.ts).
  | { kind: 'fillSquare'; x: number; y: number }
  // Dig every diggable square of the 3 x 3 round (x, y), with 2 or more miners (dig.ts).
  | { kind: 'digArea'; x: number; y: number }
  // Set a blasting charge off on (x, y): it clears the 5 x 5 round it, for 1 charge and 1 tap (blast.ts).
  | { kind: 'blast'; x: number; y: number }
  // Hire a worker, or a horse, at the work camp on (x, y) (workers.ts).
  | { kind: 'hire'; x: number; y: number; who: Hire }
  | { kind: 'buy'; item: string; lots: number }
  | { kind: 'close' };

/** What End shift did: the upkeep paid and unpaid, and the taps it cost the next shift. */
export interface ShiftReport {
  /** The shift that ended. */
  shift: number;
  /** Upkeep paid, item by item. */
  paid: ItemStack[];
  /** Upkeep that could not be paid: each one cost FRONTIER_SHIFT.tapsLostPerUnpaid taps of the next shift. */
  unpaid: ItemStack[];
  /** Taps the next shift loses to upkeep not paid. */
  tapsLost: number;
  /** Apple trees whose apples came back. */
  regrown: number;
  /** Felled trees that grew back, and planted saplings that grew into trees. */
  treesRegrown: number;
  /** Squares where cut grass grew back. */
  grassRegrown: number;
  /** Animals born in pens (pens.ts). */
  born: number;
  /** Animals that walked in. */
  newAnimals: number;
  /** True if the market is open in the shift that starts now. */
  marketOpens: boolean;
  /** True if it rained in the night (rain.ts). */
  rained: boolean;
  /** Squares the rain filled. */
  rainFilled: number;
  /** Mushrooms that came up in the night in sight of a camp (mushrooms.ts): those out of sight are not told. */
  mushroomsCame: number;
  /** Crops that ripened in the night (crops.ts). */
  cropsRipened: number;
  /** What the work camps' workers brought in (workers.ts): wood, crops, and apples, sap and mushrooms. */
  workerWood: number;
  workerCrops: number;
  workerGathered: number;
  /** Work camps whose upkeep could not be paid: their workers skipped the night. */
  workCampsIdle: number;
  /** Each of them: which camp, what it was due, and what the store was short of (workers.ts). */
  workCampsUnfed: UnfedCamp[];
  /** The ingots the smelters made in the night (smelting.ts), one stack an ingot; empty if none. */
  smelted: ItemStack[];
  /** Flooded squares the pumps drained (water.ts). */
  drained: number;
  /** Pumps whose flood is dry: back in the store. */
  pumpsBack: number;
  /** Squares that water with no pump on it spread to (water.ts). */
  waterSpread: number;
  /** Squares fire burned out (fire.ts). */
  burned: number;
  /** New fires those spread to. */
  fireSpread: number;
  /** Camp upgrades lost to fire. */
  campUpgradesBurned: number;
  /** True if a new dragon flew in (dragons.ts). */
  dragonCame: boolean;
  /** The price trends that started tonight, for the market day that is starting (trends.ts). */
  trendsStarted: FrontierTrend[];
  /** The emergency need the night brought (emergencies.ts), or `null`. */
  emergency: FrontierEmergency | null;
  /** True if a dragon attacks this morning: its encounter has begun (dragons.ts). */
  dragonAttacks: boolean;
  /**
   * The marauders that came in the night, or `null` if none did (raids.ts).
   * The raid itself is an encounter on the map, played in rounds before the
   * day starts (encounters.ts): what it came to is on the outcome of the
   * `endRound` that ends it.
   */
  raidComing: { campId: number; strength: number } | null;
  /** A cave troll smashed its way out this night (trolls.ts): the camp it makes for, the square of its hole and how deep that now is. `null` if none came. */
  trollCame: { campId: number; x: number; y: number; depth: number } | null;
}

/**
 * What an action did. `done` is false when it did nothing: then `state` is
 * the very same state, and `refusal` says why ('over' when the run has
 * ended, 'noTaps' when the shift has no taps left, or the tap's own kind or
 * the camp rule's refusal).
 */
export interface FrontierOutcome {
  state: FrontierState;
  done: boolean;
  refusal: string | null;
  /** For a tap: the engine's whole answer. */
  tap: FrontierTap | null;
  /** For End shift: what the end of the shift did. */
  report: ShiftReport | null;
  /** For the action that ends a dragon's encounter (an `endRound`, or the strike that beats it): what its morning came to (dragons.ts). */
  dragon?: DragonMorning;
  /** The accomplishments this action earned (feats.ts), by id; missing when none. */
  feats?: string[];
  /** For the `endRound` that ends a raid: what the raid came to (encounters.ts). */
  raid?: Raid;
  /** True for a long-press dig that picked an apple: Undo never takes a picked apple back (dig.ts; question 141). */
  pickedApple?: boolean;
}

/**
 * The upkeep due at the end of shift `shift` with `camps` camps and `miners`
 * miners hired (crew.ts) and `guards` guards hired (troops.ts), item by item
 * (one entry per item).
 */
export function upkeepDue(shift: number, camps: number, miners = 0, guards = 0): ItemStack[] {
  const due: ItemStack[] = [];
  for (let i = 0; i < FRONTIER_SHIFT.woodEveryShift; i += 1) {
    due.push({ item: 'wood', count: 1 });
  }
  if (shift % FRONTIER_SHIFT.foodEveryShifts === 0) {
    due.push({ item: 'food', count: 1 });
    // Each miner eats too (owner: "They just need food upkeep").
    for (let i = 0; i < miners * FRONTIER_MINERS.foodEach; i += 1) {
      due.push({ item: 'food', count: 1 });
    }
    // And each guard, resting or not (owner, on build 320: "we should still have food upkeep").
    for (let i = 0; i < guards * FRONTIER_GUARD.foodEach; i += 1) {
      due.push({ item: 'food', count: 1 });
    }
  }
  if (shift % FRONTIER_SHIFT.campWoodEveryShifts === 0) {
    for (let i = 1; i < camps; i += 1) {
      due.push({ item: 'wood', count: 1 });
    }
  }
  return due;
}

/** The animals after each takes its steps, and the generator after the draws. */
function stepAnimals(state: FrontierState): { animals: FrontierAnimal[]; rng: { s: number } } {
  const rng = { s: state.rng.s };
  const animals = state.animals.map((a) => ({ ...a }));
  for (let step = 0; step < FRONTIER_SHIFT.animalStepsPerShift; step += 1) {
    for (const animal of animals) {
      const others = animals.filter((a) => a.id !== animal.id);
      const choices = [
        { x: animal.x, y: animal.y - 1 },
        { x: animal.x + 1, y: animal.y },
        { x: animal.x, y: animal.y + 1 },
        { x: animal.x - 1, y: animal.y },
      ].filter((s) => walkable(state.cube, state.features, others, s.x, s.y));
      const choice = choices[Math.floor(nextFloat(rng) * choices.length)];
      if (choice !== undefined) {
        animal.x = choice.x;
        animal.y = choice.y;
      }
    }
  }
  return { animals, rng };
}

/**
 * End the shift: the world moves on (see the top of this file), and the next
 * shift starts with its taps, less FRONTIER_SHIFT.tapsLostPerUnpaid for each
 * item of upkeep that could not be paid. Refused once the run has ended.
 */
export function endFrontierShift(day: FrontierState): FrontierOutcome {
  if (day.status !== 'active') {
    return refused(day, 'over');
  }
  // Upkeep first, item by item: the crew eats before anyone else. What
  // cannot be paid costs taps of the next shift.
  const fed = new Map(day.inventory);
  const paid: ItemStack[] = [];
  const unpaid: ItemStack[] = [];
  for (const due of upkeepDue(
    day.shift,
    day.camps.length,
    minersHeld(day.inventory),
    guardsHired(day),
  )) {
    // What can pay it: wood pays wood; food is paid by the first of FRONTIER_FOODS held.
    const candidates = due.item === 'food' ? FRONTIER_FOODS : [due];
    const pay = candidates.find((c) => (fed.get(c.item) ?? 0) >= c.count);
    if (pay === undefined) {
      unpaid.push(due);
      continue;
    }
    const left = (fed.get(pay.item) ?? 0) - pay.count;
    if (left > 0) fed.set(pay.item, left);
    else fed.delete(pay.item);
    paid.push({ item: pay.item, count: pay.count });
  }
  // Then the work camps' workers work (workers.ts), on the world as it stood
  // during the shift, before anything grows in the night (owner, after the
  // 0.31.0 build: "Let's let things grow and populate on the shift so you
  // can see them, then after the shift they get harvested. You just don't
  // have to spend taps."). What grows tonight is there to see all the next
  // shift, and they take it the night after. Until engine 0.32.0 they
  // worked last, and took in the same night what had just grown.
  const workRng = { ...day.rng };
  const worked = nightOfWorkers({ ...day, inventory: fed }, workRng);
  // The rest of the night happens to the world the workers left.
  const state: FrontierState = { ...worked.state, rng: workRng };
  const width = state.cube.size.x;
  const height = state.cube.size.y;
  // The animals step, and a new one may walk in at the edge.
  const stepped = stepAnimals(state);
  let animals = stepped.animals;
  const rng = stepped.rng;
  let nextAnimalId = state.nextAnimalId;
  let newAnimals = 0;
  if (
    state.shift % FRONTIER_SHIFT.animalEveryShifts === 0 &&
    animals.length < FRONTIER_SURFACE.animals
  ) {
    const edge: { x: number; y: number }[] = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const onEdge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
        if (onEdge && walkable(state.cube, state.features, animals, x, y)) edge.push({ x, y });
      }
    }
    const at = edge[Math.floor(nextFloat(rng) * edge.length)];
    if (at !== undefined) {
      animals = [...animals, { id: nextAnimalId, x: at.x, y: at.y, restTaps: drawAnimalRest(rng) }];
      nextAnimalId += 1;
      newAnimals = 1;
    }
  }
  // Apples come back on trees whose wait is over, and felled trees on their stumps.
  const grown = regrow({ ...state, animals }, rng);
  // (Upkeep was paid above, before the workers worked.)
  const inventory = new Map(state.inventory);
  // Breeding, after upkeep: the crew eats first (pens.ts).
  const bred = breedPens(state.camps, inventory);
  const tapsLost = unpaid.length * FRONTIER_SHIFT.tapsLostPerUnpaid;
  // Fires spread and burn out their squares (fire.ts).
  const fire = burnFires({
    ...state,
    camps: bred.camps,
    features: grown.features,
    apples: grown.apples,
    regrowIn: grown.regrowIn,
    stumps: grown.stumps,
    planted: grown.planted,
    grassIn: grown.grassIn,
  });
  const burnt = fire.state;
  // Pumps drain their floods (water.ts).
  const drainedOnly = drainPumps(burnt, bred.inventory);
  // Water with no pump on it spreads (water.ts).
  const wetter = spreadWater({ ...burnt, hazards: drainedOnly.hazards });
  const pumped = { ...drainedOnly, hazards: wetter.hazards };
  // A cave troll may smash its way out of the mine (trolls.ts): then the
  // morning is its own, and no dragon or marauder is rolled for.
  // Not on the night the run ends: there is no morning to play it in.
  const nightState = { ...burnt, hazards: pumped.hazards, animals, inventory: pumped.inventory };
  const troll = state.shift >= FRONTIER_RUN.shifts ? null : rollTroll(nightState, rng);
  // A new dragon may fly in (dragons.ts).
  const dragoned =
    troll === null ? nightOfDragons(nightState, rng) : { state: nightState, came: false };
  // Marauders may raid a camp (raids.ts).
  // Not on the night the run ends: there is no morning to play it in.
  // Wounded guards rest a night (troops.ts).
  const rested = restGuards(dragoned.state);
  const coming =
    state.shift >= FRONTIER_RUN.shifts || troll !== null ? null : rollRaid(rested, rng);
  const raidedOnly =
    troll !== null
      ? startTrollRaid(rested, troll)
      : coming === null
        ? rested
        : startRaid(rested, coming.campId, coming.strength, rng);
  // A dragon on the map attacks in the morning (dragons.ts). Marauders never
  // come on such a morning (raids.ts `rollRaid`), so a morning has one fight
  // or none. Not on the night the run ends.
  const raided =
    state.shift >= FRONTIER_RUN.shifts ? raidedOnly : startDragonFight(raidedOnly, rng);
  const dragon = { ...dragoned, state: raided };
  const pumping = { ...pumped, hazards: dragon.state.hazards };
  // Rain, last, so the morning shows where it fell (rain.ts). It does not
  // fill a flooded or burning square.
  // (The cube is the night's own: a cave troll may have smashed a block of
  // it, and the hole it stands in is not filled.)
  const nightCube = dragon.state.cube;
  const rain = rainfall(
    nightCube,
    burnt.camps,
    rng,
    (x, y) =>
      isFlooded({ cube: nightCube, hazards: pumping.hazards }, x, y) ||
      pumping.hazards.fires[x + width * y] === true ||
      (troll !== null && troll.x === x && troll.y === y),
  );
  const beforeMushrooms: FrontierState = {
    ...state,
    cube: rain.cube,
    hazards: pumping.hazards,
    animals: dragon.state.animals,
    nextAnimalId,
    rng,
    features: burnt.features,
    apples: dragon.state.apples,
    regrowIn: dragon.state.regrowIn,
    stumps: burnt.stumps,
    planted: burnt.planted,
    grassIn: burnt.grassIn,
    camps: dragon.state.camps,
    inventory: pumping.inventory,
    shift: state.shift + 1,
    // More taps with miners in the crew (crew.ts).
    // Unpaid upkeep costs taps of this new shift (never below 0).
    tapsLeft: Math.max(0, tapsPerShift(pumping.inventory) - tapsLost),
    marketOpen: false,
    // Today's board is gone: the next market day's is a new one.
    boardUsed: [],
    // A lost crew ends the run first; otherwise the run is over once its last shift has ended.
    status: state.shift >= FRONTIER_RUN.shifts ? 'finished' : 'active',
  };
  // Mushrooms, after the rain that sets them coming (mushrooms.ts).
  const mushroomed = nightOfMushrooms(beforeMushrooms, rain.rained, rng);
  // Crops grow a shift nearer ripe (crops.ts).
  const grownCrops = growCrops(mushroomed.state);
  // (The work camps' workers worked first, above: what ripened tonight waits for tomorrow night.)
  // The smelters smelt what is loaded in them (smelting.ts).
  const smelting = nightOfSmelters(grownCrops.state);
  // Price trends: yesterday's run out, and a market day may bring new ones (trends.ts).
  const trending = nightOfTrends(smelting.state, rng);
  const opened: FrontierState = { ...trending.state, rng };
  // A market day's market opens now, after the night, before the day (market.ts).
  opened.marketOpen = isMarketDay(opened);
  // Emergency needs: late ones go, and the night's events may bring one (emergencies.ts).
  const urgent = nightOfEmergencies(opened, {
    raid: raidedOnly.hazards.encounter !== null && coming !== null,
    troll: troll !== null,
    dragon: dragon.came || raided.hazards.encounter?.kind === 'dragon',
    fire: fire.burned > 0 || fire.spread > 0,
    flood: wetter.spread > 0,
  });
  const next = urgent.state;
  return {
    state: next,
    done: true,
    refusal: null,
    tap: null,
    report: {
      shift: state.shift,
      paid: merge(paid),
      unpaid: merge(unpaid),
      tapsLost,
      regrown: grown.regrown,
      treesRegrown: grown.treesRegrown,
      grassRegrown: grown.grassRegrown,
      born: bred.born,
      newAnimals,
      marketOpens: next.marketOpen,
      rained: rain.rained,
      rainFilled: rain.filled.length,
      mushroomsCame: mushroomed.seen,
      cropsRipened: grownCrops.ripened,
      workerWood: worked.wood,
      workerCrops: worked.crops,
      workerGathered: worked.gathered,
      workCampsIdle: worked.idle,
      workCampsUnfed: worked.unfed,
      smelted: smelting.smelted,
      drained: pumping.drained,
      pumpsBack: pumping.pumpsBack,
      waterSpread: wetter.spread,
      burned: fire.burned,
      fireSpread: fire.spread,
      campUpgradesBurned: fire.campUpgradesLost,
      dragonCame: dragon.came,
      trendsStarted: trending.started,
      emergency: urgent.came,
      dragonAttacks: raided.hazards.encounter?.kind === 'dragon',
      // `null` too when they found no way to the camp (encounters.ts).
      raidComing: raidedOnly.hazards.encounter === null ? null : coming,
      trollCame:
        troll === null
          ? null
          : {
              campId: troll.campId,
              x: troll.x,
              y: troll.y,
              depth: depthAt(raidedOnly.cube, troll.x, troll.y),
            },
    },
  };
}

/** What grows back at the end of a shift: the surface after it, and how many apple trees and trees came back. */
interface Regrowth {
  features: Feature[];
  apples: number[];
  regrowIn: number[];
  stumps: Feature[];
  planted: boolean[];
  grassIn: number[];
  regrown: number;
  treesRegrown: number;
  grassRegrown: number;
}

/**
 * Each square's wait counts down. When it runs out:
 * - an apple tree picked bare has its apples back;
 * - a stump grows its tree back, full of apples if it is an apple tree. It
 *   never grows where the square was mined (the stump was dug out: owner,
 *   "Trees grow back as long as you don't mine the ground directly under
 *   them"). Where a camp or an animal stands, it waits a shift more, so a
 *   stump under a camp grows back once the camp is demolished.
 * `state.animals` are the animals after this shift's steps.
 */
function regrow(state: FrontierState, rng: RngState): Regrowth {
  const width = state.cube.size.x;
  const growOn = new Set<number>(FRONTIER_SURFACE.plantsGrowOn.map((id) => BLOCKS[id].code));
  const features = [...state.features];
  const apples = [...state.apples];
  const stumps = [...state.stumps];
  const planted = [...state.planted];
  let regrown = 0;
  let treesRegrown = 0;
  const regrowIn = state.regrowIn.map((left, i) => {
    if (left < 0) return left;
    if (left > 1) return left - 1;
    const stump = stumps[i] ?? NO_FEATURE;
    if (stump === NO_FEATURE) {
      apples[i] = fullCrop(features[i]); // apples, or a maple's sap

      regrown += 1;
      return -1;
    }
    const x = i % width;
    const y = Math.floor(i / width);
    const unmined = growOn.has(blockAt(state.cube, { x, y, z: 0 }));
    if (unmined && (animalAt(state, x, y) !== null || campAt(state.camps, x, y) !== null)) {
      return 1; // an animal or a camp stands on it: try again next shift
    }
    stumps[i] = NO_FEATURE;
    planted[i] = false;
    if (unmined && features[i] === NO_FEATURE) {
      features[i] = stump;
      apples[i] = fullCrop(stump);
      treesRegrown += 1;
    }
    return -1;
  });
  // Grass (owner, after the 0.20.0 build: "Grass should grow on any open
  // dirt space"). A square is open if it is dirt never dug, with nothing on
  // it: no plant, stump or sapling, crop, mushroom, building or camp (an
  // animal may stand on grass).
  const open = (i: number): boolean => {
    const x = i % width;
    const y = Math.floor(i / width);
    return (
      growOn.has(blockAt(state.cube, { x, y, z: 0 })) &&
      features[i] === NO_FEATURE &&
      (stumps[i] ?? NO_FEATURE) === NO_FEATURE &&
      planted[i] !== true &&
      (state.crops[i] ?? 0) === 0 &&
      state.mushrooms[i] !== true &&
      buildingAt(state, x, y) === null &&
      campAt(state.camps, x, y) === null
    );
  };
  let grassRegrown = 0;
  // Cut grass grows back when its wait is over, if its square is open then;
  // otherwise it waits a shift more. On ground dug out it never grows.
  const grassIn = state.grassIn.map((left, i) => {
    if (left < 0) return left;
    if (left > 1) return left - 1;
    const x = i % width;
    const y = Math.floor(i / width);
    if (!growOn.has(blockAt(state.cube, { x, y, z: 0 }))) return -1; // dug out
    if (!open(i)) return 1; // try again next shift
    features[i] = GRASS;
    grassRegrown += 1;
    return -1;
  });
  // Every other open square comes up in grass with a chance of
  // FRONTIER_SURFACE.grassSpreadChance a night, rolled row by row.
  for (let i = 0; i < features.length; i += 1) {
    if ((grassIn[i] ?? -1) >= 0 || !open(i)) continue;
    // A path stays bare (question 208). No roll for it.
    if (!FRONTIER_SURFACE.grassOnPaths && state.paths[i] === true) continue;
    if (nextFloat(rng) >= FRONTIER_SURFACE.grassSpreadChance) continue;
    features[i] = GRASS; // new grass: not counted as regrown
  }
  return {
    features,
    apples,
    regrowIn,
    stumps,
    planted,
    grassIn,
    regrown,
    treesRegrown,
    grassRegrown,
  };
}

/** Stacks of the same item added together, in first-seen order: [1 wood, 1 wood] -> [2 wood]. */
function merge(stacks: ItemStack[]): ItemStack[] {
  const out: ItemStack[] = [];
  for (const s of stacks) {
    const found = out.find((o) => o.item === s.item);
    if (found !== undefined) found.count += s.count;
    else out.push({ ...s });
  }
  return out;
}

/** An action that did nothing, and why. */
function refused(
  state: FrontierState,
  why: string,
  tap: FrontierTap | null = null,
): FrontierOutcome {
  return { state, done: false, refusal: why, tap, report: null };
}

/** An action that did something and costs no tap: a market action. */
function free(next: FrontierState): FrontierOutcome {
  return { state: next, done: true, refusal: null, tap: null, report: null };
}

/** An action that did something: it costs 1 tap. */
function spent(next: FrontierState, tap: FrontierTap | null = null): FrontierOutcome {
  return {
    state: { ...next, tapsLeft: next.tapsLeft - 1 },
    done: true,
    refusal: null,
    tap,
    report: null,
  };
}

/**
 * Do `action`. Taps, placing, upgrading and demolishing a camp, building a
 * smelter, making a recipe, hanging a lantern and a trade at the market
 * cost 1 tap each when they do something; End shift, rest and closing the
 * mine cost none.
 * Nothing can be done once the run has ended.
 */
export function frontierAct(state: FrontierState, action: FrontierAction): FrontierOutcome {
  const alone = actAlone(state, action);
  if (!alone.done) return alone;
  // Every tap spent on the day's work lets the animals wander (animals.ts).
  // (Until engine 0.43.0 the dragons attacked on taps too: now they have
  // their own encounter in the morning, dragons.ts.)
  const taps = state.tapsLeft - alone.state.tapsLeft;
  let outcome = alone;
  if (action.kind !== 'endShift' && taps > 0) {
    outcome = { ...alone, state: animalsOnTaps(alone.state, taps) };
  }
  // The accomplishments the action earned (feats.ts).
  const at =
    action.kind === 'tap' || action.kind === 'digArea' || action.kind === 'blast' ? action : null;
  const dug: { x: number; y: number }[] = [];
  if (at !== null) {
    const reach =
      action.kind === 'digArea' ? 1 : action.kind === 'blast' ? FRONTIER_BLAST.radius : 0;
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) dug.push({ x: at.x + dx, y: at.y + dy });
    }
  }
  const feats = earnFeats(outcome.state, {
    dragonDriven: outcome.dragon?.beaten === true,
    // A cave troll that never reached the camp is not a raid turned away.
    raidTurnedAway: outcome.raid?.turnedAway === true && !outcome.raid.troll,
    dug,
    // A hoard was the top block of a square the action dug, and is gone.
    hoardOpened: dug.some((sq) => {
      if (sq.x < 0 || sq.y < 0 || sq.x >= state.cube.size.x || sq.y >= state.cube.size.y) {
        return false;
      }
      const before = depthAt(state.cube, sq.x, sq.y);
      return (
        blockAt(state.cube, { x: sq.x, y: sq.y, z: before }) === BLOCKS.hoard.code &&
        depthAt(outcome.state.cube, sq.x, sq.y) > before
      );
    }),
  });
  if (feats.earned.length === 0) return outcome;
  return { ...outcome, state: feats.state, feats: feats.earned };
}

/** `frontierAct` without the animals' wandering and the accomplishments: the action alone. */
function actAlone(state: FrontierState, action: FrontierAction): FrontierOutcome {
  if (state.status !== 'active') {
    return refused(state, 'over');
  }
  // An encounter (encounters.ts): while there is one the shift is paused, and
  // the only thing to do is end the round. It comes before the market: the
  // marauders of the night are dealt with before the market day starts.
  if (state.hazards.encounter !== null) {
    // Orders to the troops (troops.ts): no tap.
    if (action.kind === 'deployTroop') {
      const kind = action.troop ?? 'guard';
      const why = deployRefusal(state, action.id, action.x, action.y, kind);
      return why === null
        ? free(deployTroop(state, action.id, action.x, action.y, kind))
        : refused(state, why);
    }
    if (action.kind === 'moveTroop') {
      const why = moveRefusal(state, action.troop, action.x, action.y);
      return why === null
        ? free(moveTroop(state, action.troop, action.x, action.y))
        : refused(state, why);
    }
    if (action.kind === 'unmoveTroop') {
      const why = unmoveRefusal(state, action.troop);
      return why === null ? free(unmoveTroop(state, action.troop)) : refused(state, why);
    }
    if (action.kind === 'strikeMarauder') {
      const why = strikeRefusal(state, action.troop, action.marauder);
      if (why !== null) return refused(state, why);
      const struck = strikeMarauder(state, action.troop, action.marauder);
      // The strike that beats the last marauder ends the raid at once, as
      // beating a dragon ends its morning (owner, on build 371: "Marauders
      // are finished but it still says next round and waits"). With no
      // marauder left `endRound` moves nothing: it only closes the raid.
      if (struck.hazards.encounter?.marauders.length === 0) {
        const closed = endRound(struck);
        const done = free(closed.state);
        return closed.raid === null ? done : { ...done, raid: closed.raid };
      }
      return free(struck);
    }
    if (action.kind === 'strikeDragon') {
      const why = dragonStrikeRefusal(state, action.troop);
      if (why !== null) return refused(state, why);
      const struck = strikeDragon(state, action.troop);
      const done = free(struck.state);
      return struck.morning === null ? done : { ...done, dragon: struck.morning };
    }
    if (action.kind !== 'endRound') return refused(state, 'encounter');
    if (state.hazards.encounter.kind === 'dragon') {
      const flown = endDragonRound(state);
      const done = free(flown.state);
      return flown.morning === null ? done : { ...done, dragon: flown.morning };
    }
    const round = endRound(state);
    const out = free(round.state);
    return round.raid === null ? out : { ...out, raid: round.raid };
  }
  if (
    action.kind === 'endRound' ||
    action.kind === 'deployTroop' ||
    action.kind === 'moveTroop' ||
    action.kind === 'unmoveTroop' ||
    action.kind === 'strikeMarauder' ||
    action.kind === 'strikeDragon'
  ) {
    return refused(state, 'noEncounter');
  }
  // The market (market.ts): while it is open, only market actions; they cost no taps.
  if (state.marketOpen) {
    if (action.kind === 'closeMarket') {
      return free({ ...state, marketOpen: false });
    }
    if (action.kind === 'sell' || action.kind === 'buy') {
      const why = tradeRefusal(state, action.kind, action.item, action.lots);
      return why === null
        ? free(trade(state, action.kind, action.item, action.lots))
        : refused(state, why);
    }
    if (action.kind === 'takeContract') {
      const why = takeRefusal(state, action.id);
      return why === null ? free(takeContract(state, action.id)) : refused(state, why);
    }
    // Filling a contract from the board, or delivering one held (contracts.ts).
    if (action.kind === 'fillContract') {
      const off = action.off ?? 0;
      const why = fillRefusal(state, action.id, off);
      return why === null ? free(fillContract(state, action.id, off)) : refused(state, why);
    }
    if (action.kind === 'deliver') {
      const off = action.off ?? 0;
      const why = deliverRefusal(state, action.id, off);
      return why === null ? free(deliverContract(state, action.id, off)) : refused(state, why);
    }
    if (action.kind === 'deliverEmergency') return emergencyAct(state, action.id, action.off ?? 0);
    if (action.kind !== 'close') return refused(state, 'market');
  }
  if (action.kind === 'closeMarket') {
    return refused(state, 'closed');
  }
  if (action.kind === 'endShift') {
    return endFrontierShift(state);
  }
  if (action.kind === 'close') {
    return {
      state: { ...state, status: 'closed' },
      done: true,
      refusal: null,
      tap: null,
      report: null,
    };
  }
  // Delivering or dropping a contract held costs no tap, even with none
  // left (owner, after the 0.20.0 build: "Free, any time"), as at the market.
  if (action.kind === 'deliver') {
    const off = action.off ?? 0;
    const why = deliverRefusal(state, action.id, off);
    return why === null ? free(deliverContract(state, action.id, off)) : refused(state, why);
  }
  if (action.kind === 'deliverEmergency') return emergencyAct(state, action.id, action.off ?? 0);
  if (action.kind === 'dropContract') {
    const why = dropRefusal(state, action.id);
    return why === null ? free(dropContract(state, action.id)) : refused(state, why);
  }
  if (state.tapsLeft <= 0) {
    return refused(state, 'noTaps');
  }
  if (action.kind === 'buildSmelter') {
    const why = smelterRefusal(state, action.id);
    return why === null ? spent(buildSmelter(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'loadSmelter') {
    const why = loadRefusal(state, action.id, action.ore);
    return why === null ? spent(loadSmelter(state, action.id, action.ore)) : refused(state, why);
  }
  if (action.kind === 'upgradeSmelter') {
    const why = smelterUpgradeRefusal(state, action.id);
    return why === null ? spent(upgradeSmelter(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'make') {
    const why = makeRefusal(state, action.recipe);
    return why === null ? spent(makeRecipe(state, action.recipe)) : refused(state, why);
  }
  if (action.kind === 'removeBuilding') {
    const why = removeBuildingRefusal(state, action.x, action.y);
    return why === null ? spent(removeBuilding(state, action.x, action.y)) : refused(state, why);
  }
  if (action.kind === 'upgradeDeep') {
    const why = deepUpgradeRefusal(state, action.id);
    return why === null ? spent(upgradeDeep(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'sinkCamp') {
    // Its own taps: a tap a square, or the miners' cap if less (shaft.ts).
    const why = sinkRefusal(state, action.id);
    return why === null
      ? { state: sinkCamp(state, action.id), done: true, refusal: null, tap: null, report: null }
      : refused(state, why);
  }
  if (action.kind === 'buildBarracks') {
    const why = barracksRefusal(state, action.id);
    return why === null ? spent(buildBarracks(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'hireGuard') {
    const why = guardRefusal(state, action.id);
    return why === null ? spent(hireGuard(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'hireTroop') {
    const why = troopRefusal(state, action.id, action.troop);
    return why === null ? spent(hireTroop(state, action.id, action.troop)) : refused(state, why);
  }
  if (action.kind === 'buildTower') {
    const why = towerRefusal(state, action.id);
    return why === null ? spent(buildTower(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'hangLantern') {
    const why = lanternRefusal(state, action.id);
    return why === null ? spent(hangLantern(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'takeContract') {
    const why = takeRefusal(state, action.id);
    return why === null ? spent(takeContract(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'fillContract') {
    return refused(state, 'closed'); // only while the market is open
  }
  if (action.kind === 'buildPen' || action.kind === 'penIn' || action.kind === 'penOut') {
    const why = penRefusal(state, action.kind, action.id);
    return why === null ? spent(penAct(state, action.kind, action.id)) : refused(state, why);
  }
  if (action.kind === 'buildDefense') {
    const why = defenseRefusal(state, action.id);
    return why === null ? spent(buildDefense(state, action.id)) : refused(state, why);
  }
  if (action.kind === 'hire') {
    const why = hireRefusal(state, action.x, action.y, action.who);
    return why === null ? spent(hire(state, action.x, action.y, action.who)) : refused(state, why);
  }
  if (action.kind === 'digArea') {
    // Its own taps: the lesser of the crew's cost and the squares dug (dig.ts).
    const why = digAreaRefusal(state, action.x, action.y);
    return why === null
      ? {
          state: digArea(state, action.x, action.y),
          done: true,
          refusal: null,
          tap: null,
          report: null,
          pickedApple: digAreaPlan(state, action.x, action.y).pickedApple,
        }
      : refused(state, why);
  }
  if (action.kind === 'blast') {
    const why = blastRefusal(state, action.x, action.y);
    return why === null ? spent(blast(state, action.x, action.y)) : refused(state, why);
  }
  if (action.kind === 'fillSquare') {
    const why = fillSquareRefusal(state, action.x, action.y);
    return why === null ? spent(fillSquare(state, action.x, action.y)) : refused(state, why);
  }
  if (action.kind === 'build') {
    const why = buildRefusal(state, action.building, action.x, action.y);
    return why === null
      ? spent(build(state, action.building, action.x, action.y))
      : refused(state, why);
  }
  if (action.kind === 'plant') {
    const why = plantRefusal(state, action.x, action.y, action.item);
    return why === null
      ? spent(plant(state, action.x, action.y, action.item))
      : refused(state, why);
  }
  if (action.kind === 'sell' || action.kind === 'buy') {
    const why = tradeRefusal(state, action.kind, action.item, action.lots);
    return why === null
      ? spent(trade(state, action.kind, action.item, action.lots))
      : refused(state, why);
  }
  if (action.kind === 'tap') {
    const tap = frontierTap(state, action.x, action.y);
    if (
      tap.kind !== 'mined' &&
      tap.kind !== 'harvested' &&
      tap.kind !== 'pump' &&
      tap.kind !== 'fire' &&
      tap.kind !== 'uprooted'
    ) {
      return refused(state, tap.kind, tap);
    }
    return spent(tap.state, tap);
  }
  const next =
    action.kind === 'place' || action.kind === 'placeDeep'
      ? placeFrontierCamp(state, action.x, action.y, action.kind === 'placeDeep')
      : action.kind === 'upgrade'
        ? upgradeFrontierCamp(state, action.id)
        : action.kind === 'demolish'
          ? demolishFrontierCamp(state, action.id, action.homes)
          : state;
  return next === state ? refused(state, action.kind) : spent(next);
}

/** Deliver emergency `id` (emergencies.ts), for no tap; refused with its reason if it cannot be. */
function emergencyAct(state: FrontierState, id: string, off: number): FrontierOutcome {
  const why = emergencyRefusal(state, id, off);
  return why === null ? free(deliverEmergency(state, id, off)) : refused(state, why);
}
