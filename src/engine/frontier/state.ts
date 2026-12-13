// The new game's world (Lab 2 becomes the game, docs/plans/lab2-becomes-the-game.md,
// PR A1): what Lab 2 knows as a "camp world", now in the engine.
//
// "Frontier" names the new rule set while the old game is still here beside
// it (phases A and B of the plan): camps push the edge of the known world
// out into the fog. Phase C removes the old game.
//
// A1 holds the world as it is generated: the cube, the surface (plants,
// apples, animals), clay, the free first camp and what it lights. The
// actions (A2, A3) and shifts (A4) add to it.

import type { FrontierEmergency } from './emergencies';
import type { FrontierRapport } from './rapport';
import type { ItemStack } from '../../data';
import type { MarauderKind, TroopKind } from '../../data/frontier';
import type { GameState } from '../state';
import type { RngState } from '../rng';

/**
 * Changes whenever the shape of `FrontierState` changes, so an old save is
 * not loaded into a new shape. Separate from the old game's STATE_VERSION
 * while the two rule sets live side by side.
 */
export const FRONTIER_STATE_VERSION = 47; // 47: `rapport` and `emergencies` (a 46 save loads with none). 46: an encounter's `loot` and `defenseLost`. 45: an encounter's `hole` (cave trolls). 44: a camp's `dogsHealing` (guard dogs). 43: a troop's `moved`, `acted` and `from` for `actionsLeft`; 42: a troop's `actionsLeft` for `stepsLeft` and `struck`; 41: `playtest` (the combat playtest world). 2: `inventory` (A2); 3: `mined` (A3); 4: shifts (A4); 5: `stumps`; 6: a camp's `smelter`; 7: a camp's `lantern`; 8: `grassIn`, `planted`, `treesFelled` (farming); 9: a camp's pen; 10: `contract`, `contractsDone`; 11: a camp's `deep`; 12: `marketOpen`; 13: `contracts` (several held) for `contract`; 14: `hazards` (flooded squares, pumps); 15: `hazards.fires`; 16: `hazards.dragons`, `nextDragonId`; 17: a camp's `defense`; 18: a dragon's heading (`dx`, `dy`); 19: a dragon's `restMines`; 20: `sawHouses`; 21: `buildings` for `sawHouses`, and maple trees; 22: `mushrooms`, `mushroomIn`; 23: `crops`, `cropIn`; 24: a building's `workers` and `horses`, and work camps; 25: no `health`; 26: `boardUsed`; 27: a dragon's `restTaps` for `restMines`; 28: `feats`; 29: a camp's `smelterLevel`, `smeltIron`, `smeltCopper`, `smeltCoal` 30: a camp's `smeltTin`, `smeltSilver`, `smeltGold` (more ores). 31: a camp's `tower` (the watch tower). 32: `paths`. 33: an animal's `restTaps`. 34: `hazards.encounter`. 35: a camp's `barracks`, `guards` and `guardsHealing`; an encounter's `troops`, `nextTroopId`, `beaten` and `wonBack`; a marauder's `hits`. 36: a marauder's `kind`. 37: a camp's `archers`, `knights` and their healing lists. 38: an encounter's `bridged` and `breaking`; barricades and trenches. 39: an encounter's `dragon` and kind 'dragon'; a dragon has `hits`, and no heading or rest. 40: `trends`.

/** What grows on a square: nothing, grass, a tree, an apple tree or a maple tree. */
export const NO_FEATURE = 0;
export const GRASS = 1;
export const TREE = 2;
export const APPLE_TREE = 3;
/** A maple tree (owner, after the 0.17.0 build): grown from a maple sapling; tapped for sap. */
export const MAPLE_TREE = 4;
export type Feature =
  typeof NO_FEATURE | typeof GRASS | typeof TREE | typeof APPLE_TREE | typeof MAPLE_TREE;

/**
 * True if `feature` is a tree of any kind: felled for wood. (`feature is
 * ...` tells TypeScript that, when this is true, `feature` is one of the
 * three tree kinds.)
 */
export function isTree(
  feature: number | undefined,
): feature is typeof TREE | typeof APPLE_TREE | typeof MAPLE_TREE {
  return feature === TREE || feature === APPLE_TREE || feature === MAPLE_TREE;
}

