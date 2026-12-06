// Price trends (decision note 0113). The owner, after the 339 build: "Let's
// add resources price fluctuations. Daily there is a chance that you hear a
// resource demand is trending up or down. The demand change is in effect for
// 1 to 7 days and effects contract prices and availability of goods in the
// market."
import { describe, expect, it } from 'vitest';
import { FRONTIER_CONTRACTS, FRONTIER_MARKET, FRONTIER_TRENDS } from '../../src/data/frontier';
import {
  contractPay,
  frontierAct,
  lotNow,
  mostLots,
  tradeRefusal,
  trendOf,
} from '../../src/engine';
import type { FrontierState, FrontierTrend } from '../../src/engine';
import { nightOfTrends } from '../../src/engine/frontier/trends';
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

const up = (item: string, until = 12): FrontierTrend => ({ item, up: true, until });
const down = (item: string, until = 12): FrontierTrend => ({ item, up: false, until });

describe('a trend starts in the night', () => {
  it(`on about ${Math.round(FRONTIER_TRENDS.chance * 100)}% of nights: one resource, up or down, for ${FRONTIER_TRENDS.minDays} to ${FRONTIER_TRENDS.maxDays} days`, () => {
    const w = { ...world(), shift: 5 };
    let started = 0;
    let ups = 0;
    const days = new Set<number>();
    for (let seed = 1; seed <= 600; seed += 1) {
      const night = nightOfTrends(w, createRng(seed));
      if (night.started === null) {
        expect(night.state.trends).toEqual([]);
        continue;
      }
      started += 1;
      if (night.started.up) ups += 1;
      expect(FRONTIER_TRENDS.items).toContain(night.started.item);
      expect(night.state.trends).toEqual([night.started]);
      // In effect from the shift that is starting.
      days.add(night.started.until - w.shift + 1);
    }
    expect(started / 600).toBeGreaterThan(FRONTIER_TRENDS.chance - 0.06);
    expect(started / 600).toBeLessThan(FRONTIER_TRENDS.chance + 0.06);
    expect(ups / started).toBeGreaterThan(0.35);
    expect(ups / started).toBeLessThan(0.65);
    expect([...days].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('a trend whose days are over is gone, and the night says so', () => {
    const w = { ...world(), shift: 13, trends: [up('coal', 12), down('wood', 13)] };
    for (let seed = 1; seed <= 20; seed += 1) {
      const night = nightOfTrends(w, createRng(seed));
      expect(night.ended).toEqual([up('coal', 12)]);
      expect(night.state.trends.some((t) => t.item === 'coal' && t.until === 12)).toBe(false);
      expect(night.state.trends).toContainEqual(down('wood', 13));
    }
  });

  it(`at most ${FRONTIER_TRENDS.most} at a time, and never two on one resource`, () => {
    let w: FrontierState = { ...world(), shift: 5 };
    const rng = createRng(3);
    for (let night = 0; night < 400; night += 1) {
      w = nightOfTrends({ ...w, trends: w.trends.map((t) => ({ ...t, until: 99 })) }, rng).state;
      expect(w.trends.length).toBeLessThanOrEqual(FRONTIER_TRENDS.most);
      expect(new Set(w.trends.map((t) => t.item)).size).toBe(w.trends.length);
    }
    expect(w.trends).toHaveLength(FRONTIER_TRENDS.most);
  });

  it('End shift rolls it and reports it', () => {
    let seen = false;
    for (let seed = 1; seed <= 40 && !seen; seed += 1) {
      const w = { ...world({ inventory: { wood: 9, apple: 9 } }), rng: createRng(seed) };
      const out = frontierAct(w, { kind: 'endShift' });
      const started = out.report?.trendStarted ?? null;
      if (started === null) continue;
      seen = true;
      expect(out.state.trends).toEqual([started]);
      expect(trendOf(out.state, started.item)).toBe(started.up ? 'up' : 'down');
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

  it('demand up: the market has none of it to sell you', () => {
    const w = market([up('wood')], { coin: 100 });
    expect(tradeRefusal(w, 'buy', 'wood', 1)).toBe('scarce');
    expect(mostLots(w, 'buy', 'wood')).toBe(0);
    expect(frontierAct(w, { kind: 'buy', item: 'wood', lots: 1 }).done).toBe(false);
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
