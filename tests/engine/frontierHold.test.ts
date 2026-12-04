// The old hold, buried in every run (owner, on build 297: "Let's bury the
// old hold in each run. A stone ruin with treasure inside."). Asked: both
// keystones, some of the heirlooms and a hoard inside; very deep (about 22
// to 28); found with a prospector's hut only; walls of old masonry that
// need a drill.
import { describe, expect, it } from 'vitest';
import { BLOCKS } from '../../src/data';
import type { BlockId } from '../../src/data';
import {
  FRONTIER_DRILL,
  FRONTIER_FEATS,
  FRONTIER_HOLD,
  FRONTIER_PICKAXE,
  FRONTIER_PROSPECTOR,
  FRONTIER_STEEL_DRILL,
  FRONTIER_TREASURE,
} from '../../src/data/frontier';
import { createFrontier, frontierAct, frontierTap, holdBox, prospects } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { blockAt, gasAt, lavaAt, waterAt } from '../../src/engine/state';
import { AT, MID, SIDE, world } from './frontierHelpers';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const code = (id: BlockId): number => BLOCKS[id].code;

/** How many cells of `state`'s cube hold block `id`, inside `box` (or anywhere). */
function count(
  state: FrontierState,
  id: BlockId,
  box: ReturnType<typeof holdBox> | null = null,
): number {
  const { x: X, y: Y, z: Z } = state.cube.size;
  let n = 0;
  for (let z = 0; z < Z; z += 1) {
    for (let y = 0; y < Y; y += 1) {
      for (let x = 0; x < X; x += 1) {
        if (
          box !== null &&
          (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1 || z < box.z0 || z > box.z1)
        )
          continue;
        if (blockAt(state.cube, { x, y, z }) === code(id)) n += 1;
      }
    }
  }
  return n;
}

