// The long-press dig, sized by a drag (owner, after the 0.59.0 build: "Let's
// let the user select the size mined with long press"; asked, "Drag to size",
// "Up to 7x7", and the miners' cap "Scale with the area").
import { describe, expect, it } from 'vitest';
import { FRONTIER_DIG_AREA, FRONTIER_MINERS } from '../../src/data/frontier';
import {
  areaCost,
  areaCostFor,
  digAreaPlan,
  digAreaRefusal,
  digSquares,
  digTooBig,
  frontierAct,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { depthAt } from '../../src/engine/heightmap';
import { actionOf } from '../../tools/frontierRun';
import { checkStep } from '../../tools/frontierInvariants';
import { MID, NEXT, world } from './frontierHelpers';

const withMiners = (n: number): FrontierState =>
  world({ inventory: n > 0 ? { [FRONTIER_MINERS.item]: n } : {} });

describe('the area a dig covers', () => {
  it('is the 3 x 3 round the press without a corner, and the rectangle to the corner with one', () => {
    expect(digSquares(5, 5)).toHaveLength(9);
    expect(digSquares(5, 5)[0]).toEqual({ x: 4, y: 4 });
    // Any corner, row by row from the top left.
    const drag = digSquares(5, 5, { x: 3, y: 6 });
    expect(drag).toHaveLength(6);
    expect(drag[0]).toEqual({ x: 3, y: 5 });
    expect(drag[5]).toEqual({ x: 5, y: 6 });
    expect(digSquares(5, 5, { x: 5, y: 5 })).toEqual([{ x: 5, y: 5 }]);
  });

  it('may be up to 7 x 7, no wider', () => {
    expect(FRONTIER_DIG_AREA.maxSide).toBe(7);
    expect(digTooBig(5, 5, { x: 11, y: 11 })).toBe(false);
    expect(digTooBig(5, 5, { x: 12, y: 5 })).toBe(true);
    expect(digTooBig(11, 11, { x: 5, y: 4 })).toBe(true);
    expect(digAreaRefusal(world(), 5, 5, { x: 12, y: 5 })).toBe('tooBig');
  });
});

describe('the miners’ cap, scaled with the area', () => {
  it('is the 3 x 3 cap for 9 squares, scaled and rounded up, at least 1', () => {
    const two = new Map([[FRONTIER_MINERS.item, 2]]);
    expect(areaCost(two)).toBe(7);
    expect(areaCostFor(two, 9)).toBe(7);
    expect(areaCostFor(two, 25)).toBe(20); // 7 x 25 / 9 = 19.4
    expect(areaCostFor(two, 49)).toBe(39); // 7 x 49 / 9 = 38.1
    expect(areaCostFor(two, 1)).toBe(1);
    expect(areaCostFor(new Map([[FRONTIER_MINERS.item, 6]]), 49)).toBe(17); // 3 x 49 / 9 = 16.3
    expect(areaCostFor(new Map(), 49)).toBeNull();
  });
});

describe('a dragged dig', () => {
  // A 4 x 2 of lit dirt east of the camp's ground.
  const from = { x: MID + 2, y: MID - 1 };
  const to = { x: MID + 5, y: MID };
  it('digs every diggable square of the rectangle, a tap a square without miners', () => {
    expect(to.x).toBeLessThanOrEqual(MID + NEXT);
    const w = withMiners(0);
    const plan = digAreaPlan(w, from.x, from.y, to);
    expect(plan.dug).toHaveLength(8);
    expect(plan.cost).toBe(8);
    const out = frontierAct(w, { kind: 'digArea', ...from, to });
    expect(out.done).toBe(true);
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 8);
    for (const sq of digSquares(from.x, from.y, to)) {
      expect(depthAt(out.state.cube, sq.x, sq.y)).toBe(1);
    }
    // Nothing outside it.
    expect(depthAt(out.state.cube, from.x, from.y - 1)).toBe(0);
  });

  it('costs the scaled cap with miners: 6 miners dig 8 squares for 3 taps', () => {
    const w = withMiners(6);
    const out = frontierAct(w, { kind: 'digArea', ...from, to });
    expect(out.done).toBe(true);
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 3); // 3 x 8 / 9 = 2.7, so 3
  });

  it('of one square digs just that square, for 1 tap', () => {
    const w = withMiners(2);
    const out = frontierAct(w, { kind: 'digArea', ...from, to: from });
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 1);
    expect(depthAt(out.state.cube, from.x, from.y)).toBe(1);
    expect(depthAt(out.state.cube, from.x + 1, from.y)).toBe(0);
  });

  it('left without a corner is the 3 x 3 round the press, as before', () => {
    const w = withMiners(2);
    expect(digAreaPlan(w, MID + 4, MID).dug).toEqual(
      digAreaPlan(w, MID + 3, MID - 1, { x: MID + 5, y: MID + 1 }).dug,
    );
  });

  it('is a play-log step "digArea X,Y X2,Y2", and the rule checker passes it', () => {
    const step = `digArea ${from.x},${from.y} ${to.x},${to.y}`;
    expect(actionOf(step)).toEqual({ kind: 'digArea', ...from, to });
    const w = withMiners(2);
    const out = frontierAct(w, { kind: 'digArea', ...from, to });
    expect(checkStep(w, step, out)).toEqual([]);
    // The same dig said to cost what an uncapped one would is caught.
    const dear = { ...out, state: { ...out.state, tapsLeft: w.tapsLeft - 8 } };
    expect(checkStep(w, step, dear).some((p) => p.includes('taps went from'))).toBe(true);
  });
});
