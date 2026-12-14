// Contracts and the phases of a run (docs/plans/progression-phases.md,
// sections 1 and 5; PR 5).
//
// - The board: on a market day (market.ts) it shows 3 to 7 contracts, drawn
//   from the run's seed and the shift with a generator of its own, so the
//   board is never stored and the world's own generator is never touched:
//   the same seed and shift always show the same board.
// - Stages (owner, after the 0.25.0 build: "Let's stay heavy on clay stone
//   wood and hay in early game. Then coal and common ores mix in. Then
//   crops, sheep, syrup mix in. Then more refined ore products and larger
//   contracts. Then special ores and items."): every contract has a stage,
//   1 to 5, and the board offers only the stages open (`contractStage`):
//   stage 1 from the start; each later one with its milestone and its count
//   of contracts delivered, both needed (FRONTIER_STAGES). Up to
//   FRONTIER_BOARD.perStage are drawn from each open stage, and the day's 3
//   to 7 are taken from them in turn, the newest stage first, so the newest
//   stage is always offered and the earlier ones stay in the mix. A
//   contract with `fromLevel` waits for a camp of that level too (stone is
//   mined from level 2). Tiers no longer open the board: they say how big a
//   contract is, and what it pays.
// - Only contracts the world can fill are offered (stock.ts): what grows
//   back, or is bought and made, always counts (FRONTIER_BOARD.renewable);
//   mushrooms are counted.
// - Up to `contractLimit` (the best camp's level) are held at once.
// - Filling one from the board (`fillContract`; owner, on the hazards build:
//   "Should be able to immediately fill contracts if you have the
//   materials"): while the market is open, a contract on today's board
//   whose asks the store holds is delivered at once, without being held, so
//   it needs no free place. No tap: the market comes before the day. Held
//   contracts can be delivered while the market is open too, also for no tap.
// - Timing (owner, on build 289; FRONTIER_CONTRACT_TIMING): a contract is due
//   so many shifts after it is taken, by its tier. Delivered before, it pays
//   a tip for each shift left; after, less for each shift late, down to a
//   floor. It never fails by itself. Delivered on the shift it was taken (as
//   every filled contract is) it pays its plain pay. A contract the market
//   can fill outright (`marketCanFill`) pays no tip (question 207).
// - Fewer small contracts later (question 179): from the first stage with a
//   contract bigger than tier 1, a board offers at most
//   FRONTIER_BOARD.tier1Most tier-1 contracts.
// - Taking one (while the market is open, holding fewer than the limit; no tap), delivering it (any shift,
//   holding everything it asks for: the items leave the store and its
//   coins arrive), and dropping it (any shift, nothing back) cost no tap,
//   even with none left (owner, after the 0.20.0 build: "Free, any time").
//   A contract never ends the run.
// - The phase (plan section 1) is worked out from the camps and the
//   contracts done: 1 until a level-2 camp, 2 until a level-3 camp, 3 until
//   a tier-1 contract is done, 4 until a tier-2 one is, then 5. (Phases are
//   the run's goals on the contracts card; stages open the board.)
//
// The numbers are in src/data/frontier.ts.

import {
  FRONTIER_BOARD,
  FRONTIER_CONTRACTS,
  FRONTIER_CONTRACT_TIMING,
  FRONTIER_MARKET,
  FRONTIER_STAGES,
  FRONTIER_TRENDS,
} from '../../data/frontier';
import { FRONTIER_RAPPORT } from '../../data/buyers';
import type { ItemStack } from '../../data';
import type { FrontierContractDef } from '../../data/frontier';
import { createRng, nextInt } from '../rng';
import { canAfford, pay } from './camps';
import { bestCampLevel, marketIsOpen } from './market';
import { worldCanFill, worldStock } from './stock';
import { gained } from './surface';
import { deepestDug } from './raids';
import type { FrontierHeldContract, FrontierState } from './state';
import { trendOf } from './trends';
import { contractRapport } from './rapport';

