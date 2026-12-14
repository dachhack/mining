// Emergency needs (owner, question 247: "Let's add more buyers and
// interactions. Like emergency needs..."; asked, all three kinds; the
// numbers in FRONTIER_EMERGENCIES, src/data/buyers.ts).
//
// An emergency is a buyer urgently needing one of their tier-1 orders: it
// comes in the night, is due a few shifts later, and pays more coin and more
// rapport than the order would on the board. It is not taken: it is simply
// there, and can be delivered on any shift, for no tap, even with none left.
// One not delivered by its due shift goes in the night, at no cost (cosy).
//
// Three things bring one, at most one a night:
// - the night's events: raiders or a cave troll coming send the
//   Quartermaster, a dragon the Smith, a fire or spreading water the Builder;
// - on the night that starts a market day, a chance of one from any buyer;
// - on any other night, a smaller chance of one from any buyer.
// Only an order of the open stages the world can still fill is asked for,
// and never one already open. The draw has a generator of its own, from the
// seed and the shift, so the world's generator is untouched.

import { FRONTIER_BUYERS, FRONTIER_EMERGENCIES, FRONTIER_RAPPORT } from '../../data/buyers';
import type { BuyerId, EmergencyCause } from '../../data/buyers';
import { FRONTIER_BOARD, FRONTIER_CONTRACTS, FRONTIER_MARKET } from '../../data/frontier';
import type { FrontierContractDef } from '../../data/frontier';
import { createRng, nextInt } from '../rng';
import { canAfford, pay } from './camps';
import { contractById, contractStage, isCheapOff } from './contracts';
import { bestCampLevel } from './market';
import { deepestDug } from './raids';
import type { FrontierState } from './state';
import { worldCanFill, worldStock } from './stock';
import { gained } from './surface';

/** An emergency open now: whose order, why it came, and when it is due. */
export interface FrontierEmergency {
  /** The tier-1 contract it asks for, as on the board ('t1-stone'): also its id while open. */
  contract: string;
  buyer: BuyerId;
  cause: EmergencyCause;
  /** The shift it came on (the morning after its night). */
  cameOn: number;
  /** The last shift it can be delivered on. */
  due: number;
}

/** What the night just ended did, as far as emergencies care. */
export interface NightEvents {
  raid: boolean;
  troll: boolean;
  dragon: boolean;
  fire: boolean;
  flood: boolean;
}

/**
 * The tier-1 orders `buyer` (or any buyer, if `null`) could urgently need
 * now: of an open stage, a camp level reached, and fillable from what the
 * world still holds within reach (as the board counts it). None already open.
 */
export function emergencyOrders(
  state: FrontierState,
  buyer: BuyerId | null,
): FrontierContractDef[] {
  const stock = worldStock(state, deepestDug(state) + FRONTIER_BOARD.reachBelowDeepest);
  const open = contractStage(state);
  const level = bestCampLevel(state);
  return FRONTIER_CONTRACTS.filter(
    (c) =>
      c.tier === 1 &&
      (buyer === null || c.buyer === buyer) &&
      c.stage <= open &&
      (c.fromLevel ?? 1) <= level &&
      !state.emergencies.some((e) => e.contract === c.id) &&
      worldCanFill(stock, c.asks),
  );
}

/**
 * The night's emergencies: those past their due shift go, and at most one
 * new one comes (see the top of this file). `state` is the morning's (its
 * shift is the new shift); `events` what the night did. Returns the new state
 * and the emergency that came, if any.
 */
