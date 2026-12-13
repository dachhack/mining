// The new game's world, generated from a seed (plan A1). This is Lab 2's
// generation (src/app/lab/campWorld.ts and surface.ts), moved into the
// engine: the same seed gives the same world as Lab 2 does (a unit test
// checks 50 seeds). The numbers are in src/data/frontier.ts.

import { noRapport } from './rapport';
import type { FrontierRapport } from './rapport';
import { BLOCKS, CONTRACT_IDS, DEFAULT_LOADOUT_ID } from '../../data';
import type { BlockId } from '../../data';
import {
  FRONTIER_NEW_CAMP_COST,
  FRONTIER_SHIFT,
  FRONTIER_SURFACE,
  FRONTIER_COAL,
  FRONTIER_DEEP_VEINS,
  FRONTIER_HOLD,
  FRONTIER_ORES,
  FRONTIER_START_REACH,
  FRONTIER_START_WOOD,
  FRONTIER_TREASURE,
} from '../../data/frontier';
import { createRun } from '../index';
import { createRng, nextFloat } from '../rng';
import type { RngState } from '../rng';
import { blockAt, gasAt, lavaAt, setBlock, waterAt } from '../state';
import type { GameState } from '../state';
import { CAMP_HALF_SIZE, campRadius, footprintOf, inCircle, inFootprint, seenWith } from './camps';
import {
  APPLE_TREE,
  FRONTIER_STATE_VERSION,
  GRASS,
  NO_FEATURE,
  TREE,
  isTree,
  noHazards,
} from './state';
import { holdBox, inHoldBox, placeHold } from './hold';
import type { HoldBox } from './hold';
import type { Feature, FrontierAnimal, FrontierCamp, FrontierState } from './state';

/**
 * The surface's generator is seeded from the world's seed mixed with this
 * fixed number, so it is not the same sequence as the cube's. (Lab 2 used
 * the same number, so the same seed gives the same surface.)
 */
const SURFACE_SEED_MIX = 0x51ab5eed;

/** The index of square (x, y) in the per-square lists (row by row). */
function squareIndex(cube: GameState, x: number, y: number): number {
  return x + cube.size.x * y;
}

/** A whole number from `low` to `high`, both included. Advances `rng`. */
function between(rng: RngState, low: number, high: number): number {
  return low + Math.floor(nextFloat(rng) * (high - low + 1));
}

/**
 * The game's cube for `seed`, made Lab 2's: no timber-root anywhere (it
 * becomes `FRONTIER_SURFACE.timberRootBecomes`, dirt; owner: "Let's get rid
 * of the roots square"). No coal at the surface is already the game's own
 * rule. `createRun` makes a fresh cube, so changing it changes nothing else.
 */
function frontierCube(seed: number): GameState {
  const contractId = CONTRACT_IDS[0];
  if (contractId === undefined) {
    throw new Error('the data lists no contract');
  }
  const cube = createRun(seed, contractId, DEFAULT_LOADOUT_ID);
  const root = BLOCKS.timberRoot.code;
  const becomes = BLOCKS[FRONTIER_SURFACE.timberRootBecomes].code;
  for (let i = 0; i < cube.blocks.length; i += 1) {
    if (cube.blocks[i] === root) {
      cube.blocks[i] = becomes;
    }
  }
  // The old hold's box is kept clear of scattered treasure, coal and ore;
  // then the hold is built in it (hold.ts).
  const hold = holdBox(seed, cube.size);
  placeTreasure(cube, seed, hold);
  placeCoal(cube, seed, hold);
  placeOres(cube, seed, hold);
  placeDeepVeins(cube, seed, hold);
  placeHold(cube, seed);
  return cube;
}

/** The extra coal's own generator is seeded from the world's seed mixed with this. */
const COAL_SEED_MIX = 0x3c0a1f17;
/** So is the generator of the ores and gems of FRONTIER_ORES. */
const ORES_SEED_MIX = 0x51e7a2b9;

/**
 * Grow `veins` veins of block `code` in `cube`: each from a cell of plain
 * rock (dirt, stone or hard rock) between its depths, holding no water, lava
 * or gas, spreading through face neighbours of the same kind until it has
 * its size (or can spread no further). Drawn from `rng`.
 */