/** True if `state` has reached the milestone `needs` names (FRONTIER_STAGES). */
function milestoneReached(
  state: FrontierState,
  needs: (typeof FRONTIER_STAGES)[number]['needs'],
): boolean {
  if (needs === 'level2') return bestCampLevel(state) >= 2;
  if (needs === 'level3') return bestCampLevel(state) >= 3;
  if (needs === 'smelter') return state.camps.some((c) => c.smelter);
  return (state.inventory.get('steelDrill') ?? 0) > 0 || state.camps.some((c) => c.deep);
}

/** How many contracts have been delivered in the run, every tier. */
export function contractsDelivered(state: FrontierState): number {
  return state.contractsDone.reduce((sum, n) => sum + n, 0);
}

/** The contract stage open now, 1 to 5 (see the top of this file). */
export function contractStage(state: FrontierState): number {
  let stage = 1;
  for (const next of FRONTIER_STAGES) {
    if (!milestoneReached(state, next.needs) || contractsDelivered(state) < next.delivered) break;
    stage = next.stage;
  }
  return stage;
}

/**
 * The board on the shift being played: up to FRONTIER_BOARD.perStage of
 * each open stage's contracts, in an order drawn from the seed and the
 * shift, of which 3 to 7 are taken, the newest stage first (see the top of
 * this file). Empty unless the market is open. Only contracts the world can
 * fill are offered (stock.ts; owner, on the hazards build: "Let's inventory
 * the entire board so that the contracts offered are not unfillable").
 */
export function contractBoard(state: FrontierState): FrontierContractDef[] {
  if (!marketIsOpen(state)) return [];
  // A generator of the board's own, from the seed and the shift (each kept
  // to 32 bits): the world's generator is untouched.
  const rng = createRng(
    (Math.imul(state.seed, 0x9e3779b1) ^ Math.imul(state.shift, 0x85ebca6b)) >>> 0,
  );
  // Only what is within reach of the deepest square dug counts (owner, after
  // the 0.20.0 build: "no keystone or relics etc if they are still far away").
  const stock = worldStock(state, deepestDug(state) + FRONTIER_BOARD.reachBelowDeepest);
  const level = bestCampLevel(state);
  const open = contractStage(state);
  // Question 179: once the stage with the first bigger contracts is open,
  // only `tier1Most` tier-1 contracts are offered. A stage's whole pool is
  // then drawn (not `perStage` of it), so there are enough bigger ones.
  const fewer = open >= firstBiggerStage();
  const perStage = fewer ? FRONTIER_CONTRACTS.length : FRONTIER_BOARD.perStage;
  let tier1Left = fewer ? FRONTIER_BOARD.tier1Most : FRONTIER_CONTRACTS.length;
  // Each open stage's draw, the first stage first.
  const byStage: FrontierContractDef[][] = [];
  for (let stage = 1; stage <= open; stage += 1) {
    const pool = FRONTIER_CONTRACTS.filter(
      (c) => c.stage === stage && (c.fromLevel ?? 1) <= level && worldCanFill(stock, c.asks),
    );
    // Draw without putting back: a few steps of a shuffle.
    const left = [...pool];
    const drawn: FrontierContractDef[] = [];
    while (drawn.length < perStage && left.length > 0) {
      const [picked] = left.splice(nextInt(rng, left.length), 1);
      if (picked !== undefined) drawn.push(picked);
    }
    byStage.push(drawn);
  }
  // At most 3 to 7 a day (owner: "Only 3-7 available to take"): taken in
  // turn from each stage, the newest first, so every open stage is offered;
  // then shown in the order of FRONTIER_CONTRACTS (the stages of a tier together).
  const [low, high] = FRONTIER_BOARD.offers;
  const most = low + nextInt(rng, high - low + 1);
  const chosen: FrontierContractDef[] = [];
  // How far into each stage's draw the taking has got.
  const next = byStage.map(() => 0);
  for (;;) {
    let any = false;
    for (let t = byStage.length - 1; t >= 0 && chosen.length < most; t -= 1) {
      const drawn = byStage[t] ?? [];
      let at = next[t] ?? 0;
      // Pass over tier-1 contracts once the day's few are taken.
      while (tier1Left <= 0 && drawn[at]?.tier === 1) at += 1;
      const pick = drawn[at];
      next[t] = at + 1;
      if (pick !== undefined) {
        chosen.push(pick);
        if (pick.tier === 1) tier1Left -= 1;
        any = true;
      }
    }
    if (!any || chosen.length >= most) break;
  }
  // Clay and stone on every board through stage 4 (owner, after the 0.26.0
  // build): a contract for each, drawn from those the board could offer, if
  // none was taken above; at the day's most, it takes the place of the last
  // one taken that asks for neither.
  // At every stage (owner, after the 0.31.0 build: "Let's make sure there are
  // stone and clay contracts always"); until then only through stage 4.
  {
    const asksFor = (c: FrontierContractDef, item: string): boolean =>
      c.asks.some((a) => a.item === item);
    for (const item of FRONTIER_BOARD.alwaysOffer) {
      if (chosen.some((c) => asksFor(c, item))) continue;
      const can = FRONTIER_CONTRACTS.filter(
        (c) =>
          c.stage <= open &&
          (c.fromLevel ?? 1) <= level &&
          asksFor(c, item) &&
          !chosen.includes(c) &&
          worldCanFill(stock, c.asks),
      );
      // A bigger one if the day's tier-1 contracts are taken; a tier-1 one
      // all the same if nothing bigger can ask for it (clay and stone come
      // before the limit).
      const bigger = can.filter((c) => c.tier > 1);
      const from = tier1Left <= 0 && bigger.length > 0 ? bigger : can;
      const pick = from[nextInt(rng, Math.max(1, from.length))];
      if (pick === undefined) continue;
      if (pick.tier === 1) tier1Left -= 1;
      if (chosen.length >= high) {
        let k = chosen.length - 1;
        while (
          k >= 0 &&
          FRONTIER_BOARD.alwaysOffer.some((it) => asksFor(chosen[k] as FrontierContractDef, it))
        )
          k -= 1;
        if (k < 0) continue;
        chosen.splice(k, 1);
      }
      chosen.push(pick);
    }
  }
  // One taken or filled today has left the board (`boardUsed`).
  return FRONTIER_CONTRACTS.filter((c) => chosen.includes(c) && !state.boardUsed.includes(c.id));
}

