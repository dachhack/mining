// Miners, the long-press dig, seeds from a harvest, and pulling up a sapling
// (owner, after the 0.20.0 build).
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_CROPS,
  FRONTIER_MARKET,
  FRONTIER_MINERS,
  FRONTIER_SEED_BACK,
  FRONTIER_SHIFT,
} from '../../src/data/frontier';
import {
  areaCost,
  digAreaPlan,
  digAreaRefusal,
  frontierAct,
  lotNow,
  mostLots,
  previewTap,
  tapsPerShift,
  tradeRefusal,
  upkeepDue,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { APPLE_TREE, GRASS, MAPLE_TREE, NO_FEATURE, TREE } from '../../src/engine/frontier/state';
import { depthAt } from '../../src/engine/heightmap';
import { MID, SIDE, world } from './frontierHelpers';

/** Do `action` and expect it to be done. */
function act(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.done, `${action.kind}: ${out.refusal ?? ''}`).toBe(true);
  return out.state;
}

const withMiners = (n: number, extra: Record<string, number> = {}): FrontierState =>
  world({ inventory: { [FRONTIER_MINERS.item]: n, ...extra } });

describe('miners', () => {
  it('are hired one at a time, each 100 coins dearer than the last, up to FRONTIER_MINERS.most', () => {
    // Owner, at shift 49 of a run: "I like pricier miners". 200, 300, ... 700.
    const lot = FRONTIER_MARKET.buyPrices.find((l) => l.item === FRONTIER_MINERS.item);
    expect(lot?.coins).toBe(200);
    expect(FRONTIER_MINERS.priceStep).toBe(100);
    const market = (n: number, coin = 5000): FrontierState => ({
      ...world({ inventory: { coin, [FRONTIER_MINERS.item]: n } }),
      shift: 10,
      marketOpen: true,
    });
    const one = act(market(0), { kind: 'buy', item: FRONTIER_MINERS.item, lots: 1 });
    expect(one.inventory.get('coin')).toBe(5000 - 200);
    const two = act(one, { kind: 'buy', item: FRONTIER_MINERS.item, lots: 1 });
    expect(two.inventory.get(FRONTIER_MINERS.item)).toBe(2);
    expect(two.inventory.get('coin')).toBe(5000 - 200 - 300);
    expect(lotNow(market(5), 'buy', FRONTIER_MINERS.item)?.coins).toBe(700);
    // One at a time.
    expect(tradeRefusal(market(0), 'buy', FRONTIER_MINERS.item, 2)).toBe('lots');
    expect(mostLots(market(0), 'buy', FRONTIER_MINERS.item)).toBe(1);
    // The fourth costs 500: 499 coins are not enough.
    expect(tradeRefusal(market(3, 499), 'buy', FRONTIER_MINERS.item, 1)).toBe('cost');
    expect(tradeRefusal(market(3, 500), 'buy', FRONTIER_MINERS.item, 1)).toBe(null);
    // Up to 6 (owner, on build 294: "two more levels of available miner hires"; it was 4).
    expect(FRONTIER_MINERS.most).toBe(6);
    expect(FRONTIER_MINERS.levels.length).toBe(6);
    expect(tradeRefusal(market(6), 'buy', FRONTIER_MINERS.item, 1)).toBe('owned');
    // Never sold.
    expect(FRONTIER_MARKET.sellPrices.some((l) => l.item === FRONTIER_MINERS.item)).toBe(false);
  });

  it('give 125, 135, 150, 165, 180 and 200 taps a shift from the next shift on', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((n) => tapsPerShift(new Map([['miner', n]])))).toEqual([
      FRONTIER_SHIFT.taps,
      125,
      135,
      150,
      165,
      180,
      200,
    ]);
    // The long-press dig of a 3 x 3 costs at most 8, 7, 6, 5, 4 and 3 taps
    // (engine 0.60.0; it was 5, 4, 3, 2, 2 and 1).
    expect([1, 2, 3, 4, 5, 6].map((n) => areaCost(new Map([['miner', n]])))).toEqual([
      8, 7, 6, 5, 4, 3,
    ]);
    const night = act(withMiners(3, { wood: 9, apple: 9 }), { kind: 'endShift' });
    expect(night.tapsLeft).toBe(150);
  });

  it('hired on a market day, add their taps to that day at once', () => {
    // Owner, after the 0.30.0 build: "Buying a miner did not increase my
    // turns". The day's taps are set before the market opens, so a miner
    // hired there used to count only from the next shift.
    const market: FrontierState = {
      ...world({ inventory: { coin: 1000 } }),
      shift: 10,
      marketOpen: true,
      tapsLeft: 90, // 10 lost to unpaid upkeep: the loss stays
    };
    const one = act(market, { kind: 'buy', item: FRONTIER_MINERS.item, lots: 1 });
    expect(one.tapsLeft).toBe(90 + (125 - FRONTIER_SHIFT.taps));
    const two = act(one, { kind: 'buy', item: FRONTIER_MINERS.item, lots: 1 });
    expect(two.tapsLeft).toBe(90 + (135 - FRONTIER_SHIFT.taps));
    // Anything else bought changes no taps.
    const wood = act(market, { kind: 'buy', item: 'wood', lots: 1 });
    expect(wood.tapsLeft).toBe(90);
  });

  it('each eat when the crew eats', () => {
    const food = (d: { item: string }[]): number => d.filter((x) => x.item === 'food').length;
    expect(food(upkeepDue(2, 1, 0))).toBe(1);
    expect(food(upkeepDue(2, 1, 3))).toBe(1 + 3 * FRONTIER_MINERS.foodEach);
    expect(food(upkeepDue(1, 1, 3))).toBe(0); // only on the shifts food is due
    const fed = act({ ...withMiners(2, { wood: 9, apple: 9 }), shift: 2 }, { kind: 'endShift' });
    expect(fed.inventory.get('apple')).toBe(9 - 3);
  });
});