function growVeins(
  cube: GameState,
  rng: RngState,
  code: number,
  veins: { veins: number; minSize: number; maxSize: number; fromDepth: number; toDepth: number },
  hold: HoldBox,
): void {
  const plain = new Set((['stone', 'hardRock', 'dirt'] as BlockId[]).map((id) => BLOCKS[id].code));
  const { minSize, maxSize, fromDepth, toDepth } = veins;
  const fits = (pos: { x: number; y: number; z: number }): boolean =>
    pos.x >= 0 &&
    pos.y >= 0 &&
    pos.x < cube.size.x &&
    pos.y < cube.size.y &&
    pos.z >= fromDepth &&
    pos.z <= toDepth &&
    pos.z < cube.size.z &&
    !inHoldBox(hold, pos) &&
    plain.has(blockAt(cube, pos)) &&
    waterAt(cube, pos) === 0 &&
    gasAt(cube, pos) === 0 &&
    lavaAt(cube, pos) === 0;
  const steps = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ] as const;
  for (let vein = 0; vein < veins.veins; vein += 1) {
    const size = minSize + Math.floor(nextFloat(rng) * (maxSize - minSize + 1));
    let start: { x: number; y: number; z: number } | null = null;
    for (let tries = 0; tries < 200 && start === null; tries += 1) {
      const pos = {
        x: Math.floor(nextFloat(rng) * cube.size.x),
        y: Math.floor(nextFloat(rng) * cube.size.y),
        z: fromDepth + Math.floor(nextFloat(rng) * (toDepth - fromDepth + 1)),
      };
      if (fits(pos)) start = pos;
    }
    if (start === null) continue;
    const cells = [start];
    setBlock(cube, start, code);
    for (let tries = 0; cells.length < size && tries < size * 20; tries += 1) {
      const from = cells[Math.floor(nextFloat(rng) * cells.length)] ?? start;
      const [dx, dy, dz] = steps[Math.floor(nextFloat(rng) * steps.length)] ?? [1, 0, 0];
      const pos = { x: from.x + dx, y: from.y + dy, z: from.z + dz };
      if (!fits(pos)) continue;
      setBlock(cube, pos, code);
      cells.push(pos);
    }
  }
}

/** The deeper veins' own generator (FRONTIER_DEEP_VEINS) is seeded from the world's seed mixed with this. */
const DEEP_VEINS_SEED_MIX = 0x2d94c6e3;

/**
 * Put FRONTIER_DEEP_VEINS' coal, crystal, silver and platinum into `cube`
 * (owner, on build 387), drawn from the seed. It runs after the coal and the
 * ores and grows only through plain rock, so it moves none of them.
 */
function placeDeepVeins(cube: GameState, seed: number, hold: HoldBox): void {
  const rng = createRng((seed ^ DEEP_VEINS_SEED_MIX) >>> 0);
  for (const vein of FRONTIER_DEEP_VEINS) growVeins(cube, rng, BLOCKS[vein.block].code, vein, hold);
}

/** Put FRONTIER_ORES' ores and gems into `cube` (owner, after the 0.28.0 build), drawn from the seed. */
function placeOres(cube: GameState, seed: number, hold: HoldBox): void {
  const rng = createRng((seed ^ ORES_SEED_MIX) >>> 0);
  for (const ore of FRONTIER_ORES) growVeins(cube, rng, BLOCKS[ore.block].code, ore, hold);
}

/**
 * Grow FRONTIER_COAL's extra seams of coal in `cube`: each from a cell of
 * plain rock (dirt, stone or hard rock) between its depths, holding no water,
 * lava or gas, spreading through face neighbours of the same kind until it
 * has its size (or can spread no further). Drawn from the seed.
 */
function placeCoal(cube: GameState, seed: number, hold: HoldBox): void {
  const rng = createRng((seed ^ COAL_SEED_MIX) >>> 0);
  growVeins(
    cube,
    rng,
    BLOCKS.coalSeam.code,
    { ...FRONTIER_COAL, veins: FRONTIER_COAL.extraSeams },
    hold,
  );
}

/**
 * The treasure's own generator is seeded from the world's seed mixed with
 * this fixed number, so it does not change the cube's or the surface's.
 */
const TREASURE_SEED_MIX = 0x7e1c5a3d;