/** The first stage that has a contract bigger than tier 1 (FRONTIER_CONTRACTS). */
function firstBiggerStage(): number {
  let first = Infinity;
  for (const c of FRONTIER_CONTRACTS) {
    if (c.tier > 1 && c.stage < first) first = c.stage;
  }
  return first;
}

/**
 * True if the market sells every item the contract asks for (wood, hay,
 * apples, animals, clay), whenever it begins to sell them: such a contract
 * can be bought and handed over, so it pays no early tip (question 207).
 */
export function marketCanFill(contract: { asks: ItemStack[] }): boolean {
  return contract.asks.every((a) => FRONTIER_MARKET.buyPrices.some((lot) => lot.item === a.item));
}

/** The contract with this id, or `null`. */
export function contractById(id: string): FrontierContractDef | null {
  return FRONTIER_CONTRACTS.find((c) => c.id === id) ?? null;
}

/**
 * How many contracts may be held at once: the best camp's level (owner,
 * after the market-scene build: "Let's allow multiple contracts at a time.
 * As many as your highest camp level"). A deep camp counts as its level.
 */
export function contractLimit(state: FrontierState): number {
  return bestCampLevel(state);
}

/** The contracts held now, oldest first. */
export function heldContracts(state: FrontierState): FrontierContractDef[] {
  const held: FrontierContractDef[] = [];
  for (const h of state.contracts) {
    const def = contractById(h.id);
    if (def !== null) held.push(def);
  }
  return held;
}