/**
 * What a tree of kind `feature` holds and gives 1 a tap before it is felled:
 * apples on an apple tree, sap in a maple; `null` for any other kind.
 */
export function cropOf(feature: number | undefined): 'apple' | 'sap' | null {
  if (feature === APPLE_TREE) return 'apple';
  if (feature === MAPLE_TREE) return 'sap';
  return null;
}

/** The kinds of one-square building (buildings.ts). */
export type BuildingKind =
  | 'sawHouse'
  | 'sugarShack'
  // Presses apples into cider (owner, after the 0.29.0 build).
  | 'ciderHouse'
  // Points at the nearest find out of sight (prospect.ts; owner, at shift 79 of a run).
  | 'prospector'
  // Fieldworks against marauders (encounters PR 3; FRONTIER_BARRICADE, FRONTIER_TRENCH).
  | 'barricade'
  | 'trench'
  | 'lumberCamp'
  | 'farmCamp'
  | 'hermitCamp';

/**
 * A building (buildings.ts; a work camp, workers.ts): one square at (x, y).
 */
export interface FrontierBuilding {
  kind: BuildingKind;
  x: number;
  y: number;
  /** A work camp's workers hired (0 for the one-square buildings). */
  workers: number;
  /** A lumberjack camp's horses (0 elsewhere). */
  horses: number;
}

/** True for the work camps (workers.ts), whose workers work every night. */
export function isWorkCamp(kind: BuildingKind): kind is 'lumberCamp' | 'farmCamp' | 'hermitCamp' {
  return kind === 'lumberCamp' || kind === 'farmCamp' || kind === 'hermitCamp';
}

/**
 * The squares a `kind` on (x, y) stands on: that one square. (A work camp
 * was 2 x 2 until engine 0.58.0; owner, after the helmet-icon build:
 * "Let's have all of the outbuildings be one square." A run saved before
 * keeps its work camps, each on the top-left square of its old 2 x 2.)
 */
export function buildingFootprint(
  _kind: BuildingKind,
  x: number,
  y: number,
): { x: number; y: number }[] {
  return [{ x, y }];
}

/** A roaming animal, on square (x, y). */
export interface FrontierAnimal {
  /** A number that names the animal; new animals get the next one. */
  id: number;
  x: number;
  y: number;
  /** Taps left before it steps in the day (FRONTIER_SURFACE.animalRestTaps; animals.ts). */
  restTaps: number;
}

/** A camp: its 3 x 3 footprint is centred on (x, y). */
export interface FrontierCamp {
  /** A number that names the camp; new camps get the next one. */
  id: number;
  x: number;
  y: number;
  /** 1 to 4: how far it lights and what it lets the player mine (src/data/frontier.ts). */
  level: number;
  /** True once a smelter is built at this camp (docs/plans/smelting-and-crafting.md). */
  smelter: boolean;
  /** True once a copper lantern is hung at this camp: its ring is wider (FRONTIER_LANTERN). */
  lantern: boolean;
  /** True once a barracks is built here (FRONTIER_BARRACKS): it holds the camp's troops. */
  barracks: boolean;
  /** The guards hired at this camp's barracks, wounded ones too (FRONTIER_GUARD). */
  guards: number;
  /** One number for each wounded guard: the shifts it still rests before it can be deployed again. */
  guardsHealing: number[];
  /** The archers hired here, and the shifts each wounded one still rests (FRONTIER_ARCHER). */
  archers: number;
  archersHealing: number[];
  /** The knights hired here, and the shifts each wounded one still rests (FRONTIER_KNIGHT). */
  knights: number;
  knightsHealing: number[];
  /**
   * One number for each of the camp's guard dogs that is resting: the shifts
   * it still rests. How many dogs a camp has is not kept: it follows from
   * its defenses (FRONTIER_DOGS; troops.ts, `troopsOf`).
   */
  dogsHealing: number[];
  /** True once a watch tower is built here, over the lantern: the ring is wider still (FRONTIER_WATCH_TOWER). */
  tower: boolean;
  /** True for a deep camp at its second level: a wider ring, and its own ground can be dug (shaft.ts). */
  shaft: boolean;
  /** True once an animal pen is built at this camp (FRONTIER_PEN). */
  pen: boolean;
  /** Animals in the pen. */
  penned: number;
  /** True for a deep camp (FRONTIER_DEEP_CAMP): placed at any depth, its own ring; its one upgrade is `shaft`. */
  deep: boolean;
  /** 0 to 3: how many levels of defenses it has built (FRONTIER_DEFENSE; raids.ts). */
  defense: number;
  /**
   * Shifts until the pen's next animal is born, while it may breed (at least
   * 2 animals and room for one more); 0 while it may not, or waits for hay.
   */
  breedIn: number;
  /** The smelter's level, 1 to 3 (FRONTIER_SMELTER.levels); 0 with no smelter. */
  smelterLevel: number;
  /**
   * What is loaded in the smelter (smelting.ts): raw iron, copper, tin,
   * silver and gold ore (they share its room for ore), and coal.
   */
  smeltIron: number;
  smeltCopper: number;
  smeltTin: number;
  smeltSilver: number;
  smeltGold: number;
  smeltCoal: number;
}