describe('the long-press dig of a 3 x 3', () => {
  const C = { x: MID + 4, y: MID };

  it('works without miners too, for 1 tap a square dug', () => {
    // Owner, after the 0.21.0 build: "Long press should always be mine
    // everything possible in 3 by 3 at the expense of one move for each square
    // dug unless you have hired miners."
    expect(areaCost(new Map())).toBe(null);
    for (const n of [0]) {
      const w = withMiners(n);
      expect(digAreaRefusal(w, C.x, C.y), `${n} miners`).toBe(null);
      const out = act(w, { kind: 'digArea', ...C });
      expect(out.mined, `${n} miners`).toBe(9);
      expect(out.tapsLeft, `${n} miners`).toBe(w.tapsLeft - 9);
    }
    // Too few taps for every square: refused, as with miners.
    expect(digAreaRefusal({ ...withMiners(0), tapsLeft: 8 }, C.x, C.y)).toBe('noTaps');
  });

  it('digs every diggable square once, for the lesser of the crew cost and the squares dug', () => {
    // The first miner too (owner, after the 0.30.0 build: buying a miner did
    // not "make long tap mining less expensive"): 8, 7, 6, 5 since engine 0.60.0.
    for (const [n, cost] of [
      [1, 8],
      [2, 7],
      [3, 6],
      [4, 5],
    ] as const) {
      const w = withMiners(n);
      const out = act(w, { kind: 'digArea', ...C });
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          expect(depthAt(out.cube, C.x + dx, C.y + dy), `${n} miners`).toBe(1);
        }
      }
      expect(out.mined).toBe(9);
      expect(out.tapsLeft, `${n} miners`).toBe(w.tapsLeft - cost);
    }
  });

  it('costs no more taps than squares it dug, and leaves alone what a tap would not mine', () => {
    // Only one square of the 3 x 3 can be dug: the rest are a camp's ground or out of sight.
    const corner = { x: MID + 2, y: MID + 2 }; // its 3 x 3 overlaps the camp's
    const w = withMiners(2);
    const plan = frontierAct(w, { kind: 'digArea', ...corner });
    expect(plan.done).toBe(true);
    const dug = plan.state.mined;
    expect(dug).toBeLessThan(9);
    expect(plan.state.tapsLeft).toBe(w.tapsLeft - Math.min(7, dug));
    expect(depthAt(plan.state.cube, MID + 1, MID + 1)).toBe(0); // the camp's ground
  });

  it('gathers what is on the surface too: grass, trees, apples; one tap’s worth a square', () => {
    // Owner, after the 0.31.0 build: "long tap to dig should harvest surface resources".
    const w = world({
      inventory: { [FRONTIER_MINERS.item]: 2 },
      features: [
        { x: C.x - 1, y: C.y - 1, feature: GRASS },
        { x: C.x, y: C.y - 1, feature: TREE },
        { x: C.x + 1, y: C.y - 1, feature: APPLE_TREE, apples: 2 },
      ],
    });
    const plan = digAreaPlan(w, C.x, C.y);
    // Three squares gathered (one tap's worth each), six dug.
    expect(plan.taken).toEqual([
      { x: C.x - 1, y: C.y - 1 },
      { x: C.x, y: C.y - 1 },
      { x: C.x + 1, y: C.y - 1 },
    ]);
    expect(plan.dug.length).toBe(6);
    expect(plan.pickedApple).toBe(true);
    // The miners' cap covers the whole press: 7 taps with 2 miners.
    expect(plan.cost).toBe(7);
    const out = act(w, { kind: 'digArea', ...C });
    expect(out.tapsLeft).toBe(w.tapsLeft - 7);
    expect(out.inventory.get('grass')).toBeGreaterThan(0);
    expect(out.inventory.get('wood')).toBeGreaterThan(0);
    expect(out.inventory.get('apple')).toBe(1); // one pick, as one tap
    expect(out.features[C.x - 1 + SIDE * (C.y - 1)]).toBe(NO_FEATURE);
    expect(out.features[C.x + SIDE * (C.y - 1)]).toBe(NO_FEATURE);
    expect(out.features[C.x + 1 + SIDE * (C.y - 1)]).toBe(APPLE_TREE); // an apple left on it
    // A gathered square is not dug by the same press.
    expect(depthAt(out.cube, C.x, C.y - 1)).toBe(0);
    expect(out.mined).toBe(6);
  });

  it('gathers where nothing can be dug, never catches an animal, and without miners costs a tap a square', () => {
    const animals = [{ id: 1, x: C.x, y: C.y, facing: 0, restTaps: 99 }];
    const w = world({
      top: 'H', // hard rock: a base camp cannot dig it
      animals,
      features: [{ x: C.x + 1, y: C.y, feature: GRASS }],
    });
    const plan = digAreaPlan(w, C.x, C.y);
    expect(plan.dug).toEqual([]);
    expect(plan.taken).toEqual([{ x: C.x + 1, y: C.y }]);
    expect(plan.pickedApple).toBe(false);
    expect(plan.cost).toBe(1);
    const out = act(w, { kind: 'digArea', ...C });
    expect(out.animals).toHaveLength(1);
    expect(out.inventory.get('animal') ?? 0).toBe(0);
    expect(out.tapsLeft).toBe(w.tapsLeft - 1);
  });

  it('is refused with too few taps left, and where nothing can be dug', () => {
    const w = { ...withMiners(2), tapsLeft: 3 };
    expect(digAreaRefusal(w, C.x, C.y)).toBe('noTaps');
    expect(digAreaRefusal(withMiners(2), MID, MID)).toBe('nothing'); // a camp's own 3 x 3
  });
});

