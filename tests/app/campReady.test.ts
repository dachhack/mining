// What at a camp is waiting for the player (owner: "We need to show when the
// smelter is done and when there are sheep ready to be removed from pens").
import { describe, expect, it } from 'vitest';
import { penFull, readyText, smelterState } from '../../src/app/lab/campReady';
import { FRONTIER_PEN } from '../../src/data/frontier';
import { createFrontier } from '../../src/engine';
import type { FrontierCamp } from '../../src/engine';

const base = createFrontier(110).camps[0] as FrontierCamp;
const camp = (change: Partial<FrontierCamp>): FrontierCamp => ({ ...base, ...change });

describe('a smelter that is done, and a pen that is full', () => {
  it('a smelter with no ore is done; with ore and no coal it is out of coal; else it works', () => {
    expect(smelterState(camp({ smelter: false }))).toBe('none');
    expect(smelterState(camp({ smelter: true }))).toBe('done');
    expect(smelterState(camp({ smelter: true, smeltIron: 4, smeltCoal: 2 }))).toBe('working');
    expect(smelterState(camp({ smelter: true, smeltGold: 2, smeltCoal: 0 }))).toBe('noCoal');
  });

  it('a pen is full at its capacity', () => {
    expect(penFull(camp({ pen: true, penned: FRONTIER_PEN.capacity - 1 }))).toBe(false);
    expect(penFull(camp({ pen: true, penned: FRONTIER_PEN.capacity }))).toBe(true);
    expect(penFull(camp({ pen: false, penned: 0 }))).toBe(false);
  });

  it('the night says so once, on the night it happens', () => {
    const working = camp({ smelter: true, smeltIron: 2, smeltCoal: 1, pen: true, penned: 3 });
    const done = camp({ smelter: true, pen: true, penned: FRONTIER_PEN.capacity });
    const text = readyText([working], [done]);
    expect(text).toContain('smelted all its ore');
    expect(text).toContain('A pen 🐑 is full');
    // Nothing new the night after.
    expect(readyText([done], [done])).toBe('');
    expect(readyText([working], [working])).toBe('');
  });
});
