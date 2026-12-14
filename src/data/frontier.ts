import type { BlockId } from './blocks';
import type { BuyerId } from './buyers';
import type { ItemStack } from './types';
import type { ItemId } from './items';

// The new game (Lab 2 becomes the game, docs/plans/lab2-becomes-the-game.md):
// camps, their fog of war and their upgrades, and the surface: grass, trees,
// apple trees, roaming animals and clay. These numbers began in UI lab 2
// (issues #118 and #121, src/data/labCamps.ts); the engine's new world
// (src/engine/frontier) and Lab 2 both read them from here, so there is one
// source. The old game never reads this file. Every number is a [Default]
// for the owner to tune.

/** One camp level. */
export interface FrontierCampLevel {
  /** How far the camp sees and lets you mine, in squares: a circle around the camp. */
  radius: number;
  /** The block kinds this level adds to what the level below can mine. */
  addsBlocks: BlockId[];
  /** What it costs to upgrade a camp to this level. Level 1 has none: see FRONTIER_NEW_CAMP_COST. */
  upgradeCost: ItemStack[];
}

/**
 * The camp levels, level 1 first: `FRONTIER_CAMP_LEVELS[0]` is level 1.
 *
 * A square can be mined if a camp whose radius covers it has a level that
 * can mine its top block; with several camps over a square, the best level
 * counts. A block kind in no level's list is mined with a tool instead
 * (FRONTIER_TOOLS), or not at all.
 *
 * What each level mines and the level-2 cost are the progression plan's
 * (docs/plans/progression-phases.md, section 2.2; owner, 2026-11-23): a
 * base camp mines only dirt, rubble and clay; level 2 adds stone and coal;
 * level 3 adds hard rock. Ore, crystal and relics need a tool. The level-2
 * upgrade costs nothing a base camp cannot dig (no stone).
 *
 * The radii are 9, 12 and 15 (they were 5, 8 and 12). The owner found camps
 * had to touch to spread the light ("It's too close") and asked for a bigger
 * light radius (question 138). A new camp's 3 x 3 must stand on lit ground,
 * so it can go about one radius (8 squares) from the last; at radius 9 that
 * lights about 130 new squares, three times as many as at 5. The world is
 * only 32 x 32, so the radii cannot simply double: the first camp lights 29%
 * of it at radius 9, a level-2 camp 48% and a level-3 camp 73% (decision
 * note 0046). Level 4 (radius 18) lights most of it from one camp.
 */
export const FRONTIER_CAMP_LEVELS: FrontierCampLevel[] = [
  {
    radius: 9,
    // No timber-root: Lab 2's cube has none (LAB_SURFACE.timberRootBecomes).
    addsBlocks: ['dirt', 'rubble', 'clay'],
    upgradeCost: [],
  },
  {
    radius: 12,
    addsBlocks: ['stone', 'coalSeam'],
    // Wood too (owner: "Let's make timber needed for each camp upgrade";
    // "Wood is timber"): a little more than the 15 a new camp costs. No
    // stone: a base camp cannot mine it (progression plan section 2.2).
    upgradeCost: [
      { item: 'wood', count: 20 },
      { item: 'clay', count: 10 },
      { item: 'grass', count: 10 },
      { item: 'animal', count: 2 },
    ],
  },
  {
    radius: 15,
    addsBlocks: ['hardRock'],
    upgradeCost: [
      { item: 'wood', count: 40 },
      { item: 'clay', count: 20 },
      { item: 'stone', count: 40 },
      { item: 'animal', count: 3 },
      { item: 'apple', count: 10 },
      // Hay (progression plan section 6.3): farming pays for the level that
      // opens the tools.
      { item: 'hay', count: 10 },
    ],
  },
  {
    // Level 4 (owner, question 163; docs/plans/smelting-and-crafting.md):
    // a wider ring and nothing new to mine: what level 3 does not mine is
    // mined with tools. Its cost has ingots, so it needs a smelter
    // somewhere first.
    radius: 18,
    addsBlocks: [],
    upgradeCost: [
      { item: 'wood', count: 40 },
      { item: 'ironIngot', count: 8 },
      { item: 'copperIngot', count: 6 },
      { item: 'stone', count: 20 },
    ],
  },
];

/**
 * What a new camp costs, the same for every camp. The first camp is free.
 * 15 wood and 15 grass (was 5 and 5): the owner found camps too cheap once
 * the rings grew to radius 9 ("Flat, about 3x higher", question 139). The
 * first camp's ring always holds that much to gather (a test checks 200
 * seeds), and the first camp is put where its ring does (startSquare).
 */
export const FRONTIER_NEW_CAMP_COST: ItemStack[] = [
  { item: 'wood', count: 15 },
  { item: 'grass', count: 15 },
];

/**
 * Where a camp may stand (progression plan section 2.1; owner: "Camps can
 * only be placed in the top three levels"): its level 3 x 3 must be at a
 * depth of at most `maxDepth` (0 is the surface).
 */
export const FRONTIER_CAMP_PLACE = {
  maxDepth: 2,
};

/**
 * The deep camp (progression plan section 2.4; owner: "New camp type can be
 * placed down in deeper areas so now the entire depth is unlocked"; its kit
 * only the market sells). It is placed on level, lit ground at a depth of
 * `minDepth` or more, deeper than any other camp may stand (owner, after
 * decision note 0062: "min depth required on the deep camp"; question
 * 178), for `cost` and 1 tap. Its ring is `radius`; it mines what a camp of
 * `level` mines, and counts as that level for the market; it is never
 * upgraded (question 168). It can be demolished, and have a smelter, a pen
 * and a lantern, as any camp.
 */
export const FRONTIER_DEEP_CAMP = {
  cost: [
    { item: 'campKit', count: 1 },
    { item: 'wood', count: 20 },
    { item: 'stone', count: 20 },
  ] as ItemStack[],
  radius: 12,
  level: 3,
  minDepth: 3,
  /**
   * Its second level (owner, after the 0.31.0 build: "Let's have a second
   * level deep camp that you can mine in"; asked: dig the camp's own ground;
   * a bigger ring only; late-game materials; shaft.ts): for `cost` and 1 tap
   * from its panel, its ring is `radius`, and its own 3 x 3 can be dug down
   * a level at a time, the camp going down with it. It still mines as
   * `level`. The cost and the radius are [Default].
   */
  level2: {
    radius: 16,
    cost: [
      { item: 'lumber', count: 40 },
      { item: 'stone', count: 100 },
      { item: 'ironIngot', count: 20 },
      { item: 'bronzeIngot', count: 10 },
    ] as ItemStack[],
  },
};

/**
 * The free first camp's 3 x 3 patch is centred no further than this many
 * squares from the middle of the map (the most open ground among those
 * patches wins).
 */
export const FRONTIER_START_REACH = 4;

/**
 * The least wood standing within reach of the free first camp (its level-1
 * ring, off its own 3 x 3) on a new map, counted at
 * `FRONTIER_SURFACE.woodPerTree` a tree (owner, on build 341: "Let's make
 * sure there is at least 25 wood available within the range of the first
 * camp"). Where a map has less, trees are added to the ring until it does
 * (generation.ts, `plantStartWood`); the camp itself does not move.
 */
export const FRONTIER_START_WOOD = 25;

/**
 * The surface ("zero level", issue #121). Every number here is a starting
 * value for the owner to try.
 */
export const FRONTIER_SURFACE = {
  /**
   * Forests (owner, on build 293: "make trees more clumped together like
   * forests"; every number a [Default]). Each of `forests` starts on a random
   * square and grows, a square at a time from a random square of its edge,
   * to between `forestMinSquares` and `forestMaxSquares` squares; each of
   * its squares then holds a tree with chance `forestTreeChance`. (Until
   * engine 0.34.0: 22 clumps of radius 2, a tree on each square with chance
   * 0.55.)
   */
  forests: 7,
  forestMinSquares: 20,
  forestMaxSquares: 38,
  forestTreeChance: 0.92,
  /** A few trees stand alone, outside the forests. */
  loneTrees: 6,
  /**
   * Paths of bare dirt (owner: "Plain dirt should be like paths across the
   * landscape"). Each of `paths` crosses the map from one edge to the
   * opposite one, by turns left-to-right and top-to-bottom; at each step it
   * goes a square sideways with chance `pathTurnChance`, else a square on.
   * Nothing grows on a path at the start: it cuts through forests too.
   */
  paths: 3,
  pathTurnChance: 0.25,
  /**
   * Forests and paths make their ground soil: a square of one of these
   * blocks on top becomes dirt under a forest or a path, so a forest is
   * whole and a path is unbroken. Ore and other rock stay as they are.
   */
  soilFrom: ['stone'] as BlockId[],
  /**
   * Grass never spreads onto a square of a path (owner, on build 294,
   * question 208: "Stay bare for good"), so the paths the world begins with
   * stay bare dirt all run. A sapling or a crop may still be planted on one.
   */
  grassOnPaths: false,
  /** Apple trees, scattered one by one: every world has this many (owner, after the 0.23.0 build: "a floor of 10"). */
  appleTrees: 10,
  /**
   * Each square of dirt left over is grass with this chance; the rest is
   * bare. Nearly all of it, so that bare dirt is the paths (until engine
   * 0.34.0: 0.65, bare dirt speckled everywhere).
   */
  grassChance: 0.98,
  /**
   * The chance a night that an open square of dirt (never dug, nothing on it)
   * comes up in grass (owner, after the 0.20.0 build: "Grass should grow on
   * any open dirt space"). A [Default].
   */
  grassSpreadChance: 0.1,
  /** What a tap gives: 1 grass from a tuft, 2 wood from a felled tree (apple trees too, once empty). */
  grassPerTuft: 1,
  woodPerTree: 2,
  /** An apple tree holds this many apples, 1 a tap. It regrows them FRONTIER_SHIFT.appleRegrowShifts shifts after it is picked bare. */
  applesPerTree: 3,
  /**
   * A maple tree (grown only from a maple sapling) holds this much sap, 1 a
   * tap, and fills again FRONTIER_SHIFT.appleRegrowShifts shifts after it is
   * tapped dry, as an apple tree does (owner, after the 0.17.0 build).
   */
  sapPerTree: 3,
  /** Roaming animals at the start, and the most there can be. */
  animals: 8,
  /**
   * In the day an animal rests for this many taps of any kind (a whole number
   * from the first to the second, drawn from the run's generator), then steps
   * to an open face neighbour and rests again (owner, on build 302: "the
   * wandering animals should move squares every 1-4 taps"; animals.ts).
   */
  animalRestTaps: [1, 4] as [number, number],
  /** Clay: blobs of it replace dirt and stone in these layers (1 is just under the surface). */
  clayFirstLayer: 1,
  clayLastLayer: 3,
  clayBlobs: 70,
  clayBlobRadius: 2,
  /** What a clay block gives when mined. */
  clayPerBlock: 1,
  /**
   * Grass, trees and apple trees grow only on these top blocks: never on
   * stone, coal or other rock (owner, after the PR #126 playtest: "Grass
   * and doesn't grow on coal or stone").
   */
  plantsGrowOn: ['dirt'] as BlockId[],
  // No coal at the surface (owner: "No coal at surface") is now the game's
  // own rule (`GENERATION.surfaceCoal`, question 140, decision note 0052).
  /**
   * No timber-root in Lab 2 (owner: "Let's get rid of the roots square";
   * "Wood is timber": wood comes from trees). Every timber-root cell of the
   * game's cube, in any layer, is this block instead. Dirt, because roots
   * grow in soil, dirt is as quick to mine (cost 1), so digging is no
   * harder, and plants can grow where roots showed at the surface. The
   * game's own cube is not changed.
   */
  timberRootBecomes: 'dirt' as BlockId,
};

/**
 * Shifts (plan section 2; owner, questions 145 to 150). A shift is the
 * player's turn of taps, then End shift, when the world moves on. Every
 * number is a [Default] for the owner to tune.
 */
export const FRONTIER_SHIFT = {
  /** Taps a shift (owner: "Fixed number of taps"). Every tap that does something costs 1. */
  taps: 100,
  /**
   * Taps the next shift loses for each item of upkeep that cannot be paid
   * (owner, after the 0.21.0 build: "We don't need crew life anymore";
   * asked, "Fewer taps next shift"). Until then each cost 1 of 10 health.
   */
  tapsLostPerUnpaid: 10,
  /** Upkeep: this much wood at the end of every shift (owner: "Food and wood")... */
  woodEveryShift: 1,
  /** ...1 food at the end of every this many shifts (FRONTIER_FOODS says what pays it)... */
  foodEveryShifts: 2,
  /** ...and 1 more wood, every this many shifts, for each camp after the first. */
  campWoodEveryShifts: 4,
  /** Each animal takes this many steps at the end of a shift (question 149). */
  animalStepsPerShift: 3,
  /** A new animal walks in at the edge every this many shifts, while there are fewer than FRONTIER_SURFACE.animals. */
  animalEveryShifts: 3,
  /** An apple tree picked bare has its apples back this many shifts later (question 150). */
  appleRegrowShifts: 5,
  /**
   * A felled tree grows back, as the same kind of tree, this many shifts
   * later (owner, question 157: "Trees regrow slowly").
   */
  treeRegrowShifts: 15,
  /**
   * Cut grass grows back this many shifts later, if grass grows on a face
   * neighbour then (progression plan section 6.1). A patch cut bare to its
   * last tuft stays bare (question 174).
   */
  grassRegrowShifts: 4,
};

