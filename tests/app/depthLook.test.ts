// How bright a square is drawn for its depth (owner, after the 0.31.0 build:
// "Really dark at depths. Anyway to keep the depth but allow players to see
// the block?").
import { describe, expect, it } from 'vitest';
import { BLOCKS } from '../../src/data';
import { depthBrightness, isFind } from '../../src/app/lab/depthLook';

const code = (id: keyof typeof BLOCKS): number => BLOCKS[id].code;

describe('depth and brightness', () => {
  it('the surface is at full brightness, and deeper is never brighter', () => {
    for (const id of ['dirt', 'stone', 'hardRock', 'ironOre', 'ruby'] as const) {
      expect(depthBrightness(code(id), 0)).toBe(1);
      for (let d = 0; d < 31; d += 1) {
        expect(depthBrightness(code(id), d + 1)).toBeLessThanOrEqual(depthBrightness(code(id), d));
      }
    }
  });

  it('plain ground still shows depth, but stays easy to see at the bottom', () => {
    // A step down is still a little darker near the top...
    expect(depthBrightness(code('stone'), 3)).toBeLessThan(depthBrightness(code('stone'), 1));
    // ...and at the very bottom the block is far from black (it was half).
    expect(depthBrightness(code('hardRock'), 31)).toBeGreaterThanOrEqual(0.7);
    expect(depthBrightness(code('hardRock'), 7)).toBeGreaterThan(0.7);
  });

  it('what is worth finding barely dims, so it stands out of the ground round it', () => {
    const finds = [
      'coalSeam',
      'ironOre',
      'copperOre',
      'tinOre',
      'silverOre',
      'goldOre',
      'crystal',
      'unstableOre',
      'ruby',
      'sapphire',
      'emerald',
      'relic',
      'keystone',
    ] as const;
    for (const id of finds) {
      expect(isFind(code(id)), id).toBe(true);
      expect(depthBrightness(code(id), 31), id).toBeGreaterThanOrEqual(0.88);
      expect(depthBrightness(code(id), 20), id).toBeGreaterThan(
        depthBrightness(code('hardRock'), 20),
      );
    }
    for (const id of ['dirt', 'stone', 'hardRock', 'rubble', 'clay'] as const) {
      expect(isFind(code(id)), id).toBe(false);
    }
  });
});
