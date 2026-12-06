// Price trends (decision note 0113).
//
// The owner, after the 339 build: "Let's add resources price fluctuations.
// Daily there is a chance that you hear a resource demand is trending up or
// down. The demand change is in effect for 1 to 7 days and effects contract
// prices and availability of goods in the market."
//
// - Each night (`nightOfTrends`, at End shift) the trends whose days are over
//   are dropped, and with a chance of FRONTIER_TRENDS.chance a new one
//   starts: one resource of FRONTIER_TRENDS.items that is not trending, up
//   or down alike, in effect for minDays to maxDays shifts from the shift
//   that is starting. No more than FRONTIER_TRENDS.most run at once.
// - Demand **up**: the market pays more for it, has none of it to sell, and
//   a contract that asks for it pays more.
// - Demand **down**: the market pays less for it, and a contract that asks
//   for it pays less. It is sold at its usual price.
// - The market's side of this is in market.ts (`lotNow`, 'scarce'), the
//   contracts' in contracts.ts (`contractTrendPercent`).
//
// The numbers are in src/data/frontier.ts.

import { FRONTIER_TRENDS } from '../../data/frontier';
import { nextFloat, nextInt } from '../rng';
import type { RngState } from '../rng';
import type { FrontierState, FrontierTrend } from './state';

/** The trend on `item` this shift: 'up', 'down', or `null` if there is none. */
export function trendOf(state: FrontierState, item: string): 'up' | 'down' | null {
  const trend = state.trends.find((t) => t.item === item && t.until >= state.shift);
  return trend === undefined ? null : trend.up ? 'up' : 'down';
}

/** The trends in effect this shift, oldest first. */
export function trendsNow(state: FrontierState): FrontierTrend[] {
  return state.trends.filter((t) => t.until >= state.shift);
}

/** What a night did to the trends. */
export interface TrendNight {
  state: FrontierState;
  /** The trend that started, or `null`. */
  started: FrontierTrend | null;
  /** The trends whose days are over. */
  ended: FrontierTrend[];
}

/**
 * The night's trends, for `state` on the shift that is starting, rolled with
 * `rng` (which it advances): see the top of this file.
 */
export function nightOfTrends(state: FrontierState, rng: RngState): TrendNight {
  const ended = state.trends.filter((t) => t.until < state.shift);
  const running = state.trends.filter((t) => t.until >= state.shift);
  const free = FRONTIER_TRENDS.items.filter((item) => !running.some((t) => t.item === item));
  if (
    running.length >= FRONTIER_TRENDS.most ||
    free.length === 0 ||
    nextFloat(rng) >= FRONTIER_TRENDS.chance
  ) {
    return { state: { ...state, trends: running }, started: null, ended };
  }
  const item = free[nextInt(rng, free.length)] ?? free[0] ?? '';
  const up = nextFloat(rng) < 0.5;
  const days =
    FRONTIER_TRENDS.minDays + nextInt(rng, FRONTIER_TRENDS.maxDays - FRONTIER_TRENDS.minDays + 1);
  const started: FrontierTrend = { item, up, until: state.shift + days - 1 };
  return { state: { ...state, trends: [...running, started] }, started, ended };
}