export interface FrontierState {
  version: number;
  seed: number;
  /**
   * The cube: the game's own generation (no coal at the surface), with no
   * timber-root and with clay. Only its blocks are used; the old game's
   * turns, fuel and crew fields in it are ignored.
   */
  cube: GameState;
  /** What grows on each square, row by row (index x + width * y). */
  features: Feature[];
  /**
   * What each tree that bears holds (`cropOf`): apples on an apple tree, sap
   * in a maple tree; 0 elsewhere. (Named before maples came.)
   */
  apples: number[];
  animals: FrontierAnimal[];
  nextAnimalId: number;
  /** The surface's own random generator (the animals), seeded from the world's seed. */
  rng: RngState;
  camps: FrontierCamp[];
  nextCampId: number;
  /** Every square a camp has ever lit, row by row. It only ever gains squares. */
  seen: boolean[];
  /** Items held: item id -> count (a Python dict). Only items with a count above 0 are in it. */
  inventory: Map<string, number>;
  /** How many blocks have been mined in this world (Lab 2's "Dug"). */
  mined: number;
  /**
   * The shifts until something grows back on each square: the apples of an
   * apple tree picked bare, or the tree on a stump. -1 for every other square.
   */
  regrowIn: number[];
  /**
   * Where a tree was felled, the kind of tree that will grow back there
   * (TREE, APPLE_TREE or MAPLE_TREE) when its `regrowIn` runs out; NO_FEATURE elsewhere.
   */
  stumps: Feature[];
  /**
   * The shifts until cut grass grows back on each square (progression plan
   * section 6.1); -1 where none is waiting.
   */
  grassIn: number[];
  /** True where the stump is a planted sapling, not a felled tree (plan section 6.2). */
  planted: boolean[];
  /**
   * True on the squares of the paths the world began with, row by row. It
   * never changes: grass does not spread onto them (question 208).
   */
  paths: boolean[];
  /** How many trees have been felled in the run (a count only: saplings come from the market). */
  treesFelled: number;
  /**
   * The contracts held (contracts.ts), oldest first: each one's id and the
   * shift it was taken on. At most the best camp's level of them.
   */
  contracts: FrontierHeldContract[];
  /** How many contracts of each tier have been delivered: [tier 1, tier 2, tier 3]. */
  contractsDone: number[];
  /**
   * Rapport with each buyer (rapport.ts; contracts plan, step 2): it grows as
   * their contracts are delivered, and a new run starts at the tier each had
   * reached.
   */
  rapport: FrontierRapport;
  /** The emergency needs open now (emergencies.ts), oldest first. */
  emergencies: FrontierEmergency[];
  /**
   * The ids of the contracts taken or filled from this market day's board
   * (contracts.ts): each leaves the board until the next market day. Emptied
   * every night.
   */
  boardUsed: string[];
  /** The accomplishments earned in the run (feats.ts), by id, in the order earned. */
  feats: string[];
  /**
   * True while the market is open: from the night that starts a market day
   * until the player closes it (action closeMarket), before the day's taps.
   * Only then can the player trade or take a contract (market.ts).
   */
  marketOpen: boolean;
  /** The price trends running, oldest first (trends.ts). */
  trends: FrontierTrend[];
  /**
   * `'combat'` in a combat playtest world (playtest.ts): a prepared camp
   * with an army, and a fight every morning. `null` in the game proper.
   */
  playtest: FrontierPlaytest | null;
  /** What the hazards have done to the world (docs/plans/hazards.md). */
  hazards: FrontierHazards;
  /** The one-square buildings (saw houses, sugar shacks; buildings.ts), in the order built. */
  buildings: FrontierBuilding[];
  /** True where a mushroom stands, row by row (mushrooms.ts). */
  mushrooms: boolean[];
  /** Nights until a mushroom comes up on each square, row by row; -1 where none is coming (mushrooms.ts). */
  mushroomIn: number[];
  /**
   * The crop planted on each square, row by row: an index into FRONTIER_CROPS
   * plus 1, or 0 where none grows (crops.ts).
   */
  crops: number[];
  /** Shifts until the crop on each square is ripe: 0 once it is; -1 where none grows. */
  cropIn: number[];
  /** The shift being played: 1 is the first. */
  shift: number;
  /** Taps left in this shift (src/data/frontier.ts, FRONTIER_SHIFT.taps a shift). */
  tapsLeft: number;
  /**
   * 'active' while the run goes on; 'closed' when the mine was closed; 'finished' when the last
   * shift of the run (FRONTIER_RUN.shifts) ended.
   */
  status: FrontierStatus;
}

