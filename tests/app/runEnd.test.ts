// The end of a run (owner, on the banner that ended a 100-shift run: "Fuller end please").
import { describe, expect, it } from 'vitest';
import { FRONTIER_FEATS, FRONTIER_HEIRLOOMS, FRONTIER_TREASURE } from '../../src/data/frontier';
import { gloryOf, standingOf } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { runSummary } from '../../src/app/lab/runEnd';
import { world } from '../engine/frontierHelpers';

/** A finished run holding `inventory`, with `feats` earned. */
function ended(inventory: Record<string, number>, feats: string[]): FrontierState {
  return { ...world({ inventory }), shift: 101, status: 'finished', feats, mined: 1234 };
}

describe('the summary of a run that is over', () => {
  it('gives the standing, glory and coins, and what was brought up', () => {
    const state = ended({ coin: 2515, relic: 3, keystone: 1 }, ['second-camp', 'first-relic']);
    const s = runSummary(state, 100);
    expect(s.finished).toBe(true);
    expect(s.shifts).toBe(100);
    expect(s.glory).toBe(gloryOf(state));
    expect(s.standing).toBe(standingOf(s.glory));
    expect(s.coins).toBe(2515);
    expect(s.heirlooms).toEqual(FRONTIER_HEIRLOOMS.slice(0, 3));
    expect(s.heirloomsInAll).toBe(FRONTIER_TREASURE.relics);
    expect(s.keystones).toBe(1);
    expect(s.keystonesInAll).toBe(FRONTIER_TREASURE.keystones);
    expect(s.totals.find((t) => t.label === 'Squares dug')?.value).toBe(1234);
  });

  it('lists every accomplishment once, earned or missed, with how a missed one is earned', () => {
    const s = runSummary(ended({}, ['second-camp', 'smelter']), 0);
    expect(s.earned.map((f) => f.name)).toEqual(
      FRONTIER_FEATS.filter((f) => ['second-camp', 'smelter'].includes(f.id)).map((f) => f.name),
    );
    expect(s.earned.length + s.missed.length).toBe(FRONTIER_FEATS.length);
    for (const f of s.missed) expect(f.how.length).toBeGreaterThan(0);
  });

  it('says when the run is the best yet, and what the best is otherwise', () => {
    const state = ended({}, ['second-camp']);
    const glory = gloryOf(state);
    // The best saved is this run's own (it is saved as it is earned): a new best.
    expect(runSummary(state, glory)).toMatchObject({ best: glory, newBest: true });
    // A better run before.
    expect(runSummary(state, glory + 50)).toMatchObject({ best: glory + 50, newBest: false });
    // No glory at all is no best.
    expect(runSummary(ended({}, []), 0)).toMatchObject({ best: 0, newBest: false });
  });

  it('a mine closed early is not a finished run', () => {
    const closed: FrontierState = { ...ended({}, []), status: 'closed', shift: 40 };
    const s = runSummary(closed, 0);
    expect(s.finished).toBe(false);
    expect(s.shifts).toBe(40);
  });
});
