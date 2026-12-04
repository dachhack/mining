// The surface's layout (owner, on build 293: "make trees more clumped
// together like forests. Plain dirt should be like paths across the
// landscape."). Measured over many seeds, so one odd world does not decide.
import { describe, expect, it } from 'vitest';
import { BLOCKS } from '../../src/data';
import { FRONTIER_SURFACE } from '../../src/data/frontier';
import { createFrontier } from '../../src/engine';
import { blockAt } from '../../src/engine/state';
import { GRASS, NO_FEATURE, isTree } from '../../src/engine/frontier/state';

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

interface Layout {
  trees: number;
  /** Trees with at least 3 trees among their 8 neighbours. */
  treesInWoods: number;
  dirt: number;
  grass: number;
  /** Squares of bare dirt (nothing growing), off the first camp. */
  bare: number;
  /** Bare squares in a run of at least 8 joined squares (corners count). */
  bareInPaths: number;
  /** Squares of stone on top. */
  stone: number;
}

function layoutOf(seed: number): Layout {
  const s = createFrontier(seed);
  const width = s.cube.size.x;
  const height = s.cube.size.y;
  const camp = s.camps[0] ?? { x: 0, y: 0 };
  const top = (x: number, y: number): number => blockAt(s.cube, { x, y, z: 0 });
  const out: Layout = {
    trees: 0,
    treesInWoods: 0,
    dirt: 0,
    grass: 0,
    bare: 0,
    bareInPaths: 0,
    stone: 0,
  };
  const bare: boolean[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = x + width * y;
      const feature = s.features[i];
      const isDirt = top(x, y) === BLOCKS.dirt.code;
      const onCamp = Math.abs(x - camp.x) <= 1 && Math.abs(y - camp.y) <= 1;
      bare[i] = isDirt && feature === NO_FEATURE && !onCamp;
      if (isDirt) out.dirt += 1;
      if (top(x, y) === BLOCKS.stone.code) out.stone += 1;
      if (feature === GRASS) out.grass += 1;
      if (bare[i]) out.bare += 1;
      if (!isTree(feature)) continue;
      out.trees += 1;
      let near = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (isTree(s.features[nx + width * ny])) near += 1;
        }
      }
      if (near >= 3) out.treesInWoods += 1;
    }
  }
  // Joined runs of bare dirt: a flood fill from each bare square not yet seen.
  const seen = new Set<number>();
  for (let i = 0; i < bare.length; i += 1) {
    if (bare[i] !== true || seen.has(i)) continue;
    const stack = [i];
    seen.add(i);
    let size = 0;
    while (stack.length > 0) {
      const j = stack.pop() ?? 0;
      size += 1;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = (j % width) + dx;
          const ny = Math.floor(j / width) + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const k = nx + width * ny;
          if (bare[k] === true && !seen.has(k)) {
            seen.add(k);
            stack.push(k);
          }
        }
      }
    }
    if (size >= 8) out.bareInPaths += size;
  }
  return out;
}

const total: Layout = SEEDS.map(layoutOf).reduce((sum, one) => ({
  trees: sum.trees + one.trees,
  treesInWoods: sum.treesInWoods + one.treesInWoods,
  dirt: sum.dirt + one.dirt,
  grass: sum.grass + one.grass,
  bare: sum.bare + one.bare,
  bareInPaths: sum.bareInPaths + one.bareInPaths,
  stone: sum.stone + one.stone,
}));

describe('the surface: forests and paths', () => {
  it('trees stand in forests: at least 4 in 5 have 3 or more trees beside them', () => {
    expect(total.treesInWoods / total.trees).toBeGreaterThanOrEqual(0.8);
  });

  it('a world has about as many trees as before (130 to 230)', () => {
    const each = total.trees / SEEDS.length;
    expect(each).toBeGreaterThanOrEqual(130);
    expect(each).toBeLessThanOrEqual(230);
  });

  it('bare dirt is paths: little of it, and nearly all of it in long joined runs', () => {
    expect(total.bare / total.dirt).toBeLessThanOrEqual(0.2);
    expect(total.bareInPaths / total.bare).toBeGreaterThanOrEqual(0.8);
  });

  it('every world has paths: at least FRONTIER_SURFACE.paths × 20 squares of bare dirt', () => {
    for (const seed of SEEDS) {
      expect(layoutOf(seed).bare).toBeGreaterThanOrEqual(FRONTIER_SURFACE.paths * 20);
    }
  });

  it('there is still plenty of grass and of stone on top', () => {
    expect(total.grass / SEEDS.length).toBeGreaterThanOrEqual(300);
    expect(total.stone / SEEDS.length).toBeGreaterThanOrEqual(150);
  });
});
