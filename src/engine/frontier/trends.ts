// Price trends (decision note 0113; market days only, decision note 0127).
//
// The owner, after the 339 build: "Let's add resources price fluctuations.
// Daily there is a chance that you hear a resource demand is trending up or
// down. [...]" Then, after the helmet-icon build: "Market trends only on
// market days. They don't really make sense or are actionable other days.
// Tips on products you can buy at the market are okey, just price those
// items higher. If an item is not unlocked in the market for whatever
// reason, just don't show it. For the increased demand, just say x is in
// demand this day and fetching higher prices. Contract values for that item
// go up."
//
// - Each night (`nightOfTrends`, at End shift) the trends of the day that
//   ended are dropped. If the shift that is starting is a market day,
//   FRONTIER_TRENDS.most times, with a chance of FRONTIER_TRENDS.chance
//   each, a resource starts a trend, up or down alike, for that day only.
//   The resource is one of FRONTIER_TRENDS.items the player can act on that
//   day (`canTrend`): the store holds some, or the market sells it and has
//   it open. No two trends are on one resource. A night before any other
//   day draws nothing from the generator.
// - Demand **up**: the market pays more for it and asks more for it, and a
//   contract that asks for it pays more.
// - Demand **down**: the market pays less for it, and a contract that asks
//   for it pays less. It is sold at its usual price.
// - The market's side of this is in market.ts (`lotNow`), the contracts' in
//   contracts.ts (`contractTrendPercent`).
//
// The numbers are in src/data/frontier.ts.

import { FRONTIER_TRENDS } from '../../data/frontier';
import { nextFloat, nextInt } from '../rng';
import type { RngState } from '../rng';
import { isMarketDay, lotIsOpen, marketLot } from './market';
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

/**
 * True if `item` can trend on this shift's market day: the store holds some,
 * or the market sells it and has it open (owner: "If an item is not
 * unlocked in the market for whatever reason, just don't show it").
 */
export function canTrend(state: FrontierState, item: string): boolean {
  if ((state.inventory.get(item) ?? 0) > 0) return true;
  const lot = marketLot('buy', item);
  return lot !== null && lotIsOpen(state, lot);
}

/** What a night did to the trends. */
export interface TrendNight {
  state: FrontierState;
  /** The trends that started, for the market day that is starting (none before any other day). */
  started: FrontierTrend[];
}

/**
 * The night's trends, for `state` on the shift that is starting, rolled with
 * `rng` (which it advances only before a market day): see the top of this file.
 */
export function nightOfTrends(state: FrontierState, rng: RngState): TrendNight {
  const running = state.trends.filter((t) => t.until >= state.shift);
  if (!isMarketDay(state)) return { state: { ...state, trends: running }, started: [] };
  const started: FrontierTrend[] = [];
  for (let roll = 0; roll < FRONTIER_TRENDS.most; roll += 1) {
    if (nextFloat(rng) >= FRONTIER_TRENDS.chance) continue;
    const taken = [...running, ...started];
    const free = FRONTIER_TRENDS.items.filter(
      (item) => canTrend(state, item) && !taken.some((t) => t.item === item),
    );
    if (free.length === 0) break;
    const item = free[nextInt(rng, free.length)] ?? free[0] ?? '';
    const up = nextFloat(rng) < 0.5;
    started.push({ item, up, until: state.shift });
  }
  return { state: { ...state, trends: [...running, ...started] }, started };
}