/** A contract held: which one (FRONTIER_CONTRACTS), and the shift it was taken on. */
/** The playtest worlds there are (playtest.ts). */
export type FrontierPlaytest = 'combat';

/** A price trend (trends.ts): demand for `item` is up or down through shift `until`. */
export interface FrontierTrend {
  item: string;
  /** True: demand is up. False: it is down. */
  up: boolean;
  /** The last shift it is in effect. */
  until: number;
}

export interface FrontierHeldContract {
  id: string;
  takenOn: number;
}

/**
 * How a run stands: going on, ended by closing the mine, or played to its
 * last shift. ('lost' went with the crew's health, owner after the 0.21.0
 * build: "We don't need crew life anymore".)
 */
export type FrontierStatus = 'active' | 'closed' | 'finished';

/**
 * The hazards' marks on the world (docs/plans/hazards.md). Rain (section 1)
 * changes only the cube, so it has none here.
 */
/** A marauder on the map in a raid (encounters.ts). */
export interface FrontierMarauder {
  id: number;
  x: number;
  y: number;
  /** False while it makes for the camp; true once it has looted and makes for the map's edge. */
  leaving: boolean;
  /** What it carries off: lost for good when it steps off the map. */
  loot: ItemStack[];
  /** Which kind it is (FRONTIER_MARAUDER_KINDS): how far it steps, how hard it strikes, how much it takes. */
  kind: MarauderKind;
  /** Strikes it can still take (its kind's `hits` at the start): at 0 it is beaten. */
  hits: number;
}

/** A troop on the map in an encounter (troops.ts): a guard, archer or knight of camp `campId`'s barracks. */
export interface FrontierTroop {
  id: number;
  kind: TroopKind;
  campId: number;
  x: number;
  y: number;
  /** Hits it can still take (its kind's `hits` at the start): at 0 it is wounded. */
  hits: number;
  /** True once it has moved this round: it moves once, before it acts. */
  moved: boolean;
  /** True once it has struck this round: its turn is over. */
  acted: boolean;
  /** Where it stood before this round's move, while that move can still be taken back; else `null`. */
  from: { x: number; y: number } | null;
}

/**
 * An encounter being played (docs/plans/encounters.md): marauders on the map,
 * making for camp `campId`. While one runs the shift is paused.
 */