export function nightOfEmergencies(
  state: FrontierState,
  events: NightEvents,
): { state: FrontierState; came: FrontierEmergency | null } {
  const kept = state.emergencies.filter((e) => e.due >= state.shift);
  let next: FrontierState = { ...state, emergencies: kept };
  if (state.status !== 'active' || kept.length >= FRONTIER_EMERGENCIES.mostOpen) {
    return { state: next, came: null };
  }
  const rng = createRng(
    (Math.imul(state.seed, 0x2c1b3c6d) ^ Math.imul(state.shift, 0x297a2d39) ^ 0x5bd1e995) >>> 0,
  );
  // An event first, in this order; else the market day's chance, else the night's.
  const order: (keyof NightEvents)[] = ['raid', 'troll', 'dragon', 'fire', 'flood'];
  const event = order.find((e) => events[e]);
  let cause: EmergencyCause | null = null;
  let buyer: BuyerId | null = null;
  if (event !== undefined) {
    cause = event;
    buyer = FRONTIER_EMERGENCIES.eventBuyer[event];
  } else {
    const percent = next.marketOpen
      ? FRONTIER_EMERGENCIES.marketPercent
      : FRONTIER_EMERGENCIES.nightPercent;
    if (nextInt(rng, 100) < percent) cause = next.marketOpen ? 'market' : 'night';
  }
  if (cause === null) return { state: next, came: null };
  const orders = emergencyOrders(next, buyer);
  const order1 = orders[nextInt(rng, Math.max(1, orders.length))];
  if (order1 === undefined) return { state: next, came: null };
  const came: FrontierEmergency = {
    contract: order1.id,
    buyer: order1.buyer,
    cause,
    cameOn: state.shift,
    due: state.shift + FRONTIER_EMERGENCIES.dueShifts,
  };
  next = { ...next, emergencies: [...kept, came] };
  return { state: next, came };
}

/** The coins emergency `contract` pays, `off` percent cheaper if sold cheap. 0 if not known. */
export function emergencyPay(contract: string, off = 0): number {
  const def = contractById(contract);
  if (def === null) return 0;
  return Math.round((def.pays * FRONTIER_EMERGENCIES.payPercent * (100 - off)) / 10000);
}

/**
 * The rapport emergency `contract` earns: its order's (by tier, 50% more for
 * the buyer's favourite) times FRONTIER_EMERGENCIES.rapportPercent, and more
 * again when sold cheap. 0 if not known.
 */
export function emergencyRapport(contract: string, off = 0): number {
  const def = contractById(contract);
  if (def === null) return 0;
  const per = FRONTIER_RAPPORT.perContract;
  let points = per[def.tier - 1] ?? 0;
  const buyer = FRONTIER_BUYERS.find((b) => b.id === def.buyer);
  if (buyer !== undefined && def.asks.some((a) => a.item === buyer.favourite)) {
    points = (points * (100 + FRONTIER_RAPPORT.favouriteBonusPercent)) / 100;
  }
  points = (points * FRONTIER_EMERGENCIES.rapportPercent) / 100;
  const cheap = FRONTIER_RAPPORT.cheap.find((c) => c.offPercent === off);
  if (cheap !== undefined) points = (points * (100 + cheap.rapportPercent)) / 100;
  return Math.round(points);
}

/**
 * Why emergency `contract` cannot be delivered now, or `null` if it can:
 * 'none' (no such emergency open), 'discount' (not one of the cheap cuts),
 * 'cost' (the store does not hold everything it asks for).
 */
export function emergencyRefusal(
  state: FrontierState,
  contract: string,
  off = 0,
): 'none' | 'discount' | 'cost' | null {
  const open = state.emergencies.find((e) => e.contract === contract);
  const def = open === undefined ? null : contractById(contract);
  if (def === null) return 'none';
  if (!isCheapOff(off)) return 'discount';
  return canAfford(state.inventory, def.asks) ? null : 'cost';
}

/**
 * Deliver emergency `contract`: its items go, its coins come (`emergencyPay`),
 * it counts as a contract of its tier delivered, and its buyer's rapport
 * grows (`emergencyRapport`). The very same state if it cannot be.
 */
export function deliverEmergency(state: FrontierState, contract: string, off = 0): FrontierState {
  const def = contractById(contract);
  if (def === null || emergencyRefusal(state, contract, off) !== null) return state;
  const inventory = gained(pay(state.inventory, def.asks), {
    item: FRONTIER_MARKET.coin,
    count: emergencyPay(contract, off),
  });
  return {
    ...state,
    inventory,
    emergencies: state.emergencies.filter((e) => e.contract !== contract),
    contractsDone: state.contractsDone.map((n, i) => (i === def.tier - 1 ? n + 1 : n)),
    rapport: {
      ...state.rapport,
      [def.buyer]: state.rapport[def.buyer] + emergencyRapport(contract, off),
    },
  };
}