/**
 * Put FRONTIER_TREASURE's relics and keystones into `cube` (question 197):
 * each in a solid cell of stone, hard rock or dirt at its depth or deeper,
 * holding no water, lava or gas, drawn from the seed. A cell drawn that does
 * not qualify is drawn again (up to a bound, so a strange cube cannot loop).
 */
function placeTreasure(cube: GameState, seed: number, hold: HoldBox): void {
  const rng = createRng((seed ^ TREASURE_SEED_MIX) >>> 0);
  const plain = new Set((['stone', 'hardRock', 'dirt'] as BlockId[]).map((id) => BLOCKS[id].code));
  const place = (code: number, count: number, fromDepth: number): void => {
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 200; tries += 1) {
      const x = Math.floor(nextFloat(rng) * cube.size.x);
      const y = Math.floor(nextFloat(rng) * cube.size.y);
      const z = fromDepth + Math.floor(nextFloat(rng) * (cube.size.z - fromDepth));
      const pos = { x, y, z };
      if (!plain.has(blockAt(cube, pos)) || inHoldBox(hold, pos)) continue;
      if (waterAt(cube, pos) > 0 || gasAt(cube, pos) > 0 || lavaAt(cube, pos) > 0) continue;
      setBlock(cube, pos, code);
      placed += 1;
    }
  };
  // The hold has some of them (FRONTIER_HOLD); the rest are scattered.
  place(
    BLOCKS.relic.code,
    Math.max(0, FRONTIER_TREASURE.relics - FRONTIER_HOLD.heirlooms),
    FRONTIER_TREASURE.relicFromDepth,
  );
  place(
    BLOCKS.keystone.code,
    Math.max(0, FRONTIER_TREASURE.keystones - FRONTIER_HOLD.keystones),
    FRONTIER_TREASURE.keystoneFromDepth,
  );
}

/** What the surface generator gives: the plants, apples, clay cells, animals and the generator after them. */
interface SurfaceDraw {
  features: Feature[];
  apples: number[];
  /** Cube cells (index x + X * (y + Y * z)) that are clay. */
  clay: number[];
  /** Squares (index x + X * y) whose top block becomes dirt: stone under a forest or a path. */
  soil: number[];
  /** True on the squares of the paths, row by row. */
  paths: boolean[];
  animals: FrontierAnimal[];
  rng: RngState;
}

/** True if an animal could stand on square (x, y): on the map, at ground level, no tree, no other animal. */
export function walkable(
  cube: GameState,
  features: Feature[],
  animals: FrontierAnimal[],
  x: number,
  y: number,
): boolean {
  if (x < 0 || y < 0 || x >= cube.size.x || y >= cube.size.y) {
    return false;
  }
  const feature = features[squareIndex(cube, x, y)];
  if (isTree(feature)) {
    return false;
  }
  if (blockAt(cube, { x, y, z: 0 }) === BLOCKS.air.code) {
    return false; // the top layer is gone: a pit, however shallow
  }
  return !animals.some((a) => a.x === x && a.y === y);
}

/**
 * The surface of `cube` on `seed`, in Lab 2's order: trees in clumps, apple
 * trees, grass, all only on dirt; squares in `clear` (the first camp's 3 x 3)
 * cleared; clay blobs in the layers just under the ground; then the animals,
 * the first one on an open square of `home` (the first camp's ring) if given.
 */
