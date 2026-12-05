// Wandering animals (owner, on build 302: "the wandering animals should move
// squares every 1-4 taps"): in the day each animal rests for 1 to 4 taps of
// any kind, then steps to an open face neighbour and rests again.
import { describe, expect, it } from 'vitest';
import { FRONTIER_SURFACE } from '../../src/data/frontier';
import { APPLE_TREE, MAPLE_TREE, TREE, createFrontier, frontierAct } from '../../src/engine';
import type { FrontierState } from '../../src/engine';

/** A square with grass to cut that no animal stands on or beside: a tap there spends 1 tap. */
function spendTap(w: FrontierState): FrontierState {
  const width = w.cube.size.x;
  for (let i = 0; i < w.features.length; i += 1) {
    const x = i % width;
    const y = Math.floor(i / width);
    if (w.animals.some((a) => a.x === x && a.y === y)) continue;
    const done = frontierAct(w, { kind: 'tap', x, y });
    if (done.done && done.state.tapsLeft === w.tapsLeft - 1) return done.state;
  }
  throw new Error('no square to tap');
}

describe('animals wander in the day', () => {
  it('each animal starts with a rest of 1 to 4 taps', () => {
    const [low, high] = FRONTIER_SURFACE.animalRestTaps;
    expect([low, high]).toEqual([1, 4]);
    const w = createFrontier(11);
    expect(w.animals.length).toBeGreaterThan(0);
    for (const a of w.animals) {
      expect(a.restTaps).toBeGreaterThanOrEqual(low);
      expect(a.restTaps).toBeLessThanOrEqual(high);
    }
  });

  it('a tap counts each rest down; an animal whose rest runs out steps one square and rests again', () => {
    const [low, high] = FRONTIER_SURFACE.animalRestTaps;
    let w = createFrontier(11);
    const width = w.cube.size.x;
    let steps = 0;
    for (let k = 0; k < 40; k += 1) {
      const before = w;
      w = spendTap(w);
      for (const a of w.animals) {
        const was = before.animals.find((b) => b.id === a.id);
        if (was === undefined) continue;
        const moved = Math.abs(was.x - a.x) + Math.abs(was.y - a.y);
        if (was.restTaps > 1) {
          // Still resting: it stays, with one tap less to wait.
          expect(moved).toBe(0);
          expect(a.restTaps).toBe(was.restTaps - 1);
        } else {
          // Its rest ran out: at most one step (none if it is boxed in), and a new rest.
          expect(moved).toBeLessThanOrEqual(1);
          expect(a.restTaps).toBeGreaterThanOrEqual(low);
          expect(a.restTaps).toBeLessThanOrEqual(high);
          steps += moved;
        }
        // Never onto a tree, a pit or another animal.
        const feature = w.features[a.x + width * a.y];
        expect(feature === TREE || feature === APPLE_TREE || feature === MAPLE_TREE).toBe(false);
        expect(w.animals.filter((b) => b.x === a.x && b.y === a.y)).toHaveLength(1);
      }
    }
    // Over 40 taps, 8 animals resting 1 to 4 taps step well over 40 times in all.
    expect(steps).toBeGreaterThan(40);
  });

  it('the same seed and the same taps give the same wandering', () => {
    let a = createFrontier(5);
    let b = createFrontier(5);
    for (let k = 0; k < 15; k += 1) {
      a = spendTap(a);
      b = spendTap(b);
    }
    expect(a.animals).toEqual(b.animals);
  });
});