/**
 * Saplings (progression plan section 6.2). Saplings and apple saplings come
 * only from the market (owner, after the progression playtest build:
 * "Saplings are only available from the market. Apple saplings are also
 * available."). A sapling planted on lit dirt at the surface, or on a stump,
 * grows into a tree `saplingGrowShifts` shifts later; an apple sapling into
 * an apple tree full of apples `appleSaplingGrowShifts` later.
 */
export const FRONTIER_SAPLINGS = {
  // Owner, after the 0.20.0 build: "Saplings take way too long"; asked, chose
  // 5 and 8 (they were 15 and 20).
  saplingGrowShifts: 5,
  appleSaplingGrowShifts: 8,
  mapleSaplingGrowShifts: 8,
};

/**
 * What pays 1 food of upkeep, in the order it is eaten: the first one held
 * in the amount given pays. Grass first, at a worse rate than apples (owner,
 * question 158: "Feed animals / food"): it is the commonest and has few
 * other uses, so eating it first keeps it from piling up. Then an apple,
 * then an animal (owner, question 155: "Yes, that's fine"). Tuned with
 * `npm run sim` (decision note 0057).
 */
export const FRONTIER_FOODS: ItemStack[] = [
  { item: 'grass', count: 3 },
  // Hay (progression plan section 6.3; question 175): after grass, before apples.
  { item: 'hay', count: 1 },
  { item: 'apple', count: 1 },
  // Grains and vegetables (owner, after the 0.19.0 build): after apples, before an animal.
  { item: 'wheat', count: 2 },
  { item: 'corn', count: 1 },
  { item: 'carrot', count: 1 },
  { item: 'potato', count: 1 },
  // Rations, bought at the market (owner, on build 320: "apples, crops, bought
  // rations, sheep"): after what the land gives, before an animal.
  { item: 'ration', count: 1 },
  { item: 'animal', count: 1 },
];

/** A grain or vegetable grown from seed (FRONTIER_CROPS). */
/**
 * Miners (owner, after the 0.20.0 build: "Let's add miners to the market.
 * You can hire a miner to add to the crew. You just pay them a annual salary
 * when you hire them. They just need food upkeep."). A miner is hired at the
 * market (its lot is the salary, paid once) and held as the item `miner`, up
 * to `most`. Each eats `foodEach` food every FRONTIER_SHIFT.foodEveryShifts
 * shifts, on top of the crew's own. The miners held set the crew's level:
 * `levels[n - 1]` with n miners gives the taps a shift (a miner hired on a
 * market day adds the difference to that day at once) and a long press that
 * digs every diggable square of the 3 x 3 round it for the lesser of
 * `areaCost` and the squares dug (dig.ts).
 */
export const FRONTIER_MINERS = {
  item: 'miner' as ItemId,
  // 6 (owner, on build 294: "Let's add two more levels of available miner hires"; it was 4).
  most: 6,
  foodEach: 1,
  levels: [
    // The first miner caps the dig too ([Default] 5; owner, after the 0.30.0
    // build: a miner "did not ... make long tap mining less expensive").
    // Until engine 0.31.0 it had no cap. The owner's own: 4, 3, 2.
    { taps: 125, areaCost: 5 },
    { taps: 135, areaCost: 4 },
    { taps: 150, areaCost: 3 },
    { taps: 165, areaCost: 2 },
    // The fifth and sixth (owner, on build 294; the numbers are [Default]): the
    // fifth adds taps only, the sixth digs a whole 3 x 3 for 1 tap.
    { taps: 180, areaCost: 2 },
    { taps: 200, areaCost: 1 },
  ] as { taps: number; areaCost: number | null }[],
};

export interface FrontierCropDef {
  /** The seed planted. */
  seed: ItemId;
  /** What a ripe one gives when harvested, and how many. */
  crop: ItemId;
  yield: number;
  /** Shifts from planting until it is ripe. */
  growShifts: number;
}

/**
 * The chance that harvesting a ripe crop also gives 1 of its seed (owner,
 * after the 0.20.0 build: "When you harvest plants get one seed as well 50%
 * of the time").
 */
export const FRONTIER_SEED_BACK = 0.5;

/**
 * Grains and vegetables (owner, after the 0.19.0 build: "Let's add seeds to
 * the market for a few grains and vegetables. You can plant these in soil and
 * they grow and you can harvest."). A seed is planted as a sapling is
 * (farming.ts), on lit surface dirt never dug with nothing on it, for 1 tap.
 * It is ripe `growShifts` End shifts later; a tap then harvests `yield` of
 * `crop` and leaves bare dirt. While it grows its square is not mined (a tap
 * says so and costs nothing). Seeds come from the market; the crops are food
 * (FRONTIER_FOODS) and sell. Every number is a [Default].
 */
export const FRONTIER_CROPS: FrontierCropDef[] = [
  { seed: 'wheatSeed', crop: 'wheat', yield: 4, growShifts: 6 },
  { seed: 'cornSeed', crop: 'corn', yield: 3, growShifts: 8 },
  { seed: 'carrotSeed', crop: 'carrot', yield: 3, growShifts: 5 },
  { seed: 'potatoSeed', crop: 'potato', yield: 4, growShifts: 7 },
];

// ----- Smelting and crafting (docs/plans/smelting-and-crafting.md) -----

/**
 * The smelter (owner, question 161): built at a camp of level `minLevel` or
 * more, from its panel, for `cost` and 1 tap. One per camp; it is lost if
 * the camp is demolished. Smelting needs a smelter somewhere.
 */
export const FRONTIER_SMELTER = {
  minLevel: 2,
  cost: [
    { item: 'stone', count: 20 },
    { item: 'clay', count: 10 },
  ] as ItemStack[],
  /**
   * What a smelter holds and makes at each level, level 1 first (owner, after
   * the 0.27.0 build: "you can load up to 20 ore and 10 coal into a smelter
   * and each smelter produces 10 ingots per turn. Smelters can be upgraded
   * with level 2 and 3 kits you purchase at the market"; asked, the kits
   * make it bigger and faster): up to `ore` raw ore (iron and copper share
   * the room) and `coal` coal are loaded from the store, for 1 tap a load;
   * each night up to `perNight` ingots are made.
   */
  levels: [
    { ore: 20, coal: 10, perNight: 10 },
    { ore: 40, coal: 20, perNight: 20 },
    { ore: 60, coal: 30, perNight: 30 },
  ],
  /**
   * The ratio (owner, question 162; kept: "Same as today"): `orePerBatch`
   * raw ore and `coalPerBatch` coal make `ingotsPerBatch` ingots. An odd
   * last ingot still burns a whole coal.
   */
  orePerBatch: 2,
  coalPerBatch: 1,
  ingotsPerBatch: 2,
  /** What each raw ore smelts into, in the order a night smelts them. */
  smelts: [
    { ore: 'rawIronOre', ingot: 'ironIngot' },
    // Bronze (owner, after the 0.28.0 build: "Tin plus copper smelts into
    // bronze ingots"): a batch is half tin ore, half copper ore, both loaded
    // in the same smelter. It comes before copper, so copper loaded beside
    // tin goes to bronze first. Tin alone smelts into nothing.
    { ore: 'rawTinOre', with: 'rawCopperOre', ingot: 'bronzeIngot' },
    { ore: 'rawCopperOre', ingot: 'copperIngot' },
    { ore: 'rawSilverOre', ingot: 'silverIngot' },
    { ore: 'rawGoldOre', ingot: 'goldIngot' },
  ] as { ore: ItemId; with?: ItemId; ingot: ItemId }[],
  /** Every raw ore a smelter can be loaded with, in the order its panel lists them. */
  ores: ['rawIronOre', 'rawCopperOre', 'rawTinOre', 'rawSilverOre', 'rawGoldOre'] as ItemId[],
  /** The kit that takes a smelter to level 2, then to level 3: bought at the market, used from the camp's panel for 1 tap. */
  kits: ['smelterKit2', 'smelterKit3'] as ItemId[],
};

/** Something made from the recipe book: what it takes and what it gives. */
export interface FrontierRecipe {
  /** A short name for code, step strings and tests: 'smelt-iron'. */
  id: string;
  /** What the book calls it. */
  name: string;
  inputs: ItemStack[];
  output: ItemStack;
  /** True if it is made only while a smelter stands somewhere. */
  needsSmelter: boolean;
  /** True if it is made only while a sugar shack stands somewhere (FRONTIER_SUGAR_SHACK). */
  needsSugarShack?: boolean;
  /** True if it is made only while a cider house stands somewhere (FRONTIER_CIDER_HOUSE). */
  needsCiderHouse?: boolean;
  /** True if it is made only while a saw house stands somewhere (FRONTIER_SAW_HOUSE). */
  needsSawHouse?: boolean;
}

/**
 * What can be made from the recipe book, each for 1 tap. (Ingots are not
 * made here any more: a smelter is loaded and smelts overnight,
 * FRONTIER_SMELTER; owner, after the 0.27.0 build.)
 */
export const FRONTIER_RECIPES: FrontierRecipe[] = [
  // What ingots are for (owner, question 163), PR 3: a tool and a lantern.
  {
    id: 'iron-pickaxe',
    name: 'Iron pickaxe',
    inputs: [
      { item: 'ironIngot', count: 3 },
      { item: 'wood', count: 2 },
    ],
    output: { item: 'ironPickaxe', count: 1 },
    needsSmelter: true,
  },
  {
    id: 'copper-lantern',
    name: 'Copper lantern',
    inputs: [
      { item: 'copperIngot', count: 2 },
      { item: 'coal', count: 1 },
    ],
    output: { item: 'copperLantern', count: 1 },
    needsSmelter: true,
  },
  {
    id: 'iron-drill',
    name: 'Iron drill',
    inputs: [
      { item: 'ironIngot', count: 4 },
      { item: 'copperIngot', count: 2 },
      { item: 'wood', count: 2 },
    ],
    output: { item: 'drill', count: 1 },
    needsSmelter: true,
  },
  // The auger: pits may be 2 levels steep (owner, after the 0.58.0 build;
  // FRONTIER_AUGER). [Default] inputs.
  {
    id: 'auger',
    name: 'Auger',
    inputs: [
      { item: 'ironIngot', count: 6 },
      { item: 'copperIngot', count: 2 },
      { item: 'wood', count: 4 },
    ],
    output: { item: 'auger', count: 1 },
    needsSmelter: true,
  },
  // The axe fells a tree for more wood (owner, after the 0.17.0 build).
  {
    id: 'axe',
    name: 'Axe',
    inputs: [
      { item: 'ironIngot', count: 2 },
      { item: 'wood', count: 2 },
    ],
    output: { item: 'axe', count: 1 },
    needsSmelter: true,
  },
  // A sword drives a dragon off (hazards plan, section 4; question 187).
  {
    id: 'sword',
    name: 'Sword',
    inputs: [
      { item: 'ironIngot', count: 3 },
      { item: 'wood', count: 2 },
    ],
    output: { item: 'sword', count: 1 },
    needsSmelter: true,
  },
  // A blasting charge (owner, at shift 79 of a run: "it's just a slog of
  // mining stone"; asked, blasting charges): from what the late game has
  // piles of. FRONTIER_BLAST says what it does.
  {
    id: 'blasting-charge',
    name: 'Blasting charge',
    inputs: [
      { item: 'coal', count: 5 },
      { item: 'ironIngot', count: 2 },
    ],
    output: { item: 'blastingCharge', count: 1 },
    needsSmelter: true,
  },
  // Hay from grass (progression plan section 6.3): no smelter.
  {
    id: 'hay',
    name: 'Hay',
    inputs: [{ item: 'grass', count: 3 }],
    output: { item: 'hay', count: 1 },
    needsSmelter: false,
  },
  // Syrup from maple sap, boiled at a sugar shack (owner, after the 0.17.0 build).
  {
    id: 'syrup',
    name: 'Syrup',
    inputs: [{ item: 'sap', count: 3 }],
    output: { item: 'syrup', count: 1 },
    needsSmelter: false,
    needsSugarShack: true,
  },
  // Cider from apples, pressed at a cider house (owner, after the 0.29.0
  // build; asked, as the sugar shack: 3 apples a cider, 1 tap).
  {
    id: 'cider',
    name: 'Cider',
    inputs: [{ item: 'apple', count: 3 }],
    output: { item: 'cider', count: 1 },
    needsSmelter: false,
    needsCiderHouse: true,
  },
  // Lumber, sawn from wood at a saw house (owner, after the 0.22.0 build:
  // "Let's make lumber productable if you have a saw house"; asked, 2 wood a lumber).
  {
    id: 'lumber',
    name: 'Lumber',
    inputs: [{ item: 'wood', count: 2 }],
    output: { item: 'lumber', count: 1 },
    needsSmelter: false,
    needsSawHouse: true,
  },
];

/**
 * Animal pens (progression plan section 6.3). A pen is built at a camp of
 * level `minLevel` or more, from its panel, for `cost` and 1 tap (level 2,
 * as the smelter: farming is Phase 2's, and a base camp's panel has no room
 * for it); one per camp, lost with the camp (its
 * animals go to the store). It holds up to `capacity` animals, put in from
 * the store and taken out, 1 tap each; upkeep never eats a penned animal.
 * A pen with at least 2 animals and room for one more gains an animal every
 * `breedEveryShifts` shifts, at End shift, eating `hayPerBirth` hay from the
 * store; with too little hay it waits.
 */