function drawSurface(
  cube: GameState,
  seed: number,
  clear: { x: number; y: number }[] = [],
  home: { x: number; y: number }[] = [],
): SurfaceDraw {
  const width = cube.size.x;
  const height = cube.size.y;
  const rng = createRng((seed ^ SURFACE_SEED_MIX) >>> 0);
  const s = FRONTIER_SURFACE;
  const features: Feature[] = new Array<Feature>(width * height).fill(NO_FEATURE);
  const apples = new Array<number>(width * height).fill(0);
  // Plants grow only on some top blocks (dirt): never on stone, coal or other rock.
  const growOn = new Set<number>(s.plantsGrowOn.map((id) => BLOCKS[id].code));
  // Squares a forest or a path may turn to soil (dirt on top): see `soilFrom`.
  const soilFrom = new Set<number>(s.soilFrom.map((id) => BLOCKS[id].code));
  const soil = new Set<number>();
  /** True if a forest or a path can have square (x, y): it is dirt, or becomes it. */
  const claim = (x: number, y: number): boolean => {
    const top = blockAt(cube, { x, y, z: 0 });
    if (growOn.has(top)) return true;
    if (!soilFrom.has(top)) return false;
    soil.add(x + width * y);
    return true;
  };
  const fertile = (x: number, y: number): boolean =>
    soil.has(x + width * y) || growOn.has(blockAt(cube, { x, y, z: 0 }));

  // Forests. Each grows from a random square: again and again a random
  // square of the forest is taken and one of its four neighbours joins, which
  // gives a ragged, solid shape. Then most of its squares get a tree.
  const steps = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];
  for (let i = 0; i < s.forests; i += 1) {
    const size = between(rng, s.forestMinSquares, s.forestMaxSquares);
    const forest = [between(rng, 0, width - 1) + width * between(rng, 0, height - 1)];
    const inForest = new Set<number>(forest);
    // The bound on tries only guards a forest hemmed in by the map's edge.
    for (let tries = 0; forest.length < size && tries < size * 20; tries += 1) {
      const from = forest[between(rng, 0, forest.length - 1)] ?? 0;
      const step = steps[between(rng, 0, steps.length - 1)] ?? { dx: 0, dy: 0 };
      const x = (from % width) + step.dx;
      const y = Math.floor(from / width) + step.dy;
      if (x < 0 || y < 0 || x >= width || y >= height || inForest.has(x + width * y)) continue;
      inForest.add(x + width * y);
      forest.push(x + width * y);
    }
    for (const square of forest) {
      const x = square % width;
      const y = Math.floor(square / width);
      if (nextFloat(rng) < s.forestTreeChance && claim(x, y)) {
        features[square] = TREE;
      }
    }
  }
  // A few trees alone.
  for (let i = 0; i < s.loneTrees; i += 1) {
    const x = between(rng, 0, width - 1);
    const y = between(rng, 0, height - 1);
    if (fertile(x, y)) features[x + width * y] = TREE;
  }
  // Paths of bare dirt, from one edge to the opposite one: the even ones
  // left to right, the odd ones top to bottom. Each step goes a square
  // sideways (towards where the path will end, 2 times in 3) or a square on.
  const onPath = new Set<number>();
  for (let i = 0; i < s.paths; i += 1) {
    const across = i % 2 === 0; // left to right
    const long = across ? width : height; // squares along the way
    const wide = across ? height : width; // squares from side to side
    let side = between(rng, 2, wide - 3);
    const endSide = between(rng, 2, wide - 3);
    let along = 0;
    // The bound on steps only guards against a walk that never ends.
    for (let moves = 0; along < long && moves < long * 10; moves += 1) {
      const x = across ? along : side;
      const y = across ? side : along;
      if (claim(x, y)) onPath.add(x + width * y);
      if (nextFloat(rng) < s.pathTurnChance) {
        const towards = side === endSide ? 0 : side < endSide ? 1 : -1;
        const turn =
          towards !== 0 && nextFloat(rng) < 2 / 3 ? towards : nextFloat(rng) < 0.5 ? 1 : -1;
        side = Math.max(0, Math.min(wide - 1, side + turn));
      } else {
        along += 1;
      }
    }
  }
  for (const square of onPath) features[square] = NO_FEATURE;
  // Apple trees, one by one, on fertile squares with nothing yet and off the
  // first camp's 3 x 3, drawn until there are `appleTrees` of them (owner,
  // after the 0.23.0 build: "Let's do a floor of 10"; until engine 0.24.0
  // each of 10 draws placed one only if its square was free, 2 to 9 in all).
  // The cap on draws only guards a map with too little free dirt.
  const cleared = new Set(clear.map((sq) => sq.x + width * sq.y));
  let appleTrees = 0;
  for (let tries = 0; appleTrees < s.appleTrees && tries < width * height * 4; tries += 1) {
    const x = between(rng, 0, width - 1);
    const y = between(rng, 0, height - 1);
    const i = x + width * y;
    if (features[i] === NO_FEATURE && fertile(x, y) && !cleared.has(i) && !onPath.has(i)) {
      features[i] = APPLE_TREE;
      apples[i] = s.applesPerTree;
      appleTrees += 1;
    }
  }
  // Grass on most of what is left.
  for (let i = 0; i < features.length; i += 1) {
    if (
      features[i] === NO_FEATURE &&
      !onPath.has(i) &&
      nextFloat(rng) < s.grassChance &&
      fertile(i % width, Math.floor(i / width))
    ) {
      features[i] = GRASS;
    }
  }
  for (const sq of clear) {
    features[sq.x + width * sq.y] = NO_FEATURE;
    apples[sq.x + width * sq.y] = 0;
  }

  // Clay: blobs that turn dirt and stone into clay in the layers just under the surface.
  const clay = new Set<number>();
  const soft = new Set<number>([BLOCKS.dirt.code, BLOCKS.stone.code]);
  for (let i = 0; i < s.clayBlobs; i += 1) {
    const cx = between(rng, 0, width - 1);
    const cy = between(rng, 0, height - 1);
    const cz = between(rng, s.clayFirstLayer, s.clayLastLayer);
    const r = s.clayBlobRadius;
    for (
      let z = Math.max(s.clayFirstLayer, cz - 1);
      z <= Math.min(s.clayLastLayer, cz + 1);
      z += 1
    ) {
      for (let y = Math.max(0, cy - r); y <= Math.min(height - 1, cy + r); y += 1) {
        for (let x = Math.max(0, cx - r); x <= Math.min(width - 1, cx + r); x += 1) {
          const inside = (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 * 4 <= r * r + r;
          if (inside && soft.has(blockAt(cube, { x, y, z }))) {
            clay.add(x + width * (y + height * z));
          }
        }
      }
    }
  }

  // The animals, on open ground outside `clear`; the first one in `home`, if given.
  const animals: FrontierAnimal[] = [];
  const homeOpen = home.filter(
    (sq) =>
      !clear.some((c) => c.x === sq.x && c.y === sq.y) && walkable(cube, features, [], sq.x, sq.y),
  );
  let nextId = 1;
  for (let tries = 0; animals.length < s.animals && tries < 1000; tries += 1) {
    const a = nextFloat(rng);
    const b = nextFloat(rng);
    // The animal's first rest (Lab 2 drew its first step time here, so the sequence is as it was).
    const [restLow, restHigh] = s.animalRestTaps;
    const restTaps = restLow + Math.floor(nextFloat(rng) * (restHigh - restLow + 1));
    const inHome = animals.length === 0 ? homeOpen[Math.floor(a * homeOpen.length)] : undefined;
    const x = inHome?.x ?? Math.floor(a * width);
    const y = inHome?.y ?? Math.floor(b * height);
    const blocked = clear.some((sq) => sq.x === x && sq.y === y);
    if (!blocked && walkable(cube, features, animals, x, y)) {
      animals.push({ id: nextId, x, y, restTaps });
      nextId += 1;
    }
  }
  // A path square is one still bare at the end (an apple tree may have taken one).
  const paths = features.map((f, i) => onPath.has(i) && f === NO_FEATURE);
  return { features, apples, clay: [...clay], soil: [...soil], paths, animals, rng };
}