/**
 * Why a contract action cannot be done now, or `null` if it can:
 * - 'holding': taking one while as many are held as `contractLimit` allows;
 * - 'closed': taking one while the market is not open;
 * - 'unknown': taking one that is not on today's board, or is held already;
 * - 'none': delivering or dropping one that is not held;
 * - 'cost': delivering one without everything it asks for;
 * - 'discount': a price cut that is not one of FRONTIER_RAPPORT.cheap's.
 */
export type ContractRefusal = 'holding' | 'closed' | 'unknown' | 'none' | 'cost' | 'discount';

/**
 * True if `off` is a price cut a delivery may take: 0 (full price), or one
 * of FRONTIER_RAPPORT.cheap's `offPercent` (selling cheap for rapport).
 */
export function isCheapOff(off: number): boolean {
  return off === 0 || FRONTIER_RAPPORT.cheap.some((c) => c.offPercent === off);
}

export function takeRefusal(state: FrontierState, id: string): ContractRefusal | null {
  if (state.contracts.length >= contractLimit(state)) return 'holding';
  if (!marketIsOpen(state)) return 'closed';
  if (!contractBoard(state).some((c) => c.id === id)) return 'unknown';
  if (state.contracts.some((c) => c.id === id)) return 'unknown';
  return null;
}

export function deliverRefusal(state: FrontierState, id: string, off = 0): ContractRefusal | null {
  const held = state.contracts.some((c) => c.id === id) ? contractById(id) : null;
  if (held === null) return 'none';
  if (!isCheapOff(off)) return 'discount';
  return canAfford(state.inventory, held.asks) ? null : 'cost';
}

export function dropRefusal(state: FrontierState, id: string): ContractRefusal | null {
  return state.contracts.some((c) => c.id === id) ? null : 'none';
}

/** True if some contract held can be delivered now. */
export function anyDeliverable(state: FrontierState): boolean {
  return state.contracts.some((c) => deliverRefusal(state, c.id) === null);
}

/** Take contract `id` from today's board. If `takeRefusal` says no, the very same state comes back. */
export function takeContract(state: FrontierState, id: string): FrontierState {
  if (takeRefusal(state, id) !== null) return state;
  return {
    ...state,
    contracts: [...state.contracts, { id, takenOn: state.shift }],
    boardUsed: [...state.boardUsed, id],
  };
}

/**
 * Why contract `id` cannot be filled from today's board now, or `null` if it can:
 * 'closed' (the market is not open), 'unknown' (not on today's board, or
 * held already: deliver that one instead), 'cost' (the store does not hold
 * everything it asks for).
 */
export function fillRefusal(state: FrontierState, id: string, off = 0): ContractRefusal | null {
  if (!marketIsOpen(state)) return 'closed';
  if (!isCheapOff(off)) return 'discount';
  const offered = contractBoard(state).find((c) => c.id === id);
  if (offered === undefined || state.contracts.some((c) => c.id === id)) return 'unknown';
  return canAfford(state.inventory, offered.asks) ? null : 'cost';
}

/**
 * Fill contract `id` from today's board at once, `off` percent cheaper (0, or
 * selling cheap for rapport). If `fillRefusal` says no, the very same state comes back.
 */
export function fillContract(state: FrontierState, id: string, off = 0): FrontierState {
  if (fillRefusal(state, id, off) !== null) return state;
  // Taken and delivered in one go: it is never held. It leaves today's board.
  const done = deliverContract(takeAnyway(state, id), id, off);
  return { ...done, boardUsed: [...done.boardUsed, id] };
}

/** `state` holding contract `id` too, whatever the limit (only for filling it at once). */
function takeAnyway(state: FrontierState, id: string): FrontierState {
  return { ...state, contracts: [...state.contracts, { id, takenOn: state.shift }] };
}

/**
 * The shift a held contract is due on: so many shifts after it was taken,
 * by its tier (FRONTIER_CONTRACT_TIMING). 0 for a contract that is not known.
 */
export function contractDue(held: FrontierHeldContract): number {
  const def = contractById(held.id);
  if (def === null) return 0;
  const shifts = FRONTIER_CONTRACT_TIMING.dueShifts;
  return held.takenOn + (shifts[def.tier - 1] ?? shifts[shifts.length - 1] ?? 0);
}