export const FRONTIER_PEN = {
  minLevel: 2,
  cost: [{ item: 'wood', count: 10 }] as ItemStack[],
  capacity: 4,
  breedEveryShifts: 4,
  hayPerBirth: 2,
};

/**
 * The iron pickaxe (owner, question 163): while the store holds `item`,
 * every mining tap yields `yieldTimes` as much. Taking from the surface is
 * unchanged. It does not wear out, and a second one adds nothing.
 */
export const FRONTIER_PICKAXE = {
  item: 'ironPickaxe' as ItemId,
  yieldTimes: 2,
  /** Never doubled: there is one of each heirloom and keystone (owner, after the 0.28.0 build). */
  // Nor are a hoard's coins (owner, on build 297).
  single: ['relic', 'keystone', 'coin'] as ItemId[],
};

/**
 * The axe (owner, after the 0.17.0 build: "Let's add an axe that gets you 3
 * wood from trees instead of 2"): while the store holds `item`, felling a
 * tree or an emptied apple tree gives `woodPerTree` wood, not
 * FRONTIER_SURFACE.woodPerTree. It does not wear out, and a second one adds
 * nothing. Made at a smelter (FRONTIER_RECIPES) or bought at the market.
 */
export const FRONTIER_AXE = {
  item: 'axe' as ItemId,
  woodPerTree: 3,
};

/**
 * The saw house (owner, after the 0.17.0 build: "you can build a one-square
 * building saw house that increases the harvest of all trees within a camp
 * level 1 radius by 1"). Built for `cost` and 1 tap on one lit square of
 * unmined ground with nothing on it. Every tree felled within the circle of
 * a level-`radiusOfLevel` camp's radius round it gives `bonus` more wood. A
 * tree in reach of two saw houses gets the bonus once. Its square is never
 * mined while it stands. The cost and the once-only bonus are [Default]s.
 */
export const FRONTIER_SAW_HOUSE = {
  cost: [
    { item: 'wood', count: 15 },
    { item: 'stone', count: 10 },
  ] as ItemStack[],
  radiusOfLevel: 1,
  bonus: 1,
};

/**
 * The sugar shack (owner, after the 0.17.0 build: "a one square sugar shack
 * where you can produce syrup if you harvest sap"): a one-square building,
 * built as the saw house is (buildings.ts), for `cost` and 1 tap. While one
 * stands anywhere, the recipe book boils sap into syrup (FRONTIER_RECIPES,
 * 'syrup'). The cost is a [Default].
 */
export const FRONTIER_SUGAR_SHACK = {
  cost: [
    { item: 'wood', count: 15 },
    { item: 'clay', count: 10 },
  ] as ItemStack[],
};

/**
 * Demolishing (owner, after the 0.31.0 build: "Need to make sure you can
 * demolish all buildings and get some resources back"; asked, half the
 * cost; demolish.ts): `refundShare` of everything spent on a building or a
 * camp comes back, item by item, rounded down.
 */
export const FRONTIER_DEMOLISH = {
  refundShare: 0.5,
};

/**
 * Blasting charges (owner, at shift 79 of a run: "it's just a slog of mining
 * stone"; asked, blasting charges; blast.ts): one `item` and 1 tap clear
 * every minable square of the square of squares within `radius` of the one
 * tapped (5 x 5), one level down, keeping what the blocks yield. The recipe
 * (FRONTIER_RECIPES, 'blasting-charge') and `radius` are [Default].
 */
export const FRONTIER_BLAST = {
  item: 'blastingCharge' as ItemId,
  radius: 2,
};

/**
 * The prospector's hut (owner, at shift 79 of a run; asked, a prospector;
 * prospect.ts): a one-square building, built as the saw house is, for
 * `cost` and 1 tap. While it stands it points at the nearest of `finds`
 * still in the ground and out of sight. The cost and the list are [Default];
 * tin, iron, copper and coal are left out: they are everywhere.
 */
export const FRONTIER_PROSPECTOR = {
  cost: [
    { item: 'lumber', count: 20 },
    { item: 'stone', count: 30 },
    { item: 'copperIngot', count: 5 },
  ] as ItemStack[],
  finds: [
    'relic',
    'keystone',
    'ruby',
    'sapphire',
    'emerald',
    'goldOre',
    'silverOre',
    'unstableOre',
    'crystal',
    // A hoard of the old hold (owner, on build 297).
    'hoard',
  ] as BlockId[],
};

/**
 * The cider house (owner, after the 0.29.0 build: "Let's add a cider house
 * one square building"; asked: as the sugar shack; cider to sell and for
 * contracts; 15 wood and 10 stone): a one-square building, built as the saw
 * house is (buildings.ts), for `cost` and 1 tap. While one stands anywhere,
 * the recipe book presses apples into cider (FRONTIER_RECIPES, 'cider').
 */
export const FRONTIER_CIDER_HOUSE = {
  cost: [
    { item: 'wood', count: 15 },
    { item: 'stone', count: 10 },
  ] as ItemStack[],
};

/**
 * Work camps (owner, after the 0.20.0 build): buildings whose hired
 * workers work every night within the camp's reach (workers.ts). They were
 * 2 x 2 until engine 0.58.0; now one square, like every other building
 * (owner, after the helmet-icon build: "Let's have all of the outbuildings
 * be one square").
 * - The lumberjack camp: "2 by 2 must be placed next to saw house. You can
 *   hire a lumber jack to auto-collect wood each shift. Each lumber jack
 *   adds 3 to the radius. After 3 you need to buy a horse and lumber jack
 *   for further increases. Food upkeep and syrup upkeep required for the
 *   lumber jacks and horses." Each lumberjack fells one plain tree a night.
 * - The farm camp: "2 by 2 that allows you to hire farmers to auto-harvest
 *   crops (planted)". Its farmers harvest every ripe crop in reach.
 * - The hermit camp: "Hire a gatherer to auto harvest sap, mushrooms,
 *   apples." Its gatherers take every one in reach.
 * Asked, the owner chose: farmers and gatherers take everything in reach;
 * workers and horses are hired from the camp's panel, for coins paid once;
 * workers whose upkeep cannot be paid skip that night's work.
 * `cost` builds the camp (1 tap); `hire` is a worker's coins (1 tap);
 * `reachEach` is the reach each worker adds; `most` the workers it holds;
 * upkeep is due when the crew eats (FRONTIER_SHIFT.foodEveryShifts): `food`
 * a worker (and a horse), and `syrup` a worker and a horse at the lumberjack
 * camp. The prices and the caps are [Default]s.
 */
export const FRONTIER_WORK_CAMPS = {
  lumberCamp: {
    cost: [
      { item: 'wood', count: 20 },
      { item: 'stone', count: 10 },
    ] as ItemStack[],
    hire: 60,
    most: 6,
    reachEach: 3,
    food: 1,
    syrup: 1,
    /** Lumberjacks a camp may have without horses; each one more needs a horse. */
    withoutHorses: 3,
    horse: { hire: 80 },
  },
  farmCamp: {
    cost: [
      { item: 'wood', count: 20 },
      { item: 'clay', count: 10 },
    ] as ItemStack[],
    hire: 50,
    most: 3,
    reachEach: 3,
    food: 1,
    syrup: 0,
    withoutHorses: 3,
    horse: null,
  },
  hermitCamp: {
    cost: [
      { item: 'wood', count: 15 },
      { item: 'stone', count: 5 },
    ] as ItemStack[],
    hire: 50,
    most: 3,
    reachEach: 3,
    food: 1,
    syrup: 0,
    withoutHorses: 3,
    horse: null,
  },
} as Record<
  'lumberCamp' | 'farmCamp' | 'hermitCamp',
  {
    cost: ItemStack[];
    hire: number;
    most: number;
    reachEach: number;
    food: number;
    syrup: number;
    withoutHorses: number;
    horse: { hire: number } | null;
  }
>;

/** A tool that mines blocks no camp level mines: while the store holds `item`, a lit square's `mines` blocks can be mined. */
export interface FrontierTool {
  item: ItemId;
  mines: BlockId[];
}

/**
 * The iron drill (progression plan section 4; it was "one camp level
 * higher" until then): while the store holds `item`, any camp's lit
 * ground's iron and copper ore can be mined. It does not wear out, and a
 * second one adds nothing. Made at a smelter (FRONTIER_RECIPES) or bought
 * at the market; the first one has to be bought, since ingots need ore.
 */
export const FRONTIER_DRILL: FrontierTool = {
  item: 'drill',
  // Tin too: it lies with iron and copper (owner, after the 0.28.0 build; asked, split by depth).
  // And the old hold's masonry and its hoards (owner, on build 297; asked, "needs a drill").
  mines: ['ironOre', 'copperOre', 'tinOre', 'holdStone', 'hoard'],
};

/**
 * The auger (owner, after the 0.58.0 build: "Can we add a drill that lets
 * you go down two blocks? Let see if that works visually and with the game
 * mechanics"; asked, steeper pits, made at a smelter or bought like the iron
 * drill). While the store holds `item`, the level rule lets a square be dug
 * until it is `step` levels below a face neighbour, not 1: a tap still digs
 * one block, but a pit can go down with steeper sides. Only the player's own
 * digging (a tap, the miners' 3 x 3, a blasting charge) uses it; gas, a cave
 * troll and a deep camp's own ground keep to 1. It does not wear out, and a
 * second one adds nothing. [Default] `step`.
 */
export const FRONTIER_AUGER = {
  item: 'auger' as ItemId,
  step: 2,
};

/**
 * The steel drill (plan section 4; question 172): mines what the iron drill
 * does, and crystal, unstable ore, relics and the keystone. Bought only.
 */
export const FRONTIER_STEEL_DRILL: FrontierTool = {
  item: 'steelDrill',
  mines: [
    'ironOre',
    'copperOre',
    'tinOre',
    'crystal',
    'unstableOre',
    'relic',
    'keystone',
    // The deeper ores and the gems (owner, after the 0.28.0 build).
    'silverOre',
    'goldOre',
    'ruby',
    'sapphire',
    'emerald',
    // The old hold's masonry and its hoards, as the iron drill.
    'holdStone',
    'hoard',
  ],
};

/**
 * Every tool, cheapest first: a block a tool mines asks for the first tool
 * here that mines it.
 */
export const FRONTIER_TOOLS: FrontierTool[] = [FRONTIER_DRILL, FRONTIER_STEEL_DRILL];

/**
 * The copper lantern (owner, question 163; its recipe takes coal, not
 * crystal: question 165, decision note 0060): one `item` from the store, hung
 * at a camp from its panel for 1 tap, widens that camp's ring by
 * `ringBonus` squares on top of its level. One per camp; it is lost with
 * the camp.
 */
export const FRONTIER_LANTERN = {
  item: 'copperLantern' as ItemId,
  ringBonus: 3,
};

/**
 * The watch tower (owner, after the 0.31.0 build: "Let's add a second level
 * of the lantern which is a watch tower. Takes a lot to build it."; asked:
 * ring +6 in all; lumber, stone and iron). Built from the panel of a camp of
 * level `minLevel` or more that has a lantern, for `cost` and 1 tap. The
 * camp's ring is then `ringBonus` wider than its level's, in place of the
 * lantern's bonus. One per camp; a fire or a raid takes it before the
 * lantern. The cost is a [Default].
 */
export const FRONTIER_WATCH_TOWER = {
  minLevel: 3,
  ringBonus: 6,
  cost: [
    { item: 'lumber', count: 40 },
    { item: 'stone', count: 60 },
    { item: 'ironIngot', count: 10 },
  ] as ItemStack[],
};

// ----- The run and the market (docs/plans/progression-phases.md, PR 1) -----

/**
 * How long a run lasts (owner, 2026-11-23: "100 shifts or crew lost"). At
 * the end of shift `shifts` the run is over, and the coins held are the
 * score (plan section 7; question 176).
 */
export const FRONTIER_RUN = {
  shifts: 100,
};

/**
 * One lot at the market: `count` of `item` for `coins` coins. Selling trades
 * the item for the coins; buying, the coins for the item. A trade is any
 * whole number of lots, for 1 tap (plan section 3). A lot with `fromLevel`
 * is traded only while the best camp standing is at least that level.
 */
export interface FrontierLot {
  item: ItemId;
  count: number;
  coins: number;
  fromLevel?: number;
  /** True for a lot traded only once a tier-1 contract is done (progression plan section 3). */
  afterTier1?: boolean;
  /** The contract stage (FRONTIER_STAGES) from which the lot is traded; 1 if not given. */
  fromStage?: number;
}

/**
 * The market (plan section 3). It opens at the start of every shift whose
 * number is a multiple of `everyShifts[best - 1]`, where `best` is the
 * highest level of any camp standing (owner: every 10 shifts at level 1,
 * 5 at level 2, 3 at level 3; level 4 is question 167), and stays open for
 * that whole shift (question 169). Coins are an item, `coin` (question 170).
 */