/**
 * What the surface inside a ring of `radius` around (x, y) gives when all of
 * it is taken, leaving out the 3 x 3 a camp would stand on: wood from trees
 * and apple trees, grass from tufts.
 */
function surfaceGains(
  cube: GameState,
  features: Feature[],
  x: number,
  y: number,
  radius: number,
): Map<string, number> {
  let trees = 0;
  let tufts = 0;
  for (let sy = Math.max(0, y - radius); sy <= Math.min(cube.size.y - 1, y + radius); sy += 1) {
    for (let sx = Math.max(0, x - radius); sx <= Math.min(cube.size.x - 1, x + radius); sx += 1) {
      if (!inCircle(x, y, radius, sx, sy) || inFootprint(x, y, sx, sy)) {
        continue;
      }
      const feature = features[squareIndex(cube, sx, sy)];
      if (isTree(feature)) trees += 1;
      if (feature === GRASS) tufts += 1;
    }
  }
  return new Map([
    ['wood', trees * FRONTIER_SURFACE.woodPerTree],
    ['grass', tufts * FRONTIER_SURFACE.grassPerTuft],
  ]);
}

/**
 * Where the free first camp goes: among the 3 x 3 patches centred within
 * `FRONTIER_START_REACH` squares of the middle, first those whose ring holds
 * enough wood and grass for a new camp, then the one with the most dirt on
 * top, then the nearest the middle. Ties go to the patch met first, row by
 * row, so the choice is the same every time.
 */
