// Price trends (decision notes 0113 and 0127). The owner, after the 339
// build: "Let's add resources price fluctuations." Then, after the
// helmet-icon build: "Market trends only on market days. They don't really
// make sense or are actionable other days. Tips on products you can buy at
// the market are okey, just price those items higher. If an item is not
// unlocked in the market for whatever reason, just don't show it. For the
// increased demand, just say x is in demand this day and fetching higher
// prices. Contract values for that item go up."
import { describe, expect, it } from 'vitest';
import { FRONTIER_CONTRACTS, FRONTIER_MARKET, FRONTIER_TRENDS } from '../../src/data/frontier';
import {
  contractPay,
  frontierAct,
  isMarketDay,
  lotNow,
  mostLots,
  tradeRefusal,
  trendOf,
} from '../../src/engine';
import type { FrontierState, FrontierTrend } from '../../src/engine';
import { canTrend, nightOfTrends } from '../../src/engine/frontier/trends';
import { createRng } from '../../src/engine/rng';
import { world } from './frontierHelpers';

/** A world on `shift` with `trends`, its market open, holding `inventory`. */
function market(
  trends: FrontierTrend[],
  inventory: Record<string, number> = {},
  shift = 10,
): FrontierState {
  return { ...world({ inventory }), shift, marketOpen: true, trends };
}

const up = (item: string, until = 10): FrontierTrend => ({ item, up: true, until });
const down = (item: string, until = 10): FrontierTrend => ({ item, up: false, until });

/** Every resource that can trend, a few of each in the store. */
const holdingAll = Object.fromEntries(FRONTIER_TRENDS.items.map((item) => [item, 5]));

describe('trends come on market days only', () => {
  // With a level-1 camp the market opens every 10 shifts: shift 10 is a market day, 11 is not.
  const marketDay = { ...world({ inventory: holdingAll }), shift: 10 };
  const otherDay = { ...world({ inventory: holdingAll }), shift: 11 };

  it('the night before a market day may start some, each for that day only', () => {
    expect(isMarketDay(marketDay)).toBe(true);
    let started = 0;
    let ups = 0;
    for (let seed = 1; seed <= 600; seed += 1) {
      const night = nightOfTrends(marketDay, createRng(seed));
      expect(night.started.length).toBeLessThanOrEqual(FRONTIER_TRENDS.most);
      expect(night.state.trends).toEqual(night.started);
      expect(new Set(night.started.map((t) => t.item)).size).toBe(night.started.length);
      for (const t of night.started) {
        expect(FRONTIER_TRENDS.items).toContain(t.item);
        expect(t.until).toBe(marketDay.shift);
        started += 1;
        if (t.up) ups += 1;
      }
    }
    // FRONTIER_TRENDS.most rolls, each with FRONTIER_TRENDS.chance.
    const expected = FRONTIER_TRENDS.most * FRONTIER_TRENDS.chance;
    expect(started / 600).toBeGreaterThan(expected - 0.1);
    expect(started / 600).toBeLessThan(expected + 0.1);
    expect(ups / started).toBeGreaterThan(0.35);
    expect(ups / started).toBeLessThan(0.65);
  });

  it('the night before any other day starts none, draws nothing, and ends the last ones', () => {
    expect(isMarketDay(otherDay)).toBe(false);
    const rng = createRng(5);
    const before = JSON.stringify(rng);
    const night = nightOfTrends({ ...otherDay, trends: [up('coal'), down('wood')] }, rng);
    expect(night.started).toEqual([]);
    expect(night.state.trends).toEqual([]);
    expect(JSON.stringify(rng)).toBe(before);
  });

  it('only a resource the player can act on trends: held, or sold by the market and open', () => {
    const bare = { ...world(), shift: 10 };
    // Wood and apples are sold from the start; coal is not sold, and none is held.
    expect(canTrend(bare, 'wood')).toBe(true);
    expect(canTrend(bare, 'coal')).toBe(false);
    expect(canTrend({ ...world({ inventory: { coal: 1 } }), shift: 10 }, 'coal')).toBe(true);
    for (let seed = 1; seed <= 200; seed += 1) {
      for (const t of nightOfTrends(bare, createRng(seed)).started) {
        expect(canTrend(bare, t.item)).toBe(true);
      }
    }
  });

  it('End shift rolls them before a market day, reports them, and the next night ends them', () => {
    let seen = false;
    for (let seed = 1; seed <= 40 && !seen; seed += 1) {
      const w = { ...world({ inventory: holdingAll }), shift: 9, rng: createRng(seed) };
      const out = frontierAct(w, { kind: 'endShift' });
      expect(out.state.marketOpen).toBe(true);
      const started = out.report?.trendsStarted ?? [];
      if (started.length === 0) continue;
      seen = true;
      expect(out.state.trends).toEqual(started);
      for (const t of started) expect(trendOf(out.state, t.item)).toBe(t.up ? 'up' : 'down');
      const after = frontierAct({ ...out.state, marketOpen: false }, { kind: 'endShift' });
      expect(after.state.trends).toEqual([]);
      expect(after.report?.trendsStarted).toEqual([]);
    }
    expect(seen).toBe(true);
  });
});

