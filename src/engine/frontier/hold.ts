// The old hold, buried in every world (owner, on build 297: "Let's bury the
// old hold in each run. A stone ruin with treasure inside."; decision note
// 0103). The numbers are FRONTIER_HOLD's.
//
// It is a box of old masonry (the block `holdStone`, which only a drill
// breaks), very deep: a roof, some layers of rooms and a floor. A cross wall
// with a doorway splits it into two rooms. It is a ruin: here and there the
// roof and the walls have fallen to rubble (never the floor). The flood
// filled its rooms with silt (dirt, some clay), and in the silt lie some of
// the family's heirlooms, the hold's hoards (`hoard`: coins) and a gem of
// each kind. A keystone sits low in each end wall.
//
// Where it lies is drawn from the seed alone, with a generator of its own,
// so `holdBox` can say where it is without the cube; the rest of the
// generation keeps its scattered treasure, coal and ore out of that box.

import { BLOCKS } from '../../data';
import { FRONTIER_HOLD } from '../../data/frontier';
import { createRng, nextFloat } from '../rng';
import type { RngState } from '../rng';
import { setBlock, setGas, setLava, setWater } from '../state';
import type { GameState } from '../state';

/** The hold's own generator is seeded from the world's seed mixed with this. */
const HOLD_SEED_MIX = 0x2b7d4e91;

/** The cells the hold takes: x0..x1, y0..y1 and z0 (its roof) .. z1 (its floor), all included. */
export interface HoldBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** A whole number from `low` to `high`, both included. Advances `rng`. */
function between(rng: RngState, low: number, high: number): number {
  return low + Math.floor(nextFloat(rng) * (high - low + 1));
}

/** The box and the generator after drawing it (the rest of the hold is drawn from it). */
function drawBox(
  seed: number,
  size: { x: number; y: number; z: number },
): { box: HoldBox; rng: RngState } {
  const h = FRONTIER_HOLD;
  const rng = createRng((seed ^ HOLD_SEED_MIX) >>> 0);
  const x0 = between(rng, h.edge, Math.max(h.edge, size.x - h.edge - h.size.x));
  const y0 = between(rng, h.edge, Math.max(h.edge, size.y - h.edge - h.size.y));
  const tall = h.roomLayers + 2; // the roof and the floor
  // Never below the cube's last layer, even in a shallow cube.
  const deepest = Math.max(0, size.z - tall);
  const z0 = Math.min(deepest, between(rng, h.roofDepth[0], h.roofDepth[1]));
  const box = { x0, x1: x0 + h.size.x - 1, y0, y1: y0 + h.size.y - 1, z0, z1: z0 + tall - 1 };
  return { box, rng };
}

/** Where the hold of the world on `seed` lies, in a cube of `size`. */
export function holdBox(seed: number, size: { x: number; y: number; z: number }): HoldBox {
  return drawBox(seed, size).box;
}

/** True if cell (x, y, z) is in `box`. */
export function inHoldBox(box: HoldBox, pos: { x: number; y: number; z: number }): boolean {
  return (
    pos.x >= box.x0 &&
    pos.x <= box.x1 &&
    pos.y >= box.y0 &&
    pos.y <= box.y1 &&
    pos.z >= box.z0 &&
    pos.z <= box.z1
  );
}

/** Build the hold into `cube` (see the top of this file). Whatever was in its box is replaced. */
export function placeHold(cube: GameState, seed: number): void {
  const h = FRONTIER_HOLD;
  const { box, rng } = drawBox(seed, cube.size);
  const stone = BLOCKS.holdStone.code;
  const rubble = BLOCKS.rubble.code;
  const midY = Math.floor((box.y0 + box.y1) / 2);
  // The cross wall, from side to side, somewhere in the middle third.
  const wallX = between(rng, box.x0 + 3, box.x1 - 3);
  /** Masonry, or rubble where it has fallen. */
  const masonry = (): number => (nextFloat(rng) < h.breachChance ? rubble : stone);
  // The cells of the rooms, to put the treasure in.
  const rooms: { x: number; y: number; z: number }[] = [];
  for (let z = box.z0; z <= box.z1; z += 1) {
    for (let y = box.y0; y <= box.y1; y += 1) {
      for (let x = box.x0; x <= box.x1; x += 1) {
        const pos = { x, y, z };
        // The flood's water is long gone, and no gas or lava is walled in.
        setWater(cube, pos, 0);
        setGas(cube, pos, 0);
        setLava(cube, pos, 0);
        const outer = x === box.x0 || x === box.x1 || y === box.y0 || y === box.y1 || z === box.z0;
        if (z === box.z1) {
          setBlock(cube, pos, stone); // the floor is whole
        } else if (outer) {
          setBlock(cube, pos, masonry());
        } else if (x === wallX && !(y === midY && z >= box.z1 - 2)) {
          setBlock(cube, pos, masonry()); // the cross wall, but for its doorway
        } else {
          // Silt: dirt, with some clay.
          const clay = nextFloat(rng) < h.siltClayChance;
          setBlock(cube, pos, clay ? BLOCKS.clay.code : BLOCKS.dirt.code);
          rooms.push(pos);
        }
      }
    }
  }
  // A keystone low in each end wall (the first two; a hold has two ends).
  const ends = [box.x0, box.x1];
  for (let i = 0; i < Math.min(h.keystones, ends.length); i += 1) {
    setBlock(cube, { x: ends[i] ?? box.x0, y: midY, z: box.z1 - 1 }, BLOCKS.keystone.code);
  }
  // The treasure, each in a room cell of its own.
  const put = (code: number, onFloor: boolean): void => {
    const free = rooms.filter((c) => !onFloor || c.z === box.z1 - 1);
    if (free.length === 0) return;
    const pick = free[between(rng, 0, free.length - 1)];
    if (pick === undefined) return;
    setBlock(cube, pick, code);
    rooms.splice(rooms.indexOf(pick), 1);
  };
  for (let i = 0; i < h.hoards; i += 1) put(BLOCKS.hoard.code, true); // the hoards stand on the floor
  for (let i = 0; i < h.heirlooms; i += 1) put(BLOCKS.relic.code, false);
  for (const gem of h.gems) put(BLOCKS[gem].code, false);
}