export const FRONTIER_MARKET = {
  coin: 'coin' as ItemId,
  everyShifts: [10, 5, 3, 3],
  /**
   * What the player can sell, and what the market pays for it. Surface
   * goods are cheap; what is dug and made pays more. An item not listed
   * cannot be sold.
   */
  sellPrices: [
    { item: 'grass', count: 5, coins: 1 },
    { item: 'wood', count: 2, coins: 1 },
    { item: 'apple', count: 2, coins: 1 },
    { item: 'animal', count: 1, coins: 3 },
    { item: 'clay', count: 2, coins: 1 },
    // Stone is what most taps dig (twice as much with a pickaxe): at 2 for a
    // coin, the simulator's gatherer made 4,500 coins in a run from stone
    // alone, more than the contracts are meant to pay (progression PR 2).
    { item: 'stone', count: 10, coins: 1 },
    { item: 'coal', count: 1, coins: 1 },
    { item: 'rawIronOre', count: 1, coins: 2 },
    { item: 'rawCopperOre', count: 1, coins: 2 },
    { item: 'ironIngot', count: 1, coins: 5 },
    { item: 'copperIngot', count: 1, coins: 5 },
    { item: 'crystal', count: 1, coins: 20 },
    { item: 'rareOre', count: 1, coins: 15 },
    // Heirlooms and keystones are not sold: they are the family's (owner,
    // after the 0.28.0 build: "no contracts for those, they are just game goals").
    // More ores, their bars and three gems (owner, after the 0.28.0 build).
    { item: 'rawTinOre', count: 1, coins: 2 },
    { item: 'bronzeIngot', count: 1, coins: 6 },
    { item: 'rawSilverOre', count: 1, coins: 6 },
    { item: 'silverIngot', count: 1, coins: 14 },
    { item: 'rawGoldOre', count: 1, coins: 10 },
    { item: 'goldIngot', count: 1, coins: 22 },
    { item: 'ruby', count: 1, coins: 30 },
    { item: 'sapphire', count: 1, coins: 35 },
    { item: 'emerald', count: 1, coins: 40 },
    // Maple sap and the syrup boiled from it (owner, after the 0.17.0 build).
    { item: 'sap', count: 2, coins: 1 },
    { item: 'syrup', count: 1, coins: 8 },
    // Cider (owner, after the 0.29.0 build): more than the 3 apples in it fetch (1.5).
    { item: 'cider', count: 1, coins: 4 },
    // Lumber (owner, after the 0.22.0 build): twice what its 2 wood fetch.
    { item: 'lumber', count: 1, coins: 2 },
    // Mushrooms (owner, after the 0.17.0 build: "mushrooms sell for gold").
    { item: 'mushroom', count: 1, coins: 3 },
    // Grains and vegetables (owner, after the 0.19.0 build).
    { item: 'wheat', count: 2, coins: 1 },
    { item: 'corn', count: 1, coins: 1 },
    { item: 'carrot', count: 1, coins: 1 },
    { item: 'potato', count: 1, coins: 1 },
  ] as FrontierLot[],
  /**
   * Items a second of which adds nothing (owner, after the 0.17.0 build: "If
   * you own an item and it doesn't help to buy another one, remove that item
   * from the market"): the market sells `item` only while the store holds
   * none of the items listed for it. The iron drill is no use beside a steel
   * drill, which mines all it does. Pumps (one a flood), lanterns (one a
   * camp) and camp kits (one a deep camp) are not here: more of them help.
   */
  uselessWhenHeld: {
    ironPickaxe: ['ironPickaxe'],
    drill: ['drill', 'steelDrill'],
    auger: ['auger'],
    steelDrill: ['steelDrill'],
    axe: ['axe'],
    sword: ['sword'],
  } as Record<string, ItemId[]>,
  /**
   * What the player can buy, and what it costs (question 171). From the
   * start: an animal, clay, saplings, hay and a pump. From a level-3 camp: the tools (plan section
   * 4), dearer than making them at a smelter.
   */
  buyPrices: [
    { item: 'animal', count: 1, coins: 8 },
    { item: 'clay', count: 1, coins: 1 },
    { item: 'sapling', count: 1, coins: 3 },
    { item: 'appleSapling', count: 1, coins: 6 },
    { item: 'mapleSapling', count: 1, coins: 6 },
    // Seeds for grains and vegetables, from the start (owner, after the 0.19.0 build).
    { item: 'wheatSeed', count: 1, coins: 2 },
    { item: 'cornSeed', count: 1, coins: 3 },
    { item: 'carrotSeed', count: 1, coins: 2 },
    { item: 'potatoSeed', count: 1, coins: 3 },
    // A miner, hired for a year's pay (owner, after the 0.20.0 build: "Let's
    // add miners to the market"): FRONTIER_MINERS.
    // 200 coins (owner, after the 0.21.0 build: "Miners should be expensive.
    // Like 200."; they were 80).
    { item: 'miner', count: 1, coins: 200 },
    { item: 'hay', count: 1, coins: 1 },
    // Rations: food and nothing else (owner, on build 320). [Default] price.
    { item: 'ration', count: 1, coins: 1 },
    // The pump drains a flood (hazards plan, section 2): from the start.
    { item: 'pump', count: 1, coins: 30 },
    { item: 'drill', count: 1, coins: 80, fromLevel: 3 },
    { item: 'steelDrill', count: 1, coins: 250, fromLevel: 3 },
    // The auger (FRONTIER_AUGER): [Default] price.
    { item: 'auger', count: 1, coins: 120, fromLevel: 3 },
    { item: 'ironPickaxe', count: 1, coins: 60, fromLevel: 3 },
    { item: 'copperLantern', count: 1, coins: 40, fromLevel: 3 },
    // The sword drives a dragon off (hazards plan, section 4).
    { item: 'sword', count: 1, coins: 60, fromLevel: 3 },
    // The axe: more wood from each tree, from the start.
    { item: 'axe', count: 1, coins: 25 },
    // From the first tier-1 contract (phase 4): the deep camp's kit.
    { item: 'campKit', count: 1, coins: 150, afterTier1: true },
    // Smelter kits (owner, after the 0.27.0 build): level 2 from a level-3
    // camp, level 3 from contract stage 4.
    { item: 'smelterKit2', count: 1, coins: 150, fromLevel: 3 },
    { item: 'smelterKit3', count: 1, coins: 400, fromStage: 4 },
    // Wood and food in bulk, from the start (owner, after the 0.17.0 build:
    // "Apples and wood can be in sale at the start"; until then they came
    // with the first tier-1 contract).
    { item: 'wood', count: 10, coins: 8 },
    { item: 'apple', count: 5, coins: 5 },
  ] as FrontierLot[],
};

/**
 * Price trends (decision note 0113; market days only from engine 0.58.0,
 * decision note 0127). The owner, after the 339 build: "Daily there is a
 * chance that you hear a resource demand is trending up or down." Then,
 * after the helmet-icon build: "Market trends only on market days. They
 * don't really make sense or are actionable other days. Tips on products you
 * can buy at the market are okey, just price those items higher. If an item
 * is not unlocked in the market for whatever reason, just don't show it. For
 * the increased demand, just say x is in demand this day and fetching higher
 * prices. Contract values for that item go up."
 *
 * The night before a market day, `most` times, with a chance of `chance`
 * each, a resource of `items` starts a trend, up or down alike, for that
 * market day only. Only a resource the player can act on that day trends:
 * one the store holds, or one the market sells and has open.
 * - Up: selling it pays `upSellTimes` times the coins; buying it costs
 *   `upBuyTimes` times the coins; a contract asking for it pays
 *   `contractUpPercent` percent more.
 * - Down: a coin takes `downSellTimes` times the goods; a contract asking
 *   for it pays `contractDownPercent` percent (less).
 */
export const FRONTIER_TRENDS = {
  chance: 0.5,
  most: 2,
  upSellTimes: 2,
  upBuyTimes: 2,
  downSellTimes: 2,
  contractUpPercent: 50,
  contractDownPercent: -25,
  items: [
    'wood',
    'grass',
    'apple',
    'animal',
    'clay',
    'stone',
    'coal',
    'rawIronOre',
    'rawCopperOre',
    'ironIngot',
    'copperIngot',
    'lumber',
    'mushroom',
    'wheat',
    'corn',
    'carrot',
    'potato',
    'syrup',
    'cider',
  ] as ItemId[],
};

// ----- Contracts (docs/plans/progression-phases.md, section 5; PR 5) -----

/** A contract: the items it asks for, all delivered at once, and the coins it pays then. */
export interface FrontierContractDef {
  /** A short name for code, steps and tests: 't1-coal'. */
  id: string;
  /** 1, 2 or 3. */
  tier: number;
  /** The buyer who offers it (src/data/buyers.ts; not read by the engine yet). */
  buyer: BuyerId;
  /** What the board calls it. */
  name: string;
  asks: ItemStack[];
  pays: number;
  /**
   * True for a surface contract (owner, after the 0.22.0 build: "We need more
   * surface resource contracts especially early game"): it asks only for
   * what the surface gives. (Its `stage` says when the board offers it.)
   */
  surface?: boolean;
  /**
   * The stage that opens it, 1 to 5 (owner, after the 0.25.0 build: "Let's
   * stay heavy on clay stone wood and hay in early game. Then coal and common
   * ores mix in. Then crops, sheep, syrup mix in. Then more refined ore
   * products and larger contracts. Then special ores and items."): see
   * FRONTIER_STAGES.
   */
  stage: number;
  /** The best camp's level the board needs before it offers this (1 if not given): stone is mined from level 2. */
  fromLevel?: number;
}

/**
 * Contract timing (owner, on build 289: "Let's add timing to contracts. With
 * penalties for late delivery and tips for early."; asked, each [Default]):
 * - a contract is due `dueShifts[tier - 1]` shifts after it is taken;
 * - delivered before then, it pays `tipPercentPerShift` percent more for each
 *   shift left, `tipMostPercent` at the most. On the shift it is taken, and
 *   when filled straight from the board, there is no tip;
 * - delivered after, it pays `latePercentPerShift` percent less for each
 *   shift late, `lateMostPercent` less at the most. It can always still be
 *   delivered.
 */
export const FRONTIER_CONTRACT_TIMING = {
  dueShifts: [10, 20, 30],
  latePercentPerShift: 5,
  lateMostPercent: 50,
  tipPercentPerShift: 2,
  tipMostPercent: 25,
  /**
   * A contract the market can fill outright (it sells every item asked for:
   * wood, hay, apples, animals, clay) pays no tip when early (owner, on
   * build 294, question 207: "No tip on those"): bought on a market day and
   * handed over, the tip paid a little more than the goods cost. Late, it
   * pays less as any contract does.
   */
  tipWhenMarketFills: false,
};

/**
 * Every contract the board can offer. Each pays well over what its items
 * fetch at the market (FRONTIER_MARKET.sellPrices), and each tier pays
 * more than the one below. Every number is a [Default] (plan section 5:
 * tier 1 pays 50 to 150 coins, tier 2 200 to 500, tier 3 600 to 2,000).
 * Where the market sells everything a contract asks for, it pays no more
 * than buying it would cost, so the market is no money pump (the surface
 * contracts of the 0.23.0 build pay less than plan section 5 for that).
 */