describe('the buried old hold', () => {
  it('the numbers are the ones chosen', () => {
    expect(FRONTIER_HOLD.roofDepth).toEqual([22, 23]);
    expect(FRONTIER_HOLD.size).toEqual({ x: 9, y: 7 });
    expect(FRONTIER_HOLD.roomLayers).toBe(4); // roof + 4 + floor: 22 to 27, or 23 to 28
    expect(FRONTIER_HOLD.keystones).toBe(FRONTIER_TREASURE.keystones);
    expect(FRONTIER_HOLD.heirlooms).toBe(4);
    expect(FRONTIER_HOLD.hoards).toBe(2);
    expect(BLOCKS.hoard.yields).toEqual([{ item: 'coin', count: 150 }]);
  });

  it('is in every world, whole and inside the map, very deep', () => {
    for (const seed of SEEDS) {
      const s = createFrontier(seed);
      const box = holdBox(seed, s.cube.size);
      const { x: X, y: Y, z: Z } = s.cube.size;
      expect(box.x1 - box.x0 + 1, `seed ${seed}`).toBe(FRONTIER_HOLD.size.x);
      expect(box.y1 - box.y0 + 1, `seed ${seed}`).toBe(FRONTIER_HOLD.size.y);
      expect(box.z1 - box.z0 + 1, `seed ${seed}`).toBe(FRONTIER_HOLD.roomLayers + 2);
      expect(box.z0).toBeGreaterThanOrEqual(22);
      expect(box.z1).toBeLessThanOrEqual(28);
      expect(box.z1).toBeLessThan(Z);
      expect(box.x0).toBeGreaterThanOrEqual(FRONTIER_HOLD.edge);
      expect(box.y0).toBeGreaterThanOrEqual(FRONTIER_HOLD.edge);
      expect(box.x1).toBeLessThan(X - FRONTIER_HOLD.edge);
      expect(box.y1).toBeLessThan(Y - FRONTIER_HOLD.edge);
      // The same seed, the same hold.
      expect(holdBox(seed, s.cube.size)).toEqual(box);
      // Masonry is nowhere else, and most of the shell stands (it is a ruin: some has fallen).
      expect(count(s, 'holdStone')).toBe(count(s, 'holdStone', box));
      expect(count(s, 'holdStone', box), `seed ${seed}`).toBeGreaterThan(120);
    }
  });

  it('its shell is masonry or fallen rubble, with a keystone in each end wall; its floor is whole', () => {
    for (const seed of SEEDS) {
      const s = createFrontier(seed);
      const box = holdBox(seed, s.cube.size);
      const shell = new Set([code('holdStone'), code('rubble'), code('keystone')]);
      let rubble = 0;
      for (let z = box.z0; z <= box.z1; z += 1) {
        for (let y = box.y0; y <= box.y1; y += 1) {
          for (let x = box.x0; x <= box.x1; x += 1) {
            const outer =
              z === box.z0 ||
              z === box.z1 ||
              x === box.x0 ||
              x === box.x1 ||
              y === box.y0 ||
              y === box.y1;
            if (!outer) continue;
            const b = blockAt(s.cube, { x, y, z });
            expect(shell.has(b), `seed ${seed} shell ${x},${y},${z}`).toBe(true);
            if (z === box.z1) expect(b).toBe(code('holdStone'));
            if (b === code('rubble')) rubble += 1;
          }
        }
      }
      expect(rubble, `seed ${seed}`).toBeGreaterThan(3);
      // Both keystones are the hold's, low in its two end walls.
      const midY = Math.floor((box.y0 + box.y1) / 2);
      expect(count(s, 'keystone')).toBe(FRONTIER_TREASURE.keystones);
      expect(blockAt(s.cube, { x: box.x0, y: midY, z: box.z1 - 1 })).toBe(code('keystone'));
      expect(blockAt(s.cube, { x: box.x1, y: midY, z: box.z1 - 1 })).toBe(code('keystone'));
    }
  });

  it('inside: flood silt, 4 of the 8 heirlooms, 2 hoards and a gem of each kind; the other heirlooms lie outside', () => {
    for (const seed of SEEDS) {
      const s = createFrontier(seed);
      const box = holdBox(seed, s.cube.size);
      expect(count(s, 'relic'), `seed ${seed}`).toBe(FRONTIER_TREASURE.relics);
      expect(count(s, 'relic', box), `seed ${seed}`).toBe(FRONTIER_HOLD.heirlooms);
      expect(count(s, 'hoard'), `seed ${seed}`).toBe(FRONTIER_HOLD.hoards);
      expect(count(s, 'hoard', box), `seed ${seed}`).toBe(FRONTIER_HOLD.hoards);
      for (const gem of FRONTIER_HOLD.gems) {
        expect(count(s, gem, box), `seed ${seed} ${gem}`).toBeGreaterThanOrEqual(1);
      }
      const inside = new Set(
        ['dirt', 'clay', 'relic', 'hoard', 'holdStone', 'rubble', ...FRONTIER_HOLD.gems].map((id) =>
          code(id as BlockId),
        ),
      );
      for (let z = box.z0 + 1; z < box.z1; z += 1) {
        for (let y = box.y0 + 1; y < box.y1; y += 1) {
          for (let x = box.x0 + 1; x < box.x1; x += 1) {
            const pos = { x, y, z };
            expect(inside.has(blockAt(s.cube, pos)), `seed ${seed} ${x},${y},${z}`).toBe(true);
          }
        }
      }
      // No water, gas or lava anywhere in it.
      for (let z = box.z0; z <= box.z1; z += 1) {
        for (let y = box.y0; y <= box.y1; y += 1) {
          for (let x = box.x0; x <= box.x1; x += 1) {
            const pos = { x, y, z };
            expect(waterAt(s.cube, pos) + gasAt(s.cube, pos) + lavaAt(s.cube, pos)).toBe(0);
          }
        }
      }
    }
  });

  it('masonry needs a drill, either one, and gives stone', () => {
    expect(FRONTIER_DRILL.mines).toContain('holdStone');
    expect(FRONTIER_STEEL_DRILL.mines).toContain('holdStone');
    const w = world({ special: [{ ...AT, char: 'M' }] });
    const bare = frontierTap(w, AT.x, AT.y);
    expect(bare.kind).toBe('tooHard');
    expect(bare.needsTool).toBe(FRONTIER_DRILL.item);
    const drill = { ...w, inventory: new Map([[FRONTIER_DRILL.item as string, 1]]) };
    const mined = frontierTap(drill, AT.x, AT.y);
    expect(mined.kind).toBe('mined');
    expect(mined.gain).toEqual(BLOCKS.holdStone.yields);
    expect(BLOCKS.holdStone.yields[0]?.item).toBe('stone');
  });

  it('a hoard needs a drill too, and gives its coins once: a pickaxe does not double them', () => {
    expect(FRONTIER_PICKAXE.single).toContain('coin');
    const w = world({ special: [{ ...AT, char: '$' }] });
    expect(frontierTap(w, AT.x, AT.y).kind).toBe('tooHard');
    const tools = {
      ...w,
      inventory: new Map<string, number>([
        [FRONTIER_DRILL.item, 1],
        [FRONTIER_PICKAXE.item, 1],
      ]),
    };
    const out = frontierAct(tools, { kind: 'tap', x: AT.x, y: AT.y });
    expect(out.done).toBe(true);
    expect(out.state.inventory.get('coin')).toBe(150);
    // Opening it is an accomplishment.
    expect(FRONTIER_FEATS.some((f) => f.id === 'hoard')).toBe(true);
    expect(out.feats).toContain('hoard');
  });

  it('a prospector’s hut points at the hold until it is seen, and at its hoards as finds', () => {
    expect(FRONTIER_PROSPECTOR.finds).toContain('hoard');
    const hut = { x: MID + 2, y: MID };
    const withHut = (s: FrontierState): FrontierState => ({
      ...s,
      buildings: [{ kind: 'prospector', ...hut, workers: 0, horses: 0 }],
    });
    // Masonry 2 down, far from the hut; nothing else to find.
    const far = { x: MID + 6, y: MID + 6 };
    const w = world({ special: [{ ...far, z: 2, char: 'M' }] });
    expect(prospects(w)).toEqual([]); // no hut
    expect(prospects(withHut(w))).toEqual([
      { hut, block: 'holdStone', x: far.x, y: far.y, z: 2, under: 2 },
    ]);
    // Seen (the top block of a lit square): it points at it no more.
    const near = { x: MID + 3, y: MID + 1 };
    const seen = world({
      special: [
        { ...far, z: 2, char: 'M' },
        { ...near, z: 0, char: 'M' },
      ],
    });
    expect(prospects(withHut(seen))).toEqual([]);
    // In a real world, a hut's last word is the hold: its roof, straight down.
    const real = withHut(createFrontier(3));
    const box = holdBox(3, real.cube.size);
    const all = prospects(real);
    const last = all[all.length - 1];
    expect(last?.block).toBe('holdStone');
    expect(last?.z).toBe(box.z0);
    expect(all.filter((p) => p.block === 'holdStone').length).toBe(1);
    expect(SIDE).toBeGreaterThan(0);
  });
});