describe('a trend changes the market', () => {
  const coal = FRONTIER_MARKET.sellPrices.find((l) => l.item === 'coal') ?? { count: 1, coins: 1 };
  const wood = FRONTIER_MARKET.buyPrices.find((l) => l.item === 'wood') ?? { count: 1, coins: 1 };

  it(`demand up: selling pays ${FRONTIER_TRENDS.upSellTimes} times as much`, () => {
    const w = market([up('coal')], { coal: 4 * coal.count });
    expect(lotNow(w, 'sell', 'coal')).toMatchObject({
      count: coal.count,
      coins: coal.coins * FRONTIER_TRENDS.upSellTimes,
    });
    const out = frontierAct(w, { kind: 'sell', item: 'coal', lots: 4 });
    expect(out.state.inventory.get('coin')).toBe(4 * coal.coins * FRONTIER_TRENDS.upSellTimes);
  });

  it(`demand down: a coin takes ${FRONTIER_TRENDS.downSellTimes} times the goods`, () => {
    const w = market([down('coal')], { coal: 4 * coal.count * FRONTIER_TRENDS.downSellTimes });
    expect(lotNow(w, 'sell', 'coal')).toMatchObject({
      count: coal.count * FRONTIER_TRENDS.downSellTimes,
      coins: coal.coins,
    });
    expect(mostLots(w, 'sell', 'coal')).toBe(4);
    const out = frontierAct(w, { kind: 'sell', item: 'coal', lots: 4 });
    expect(out.state.inventory.get('coin')).toBe(4 * coal.coins);
    expect(out.state.inventory.get('coal') ?? 0).toBe(0);
  });

  it(`demand up: buying it costs ${FRONTIER_TRENDS.upBuyTimes} times the coins`, () => {
    const dearer = wood.coins * FRONTIER_TRENDS.upBuyTimes;
    const w = market([up('wood')], { coin: 3 * dearer });
    expect(lotNow(w, 'buy', 'wood')).toMatchObject({ count: wood.count, coins: dearer });
    expect(tradeRefusal(w, 'buy', 'wood', 1)).toBe(null);
    expect(mostLots(w, 'buy', 'wood')).toBe(3);
    const out = frontierAct(w, { kind: 'buy', item: 'wood', lots: 1 });
    expect(out.done).toBe(true);
    expect(out.state.inventory.get('coin')).toBe(2 * dearer);
    expect(out.state.inventory.get('wood')).toBe(wood.count);
    // Down, or no trend: it is sold at its usual price.
    const glut = market([down('wood')], { coin: 100 });
    expect(tradeRefusal(glut, 'buy', 'wood', 1)).toBe(null);
    expect(lotNow(glut, 'buy', 'wood')).toMatchObject({ count: wood.count, coins: wood.coins });
  });

  it('a trend that is over, or on another resource, changes nothing', () => {
    const w = market([up('coal', 9), up('stone')], { coal: 4 });
    expect(trendOf(w, 'coal')).toBe(null);
    expect(lotNow(w, 'sell', 'coal')).toMatchObject({ count: coal.count, coins: coal.coins });
  });
});

describe('a trend changes what contracts pay', () => {
  const def = FRONTIER_CONTRACTS.find((c) => c.asks.length === 1 && c.asks[0]?.item === 'coal');
  if (def === undefined) throw new Error('a coal contract');

  it(`up: ${FRONTIER_TRENDS.contractUpPercent}% more; down: ${-FRONTIER_TRENDS.contractDownPercent}% less; on the board and when delivered`, () => {
    const plain = market([]);
    expect(contractPay(plain, def.id)).toBe(def.pays);
    const more = Math.round((def.pays * (100 + FRONTIER_TRENDS.contractUpPercent)) / 100);
    const less = Math.round((def.pays * (100 + FRONTIER_TRENDS.contractDownPercent)) / 100);
    expect(contractPay(market([up('coal')]), def.id)).toBe(more);
    expect(contractPay(market([down('coal')]), def.id)).toBe(less);
    // Delivered while demand is up: the coins are the higher pay.
    const need = def.asks[0]?.count ?? 0;
    const held: FrontierState = {
      ...market([up('coal')], { coal: need }),
      contracts: [{ id: def.id, takenOn: 10 }],
    };
    const out = frontierAct(held, { kind: 'deliver', id: def.id });
    expect(out.done).toBe(true);
    expect(out.state.inventory.get('coin')).toBe(more);
  });
});