export const FRONTIER_CONTRACTS: FrontierContractDef[] = [
  // Tier 1: coal, stone, raw ore, or ingots for more.
  {
    id: 't1-coal',
    buyer: 'smith',
    tier: 1,
    stage: 2,
    name: 'Coal for the forge',
    asks: [{ item: 'coal', count: 20 }],
    pays: 60,
  },
  {
    id: 't1-stone',
    buyer: 'builder',
    tier: 1,
    stage: 1,
    name: 'Stone for a wall',
    asks: [{ item: 'stone', count: 100 }],
    pays: 50,
    fromLevel: 2,
  },
  {
    id: 't1-iron',
    buyer: 'smith',
    stage: 2,
    tier: 1,
    name: 'Raw iron',
    asks: [{ item: 'rawIronOre', count: 20 }],
    pays: 80,
  },
  {
    id: 't1-copper',
    buyer: 'smith',
    tier: 1,
    stage: 2,
    name: 'Raw copper',
    asks: [{ item: 'rawCopperOre', count: 20 }],
    pays: 80,
  },
  // Tin, and the bronze smelted from it and copper (owner, after the 0.28.0 build).
  {
    id: 't1-tin',
    buyer: 'smith',
    tier: 1,
    stage: 2,
    name: 'Raw tin',
    asks: [{ item: 'rawTinOre', count: 20 }],
    pays: 80,
  },
  {
    id: 't1-bronze',
    buyer: 'smith',
    tier: 1,
    stage: 4,
    name: 'Bronze for bells',
    asks: [{ item: 'bronzeIngot', count: 10 }],
    pays: 140,
  },
  {
    id: 't1-iron-ingots',
    buyer: 'smith',
    tier: 1,
    stage: 4,
    name: 'Iron ingots',
    asks: [{ item: 'ironIngot', count: 10 }],
    pays: 120,
  },
  {
    id: 't1-copper-ingots',
    buyer: 'smith',
    tier: 1,
    stage: 4,
    name: 'Copper ingots',
    asks: [{ item: 'copperIngot', count: 10 }],
    pays: 120,
  },
  {
    id: 't1-mixed',
    buyer: 'smith',
    tier: 1,
    stage: 2,
    name: 'Coal and iron',
    asks: [
      { item: 'coal', count: 10 },
      { item: 'rawIronOre', count: 10 },
    ],
    pays: 75,
  },
  // Clay in volume, for bricks, pottery and roads (owner, after the 0.11.0
  // build: "We need some high volume clay contracts for bricks and pottery
  // and roads"). A base camp mines clay, layers 1 to 3.
  {
    id: 't1-pottery',
    buyer: 'potter',
    tier: 1,
    stage: 1,
    name: 'Clay for pottery',
    asks: [{ item: 'clay', count: 40 }],
    pays: 40,
  },
  {
    id: 't1-bricks',
    buyer: 'potter',
    tier: 1,
    stage: 1,
    name: 'Clay for bricks',
    asks: [{ item: 'clay', count: 80 }],
    pays: 70,
  },
  // Small clay and stone contracts for the early board (owner, after the
  // 0.24.0 build: "Let's make sure we have some clay and stone contracts in
  // the early mix"; asked: new small ones, stone once a level-2 camp stands,
  // as a level-1 camp mines only dirt and clay).
  {
    id: 't1-kiln',
    buyer: 'potter',
    tier: 1,
    stage: 1,
    name: 'Clay for a kiln',
    asks: [{ item: 'clay', count: 20 }],
    // Clay is sold at the market at 1 coin each: no more, so buying to fill it pays nothing.
    pays: 20,
  },
  {
    id: 't1-hearth',
    buyer: 'builder',
    tier: 1,
    stage: 1,
    name: 'Stone for a hearth',
    asks: [{ item: 'stone', count: 30 }],
    pays: 20,
    fromLevel: 2,
  },
  // Surface contracts (owner, after the 0.22.0 build: "We need more surface
  // resource contracts especially early game. Wood, hay, sheep, syrup,
  // apples, mushrooms, crops."): on the board from the first market day.
  // Mushrooms (owner, after the 0.17.0 build: "Contracts for mushrooms in the market").
  {
    id: 't1-mushrooms',
    buyer: 'cook',
    tier: 1,
    stage: 3,
    name: 'Mushrooms for the cook',
    asks: [{ item: 'mushroom', count: 10 }],
    pays: 60,
    surface: true,
  },
  {
    id: 't1-firewood',
    buyer: 'builder',
    tier: 1,
    stage: 1,
    name: 'Firewood for the winter',
    asks: [{ item: 'wood', count: 30 }],
    // No more than 30 wood cost at the market (24 coins), so buying to fill it pays nothing.
    pays: 22,
    surface: true,
  },
  {
    id: 't1-hay',
    buyer: 'cook',
    tier: 1,
    stage: 1,
    name: 'Hay for the stables',
    asks: [{ item: 'hay', count: 20 }],
    pays: 20,
    surface: true,
  },
  {
    id: 't1-sheep',
    buyer: 'cook',
    tier: 1,
    stage: 3,
    name: 'Sheep for a farm',
    asks: [{ item: 'animal', count: 3 }],
    pays: 20,
    surface: true,
  },
  {
    id: 't1-apples',
    buyer: 'cook',
    tier: 1,
    stage: 2,
    name: 'Apples for the market',
    asks: [{ item: 'apple', count: 20 }],
    pays: 18,
    surface: true,
  },
  // Cider, pressed at a cider house (owner, after the 0.29.0 build).
  {
    id: 't1-cider',
    buyer: 'brewer',
    tier: 1,
    stage: 2,
    name: 'Cider for the inn',
    asks: [{ item: 'cider', count: 6 }],
    pays: 40,
    surface: true,
  },
  {
    id: 't1-syrup',
    buyer: 'cook',
    tier: 1,
    stage: 3,
    name: 'Syrup for pancakes',
    asks: [{ item: 'syrup', count: 5 }],
    pays: 60,
    surface: true,
  },
  {
    id: 't1-grain',
    buyer: 'brewer',
    tier: 1,
    stage: 3,
    name: 'Grain for the mill',
    asks: [{ item: 'wheat', count: 20 }],
    pays: 25,
    surface: true,
  },
  {
    id: 't1-corn',
    buyer: 'brewer',
    tier: 1,
    stage: 3,
    name: 'Corn for the fair',
    asks: [{ item: 'corn', count: 15 }],
    pays: 30,
    surface: true,
  },
  {
    id: 't1-stew',
    buyer: 'cook',
    tier: 1,
    stage: 3,
    name: 'Vegetables for a stew',
    asks: [
      { item: 'carrot', count: 10 },
      { item: 'potato', count: 10 },
    ],
    pays: 40,
    surface: true,
  },
  {
    id: 't1-lumber',
    buyer: 'builder',
    tier: 1,
    stage: 2,
    name: 'Lumber for a shed',
    asks: [{ item: 'lumber', count: 10 }],
    pays: 40,
    surface: true,
  },
  // The new buyers' tier-1 contracts (owner, on the contracts plan: "Let's add
  // more buyers"; asked: the Quartermaster, the Potter, the Brewer and the Mint).
  {
    id: 't1-kiln-coal',
    buyer: 'potter',
    tier: 1,
    stage: 2,
    name: 'Clay and coal for a kiln',
    asks: [
      { item: 'clay', count: 30 },
      { item: 'coal', count: 10 },
    ],
    pays: 50,
  },
  {
    id: 't1-press',
    buyer: 'brewer',
    tier: 1,
    stage: 2,
    name: 'Apples for the press',
    asks: [{ item: 'apple', count: 30 }],
    pays: 26,
    surface: true,
  },
  {
    id: 't1-pennies',
    buyer: 'mint',
    tier: 1,
    stage: 4,
    name: 'Copper for pennies',
    asks: [{ item: 'copperIngot', count: 15 }],
    pays: 170,
  },
  {
    id: 't1-rations',
    buyer: 'quartermaster',
    tier: 1,
    stage: 3,
    name: 'Rations for the garrison',
    asks: [
      { item: 'apple', count: 10 },
      { item: 'corn', count: 10 },
      { item: 'potato', count: 10 },
    ],
    pays: 60,
    surface: true,
  },
  {
    id: 't1-spearheads',
    buyer: 'quartermaster',
    tier: 1,
    stage: 4,
    name: 'Iron for spearheads',
    asks: [{ item: 'ironIngot', count: 15 }],
    pays: 180,
  },
  // Tier 2: bulk stone, ore, ingots and clay.
  {
    id: 't2-stone',
    buyer: 'builder',
    tier: 2,
    stage: 4,
    name: 'Stone for a bridge',
    asks: [{ item: 'stone', count: 300 }],
    pays: 200,
  },
  // Stone by the thousand (owner, at shift 79 of a run: "it's just a slog of
  // mining stone"; asked, bigger stone contracts): the rock moved late on pays.
  {
    id: 't2-quarry',
    buyer: 'builder',
    tier: 2,
    stage: 4,
    name: 'Stone for a city wall',
    asks: [{ item: 'stone', count: 1000 }],
    pays: 480,
  },
  {
    id: 't2-coal',
    buyer: 'smith',
    tier: 2,
    stage: 4,
    name: 'Coal for a winter',
    // 40, not 80: a world holds only 52 to 103 coal, and smelting burns some
    // (owner, question 197: "Lower the contract").
    asks: [{ item: 'coal', count: 40 }],
    pays: 150,
  },
  {
    id: 't2-iron',
    buyer: 'smith',
    tier: 2,
    stage: 4,
    name: 'Iron ore in bulk',
    asks: [{ item: 'rawIronOre', count: 60 }],
    pays: 250,
  },
  {
    id: 't2-copper-ingots',
    buyer: 'smith',
    tier: 2,
    stage: 4,
    name: 'Copper for wire',
    asks: [{ item: 'copperIngot', count: 40 }],
    pays: 380,
  },
  {
    id: 't2-ingots',
    buyer: 'smith',
    tier: 2,
    stage: 4,
    name: 'Ingots for a works',
    asks: [
      { item: 'ironIngot', count: 30 },
      { item: 'copperIngot', count: 20 },
    ],
    pays: 450,
  },
  {
    id: 't2-bronze',
    buyer: 'smith',
    tier: 2,
    stage: 4,
    name: 'Bronze for a foundry',
    asks: [{ item: 'bronzeIngot', count: 40 }],
    pays: 440,
  },
  {
    id: 't2-road',
    buyer: 'builder',
    tier: 2,
    stage: 4,
    name: 'Clay for a road',
    asks: [{ item: 'clay', count: 200 }],
    pays: 200,
  },
  {
    id: 't2-town',
    buyer: 'builder',
    tier: 2,
    stage: 4,
    name: 'Bricks for a town',
    asks: [{ item: 'clay', count: 400 }],
    pays: 380,
  },
  {
    id: 't2-mushrooms',
    buyer: 'cook',
    tier: 2,
    stage: 4,
    name: 'Mushrooms for a feast',
    asks: [{ item: 'mushroom', count: 30 }],
    pays: 220,
    surface: true,
  },
  {
    id: 't2-lumber',
    buyer: 'builder',
    tier: 2,
    stage: 4,
    name: 'Lumber for a barn',
    asks: [{ item: 'lumber', count: 40 }],
    pays: 220,
    surface: true,
  },
  {
    id: 't2-cider',
    buyer: 'brewer',
    tier: 2,
    stage: 4,
    name: 'Cider for the harvest fair',
    asks: [{ item: 'cider', count: 30 }],
    pays: 220,
    surface: true,
  },
  {
    id: 't2-syrup',
    buyer: 'cook',
    tier: 2,
    stage: 4,
    name: 'Syrup for the town',
    asks: [{ item: 'syrup', count: 20 }],
    pays: 260,
    surface: true,
  },
  {
    id: 't2-provisions',
    buyer: 'quartermaster',
    tier: 2,
    stage: 4,
    name: 'Provisions for a camp',
    asks: [
      { item: 'apple', count: 30 },
      { item: 'corn', count: 20 },
      { item: 'hay', count: 10 },
    ],
    pays: 200,
    surface: true,
  },
  {
    id: 't2-flock',
    buyer: 'cook',
    tier: 2,
    stage: 4,
    name: 'A flock',
    asks: [{ item: 'animal', count: 10 }],
    pays: 80,
    surface: true,
  },
  // The new buyers' tier-2 contracts.
  {
    id: 't2-tiles',
    buyer: 'potter',
    tier: 2,
    stage: 4,
    name: 'Clay and coal for tiles',
    asks: [
      { item: 'clay', count: 150 },
      { item: 'coal', count: 20 },
    ],
    pays: 230,
  },
  {
    id: 't2-ale',
    buyer: 'brewer',
    tier: 2,
    stage: 4,
    name: 'Grain for the brewery',
    asks: [
      { item: 'wheat', count: 60 },
      { item: 'corn', count: 30 },
    ],
    pays: 220,
    surface: true,
  },
  {
    id: 't2-coins',
    buyer: 'mint',
    tier: 2,
    stage: 4,
    name: 'Bronze for coins',
    asks: [{ item: 'bronzeIngot', count: 25 }],
    pays: 280,
  },
  {
    id: 't2-garrison',
    buyer: 'quartermaster',
    tier: 2,
    stage: 4,
    name: 'Stores for a winter garrison',
    asks: [
      { item: 'potato', count: 40 },
      { item: 'ironIngot', count: 20 },
    ],
    pays: 300,
  },
  // Tier 3: crystal, rare ore and relics.
  {
    id: 't3-crystal',
    buyer: 'jeweler',
    stage: 5,
    tier: 3,
    name: 'Crystal',
    asks: [{ item: 'crystal', count: 10 }],
    pays: 700,
  },
  {
    id: 't3-rare',
    buyer: 'jeweler',
    stage: 5,
    tier: 3,
    name: 'Raw platinum',
    asks: [{ item: 'rareOre', count: 15 }],
    pays: 900,
  },
  {
    id: 't3-stone',
    buyer: 'builder',
    tier: 3,
    stage: 5,
    name: 'Stone for a cathedral',
    asks: [{ item: 'stone', count: 3000 }],
    pays: 1400,
  },
  // No contract asks for an heirloom or a keystone: they are the family's,
  // and the run's goals (owner, after the 0.28.0 build). Until then three did.
  // Silver, gold and the gems (owner, after the 0.28.0 build): the steel drill mines them.
  {
    id: 't3-silver-ore',
    buyer: 'mint',
    tier: 3,
    stage: 5,
    name: 'Raw silver',
    asks: [{ item: 'rawSilverOre', count: 30 }],
    pays: 500,
  },
  {
    id: 't3-silver',
    buyer: 'mint',
    tier: 3,
    stage: 5,
    name: 'Silver for a mint',
    asks: [{ item: 'silverIngot', count: 20 }],
    pays: 650,
  },
  {
    id: 't3-gold-ore',
    buyer: 'mint',
    tier: 3,
    stage: 5,
    name: 'Raw gold',
    asks: [{ item: 'rawGoldOre', count: 20 }],
    pays: 520,
  },
  {
    id: 't3-gold',
    buyer: 'mint',
    tier: 3,
    stage: 5,
    name: 'Gold for a crown',
    asks: [{ item: 'goldIngot', count: 12 }],
    pays: 650,
  },
  {
    id: 't3-rubies',
    buyer: 'jeweler',
    tier: 3,
    stage: 5,
    name: 'Rubies',
    asks: [{ item: 'ruby', count: 8 }],
    pays: 550,
  },
  {
    id: 't3-sapphires',
    buyer: 'jeweler',
    tier: 3,
    stage: 5,
    name: 'Sapphires',
    asks: [{ item: 'sapphire', count: 8 }],
    pays: 600,
  },
  {
    id: 't3-emeralds',
    buyer: 'jeweler',
    tier: 3,
    stage: 5,
    name: 'Emeralds',
    asks: [{ item: 'emerald', count: 6 }],
    pays: 600,
  },
  {
    id: 't3-jeweller',
    buyer: 'jeweler',
    tier: 3,
    stage: 5,
    name: 'A jeweller’s order',
    asks: [
      { item: 'goldIngot', count: 6 },
      { item: 'ruby', count: 3 },
      { item: 'sapphire', count: 3 },
      { item: 'emerald', count: 3 },
    ],
    pays: 1200,
  },
  {
    id: 't3-collection',
    buyer: 'jeweler',
    tier: 3,
    stage: 5,
    name: 'A collector’s order',
    asks: [
      { item: 'crystal', count: 20 },
      { item: 'silverIngot', count: 10 },
    ],
    pays: 1500,
  },
];

