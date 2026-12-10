// The auger (owner, after the 0.58.0 build: "a drill that lets you go down
// two blocks", answered "Steeper pits" and "Market and recipe"). While the
// store holds one, the player may dig a square until it is 2 levels below the
// squares beside it, not 1. Gas, trolls and a deep camp's sink keep 1.
import { describe, expect, it } from 'vitest';
import { FRONTIER_AUGER, FRONTIER_MARKET, FRONTIER_RECIPES } from '../../src/data/frontier';
import {
  depthAt,
  frontierAct,
  frontierTap,
  isMarketDay,
  mayMine,
  previewTap,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { levelStep } from '../../src/engine/frontier/tap';
import { checkStep } from '../../tools/frontierInvariants';
import { AT, world } from './frontierHelpers';

function holding(state: FrontierState, inventory: Record<string, number>): FrontierState {
  return { ...state, inventory: new Map(Object.entries(inventory)) };
}

const AUGER = { [FRONTIER_AUGER.item]: 1 };
/** Dirt under (AT.x, AT.y) as well, so a level-1 camp may dig it 2 deep. */
const PIT = { special: [{ x: AT.x, y: AT.y, z: 1, char: 'd' }] };

/** Tap (AT.x, AT.y) `times` times, each tap on the state the last one left. */
function tapAt(state: FrontierState, times: number): FrontierState {
  let s = state;
  for (let i = 0; i < times; i += 1) s = frontierTap(s, AT.x, AT.y).state;
  return s;
}

describe('the auger: steeper pits', () => {
  it('lets the level rule go 2 deep, not 1', () => {
    expect(FRONTIER_AUGER.step).toBe(2);
    expect(levelStep(new Map())).toBe(1);
    expect(levelStep(new Map(Object.entries(AUGER)))).toBe(2);
  });

  it('without it a square goes 1 below its neighbours; with it, 2, and no further', () => {
    const plain = tapAt(world(), 1);
    expect(depthAt(plain.cube, AT.x, AT.y)).toBe(1);
    expect(frontierTap(plain, AT.x, AT.y).kind).toBe('refused');
    expect(previewTap(plain, AT.x, AT.y).kind).toBe('refused');

    const augered = tapAt(holding(world(PIT), AUGER), 1);
    expect(previewTap(augered, AT.x, AT.y).kind).toBe('mined');
    const second = frontierTap(augered, AT.x, AT.y);
    expect(second.kind).toBe('mined');
    expect(depthAt(second.state.cube, AT.x, AT.y)).toBe(2);
    expect(second.state.inventory.get(FRONTIER_AUGER.item)).toBe(1); // it does not wear out
    const third = frontierTap(second.state, AT.x, AT.y);
    expect(third.kind).toBe('refused');
    expect(third.refusal).toBe('neighbourHigher');
  });

  it('mayMine takes the step: a 1-deep hole may go on with step 2, a 2-deep one may not', () => {
    const one = tapAt(world(), 1).cube;
    expect(mayMine(one, AT.x, AT.y).allowed).toBe(false);
    expect(mayMine(one, AT.x, AT.y, 2).allowed).toBe(true);
    const two = tapAt(holding(world(PIT), AUGER), 2).cube;
    const check = mayMine(two, AT.x, AT.y, 2);
    expect(check.allowed).toBe(false);
    expect(check.higherNeighbours).toHaveLength(4);
  });

  it('is made from the book at a smelter, for its inputs and 1 tap', () => {
    const recipe = FRONTIER_RECIPES.find((r) => r.id === 'auger');
    expect(recipe?.output).toEqual({ item: FRONTIER_AUGER.item, count: 1 });
    const inputs = Object.fromEntries((recipe?.inputs ?? []).map((s) => [s.item, s.count]));
    const w = world();
    const smelting = holding(
      { ...w, camps: w.camps.map((c) => ({ ...c, level: 2, smelter: true })) },
      inputs,
    );
    const made = frontierAct(smelting, { kind: 'make', recipe: 'auger' });
    expect(made.done).toBe(true);
    expect(made.state.inventory.get(FRONTIER_AUGER.item)).toBe(1);
    expect(made.state.tapsLeft).toBe(smelting.tapsLeft - 1);
  });

  it('is sold at the market from a level-3 camp', () => {
    const lot = FRONTIER_MARKET.buyPrices.find((p) => p.item === FRONTIER_AUGER.item);
    expect(lot?.fromLevel).toBe(3);
    const at = (level: number): FrontierState => {
      const w = world({ inventory: { coin: lot?.coins ?? 0 } });
      const s = { ...w, camps: w.camps.map((c) => ({ ...c, level })) };
      // The first market day at this camp level's cadence.
      let shift = 1;
      while (!isMarketDay({ ...s, shift })) shift += 1;
      return { ...s, shift, marketOpen: true };
    };
    const bought = frontierAct(at(3), { kind: 'buy', item: FRONTIER_AUGER.item, lots: 1 });
    expect(bought.done).toBe(true);
    expect(bought.state.inventory.get(FRONTIER_AUGER.item)).toBe(1);
    expect(frontierAct(at(2), { kind: 'buy', item: FRONTIER_AUGER.item, lots: 1 }).done).toBe(
      false,
    );
  });

  it('the rule checker allows a 2-deep tap with an auger, and catches it without one', () => {
    const first = tapAt(holding(world(PIT), AUGER), 1);
    const step = `tap ${AT.x},${AT.y}`;
    const out = frontierAct(first, { kind: 'tap', x: AT.x, y: AT.y });
    expect(out.done).toBe(true);
    const steep = (problems: string[]): string[] =>
      problems.filter((p) => p.includes('level(s) below'));
    expect(steep(checkStep(first, step, out))).toEqual([]);
    // The same dig, as if the store had held no auger, breaks the level rule.
    const without = holding(first, {});
    expect(steep(checkStep(without, step, out))).toHaveLength(4);
  });
});