export function startSquare(cube: GameState, features: Feature[]): { x: number; y: number } {
  const midX = (cube.size.x - 1) / 2;
  const midY = (cube.size.y - 1) / 2;
  const h = CAMP_HALF_SIZE;
  const radius = campRadius(1);
  let best = { x: Math.floor(midX), y: Math.floor(midY) };
  let bestPays = -1;
  let bestDirt = -1;
  let bestDistance = Infinity;
  for (let y = h; y < cube.size.y - h; y += 1) {
    for (let x = h; x < cube.size.x - h; x += 1) {
      const distance = (x - midX) ** 2 + (y - midY) ** 2;
      if (distance > FRONTIER_START_REACH ** 2) {
        continue;
      }
      const gains = surfaceGains(cube, features, x, y, radius);
      const pays = FRONTIER_NEW_CAMP_COST.every(
        (stack) => (gains.get(stack.item) ?? 0) >= stack.count,
      )
        ? 1
        : 0;
      const dirt = footprintOf(x, y).filter(
        (sq) => blockAt(cube, { x: sq.x, y: sq.y, z: 0 }) === BLOCKS.dirt.code,
      ).length;
      const better =
        pays > bestPays ||
        (pays === bestPays && (dirt > bestDirt || (dirt === bestDirt && distance < bestDistance)));
      if (better) {
        best = { x, y };
        bestPays = pays;
        bestDirt = dirt;
        bestDistance = distance;
      }
    }
  }
  return best;
}

/**
 * Trees added to the first camp's ring until it holds FRONTIER_START_WOOD
 * wood (owner, on build 341: "at least 25 wood available within the range of
 * the first camp"). The camp stays where `startSquare` puts it, so nothing
 * else about the start changes. A tree goes on an empty square of the ring (no plant, no
 * animal, not the camp's 3 x 3) whose ground is dirt or can become it,
 * beside the trees already there first so the forest looks grown, then the
 * square farthest from the camp, then row by row. It changes `features` and
 * the cube's top layer, and draws nothing from the generator.
 */
function plantStartWood(
  cube: GameState,
  features: Feature[],
  animals: FrontierAnimal[],
  start: { x: number; y: number },
): void {
  const width = cube.size.x;
  const radius = campRadius(1);
  const growOn = new Set<number>(FRONTIER_SURFACE.plantsGrowOn.map((id) => BLOCKS[id].code));
  const soilFrom = new Set<number>(FRONTIER_SURFACE.soilFrom.map((id) => BLOCKS[id].code));
  const isTreeAt = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < cube.size.y && isTree(features[x + width * y]);
  const neighbours = (x: number, y: number): number =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].filter(([dx, dy]) => isTreeAt(x + (dx ?? 0), y + (dy ?? 0))).length;
  let wood = surfaceGains(cube, features, start.x, start.y, radius).get('wood') ?? 0;
  while (wood < FRONTIER_START_WOOD) {
    let best: { x: number; y: number } | null = null;
    let bestBeside = -1;
    let bestFar = -1;
    for (
      let y = Math.max(0, start.y - radius);
      y <= Math.min(cube.size.y - 1, start.y + radius);
      y += 1
    ) {
      for (
        let x = Math.max(0, start.x - radius);
        x <= Math.min(width - 1, start.x + radius);
        x += 1
      ) {
        if (!inCircle(start.x, start.y, radius, x, y) || inFootprint(start.x, start.y, x, y))
          continue;
        if (features[x + width * y] !== NO_FEATURE) continue;
        if (animals.some((a) => a.x === x && a.y === y)) continue;
        const top = blockAt(cube, { x, y, z: 0 });
        if (!growOn.has(top) && !soilFrom.has(top)) continue;
        const beside = neighbours(x, y);
        const far = (x - start.x) ** 2 + (y - start.y) ** 2;
        if (beside > bestBeside || (beside === bestBeside && far > bestFar)) {
          best = { x, y };
          bestBeside = beside;
          bestFar = far;
        }
      }
    }
    // No square left to plant on: the ring keeps what it has.
    if (best === null) return;
    const square = best.x + width * best.y;
    features[square] = TREE;
    cube.blocks[square] = BLOCKS.dirt.code; // layer 0: the cell's index is the square's
    wood += FRONTIER_SURFACE.woodPerTree;
  }
}