/**
 * What opens each contract stage after the first (owner, after the 0.25.0
 * build; asked, a milestone and a number of contracts delivered, both
 * needed): stage 2 with a level-2 camp and 2 contracts delivered, stage 3
 * with a level-3 camp and 5, stage 4 with a smelter standing and 9, stage 5
 * with a steel drill held or a deep camp standing and 14. Stages open in
 * order: a stage needs every stage before it open too. Delivered counts
 * every tier.
 */
export const FRONTIER_STAGES: {
  stage: number;
  needs: 'level2' | 'level3' | 'smelter' | 'steelDrillOrDeep';
  delivered: number;
  /** What the contracts card says the milestone is. */
  milestone: string;
}[] = [
  { stage: 2, needs: 'level2', delivered: 2, milestone: 'a level-2 camp' },
  { stage: 3, needs: 'level3', delivered: 5, milestone: 'a level-3 camp' },
  { stage: 4, needs: 'smelter', delivered: 9, milestone: 'a smelter' },
  { stage: 5, needs: 'steelDrillOrDeep', delivered: 14, milestone: 'a steel drill or a deep camp' },
];

/**
 * The contract board (plan section 5; contracts.ts). On a market day it
 * shows 3 to 7 contracts, taken from up to `perStage` of each open stage's,
 * drawn from the run's seed and the shift.
 */
export const FRONTIER_BOARD = {
  /** Up to this many contracts are drawn from each open stage, before the day's 3 to 7 are taken from them. */
  perStage: 4,
  /**
   * How many contracts the board offers on a market day, at most: a whole
   * number drawn from [low, high] for the day, taken from the open tiers'
   * offers lowest tier first (owner, after the 0.20.0 build: "Contract
   * management. Only 3-7 available to take").
   */
  offers: [3, 7] as [number, number],
  /**
   * How far below the deepest square dug the board looks for what a contract
   * asks for (owner: "Gauge on how deep the player has dug, no keystone or
   * relics etc if they are still far away"): only the ground down to this
   * many levels below the deepest square counts, with the store and smelting.
   */
  reachBelowDeepest: 4,
  /**
   * Once the board has reached the first stage with a contract bigger than
   * tier 1, it offers at most this many tier-1 contracts a day (owner, on
   * build 294, question 179: "Fewer once tier 2 opens"; in the simulator 4
   * contracts in 5 delivered were small tier-1 ones). The stage's own draw
   * is then not held to `perStage`, so the board still fills. Clay and
   * stone (`alwaysOffer`) come first: if only a tier-1 contract can ask for
   * one of them, it is offered over this limit.
   */
  tier1Most: 1,
  /**
   * At every stage (owner, after the 0.31.0 build: "Let's make sure there are
   * stone and clay contracts always"; it was through stage 4), every board
   * has a contract asking for each of `alwaysOffer` that the board could offer (owner, after the
   * 0.26.0 build: "There are no clay or stone contracts but I am at the phase
   * of the game where I should be filling a lot of them"; asked, a clay and
   * a stone contract on every board).
   */
  alwaysOffer: ['clay', 'stone'] as string[],
  /**
   * What a surface contract may ask for that the board counts as always to
   * be had (owner, after the 0.22.0 build): trees and grass grow back,
   * animals walk in, saplings and seeds are sold, and hay, syrup and lumber
   * are made from those. Mushrooms are not here: they are counted (stock.ts).
   */
  renewable: [
    'wood',
    'hay',
    'animal',
    'apple',
    'syrup',
    'cider',
    'lumber',
    'wheat',
    'corn',
    'carrot',
    'potato',
  ] as string[],
};

/**
 * The phases of a run (progression plan section 1), phase 1 first: what
 * each is about, and what moves the run on. The engine's `runPhase` says
 * which one a run is in; the screen and the play interface show these.
 */
export const FRONTIER_PHASES: { title: string; next: string }[] = [
  {
    title: 'Camps and the landscape',
    next: 'Upgrade a camp to level 2 (wood, clay, grass, animals).',
  },
  {
    title: 'Farming and planning the pit',
    next: 'Upgrade a camp to level 3 (stone, clay, apples, animals, hay); keep grass, trees and a pen going.',
  },
  {
    title: 'Tier-1 contracts and tools',
    next: 'Buy an iron drill at the market, take a tier-1 contract from the board, and deliver it.',
  },
  { title: 'Tier-2 contracts', next: 'Deliver a tier-2 contract: ore and ingots in bulk.' },
  {
    title: 'Tier-3 contracts and money',
    next: 'Deliver tier-3 contracts (crystal, platinum, silver, gold and gems: a steel drill mines them) and end rich.',
  },
];

// ----- Hazards (docs/plans/hazards.md; owner, 2026-11-24) -----

/**
 * Rain (hazards plan, section 1): "Rain overnight washes clay and soil into
 * low areas and covers them." At End shift it rains with a chance of
 * `chance`. Each low spot (a dug square no face neighbour is deeper than, and
 * at least one is shallower than) is then filled with a chance of
 * `fillChance`: one block goes back on top of it, clay with a chance of
 * `clayChance`, else dirt.
 */
export const FRONTIER_RAIN = {
  chance: 0.2,
  fillChance: 0.5,
  clayChance: 1 / 3,
  fillBlock: 'dirt' as BlockId,
  clayBlock: 'clay' as BlockId,
};

/**
 * Mushrooms (owner, after the 0.17.0 build: "If a (non-maple) tree is
 * standing when rain happens, 3-7 days later a mushroom has a chance of
 * emerging. The chance increases for every adjacent space where there is
 * another tree."; then, after the 0.18.0 build: "Let's omit apple trees from
 * mushroom generation"). On a night it rains, each square with a plain tree
 * (not a maple or an apple tree), and no mushroom on it or coming, gets one coming with a
 * chance of `chance` plus `perTreeBeside` for each of the 8 squares round it
 * with a tree of any kind, at most `most`. It comes up a whole number of
 * nights drawn from `nights` later, at the End shift, if its tree still
 * stands (owner, after the 0.20.0 build: "Mushrooms need uncut trees to grow
 * and appear"; a mushroom whose tree is gone is lost, coming or standing). A tap picks it (1
 * mushroom) before anything else on the square. Every number is a [Default].
 */
export const FRONTIER_MUSHROOM = {
  chance: 0.02,
  perTreeBeside: 0.03,
  most: 0.3,
  nights: [3, 7] as [number, number],
};

/**
 * Filling a square with dirt (owner, after the 0.17.0 build: "Fill any square
 * with dirt as a move. No resource restrictions. Height restrictions still
 * apply."): 1 tap puts one `block` on top of a dug square, from nothing.
 */
export const FRONTIER_FILL = {
  block: 'dirt' as BlockId,
};

/**
 * Water (hazards plan, section 2): "You can hit water starting at level 3"
 * (depth 4: owner, question 181). A tap that opens one of the cube's water
 * pockets, leaving its square at depth `fromDepth` or more, floods that
 * square and the dug squares joined to it at the same depth or deeper, up to
 * `maxSquares`, nearest first. A pocket opened higher up just collapses, as
 * before.
 */
export const FRONTIER_WATER = {
  fromDepth: 4,
  maxSquares: 12,
  /**
   * Water left alone spreads (owner, on the build of pull request 204: "Water
   * should spread if you don't pump it"): at each End shift, after the pumps
   * have drained, a flooded square of a flood with no pump on it floods the
   * dug squares this many steps from it (through face neighbours, each as
   * deep as the one before or deeper). 1: one ring a night.
   */
  spreadPerShift: 1,
};

/**
 * The pump (hazards plan, section 2): "you need to purchase a pump to remove
 * it by clicking it and waiting". Bought at the market (FRONTIER_MARKET). A
 * tap on a flooded square sets one from the store there; at each End shift
 * it drains `drainPerShift` squares of its flood, the farthest first, its own
 * square last; then it comes back to the store (question 184).
 */
export const FRONTIER_PUMP = {
  item: 'pump' as ItemId,
  // A whole flood in one night (owner, on the hazards build: "Pump takes too
  // long"): as many as a flood can hold (FRONTIER_WATER.maxSquares).
  drainPerShift: 12,
};

/**
 * Gas (hazards plan, section 3): "Pockets of gas can explode starting at
 * level 4. This blows away blocks and starts fires on combustible squares."
 * A tap that opens one of the cube's gas pockets, leaving its square at depth
 * `fromDepth` or more, explodes with a chance of `explodeChance` (question
 * 185); otherwise the gas vents harmlessly. A blast takes the top block off
 * every other square within `blastRadius` (the 3 x 3 round it) where the level rule
 * allows it, giving nothing, and sets fire to every combustible square within
 * `fireRadius`.
 */
export const FRONTIER_GAS = {
  fromDepth: 4,
  explodeChance: 0.5,
  blastRadius: 1,
  fireRadius: 3,
  /** Blocks a blast never takes: the family's heirlooms and the keystones (owner, after the 0.28.0 build). */
  spares: ['relic', 'keystone'] as BlockId[],
};

/**
 * Dragons (hazards plan, section 4; as an encounter from engine 0.43.0:
 * docs/plans/encounters.md, section 4). From shift `fromShift`, at End
 * shift, a dragon flies in at the map's edge with a chance of `chance`,
 * while fewer than `most` are on the map. Every morning one is on the map
 * (and no raid came) it attacks in a paused encounter (dragons.ts): `passes`
 * times it marks a target for a round, flies to it and lands for a round,
 * then burns or eats it. With a chance of `campChance` a target is the
 * nearest camp; else the nearest roaming animal the camps light (bait), else
 * the nearest tree or grass. Troops strike it: it takes `hits` hits in all,
 * kept from one morning to the next, and is then gone for good (owner,
 * asked: "Troops only": a tap with a sword no longer drives one off). When it
 * breathes, every troop on its square or beside it takes `strike` hits.
 */
export const FRONTIER_DRAGON = {
  fromShift: 20,
  chance: 1 / 12,
  most: 1,
  passes: 3,
  hits: 6,
  strike: 1,
  /**
   * What a beaten dragon drops, straight into the store (owner, on build
   * 373: "Let's make the dragon drop some loot"): its hoard. One that flies
   * off drops nothing.
   */
  loot: [
    { item: 'coin', count: 100 },
    { item: 'goldIngot', count: 2 },
    { item: 'ruby', count: 1 },
  ] as ItemStack[],
  campChance: 1 / 20,
  /**
   * With no animal in the open: the chance it goes for the animals in an
   * unprotected camp's pen. Each point of protection (a level of defenses,
   * a troop at home) divides it: chance = penChance / (1 + protection).
   */
  penChance: 0.4,
  /** Rounds it circles with nothing at all to attack, before it flies off. */
  searchRounds: 2,
  /** The sword: what guards and knights are hired with (it was what drove a dragon off). */
  sword: 'sword' as ItemId,
};

/** A level of a camp's defenses (hazards plan, section 5): its name and what it costs. */
export interface FrontierDefenseLevel {
  name: string;
  cost: ItemStack[];
}

/**
 * Camp defenses (hazards plan, section 5; question 189): "If the camp has
 * defenses though, they can be turned away." A camp's defense level goes up
 * one level at a time from its panel, for the next level's cost and 1 tap,
 * at a camp of level FRONTIER_DEFENSE_MIN_LEVEL or more (as the smelter and
 * the pen: a base camp's panel has no room for another row; question 194),
 * deep camps too. A raid never takes them down (question 191).
 */
export const FRONTIER_DEFENSE_MIN_LEVEL = 2;

export const FRONTIER_DEFENSE: FrontierDefenseLevel[] = [
  { name: 'Palisade', cost: [{ item: 'wood', count: 15 }] },
  {
    name: 'Stone wall',
    cost: [
      { item: 'stone', count: 20 },
      { item: 'wood', count: 10 },
    ],
  },
  {
    name: 'Gatehouse',
    cost: [
      { item: 'ironIngot', count: 10 },
      { item: 'stone', count: 20 },
    ],
  },
  // A 4th level, so a fully fortified camp turns away even the strongest
  // marauders (owner, after the 0.25.0 build: "Even completely repelled if
  // the camp is fortified enough"; asked, "Add a 4th defense level").
  {
    name: 'Fortress',
    cost: [
      { item: 'stone', count: 40 },
      { item: 'wood', count: 20 },
      { item: 'ironIngot', count: 10 },
    ],
  },
];

