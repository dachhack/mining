// The Options card's "What's new" list (owner, after the 335 build).
import { describe, expect, it } from 'vitest';
import { CHANGE_LOG, HOW_TO_PLAY } from '../../src/app/lab/changeLog';
import { ENGINE_VERSION } from '../../src/engine';

describe('the change log', () => {
  it('starts with the engine version being played, so a bump is never left out', () => {
    expect(CHANGE_LOG[0]?.version).toBe(ENGINE_VERSION);
  });

  it('is newest first, each version once, each with a title and short points', () => {
    const numbers = CHANGE_LOG.map((e) => Number(e.version.split('.')[1]));
    expect([...numbers].sort((a, b) => b - a)).toEqual(numbers);
    expect(new Set(numbers).size).toBe(numbers.length);
    for (const entry of CHANGE_LOG) {
      expect(entry.title.length, entry.version).toBeGreaterThan(0);
      expect(entry.points.length, entry.version).toBeGreaterThan(0);
      // A phone's line holds about 45 letters: two or three lines at most.
      for (const p of entry.points) expect(p.length, p).toBeLessThanOrEqual(110);
    }
  });

  it('how to play is a handful of short lines', () => {
    expect(HOW_TO_PLAY.length).toBeGreaterThanOrEqual(3);
    expect(HOW_TO_PLAY.length).toBeLessThanOrEqual(6);
  });
});