describe('a harvest gives a seed back half the time', () => {
  it('rolls FRONTIER_SEED_BACK on the world generator', () => {
    expect(FRONTIER_SEED_BACK).toBe(0.5);
    const crop = FRONTIER_CROPS[0];
    if (crop === undefined) throw new Error('a crop');
    const at = { x: MID - 4, y: MID };
    const i = at.x + SIDE * at.y;
    let seeds = 0;
    const tries = 200;
    for (let s = 1; s <= tries; s += 1) {
      const w = world();
      const ripe = {
        ...w,
        rng: { s },
        crops: w.crops.map((k, j) => (j === i ? 1 : k)),
        cropIn: w.cropIn.map((k, j) => (j === i ? 0 : k)),
      };
      const out = act(ripe, { kind: 'tap', ...at });
      expect(out.inventory.get(crop.crop)).toBe(crop.yield);
      seeds += out.inventory.get(crop.seed) ?? 0;
    }
    expect(seeds).toBeGreaterThan(tries * 0.35);
    expect(seeds).toBeLessThan(tries * 0.65);
  });
});

describe('a tap on a planted sapling', () => {
  it('pulls it up, back into the store, and does not dig the ground', () => {
    const at = { x: MID - 4, y: MID };
    const i = at.x + SIDE * at.y;
    const w = act(world({ inventory: { mapleSapling: 1 } }), {
      kind: 'plant',
      ...at,
      item: 'mapleSapling',
    });
    expect(w.stumps[i]).toBe(MAPLE_TREE);
    expect(previewTap(w, at.x, at.y).kind).toBe('uprooted');
    const out = frontierAct(w, { kind: 'tap', ...at });
    expect(out.done).toBe(true);
    expect(out.tap?.kind).toBe('uprooted');
    expect(out.state.tapsLeft).toBe(w.tapsLeft - 1);
    expect(out.state.inventory.get('mapleSapling')).toBe(1);
    expect(out.state.planted[i]).toBe(false);
    expect(out.state.stumps[i]).toBe(NO_FEATURE);
    expect(depthAt(out.state.cube, at.x, at.y)).toBe(0);
    // The next tap digs.
    expect(previewTap(out.state, at.x, at.y).kind).toBe('mined');
  });
});