/**
 * Marauders (hazards plan, section 5): "Marauders can come and steal things
 * from your camps and remove their upgrades and put them back to basic ...
 * The damage they do depends on what level of defense your targeted camp
 * has." From shift `fromShift`, at End shift, with a chance of `chance`,
 * they raid one camp drawn at random (question 188). Their strength is drawn
 * from 1 to 4, with the chances in `strengthChances` (owner, after the 0.25.0
 * build: "Let's get randomized strength back into marauders. 1-4 strength
 * with declining probability as strength goes up"; until engine 0.26.0 it
 * came from the deepest square dug). A camp whose defense level is at least
 * that turns them away: with the Fortress, the 4th level, every raid. Otherwise the shortfall (strength minus defense) sets the
 * damage: `stealShare` of each goods stack in the store for each point of
 * shortfall, rounded down, never coins (question 190) or tools (`neverStolen`); and
 * `upgradesPerShortfall` of the camp's upgrades for each point, in the order
 * fire takes them (lantern, pen and its animals, smelter, then levels).
 */
/**
 * Encounters (docs/plans/encounters.md; owner, on build 305): a hazard that
 * comes onto the map and is played in rounds while the shift is paused.
 */
export const FRONTIER_ENCOUNTER = {
  /** After this many rounds the hazard's pieces still on the map go. [Default] */
  rounds: 12,
  /** A marauder has reached a camp when it is this near its middle square (2: beside its 3 x 3). */
  reach: 2,
  /** A troop is deployed on a square this near its camp's middle square, or nearer. [Default] */
  deployReach: 3,
};

/**
 * Fieldworks (encounters plan, PR 3): one-square buildings, built as a saw
 * house is (for `cost` and 1 tap, on lit ground never mined) and taken down
 * the same way.
 * - A **barricade** is not walked through, by marauders or troops. While
 *   there is a way round, marauders take it. A marauder with no way at all
 *   breaks through what is in its way: a barricade takes `hits` of its
 *   strikes (and is then gone for good); a pit, water or a tree it bridges
 *   or hacks through in one round, for as long as the raid lasts. Either
 *   costs it the rest of that round.
 * - A marauder that steps into a **trench** stops there for the round.
 *   Troops cross one freely.
 * All [Default].
 */
export const FRONTIER_BARRICADE = {
  cost: [{ item: 'wood', count: 6 }] as ItemStack[],
  hits: 3,
};
export const FRONTIER_TRENCH = {
  cost: [{ item: 'stone', count: 2 }] as ItemStack[],
};

/**
 * A fight is played like a tactical RPG (owner, on build 347's test: "Let's
 * do it like a tactical RPG"; asked, the owner chose "Move, then act" and
 * all of ranges and threat, preview and confirm, counterattacks, terrain).
 * Each round a troop may move once and then strike once (troops.ts); then
 * the marauders take their turn (encounters.ts). All [Default]:
 * - `climbSteps`: a step between squares of different depth (into or out of
 *   a pit, or from one level of a dig to the next) costs this many squares
 *   of movement, for troops and marauders alike; a level step costs 1.
 * - `highGround`: a fighter standing higher than its target (on shallower
 *   ground) strikes for this much more.
 * - Trees block arrows: an archer cannot strike a marauder more than one
 *   square off with a tree on the line between them.
 * - Counterattacks: a fighter struck from one of the 8 squares round it,
 *   and still standing, strikes back at once. A strike from further off is
 *   not answered.
 */
export const FRONTIER_TACTICS = {
  climbSteps: 2,
  highGround: 1,
};

/** A kind of marauder (FRONTIER_MARAUDER_KINDS). */
export type MarauderKind = 'thief' | 'raider' | 'brute' | 'captain' | 'troll';

/** What one kind of marauder can do. */
export interface MarauderKindDef {
  kind: MarauderKind;
  /** Its name on the screen. */
  name: string;
  /** Strikes it takes before it is beaten. */
  hits: number;
  /** Squares it steps a round. */
  steps: number;
  /** Hits one of its strikes takes off a troop. */
  strike: number;
  /** How often it is drawn, against the others' weights. */
  weight: number;
  /** What it drops into the store when the troops beat it. */
  loot: ItemStack[];
}

/** What a beaten cave troll drops (FRONTIER_TROLL.loot, and the troll's entry in FRONTIER_MARAUDER_KINDS). */
const TROLL_LOOT: ItemStack[] = [
  { item: 'coin', count: 60 },
  { item: 'crystal', count: 2 },
];

/**
 * The kinds of marauder (owner, on build 320: "Let's use the existing images
 * as strengths and multiple raiders can appear in a raid"). Each of the four
 * pictures is a kind. A raid of strength N brings N marauders, each of a
 * kind drawn by `weight`: the hooded thief is quick and frail, the raider is
 * the plain one (as every marauder was until engine 0.40.0), the bearded
 * brute is slow, takes twice the strikes and strikes twice as hard, and the
 * captain in the hat is as quick as a raider and nearly as strong as a
 * brute. All [Default].
 *
 * `loot` is what each drops into the store when the troops beat it (owner,
 * on build 385: "you should earn loot for every battle won"; asked: "Each
 * marauder beaten"). One the camp's defenses turn away drops nothing.
 */
export const FRONTIER_MARAUDER_KINDS: MarauderKindDef[] = [
  {
    kind: 'thief',
    name: 'Thief',
    hits: 1,
    steps: 4,
    strike: 1,
    weight: 4,
    loot: [{ item: 'coin', count: 10 }],
  },
  {
    kind: 'raider',
    name: 'Raider',
    hits: 2,
    steps: 3,
    strike: 1,
    weight: 4,
    loot: [{ item: 'coin', count: 15 }],
  },
  {
    kind: 'brute',
    name: 'Brute',
    hits: 4,
    steps: 2,
    strike: 2,
    weight: 2,
    loot: [{ item: 'coin', count: 30 }],
  },
  {
    kind: 'captain',
    name: 'Captain',
    hits: 3,
    steps: 3,
    strike: 2,
    weight: 1,
    loot: [{ item: 'coin', count: 40 }],
  },
  // The cave troll (FRONTIER_TROLL): never drawn for a raid (weight 0); it
  // comes alone, out of the mine. Slow, and very hard to beat.
  {
    kind: 'troll',
    name: 'Cave troll',
    hits: 8,
    steps: 2,
    strike: 2,
    weight: 0,
    loot: TROLL_LOOT,
  },
];

/**
 * Cave trolls (owner, on build 373: "Let's have cave trolls demolish a mine
 * able block at level 12 or lower and appear at night"; asked: it should
 * "Smash the camp", and what it smashes is "Lost"). All [Default] but those
 * two choices.
 *
 * At End shift, on a night with no other fight coming, if some square is dug
 * to a depth of `fromDepth` or more, a troll comes with a chance of `chance`
 * (in the combat playtest: `playtestChance`, drawn before the raid or dragon).
 * It smashes the top block of one such square (not one of `spares`), which
 * is lost with what it held, and stands in the hole. In the morning it is
 * fought as a raid of one (FRONTIER_MARAUDER_KINDS, 'troll'): it walks to
 * the nearest camp it has a way to. Defenses do not turn it away. If it gets
 * there it tears down `upgradesTorn` of the camp's upgrades, steals nothing,
 * and walks back to its hole and is gone. Beaten, it drops `loot` into the
 * store.
 */
export const FRONTIER_TROLL = {
  fromDepth: 12,
  chance: 1 / 8,
  playtestChance: 1 / 3,
  upgradesTorn: 2,
  /** Blocks it never smashes: the old hold's own, which a run may need. */
  spares: ['holdStone', 'hoard', 'keystone', 'relic', 'bedrock'] as string[],
  loot: TROLL_LOOT,
};

/**
 * The barracks (encounters plan, PR 2; owner: "You need to deploy troops or
 * defenses", "Maybe we add new resources you build for the battles like
 * guards and knights"). A camp part, built from the panel of a camp of level
 * `minLevel` or more for `cost` and 1 tap. It holds up to `capacity` troops.
 * One per camp; a fire or a raid takes it (and its troops) after the lantern.
 * All [Default].
 */
export const FRONTIER_BARRACKS = {
  minLevel: 2,
  capacity: 3,
  cost: [
    { item: 'wood', count: 30 },
    { item: 'stone', count: 30 },
  ] as ItemStack[],
};

/**
 * A guard (encounters plan, PR 2): hired at a barracks for `coins` and
 * `cost` (a sword, which the guard keeps) and 1 tap. In an encounter it is
 * deployed near its camp; each round it may step up to `steps` squares and
 * strike once a marauder beside it (the 8 squares round it). A marauder
 * coming for the camp that starts its turn beside a guard strikes the guard
 * and does not walk. After `hits` strikes the guard is wounded: it is out of
 * the fight, and rests `woundedShifts` shifts before it can be deployed
 * again (question 210). Each guard hired, resting ones too, eats `foodEach`
 * food whenever the crew eats (owner, on build 320: "I think we should still
 * have food upkeep"). All [Default].
 */
export const FRONTIER_GUARD: TroopDef = {
  name: 'Guard',
  coins: 30,
  cost: [{ item: 'sword', count: 1 }],
  steps: 5,
  hits: 3,
  strike: 1,
  range: 1,
  woundedShifts: 3,
  foodEach: 1,
};

/** A kind of troop (FRONTIER_TROOPS). */
export type TroopKind = 'guard' | 'archer' | 'knight' | 'dog';

/** What one kind of troop costs and can do. */
export interface TroopDef {
  /** Its name on the screen. */
  name: string;
  /** Coins to hire one... */
  coins: number;
  /** ...and the goods, which it keeps. */
  cost: ItemStack[];
  /**
   * Its movement radius: how many squares it can walk in its one move a
   * round (climbing costs more: FRONTIER_TACTICS), round whatever is
   * in its way (owner, on build 345: "Troops should have a radius of
   * movement per turn. 2-3 squares is way to small").
   */
  steps: number;
  /** Hits it takes before it is wounded. */
  hits: number;
  /** Hits one of its strikes takes off a marauder. */
  strike: number;
  /** How far it strikes: 1 is the 8 squares round it, 3 the 7 x 7 round it. */
  range: number;
  /** Shifts it rests when wounded. */
  woundedShifts: number;
  /** Food it eats whenever the crew eats. */
  foodEach: number;
}

/**
 * An archer (encounters plan, PR 3): hired at a barracks for coins, wood and
 * iron (its bow and arrows). It strikes a marauder up to `range` squares
 * away, so it can hurt one that cannot reach it; but one hit wounds it.
 * All [Default].
 */
export const FRONTIER_ARCHER: TroopDef = {
  name: 'Archer',
  coins: 40,
  cost: [
    { item: 'wood', count: 10 },
    { item: 'ironIngot', count: 2 },
  ],
  steps: 5,
  hits: 1,
  strike: 1,
  range: 3,
  woundedShifts: 3,
  foodEach: 1,
};

/**
 * A knight (encounters plan, PR 3; owner: "guards and knights"): hired at a
 * barracks for coins, a sword and iron for its armour. It steps further than
 * a guard, takes twice the hits and strikes twice as hard. All [Default].
 */
export const FRONTIER_KNIGHT: TroopDef = {
  name: 'Knight',
  coins: 80,
  cost: [
    { item: 'sword', count: 1 },
    { item: 'ironIngot', count: 4 },
  ],
  steps: 7,
  hits: 5,
  strike: 2,
  range: 1,
  woundedShifts: 3,
  foodEach: 1,
};

/**
 * A guard dog (owner, on build 367: "Let's have a level of camp defenses
 * come with guard dogs"; asked: "Fight as free troops"). It is not hired:
 * a camp's dogs come with its defenses (FRONTIER_DOGS), cost nothing and eat
 * nothing. In a fight it is deployed and ordered as any troop. It runs
 * further than a guard, and is weaker: it takes fewer hits. A beaten dog
 * rests `woundedShifts` shifts, as a wounded guard does. All [Default].
 */
export const FRONTIER_DOG: TroopDef = {
  name: 'Guard dog',
  coins: 0,
  cost: [],
  steps: 7,
  hits: 2,
  strike: 1,
  range: 1,
  woundedShifts: 2,
  foodEach: 0,
};

/**
 * Where guard dogs come from (owner, asked which level: "Stone wall, level
 * 2" [Decided]): a camp whose defenses are at level `defenseLevel` or more
 * has `count` dogs [Default], with no barracks needed.
 */
export const FRONTIER_DOGS = {
  defenseLevel: 2,
  count: 2,
};

/** Every kind of troop, in the order the screen lists them. A barracks holds FRONTIER_BARRACKS.capacity of the hired kinds in all. */
export const FRONTIER_TROOPS: Record<TroopKind, TroopDef> = {
  guard: FRONTIER_GUARD,
  archer: FRONTIER_ARCHER,
  knight: FRONTIER_KNIGHT,
  dog: FRONTIER_DOG,
};

/** The kinds of troop, in that order. */
export const TROOP_KINDS: TroopKind[] = ['guard', 'archer', 'knight', 'dog'];

/** The kinds hired at a barracks (a dog is not: FRONTIER_DOGS). */
export const HIRED_KINDS: TroopKind[] = ['guard', 'archer', 'knight'];

