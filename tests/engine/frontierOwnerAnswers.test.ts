// Three answers the owner gave on build 294 (questions 207, 208 and 179):
// - no early tip on a contract the market can fill outright;
// - paths of bare dirt stay bare: grass never spreads onto them;
// - once tier-2 contracts are on the board, at most one tier-1 one is offered.
import { describe, expect, it } from 'vitest';
import { FRONTIER_BOARD, FRONTIER_CONTRACTS, FRONTIER_MARKET } from '../../src/data/frontier';
import {
  contractBoard,
  contractPay,
  createFrontier,
  frontierAct,
  isMarketDay,
  marketCanFill,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { GRASS, NO_FEATURE } from '../../src/engine/frontier/state';
import { MID, SIDE, world } from './frontierHelpers';

/** A world on `shift` holding contract `id`, taken on shift 30, and everything it asks for. */
function holding(id: string, shift: number): FrontierState {
  const def = FRONTIER_CONTRACTS.find((c) => c.id === id);
  if (def === undefined) throw new Error('no such contract');
  const inventory: Record<string, number> = {};
  for (const a of def.asks) inventory[a.item] = a.count;
  return { ...world({ inventory }), shift, contracts: [{ id, takenOn: 30 }] };
}

describe('the early tip (question 207)', () => {
  it('the market can fill a contract when it sells everything the contract asks for', () => {
    const sold = new Set<string>(FRONTIER_MARKET.buyPrices.map((lot) => lot.item));
    for (const c of FRONTIER_CONTRACTS) {
      expect(marketCanFill(c), c.id).toBe(c.asks.every((a) => sold.has(a.item)));
    }
    expect(marketCanFill({ asks: [{ item: 'wood', count: 30 }] })).toBe(true);
    expect(marketCanFill({ asks: [{ item: 'stone', count: 30 }] })).toBe(false);
    // Corn is grown, not bought: one ask the market does not sell is enough.
    expect(
      marketCanFill({
        asks: [
          { item: 'apple', count: 30 },
          { item: 'corn', count: 20 },
        ],
      }),
    ).toBe(false);
  });

  it('a contract the market can fill pays no tip when early', () => {
    // t1-firewood: 30 wood, due on shift 40. Five shifts early it pays its plain pay.
    const c = FRONTIER_CONTRACTS.find((x) => x.id === 't1-firewood');
    if (c === undefined) throw new Error('no firewood contract');
    expect(contractPay(holding(c.id, 35), c.id)).toBe(c.pays);
    expect(contractPay(holding(c.id, 31), c.id)).toBe(c.pays);
  });

  it('but it still pays less when late', () => {
    const c = FRONTIER_CONTRACTS.find((x) => x.id === 't1-firewood');
    if (c === undefined) throw new Error('no firewood contract');
    expect(contractPay(holding(c.id, 42), c.id)).toBe(Math.round(c.pays * 0.9)); // 2 late
  });

  it('a contract the market cannot fill keeps its tip', () => {
    const c = FRONTIER_CONTRACTS.find((x) => x.id === 't1-coal');
    if (c === undefined) throw new Error('no coal contract');
    expect(contractPay(holding(c.id, 35), c.id)).toBe(Math.round(c.pays * 1.1)); // 5 left
  });
});

describe('paths (question 208)', () => {
  it('a new world knows its paths: bare dirt, a few dozen squares or more', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = createFrontier(seed);
      const paths = s.paths.filter((p) => p).length;
      expect(paths, `seed ${seed}`).toBeGreaterThan(40);
      s.paths.forEach((p, i) => {
        if (p) expect(s.features[i], `seed ${seed} square ${i}`).toBe(NO_FEATURE);
      });
    }
  });

  it('grass never spreads onto a path, however many nights pass', () => {
    // A row of path across bare dirt, away from the camp.
    const y = MID + 6;
    const start = world();
    const paths = start.paths.map((_, i) => Math.floor(i / SIDE) === y);
    let s: FrontierState = { ...start, paths };
    for (let night = 0; night < 60; night += 1) {
      s = frontierAct(s, { kind: 'endShift' }).state;
    }
    for (let x = 0; x < SIDE; x += 1) {
      expect(s.features[x + SIDE * y], `path square ${x}`).toBe(NO_FEATURE);
    }
    // Everywhere else the grass came: the row beside the path is green.
    const beside = Array.from({ length: SIDE }, (_, x) => s.features[x + SIDE * (y + 1)]);
    expect(beside.filter((f) => f === GRASS).length).toBeGreaterThan(5);
    expect(s.paths).toEqual(paths);
  });
});

describe('tier-1 contracts once tier 2 is on the board (question 179)', () => {
  /** A store holding plenty of everything any contract asks for. */
  const PLENTY: Record<string, number> = {};
  for (const c of FRONTIER_CONTRACTS) {
    for (const a of c.asks) PLENTY[a.item] = Math.max(PLENTY[a.item] ?? 0, a.count * 10);
  }
  /** A world at contract stage `stage` (3 or 4) on market day `shift`. */
  function at(stage: number, shift: number): FrontierState {
    const w = world({ inventory: PLENTY });
    const s = {
      ...w,
      shift,
      contractsDone: [stage === 4 ? 9 : 5, 0, 0],
      camps: w.camps.map((c) => ({ ...c, level: 3, smelter: stage === 4 })),
    };
    return { ...s, marketOpen: isMarketDay(s) };
  }
  const SHIFTS = Array.from({ length: 40 }, (_, i) => 30 + 3 * i);

  it('the numbers are the ones the owner chose', () => {
    expect(FRONTIER_BOARD.tier1Most).toBe(1);
  });

  it('from the stage with tier-2 contracts, a board offers at most one tier-1 contract', () => {
    for (const shift of SHIFTS) {
      const board = contractBoard(at(4, shift));
      expect(board.length, `shift ${shift}`).toBeGreaterThanOrEqual(FRONTIER_BOARD.offers[0]);
      expect(board.filter((c) => c.tier === 1).length, `shift ${shift}`).toBeLessThanOrEqual(1);
      // Clay and stone are still always asked for.
      for (const item of FRONTIER_BOARD.alwaysOffer) {
        expect(
          board.some((c) => c.asks.some((a) => a.item === item)),
          `${item} on shift ${shift}`,
        ).toBe(true);
      }
    }
  });

  it('tier-1 contracts do not vanish: some boards still offer one', () => {
    const withOne = SHIFTS.filter((shift) => contractBoard(at(4, shift)).some((c) => c.tier === 1));
    expect(withOne.length).toBeGreaterThan(5);
  });

  it('before that stage the board is all tier 1, as it was', () => {
    for (const shift of SHIFTS.slice(0, 10)) {
      const board = contractBoard(at(3, shift));
      expect(board.length).toBeGreaterThanOrEqual(FRONTIER_BOARD.offers[0]);
      expect(board.every((c) => c.tier === 1)).toBe(true);
    }
  });
});