/**
 * How many percent more (a tip, for early) or less (for late) held contract
 * `id` would pay if delivered on this shift; 0 on its due shift, on the shift
 * it was taken, and for a contract not held.
 */
export function contractPayPercent(state: FrontierState, id: string): number {
  const held = state.contracts.find((c) => c.id === id);
  if (held === undefined || state.shift === held.takenOn) return 0;
  const timing = FRONTIER_CONTRACT_TIMING;
  const left = contractDue(held) - state.shift; // shifts to spare; negative when late
  if (left >= 0) {
    const def = contractById(id);
    if (!timing.tipWhenMarketFills && def !== null && marketCanFill(def)) return 0;
    return Math.min(timing.tipMostPercent, left * timing.tipPercentPerShift);
  }
  return -Math.min(timing.lateMostPercent, -left * timing.latePercentPerShift);
}

/**
 * The coins contract `id` would pay if delivered on this shift: its pay,
 * with the tip or the cut of `contractPayPercent` and of the price trends
 * (`contractTrendPercent`), less `off` percent when sold cheap for rapport,
 * to the nearest coin. A contract not held (one on the board) pays its plain pay.
 */
export function contractPay(state: FrontierState, id: string, off = 0): number {
  const def = contractById(id);
  if (def === null) return 0;
  const percent = contractPayPercent(state, id) + contractTrendPercent(state, id);
  return Math.round((def.pays * (100 + percent) * (100 - off)) / 10000);
}

/**
 * How many percent more or less contract `id` pays this shift for the price
 * trends on what it asks for (trends.ts): FRONTIER_TRENDS.contractUpPercent
 * for each asked item in demand, contractDownPercent (less) for each out of
 * demand, added up. 0 with no trend on any of them.
 */
export function contractTrendPercent(state: FrontierState, id: string): number {
  const def = contractById(id);
  if (def === null) return 0;
  let percent = 0;
  for (const item of new Set(def.asks.map((a) => a.item))) {
    const trend = trendOf(state, item);
    if (trend === 'up') percent += FRONTIER_TRENDS.contractUpPercent;
    if (trend === 'down') percent += FRONTIER_TRENDS.contractDownPercent;
  }
  return percent;
}

/**
 * Deliver held contract `id`: its items go, its coins come, it counts as
 * done for its tier, and its buyer's rapport grows (rapport.ts). `off` is a
 * price cut for more rapport (selling cheap: FRONTIER_RAPPORT.cheap), 0 for full price.
 */
export function deliverContract(state: FrontierState, id: string, off = 0): FrontierState {
  const held = contractById(id);
  if (held === null || deliverRefusal(state, id, off) !== null) return state;
  const rapport = {
    ...state.rapport,
    [held.buyer]: state.rapport[held.buyer] + contractRapport(state, id, off),
  };
  const contractsDone = state.contractsDone.map((n, i) => (i === held.tier - 1 ? n + 1 : n));
  const inventory = gained(pay(state.inventory, held.asks), {
    item: FRONTIER_MARKET.coin,
    count: contractPay(state, id, off),
  });
  const contracts = state.contracts.filter((c) => c.id !== id);
  return { ...state, inventory, contracts, contractsDone, rapport };
}

/** Drop held contract `id`: nothing back, nothing lost. */
export function dropContract(state: FrontierState, id: string): FrontierState {
  if (dropRefusal(state, id) !== null) return state;
  return { ...state, contracts: state.contracts.filter((c) => c.id !== id) };
}

/** The phase of the run, 1 to 5 (plan section 1). */
export function runPhase(state: FrontierState): number {
  const best = bestCampLevel(state);
  if (best < 2) return 1;
  if (best < 3 && (state.contractsDone[0] ?? 0) === 0) return 2;
  if ((state.contractsDone[0] ?? 0) === 0) return 3;
  if ((state.contractsDone[1] ?? 0) === 0) return 4;
  return 5;
}