/**
 * The combat playtest (owner, on build 341: "We need a combat playtest APK";
 * asked: "Ready army, fights daily", started from a button in Options). A
 * prepared world for trying fights, not part of the game proper:
 * `createCombatPlaytest` (src/engine/frontier/playtest.ts) builds the first
 * camp up to `campLevel` with a barracks, a lantern, a watch tower, a pen holding
 * `penned` animals, the `troops` hired, and `barricades` barricades
 * `barricadeReach` squares out from the camp, and fills the store with
 * `inventory`. Then every morning brings one fight, from the first night,
 * drawn each night: the marauders' with chance `raidChance`, else a dragon's
 * (never both: owner, on build 361).
 */
export const FRONTIER_PLAYTEST = {
  raidChance: 0.5,
  campLevel: 3,
  penned: 4,
  troops: ['guard', 'archer', 'knight'] as TroopKind[],
  barricades: 4,
  barricadeReach: 3,
  /**
   * A pit `pitSide` squares square, dug `pitDepth` deep, its middle
   * `pitAway` squares from the camp's middle, so cave trolls (FRONTIER_TROLL)
   * come in the playtest too.
   */
  pitDepth: 12,
  pitSide: 7,
  pitAway: 8,
  inventory: [
    { item: 'wood', count: 300 },
    { item: 'stone', count: 300 },
    { item: 'clay', count: 100 },
    { item: 'grass', count: 200 },
    { item: 'apple', count: 200 },
    { item: 'hay', count: 60 },
    { item: 'animal', count: 12 },
    { item: 'coal', count: 60 },
    { item: 'ironIngot', count: 60 },
    { item: 'copperIngot', count: 30 },
    { item: 'lumber', count: 100 },
    { item: 'sword', count: 6 },
    { item: 'copperLantern', count: 2 },
    { item: 'coin', count: 1500 },
  ] as ItemStack[],
};

export const FRONTIER_RAID = {
  fromShift: 15,
  chance: 0.1,
  /** The chance of each strength, 1 first: [Default] 50%, 30%, 15% and 5%. */
  strengthChances: [0.5, 0.3, 0.15, 0.05],
  stealShare: 0.1,
  upgradesPerShortfall: 2,
  /**
   * Levels of defenses a camp loses for each marauder they turn away (owner,
   * on build 385: "Maybe marauders damage your defenses ... if they reach it.
   * There still should be a reason to turn marauders away before they reach
   * your camp"). So a level turns one marauder away once, and troops that
   * beat them on the way keep the walls whole.
   */
  defenseLostPerTurnedAway: 1,
  /** What they never take: coins (question 190) and tools. */
  neverStolen: [
    'coin',
    // The family's own (owner, after the 0.28.0 build).
    'relic',
    'keystone',
    'pump',
    'sword',
    'drill',
    'auger',
    'steelDrill',
    'ironPickaxe',
    'axe',
    'miner',
    'blastingCharge',
    'copperLantern',
    'campKit',
    'smelterKit2',
    'smelterKit3',
  ] as ItemId[],
};

/**
 * Relics and keystones (owner, after the 0.14.0 build, question 197: "Add
 * relics and key stones"). The old game never placed them (its generation
 * left them for a later milestone), so the tier-3 contracts that ask for
 * them could never be filled. Each world gets `relics` relics at depth
 * `relicFromDepth` or more and `keystones` keystones at depth
 * `keystoneFromDepth` or more, in solid rock away from pockets, placed with
 * a generator of their own drawn from the seed. The steel drill mines them.
 */
export const FRONTIER_TREASURE = {
  relics: 8,
  relicFromDepth: 12,
  keystones: 2,
  keystoneFromDepth: 20,
};

/**
 * The old hold (owner, on build 297: "Let's bury the old hold in each run. A
 * stone ruin with treasure inside."; decision note 0103; hold.ts). Every
 * world has one: a box of old masonry `size` squares across, its roof at a
 * depth drawn from `roofDepth` (asked: "very deep, about 22-28"), with
 * `roomLayers` layers of rooms between roof and floor, at least `edge`
 * squares from the map's edge. Each cell of its roof and walls has fallen
 * to rubble with chance `breachChance`. Its rooms are full of silt: dirt,
 * and clay with chance `siltClayChance`. In it (asked: "keystones + some
 * heirlooms + a hoard"): `keystones` of FRONTIER_TREASURE's keystones, in
 * its end walls; `heirlooms` of the heirlooms; `hoards` hoards (the block
 * `hoard`, whose coins are in src/data/blocks.ts); and one of each of
 * `gems`. The heirlooms and keystones not in the hold are scattered as
 * before. Its masonry needs a drill (FRONTIER_DRILL). Nothing on the
 * surface shows where it is: a prospector's hut points at it (asked).
 * Every number is a [Default].
 */
export const FRONTIER_HOLD = {
  size: { x: 9, y: 7 },
  roofDepth: [22, 23] as [number, number],
  roomLayers: 4,
  edge: 3,
  breachChance: 0.12,
  siltClayChance: 0.3,
  keystones: 2,
  heirlooms: 4,
  hoards: 2,
  gems: ['ruby', 'sapphire', 'emerald'] as BlockId[],
};

/**
 * The family's heirlooms (owner, after the 0.28.0 build; asked, the relics
 * renamed): the names of the FRONTIER_TREASURE.relics heirlooms, in the
 * order they are brought up. The item is still 'relic'.
 */
export const FRONTIER_HEIRLOOMS: string[] = [
  'Grandfather’s pocket watch',
  'The family seal',
  'Grandmother’s wedding ring',
  'The hall’s silver bell',
  'The founder’s pick',
  'The family ledger',
  'A locket with two portraits',
  'The old hall’s door key',
];

/**
 * More ores and three gems (owner, after the 0.28.0 build: "Let's do the ores
 * and three gems"). The old game's generation places none of them; each
 * frontier world gets, for each entry, `veins` veins of `block`, each
 * `minSize` to `maxSize` cells grown through plain rock between depth
 * `fromDepth` and `toDepth`, placed with a generator of their own drawn from
 * the seed (as FRONTIER_COAL's seams are). Tin lies with iron and copper;
 * silver and gold deeper; the gems are single cells in the deep.
 */
export const FRONTIER_ORES: {
  block: BlockId;
  veins: number;
  minSize: number;
  maxSize: number;
  fromDepth: number;
  toDepth: number;
}[] = [
  { block: 'tinOre', veins: 30, minSize: 4, maxSize: 8, fromDepth: 4, toDepth: 11 },
  { block: 'silverOre', veins: 20, minSize: 3, maxSize: 6, fromDepth: 12, toDepth: 24 },
  { block: 'goldOre', veins: 14, minSize: 2, maxSize: 5, fromDepth: 16, toDepth: 31 },
  { block: 'ruby', veins: 14, minSize: 1, maxSize: 1, fromDepth: 14, toDepth: 31 },
  { block: 'sapphire', veins: 12, minSize: 1, maxSize: 1, fromDepth: 18, toDepth: 31 },
  { block: 'emerald', veins: 10, minSize: 1, maxSize: 1, fromDepth: 22, toDepth: 31 },
];

/**
 * More coal (owner, after the 0.16.0 build: "We need to add more coal. It
 * takes a lot to smelt all the ingots you need for things."). The old game's
 * generation gives a world only 52 to 103 coal; each frontier world gets
 * `extraSeams` more seams of coal, each `minSize` to `maxSize` blocks grown
 * through plain rock, between depth `fromDepth` and `toDepth` (where a level-2
 * camp mines it; never at the surface), placed with a generator of their own
 * drawn from the seed.
 */
export const FRONTIER_COAL = {
  extraSeams: 25,
  minSize: 4,
  maxSize: 9,
  fromDepth: 1,
  toDepth: 11,
};

/**
 * Deeper veins (owner, on build 387, after a count of what a run mines: "Do
 * the suggested and even more coal at the deeper depths. We need more coal
 * for smelting all the ore."). Each world gets these on top of the veins
 * above, grown the same way through plain rock, with a generator of their
 * own drawn from the seed, so nothing that was there before moves.
 * - Coal below the working ores. A smelter burns 1 coal for every 2 ore, and
 *   a world held about 240 coal for about 1,200 iron, copper and tin: these
 *   seams bring it to about 750.
 * - A little crystal and silver from depth 9, so they are met beside the
 *   working ores (depth 4 to 11) before the deep.
 * - About twice the crystal, silver and platinum ('unstableOre') at depth 12
 *   to 19, which held about 190 of them in 8,000 blocks.
 */
export const FRONTIER_DEEP_VEINS: {
  block: BlockId;
  veins: number;
  minSize: number;
  maxSize: number;
  fromDepth: number;
  toDepth: number;
}[] = [
  { block: 'coalSeam', veins: 80, minSize: 4, maxSize: 9, fromDepth: 12, toDepth: 24 },
  { block: 'crystal', veins: 5, minSize: 2, maxSize: 3, fromDepth: 9, toDepth: 11 },
  { block: 'silverOre', veins: 5, minSize: 2, maxSize: 3, fromDepth: 9, toDepth: 11 },
  { block: 'crystal', veins: 25, minSize: 2, maxSize: 5, fromDepth: 12, toDepth: 19 },
  { block: 'silverOre', veins: 14, minSize: 3, maxSize: 6, fromDepth: 12, toDepth: 19 },
  { block: 'unstableOre', veins: 12, minSize: 2, maxSize: 4, fromDepth: 12, toDepth: 19 },
];

/** An accomplishment: what the list calls it, how it is earned, and the family glory it is worth. */
export interface FrontierFeat {
  /** A short name for code, saves and tests: 'second-camp'. */
  id: string;
  name: string;
  /** How it is earned, for the list. */
  how: string;
  glory: number;
}

/**
 * The accomplishments of a run (owner, after the 0.26.0 build: "We also need
 * a accomplishment system"; asked: per run, each worth family glory). Each is
 * earned once a run; the engine's feats.ts says when. Every number is a
 * [Default].
 */
export const FRONTIER_FEATS: FrontierFeat[] = [
  { id: 'second-camp', name: 'A light in the dark', how: 'Place a second camp.', glory: 5 },
  { id: 'level-2', name: 'Putting down roots', how: 'Upgrade a camp to level 2.', glory: 5 },
  { id: 'level-3', name: 'A proper camp', how: 'Upgrade a camp to level 3.', glory: 10 },
  { id: 'level-4', name: 'The hold stands again', how: 'Upgrade a camp to level 4.', glory: 20 },
  { id: 'smelter', name: 'Fire in the forge', how: 'Build a smelter.', glory: 5 },
  { id: 'first-contract', name: 'Open for trade', how: 'Deliver a contract.', glory: 5 },
  { id: 'contracts-5', name: 'A name in the towns', how: 'Deliver 5 contracts.', glory: 10 },
  { id: 'contracts-15', name: 'Trusted', how: 'Deliver 15 contracts.', glory: 20 },
  { id: 'depth-10', name: 'Into the old workings', how: 'Dig a square 10 deep.', glory: 10 },
  { id: 'depth-20', name: 'The deep hall', how: 'Dig a square 20 deep.', glory: 25 },
  { id: 'deep-camp', name: 'A camp below', how: 'Place a deep camp.', glory: 15 },
  { id: 'worker', name: 'Hands for hire', how: 'Hire a worker at a work camp.', glory: 10 },
  { id: 'full-crew', name: 'A full crew', how: 'Have 6 miners.', glory: 15 },
  {
    id: 'dragon-slayer',
    name: 'Dragon-slayer',
    how: 'Beat a dragon with your troops.',
    glory: 15,
  },
  { id: 'raid-repelled', name: 'Not this time', how: 'Turn marauders away.', glory: 10 },
  { id: 'fortress', name: 'Never again', how: 'Build a camp a fortress.', glory: 20 },
  { id: 'coins-500', name: 'A full purse', how: 'Hold 500 coins.', glory: 10 },
  { id: 'coins-2000', name: 'The family fortune', how: 'Hold 2,000 coins.', glory: 30 },
  {
    id: 'first-relic',
    name: 'What was ours',
    how: 'Bring up one of the family’s heirlooms.',
    glory: 20,
  },
  { id: 'keystone', name: 'The keystone', how: 'Bring up a keystone of the old hall.', glory: 40 },
  {
    id: 'both-keystones',
    name: 'The hall’s two keystones',
    how: `Bring up both keystones of the old hall.`,
    glory: 40,
  },
  {
    id: 'hoard',
    name: 'The hold’s hoard',
    how: 'Open a hoard in the old hold.',
    glory: 30,
  },
  {
    id: 'all-relics',
    name: 'Everything we left',
    how: `Bring up all ${FRONTIER_TREASURE.relics} of the family’s heirlooms.`,
    glory: 60,
  },
  {
    id: 'finished',
    name: 'Before the pass closed',
    how: 'See the run through to its last shift.',
    glory: 20,
  },
];

/**
 * The family's standing for a run's glory (the sum of its accomplishments'):
 * the last entry whose `glory` the run has reached. [Default]
 */
export const FRONTIER_STANDINGS: { glory: number; name: string }[] = [
  { glory: 0, name: 'Forgotten' },
  { glory: 30, name: 'Remembered' },
  { glory: 90, name: 'Respected' },
  { glory: 170, name: 'Renowned' },
  { glory: 260, name: 'Restored' },
];