/**
 * A new world on `seed`: the game's cube made the new game's (no
 * timber-root, clay in the layers under the ground), its surface (grass,
 * trees, apple trees, animals), and one free level-1 camp near the middle on
 * a patch whose ring pays for the next camp. The same seed always gives the
 * same world, and it is the world Lab 2 opens on that seed. `rapport` is
 * what earlier runs handed on (rapport.ts `keptRapport`); none if not given.
 */
export function createFrontier(seed: number, rapport?: FrontierRapport): FrontierState {
  const cube = frontierCube(seed);
  // First a plain surface, to choose where the first camp goes. Its forests
  // and paths make their ground soil (the same squares on the second draw:
  // what they claim does not depend on the camp).
  const plain = drawSurface(cube, seed);
  for (const square of plain.soil) {
    cube.blocks[square] = BLOCKS.dirt.code; // layer 0: the cell's index is the square's
  }
  const start = startSquare(cube, plain.features);
  // ...then again, keeping the camp's 3 x 3 clear and starting the first
  // animal inside its ring.
  const ring: { x: number; y: number }[] = [];
  const r = campRadius(1);
  for (let y = start.y - r; y <= start.y + r; y += 1) {
    for (let x = start.x - r; x <= start.x + r; x += 1) {
      if (inCircle(start.x, start.y, r, x, y)) ring.push({ x, y });
    }
  }
  const surface = drawSurface(cube, seed, footprintOf(start.x, start.y), ring);
  // Clay becomes real blocks of the cube.
  for (const cell of surface.clay) {
    cube.blocks[cell] = BLOCKS.clay.code;
  }
  // The first camp has its starting wood within reach.
  plantStartWood(cube, surface.features, surface.animals, start);
  const camps: FrontierCamp[] = [
    {
      id: 1,
      x: start.x,
      y: start.y,
      level: 1,
      smelter: false,
      lantern: false,
      tower: false,
      barracks: false,
      guards: 0,
      guardsHealing: [],
      archers: 0,
      archersHealing: [],
      knights: 0,
      knightsHealing: [],
      dogsHealing: [],
      shaft: false,
      pen: false,
      penned: 0,
      breedIn: 0,
      smelterLevel: 0,
      smeltIron: 0,
      smeltCopper: 0,
      smeltTin: 0,
      smeltSilver: 0,
      smeltGold: 0,
      smeltCoal: 0,
      deep: false,
      defense: 0,
    },
  ];
  return {
    version: FRONTIER_STATE_VERSION,
    seed,
    cube,
    features: surface.features,
    apples: surface.apples,
    animals: surface.animals,
    nextAnimalId: surface.animals.length + 1,
    rng: surface.rng,
    camps,
    nextCampId: 2,
    seen: seenWith(
      new Array<boolean>(cube.size.x * cube.size.y).fill(false),
      camps,
      cube.size.x,
      cube.size.y,
    ),
    inventory: new Map(),
    mined: 0,
    regrowIn: new Array<number>(cube.size.x * cube.size.y).fill(-1),
    stumps: new Array<Feature>(cube.size.x * cube.size.y).fill(NO_FEATURE),
    grassIn: new Array<number>(cube.size.x * cube.size.y).fill(-1),
    planted: new Array<boolean>(cube.size.x * cube.size.y).fill(false),
    paths: surface.paths,
    treesFelled: 0,
    contracts: [],
    contractsDone: [0, 0, 0],
    rapport: rapport === undefined ? noRapport() : { ...rapport },
    boardUsed: [],
    feats: [],
    marketOpen: false,
    trends: [],
    playtest: null,
    hazards: noHazards(cube.size.x * cube.size.y),
    buildings: [],
    mushrooms: new Array<boolean>(cube.size.x * cube.size.y).fill(false),
    mushroomIn: new Array<number>(cube.size.x * cube.size.y).fill(-1),
    crops: new Array<number>(cube.size.x * cube.size.y).fill(0),
    cropIn: new Array<number>(cube.size.x * cube.size.y).fill(-1),
    shift: 1,
    tapsLeft: FRONTIER_SHIFT.taps,
    status: 'active',
  };
}