export interface FrontierEncounter {
  /** 'raid': marauders (encounters.ts). 'dragon': a dragon's morning (dragons.ts); the raid's own fields are then empty. */
  kind: 'raid' | 'dragon';
  /** The dragon's side, in a dragon encounter; `null` in a raid. */
  dragon: DragonFight | null;
  /** The round being played, from 1. */
  round: number;
  campId: number;
  /** How many marauders came. */
  strength: number;
  /** How many the camp's defenses have turned away so far. */
  turnedAway: number;
  /** How many got into the camp and looted it. */
  looters: number;
  marauders: FrontierMarauder[];
  /** What has been carried off the map so far. */
  stolen: ItemStack[];
  upgradesLost: number;
  animalsTaken: number;
  /** The player's troops on the map (troops.ts). */
  troops: FrontierTroop[];
  nextTroopId: number;
  /** How many marauders the troops have beaten, and how many troops were wounded. */
  beaten: number;
  wounded: number;
  /** Loot the troops won back from beaten marauders: it is in the store again. */
  wonBack: ItemStack[];
  /** Squares (x + width * y) the marauders have bridged or hacked through this raid: open to them while it lasts. */
  bridged: number[];
  /** Barricades they have struck and not yet broken: the hits each can still take. */
  breaking: { x: number; y: number; hits: number }[];
  /** A cave troll's raid (trolls.ts): the square it smashed its way out of, and goes back to. `null` for marauders and dragons. */
  hole: { x: number; y: number } | null;
  /** What beaten foes have dropped into the store so far (FRONTIER_MARAUDER_KINDS, `loot`). */
  loot: ItemStack[];
  /** Levels of defenses the camp has lost to marauders it turned away (FRONTIER_RAID.defenseLostPerTurnedAway). */
  defenseLost: number;
}

export interface FrontierHazards {
  /** True where a square is flooded (water.ts; section 2), row by row. */
  flooded: boolean[];
  /** Pumps set on flooded squares, in the order they were set (water.ts). */
  pumps: FrontierPump[];
  /** True where a square is burning (fire.ts; section 3), row by row. */
  fires: boolean[];
  /** The dragons on the map (dragons.ts; section 4). */
  dragons: FrontierDragon[];
  /** The id the next dragon will get. */
  nextDragonId: number;
  /** The encounter being played, or `null` (encounters.ts). */
  encounter: FrontierEncounter | null;
}

/** A dragon, on square (x, y). */
export interface FrontierDragon {
  /** A number that names the dragon; new dragons get the next one. */
  id: number;
  x: number;
  y: number;
  /** Hits it can still take (FRONTIER_DRAGON.hits when it comes): kept from one morning's encounter to the next. */
  hits: number;
}

/** What a dragon is after in a pass of its encounter: a square, and the camp if it is one's middle (0: not a camp). */
export interface DragonTarget {
  x: number;
  y: number;
  campId: number;
  /** True if it is after the animals in that camp's pen, not the camp itself. */
  pen: boolean;
}

/** One attack by a dragon: what it did, and where. */
export interface DragonAttack {
  dragonId: number;
  /** 'burn': set a tree or grass on fire; 'eat': ate an animal; 'pen': ate an animal from a camp's pen; 'camp': set a camp on fire and took an upgrade. */
  kind: 'burn' | 'eat' | 'pen' | 'camp';
  x: number;
  y: number;
  /** For 'camp': the camp, and the upgrades it lost (0 for a camp with none left). */
  campId?: number;
  upgradesLost?: number;
}

/**
 * The dragon's side of a dragon encounter (dragons.ts). Each pass: a round
 * 'circling' at the edge with `target` marked, then a round 'landed' on it,
 * at the end of which it burns or eats.
 */
export interface DragonFight {
  dragonId: number;
  phase: 'circling' | 'landed';
  /** Where it will land; `null`: nothing at all to attack, so it only circles (`searchLeft` rounds) and then flies off. */
  target: DragonTarget | null;
  /** True if it has lost interest (no animal it wants): this attack is its last mischief, and then it flies off. */
  bored: boolean;
  /** Rounds of circling left before it flies off, while `target` is `null`; else 0. */
  searchLeft: number;
  /** Attacks still to come, this one counted. */
  passesLeft: number;
  /** What it has done so far this morning. */
  attacks: DragonAttack[];
}

/** A pump set on a flooded square. */
export interface FrontierPump {
  x: number;
  y: number;
}

/** No hazard marks, for a world of `squares` squares. */
export function noHazards(squares: number): FrontierHazards {
  return {
    flooded: new Array<boolean>(squares).fill(false),
    pumps: [],
    fires: new Array<boolean>(squares).fill(false),
    dragons: [],
    nextDragonId: 1,
    encounter: null,
  };
}
