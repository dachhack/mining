// The prospector (owner, at shift 79 of a run: "it's just a slog of mining
// stone"; asked, a prospector): so the player digs toward something.
//
// A prospector's hut is a one-square building (buildings.ts; FRONTIER_PROSPECTOR).
// While one stands, each hut points at the nearest find the player has not
// reached: a cell of the cube holding one of FRONTIER_PROSPECTOR.finds (an
// heirloom, a keystone, a gem, gold, silver, platinum, crystal) that is not
// already the top block of a lit square (that one can be seen). Nearest is
// by the straight distance from the hut, counting depth; ties go to the
// shallower, then row by row. Nothing is rolled and nothing in the state
// changes: `prospects` is worked out from the state whenever it is asked.
//
// The first hut also points at the buried old hold (hold.ts) until some of
// its masonry is the top block of a lit square: one more entry, last, whose
// block is 'holdStone'.

import { BLOCKS } from '../../data';
import type { BlockId } from '../../data';
import { FRONTIER_PROSPECTOR } from '../../data/frontier';
import { depthAt } from '../heightmap';
import { sightAt } from './camps';
import type { FrontierState } from './state';

/** What a prospector's hut points at. */
export interface Prospect {
  /** The hut's square. */
  hut: { x: number; y: number };
  /** The kind of block found, and the square and layer it lies in. */
  block: BlockId;
  x: number;
  y: number;
  z: number;
  /** How many blocks lie over it now (0: it is the top block, in the dark). */
  under: number;
}

/** What each prospector's hut on `state` points at, in the order the huts were built; a hut with nothing left to find points at nothing. */
export function prospects(state: FrontierState): Prospect[] {
  const huts = state.buildings.filter((b) => b.kind === 'prospector');
  if (huts.length === 0) return [];
  const cube = state.cube;
  const { x: width, y: height, z: deep } = cube.size;
  const byCode = new Map<number, BlockId>(
    FRONTIER_PROSPECTOR.finds.map((id) => [BLOCKS[id].code, id]),
  );
  // Every find still in the ground that cannot be seen yet.
  const found: { block: BlockId; x: number; y: number; z: number; under: number }[] = [];
  // The old hold's masonry out of sight, and whether any of it has been seen.
  const holdStone = BLOCKS.holdStone.code;
  const masonry: { x: number; y: number; z: number; under: number }[] = [];
  let holdSeen = false;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const top = depthAt(cube, x, y);
      const lit = sightAt(state, x, y) === 'shown';
      for (let z = top; z < deep; z += 1) {
        const code = cube.blocks[x + width * (y + height * z)] ?? -1;
        if (code === holdStone) {
          if (z === top && lit) holdSeen = true;
          else masonry.push({ x, y, z, under: z - top });
          continue;
        }
        const block = byCode.get(code);
        if (block === undefined) continue;
        if (z === top && lit) continue; // in plain sight already
        found.push({ block, x, y, z, under: z - top });
      }
    }
  }
  const out: Prospect[] = [];
  for (const hut of huts) {
    let best: (typeof found)[number] | null = null;
    let bestD = Infinity;
    for (const f of found) {
      const d = (f.x - hut.x) ** 2 + (f.y - hut.y) ** 2 + f.z ** 2;
      if (d < bestD || (d === bestD && best !== null && f.z < best.z)) {
        best = f;
        bestD = d;
      }
    }
    if (best !== null) out.push({ hut: { x: hut.x, y: hut.y }, ...best });
  }
  // The old hold (owner, on build 297; asked, found with a prospector's hut
  // only): until some of its masonry is in plain sight, the first hut also
  // points at the nearest of it.
  const first = huts[0];
  if (first !== undefined && !holdSeen && masonry.length > 0) {
    let best = masonry[0];
    let bestD = Infinity;
    for (const f of masonry) {
      const d = (f.x - first.x) ** 2 + (f.y - first.y) ** 2 + f.z ** 2;
      if (d < bestD) {
        best = f;
        bestD = d;
      }
    }
    if (best !== undefined) {
      out.push({ hut: { x: first.x, y: first.y }, block: 'holdStone', ...best });
    }
  }
  return out;
}
