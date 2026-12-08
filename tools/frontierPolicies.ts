// Policies for the new game's simulator (plan B3): scripted players that
// choose the next step from what the player may know. Each is
// deterministic: the same seed and the same state give the same step (the
// random policy draws from its own seeded generator, never the clock).
//
// - random:   a step at random among the useful ones (a tap that takes or
//             mines something, a camp it can place, upgrade or demolish, a
//             smelter it can build, a recipe it can make, a lantern it
//             can hang, one lot it can sell or buy on a market day, a
//             sapling it holds, a pen it can build or use, a contract
//             it can take or deliver; it never drops one),
//             ending the shift when out of taps; it never closes the mine.
// - gatherer: tools/frontierRun.ts: builds a smelter, smelts and makes the
//             tools and lanterns, keeps a pen and makes hay, sells
//             surplus on market days, plants saplings,
//             upgrades, places up to 3 camps, takes plants and animals,
//             mines; spends everything as it comes.
// - careful:  the gatherer, but it keeps wood and food back for upkeep (no
//             camp, upgrade or wood-using recipe while short).
// - digger:   digs a pit next to the first camp, as deep as the camps let
//             it, gathering only to pay upkeep.
// - idle:     gathers nothing: it ends every shift, going hungry once the
//             store runs dry. The hunger path, start to end.

import {
  FRONTIER_CROPS,
  FRONTIER_ENCOUNTER,
  FRONTIER_FOODS,
  FRONTIER_MARKET,
  FRONTIER_RECIPES,
  FRONTIER_SMELTER,
} from '../src/data/frontier';
import {
  campAt,
  coverLevels,
  contractBoard,
  createRng,
  deliverRefusal,
  takeRefusal,
  fillRefusal,
  marketIsOpen,
  tradeRefusal,
  previewTap,
  placeRefusal,
  penRefusal,
  plantRefusal,
  upgradeRefusal,
  demolishRefusal,
  lanternRefusal,
  towerRefusal,
  barracksRefusal,
  guardRefusal,
  deployRefusal,
  strikeRefusal,
  troopReach,
  dragonStrikeRefusal,
  readyTroops,
  troopRefusal,
  deepUpgradeRefusal,
  sinkRefusal,
  makeRefusal,
  smelterRefusal,
  smelterUpgradeRefusal,
  loadRefusal,
  upkeepDue,
  guardsHired,
  minersHeld,
  fillSquareRefusal,
  buildRefusal,
  hireRefusal,
  digAreaRefusal,
  blastRefusal,
  removeBuildingRefusal,
} from '../src/engine';
import type { FrontierState } from '../src/engine';
import { nextFloat } from '../src/engine/rng';
import type { RngState } from '../src/engine/rng';
import { NO_FEATURE } from '../src/engine/frontier/state';
import { gathererStep, isBareAppleTree } from './frontierRun';
import type { FrontierStep } from './frontierRun';

export const FRONTIER_POLICY_NAMES = ['random', 'gatherer', 'careful', 'digger', 'idle'] as const;
export type FrontierPolicyName = (typeof FRONTIER_POLICY_NAMES)[number];

/** A policy: the next step for a state, or `null` to stop playing. */
export type FrontierPolicy = (state: FrontierState) => FrontierStep | null;

export function isFrontierPolicyName(name: string): name is FrontierPolicyName {
  return (FRONTIER_POLICY_NAMES as readonly string[]).includes(name);
}

/** A fresh policy for one run on `seed`. */
export function makeFrontierPolicy(name: FrontierPolicyName, seed: number): FrontierPolicy {
  if (name === 'random') return withMarket(randomPolicy(createRng((seed ^ 0x2545f491) >>> 0)));
  if (name === 'careful') return withMarket(carefulStep);
  if (name === 'digger') return withMarket(diggerStep);
  if (name === 'idle') return withMarket(idleStep);
  return withMarket(gathererStep);
}

/** The steps that can be taken while the market is open (market.ts). */
const MARKET_VERBS = ['sell', 'buy', 'takeContract', 'fillContract', 'deliver', 'closeMarket'];

/**
 * `policy`, closing the market when it is open and the policy's step is
 * not a market action: the market opens after a market day's night, and
 * the day starts only once it is closed.
 */
function withMarket(policy: FrontierPolicy): FrontierPolicy {
  return (state) => {
    // An encounter comes first (encounters.ts): the troops fight (below),
    // and then the round is ended.
    if (state.status === 'active' && state.hazards.encounter !== null) return fightStep(state);
    const step = policy(state);
    if (!state.marketOpen || step === null) return step;
    return MARKET_VERBS.includes(step.split(' ')[0] ?? '') ? step : 'closeMarket';
  };
}

/**
 * A step of an encounter, the same for every policy: strike a marauder a
 * troop is beside; else deploy a ready guard on the free square nearest a
 * marauder; else move a troop as near the nearest marauder as it can go; else end the round.
 */
function fightStep(state: FrontierState): FrontierStep {
  const e = state.hazards.encounter;
  if (e === null) return 'endRound';
  if (e.dragon !== null) return dragonFightStep(state, e.dragon.target);
  const far = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const nearest = (from: { x: number; y: number }): number =>
    Math.min(...e.marauders.map((m) => far(from, m)));
  for (const troop of e.troops) {
    for (const m of e.marauders) {
      if (strikeRefusal(state, troop.id, m.id) === null)
        return `strikeMarauder ${troop.id} ${m.id}`;
    }
  }
  if (e.marauders.length === 0) return 'endRound';
  for (const camp of state.camps) {
    // The kind to send: a knight before a guard before a dog before an archer.
    const kind = (['knight', 'guard', 'dog', 'archer'] as const).find(
      (k) => readyTroops(camp, e, k) > 0,
    );
    if (kind === undefined) continue;
    let best: { x: number; y: number } | null = null;
    const reach = FRONTIER_ENCOUNTER.deployReach;
    for (let y = camp.y - reach; y <= camp.y + reach; y += 1) {
      for (let x = camp.x - reach; x <= camp.x + reach; x += 1) {
        if (deployRefusal(state, camp.id, x, y, kind) !== null) continue;
        if (best === null || nearest({ x, y }) < nearest(best)) best = { x, y };
      }
    }
    if (best !== null) {
      // A guard is the plain step, as recorded before there were other kinds.
      const which = kind === 'guard' ? '' : ` ${kind}`;
      return `deployTroop ${camp.id} ${best.x},${best.y}${which}`;
    }
  }
  for (const troop of e.troops) {
    if (troop.moved || troop.acted) continue;
    // A move: to the square in its reach nearest a marauder, if that is nearer than it stands.
    let best: { x: number; y: number } | null = null;
    for (const to of troopReach(state, troop.id)) {
      if (nearest(to) < nearest(best ?? troop)) best = to;
    }
    if (best !== null) return `moveTroop ${troop.id} ${best.x},${best.y}`;
  }
  return 'endRound';
}

/**
 * A step of a dragon's encounter, the same for every policy: strike it with
 * a troop that can; else deploy a ready troop on the square near its camp
 * that is nearest the square the dragon is marked to land on; else walk a
 * troop that has not moved as near that square as it can go without
 * standing on it (an archer stops 2 squares off, out of its breath); else
 * end the round.
 */
function dragonFightStep(
  state: FrontierState,
  target: { x: number; y: number } | null,
): FrontierStep {
  const e = state.hazards.encounter;
  if (e === null) return 'endRound';
  for (const troop of e.troops) {
    if (dragonStrikeRefusal(state, troop.id) === null) return `strikeDragon ${troop.id}`;
  }
  // No animal in the open: it has no target, and flies off by itself.
  if (target === null) return 'endRound';
  const far = (sq: { x: number; y: number }): number =>
    Math.max(Math.abs(sq.x - target.x), Math.abs(sq.y - target.y));
  for (const camp of state.camps) {
    const kind = (['knight', 'guard', 'dog', 'archer'] as const).find(
      (k) => readyTroops(camp, e, k) > 0,
    );
    if (kind === undefined) continue;
    const reach = FRONTIER_ENCOUNTER.deployReach;
    let best: { x: number; y: number } | null = null;
    for (let y = camp.y - reach; y <= camp.y + reach; y += 1) {
      for (let x = camp.x - reach; x <= camp.x + reach; x += 1) {
        if (far({ x, y }) === 0) continue;
        if (deployRefusal(state, camp.id, x, y, kind) !== null) continue;
        if (best === null || far({ x, y }) < far(best)) best = { x, y };
      }
    }
    if (best !== null) {
      const which = kind === 'guard' ? '' : ` ${kind}`;
      return `deployTroop ${camp.id} ${best.x},${best.y}${which}`;
    }
  }
  for (const troop of e.troops) {
    if (troop.moved || troop.acted) continue;
    // How near it wants to stand: beside the square, or an archer 2 off.
    const want = troop.kind === 'archer' ? 2 : 1;
    const off = (sq: { x: number; y: number }): number => Math.abs(far(sq) - want);
    let best: { x: number; y: number } | null = null;
    for (const to of troopReach(state, troop.id)) {
      if (off(to) < off(best ?? troop)) best = to;
    }
    if (best !== null) return `moveTroop ${troop.id} ${best.x},${best.y}`;
  }
  return 'endRound';
}

/** The idle policy (see the top of this file). */
function idleStep(state: FrontierState): FrontierStep | null {
  if (state.status !== 'active') return null;
  return 'endShift';
}

/** Every lit square where a tap does something now, row by row. */
function usefulTaps(state: FrontierState): { x: number; y: number }[] {
  const found: { x: number; y: number }[] = [];
  const lit = coverLevels(state.camps, state.cube.size.x, state.cube.size.y);
  for (let y = 0; y < state.cube.size.y; y += 1) {
    for (let x = 0; x < state.cube.size.x; x += 1) {
      if ((lit[x + state.cube.size.x * y] ?? 0) === 0) continue;
      const kind = previewTap(state, x, y).kind;
      if (kind === 'mined' || kind === 'harvested') found.push({ x, y });
    }
  }
  return found;
}

/** The random policy, drawing from `rng`. */
function randomPolicy(rng: RngState): FrontierPolicy {
  return (state) => {
    if (state.status !== 'active') return null;
    if (state.tapsLeft === 0) return 'endShift';
    const options: FrontierStep[] = usefulTaps(state).map((s) => `tap ${s.x},${s.y}`);
    for (const camp of state.camps) {
      if (upgradeRefusal(state, camp.id) === null) options.push(`upgrade ${camp.id}`);
      if (demolishRefusal(state, camp.id) === null) options.push(`demolish ${camp.id}`);
      if (smelterRefusal(state, camp.id) === null) options.push(`buildSmelter ${camp.id}`);
      if (smelterUpgradeRefusal(state, camp.id) === null) options.push(`upgradeSmelter ${camp.id}`);
      for (const ore of FRONTIER_SMELTER.ores) {
        if (loadRefusal(state, camp.id, ore) === null)
          options.push(`loadSmelter ${camp.id} ${ore}`);
      }
      if (lanternRefusal(state, camp.id) === null) options.push(`hangLantern ${camp.id}`);
      if (towerRefusal(state, camp.id) === null) options.push(`buildTower ${camp.id}`);
      if (barracksRefusal(state, camp.id) === null) options.push(`buildBarracks ${camp.id}`);
      if (guardRefusal(state, camp.id) === null) options.push(`hireGuard ${camp.id}`);
      for (const kind of ['archer', 'knight'] as const) {
        if (troopRefusal(state, camp.id, kind) === null)
          options.push(`hireTroop ${camp.id} ${kind}`);
      }
      if (deepUpgradeRefusal(state, camp.id) === null) options.push(`upgradeDeep ${camp.id}`);
      if (sinkRefusal(state, camp.id) === null) options.push(`sinkCamp ${camp.id}`);
      for (const kind of ['buildPen', 'penIn', 'penOut'] as const) {
        if (penRefusal(state, kind, camp.id) === null) options.push(`${kind} ${camp.id}`);
      }
    }
    for (const recipe of FRONTIER_RECIPES) {
      if (makeRefusal(state, recipe.id) === null) options.push(`make ${recipe.id}`);
    }
    // While the market is open, one lot of anything it can sell or buy.
    if (marketIsOpen(state)) {
      options.push('closeMarket');
      for (const lot of FRONTIER_MARKET.sellPrices) {
        if (tradeRefusal(state, 'sell', lot.item, 1) === null) options.push(`sell ${lot.item} 1`);
      }
      for (const lot of FRONTIER_MARKET.buyPrices) {
        if (tradeRefusal(state, 'buy', lot.item, 1) === null) options.push(`buy ${lot.item} 1`);
      }
    }
    // A contract: take or fill one from the board, or deliver one held.
    for (const offer of contractBoard(state)) {
      if (takeRefusal(state, offer.id) === null) options.push(`takeContract ${offer.id}`);
      if (fillRefusal(state, offer.id) === null) options.push(`fillContract ${offer.id}`);
    }
    for (const held of state.contracts) {
      if (deliverRefusal(state, held.id) === null) options.push(`deliver ${held.id}`);
    }
    // A sapling it holds, on a few squares tried at random.
    // The long-press dig of a 3 x 3, tried at a few random squares.
    for (let k = 0; k < 4; k += 1) {
      const x = Math.floor(nextFloat(rng) * state.cube.size.x);
      const y = Math.floor(nextFloat(rng) * state.cube.size.y);
      if (digAreaRefusal(state, x, y) === null) options.push(`digArea ${x},${y}`);
      // A blasting charge, if one is held (engine 0.32.0).
      if (blastRefusal(state, x, y) === null) options.push(`blast ${x},${y}`);
    }
    // A building of any kind, and a hire at a work camp, tried at a few random squares.
    for (let k = 0; k < 4; k += 1) {
      const x = Math.floor(nextFloat(rng) * state.cube.size.x);
      const y = Math.floor(nextFloat(rng) * state.cube.size.y);
      for (const kind of [
        'sawHouse',
        'sugarShack',
        'ciderHouse',
        'prospector',
        'barricade',
        'trench',
        'lumberCamp',
        'farmCamp',
        'hermitCamp',
      ]) {
        if (buildRefusal(state, kind, x, y) === null) options.push(`build ${kind} ${x},${y}`);
      }
    }
    // Demolishing a building, for half its cost back (engine 0.32.0).
    for (const b of state.buildings) {
      if (removeBuildingRefusal(state, b.x, b.y) === null)
        options.push(`removeBuilding ${b.x},${b.y}`);
    }
    for (const b of state.buildings) {
      for (const who of ['worker', 'horse'] as const) {
        if (hireRefusal(state, b.x, b.y, who) === null) options.push(`hire ${b.x},${b.y} ${who}`);
      }
    }
    // A dug square filled with dirt, tried at a few random squares.
    for (let k = 0; k < 4; k += 1) {
      const x = Math.floor(nextFloat(rng) * state.cube.size.x);
      const y = Math.floor(nextFloat(rng) * state.cube.size.y);
      if (fillSquareRefusal(state, x, y) === null) options.push(`fillSquare ${x},${y}`);
    }
    for (const item of [
      'sapling',
      'appleSapling',
      'mapleSapling',
      ...FRONTIER_CROPS.map((c) => c.seed),
    ]) {
      if ((state.inventory.get(item) ?? 0) < 1) continue;
      for (let k = 0; k < 4; k += 1) {
        const x = Math.floor(nextFloat(rng) * state.cube.size.x);
        const y = Math.floor(nextFloat(rng) * state.cube.size.y);
        if (plantRefusal(state, x, y, item) === null) options.push(`plant ${x},${y} ${item}`);
      }
    }
    // A few places for a camp, tried at random squares (all of them would be slow).
    for (let i = 0; i < 8; i += 1) {
      const x = Math.floor(nextFloat(rng) * state.cube.size.x);
      const y = Math.floor(nextFloat(rng) * state.cube.size.y);
      if (placeRefusal(state, x, y) === null) options.push(`place ${x},${y}`);
      if (placeRefusal(state, x, y, true) === null) options.push(`placeDeep ${x},${y}`);
    }
    options.push('endShift'); // sometimes it ends a shift early
    return options[Math.floor(nextFloat(rng) * options.length)] ?? 'endShift';
  };
}

/** How much of `item` the next few shifts' upkeep needs. */
function upkeepAhead(state: FrontierState, item: 'wood' | 'food', shifts: number): number {
  let need = 0;
  for (let s = state.shift; s < state.shift + shifts; s += 1) {
    need += upkeepDue(
      s,
      state.camps.length,
      minersHeld(state.inventory),
      guardsHired(state),
    ).filter((d) => d.item === item).length;
  }
  return need;
}

/** Food held, in upkeep's units: apples, grass (FRONTIER_FOODS says how much is 1 food) and animals. */
function foodHeld(state: FrontierState): number {
  let food = 0;
  for (const f of FRONTIER_FOODS) {
    food += Math.floor((state.inventory.get(f.item) ?? 0) / f.count);
  }
  return food;
}

/** True if `item` can pay food upkeep. */
function isFood(item: string | undefined): boolean {
  return FRONTIER_FOODS.some((f) => f.item === item);
}

/** True if `step` spends what upkeep needs: a camp, an upgrade, a pen, or a recipe with wood or food in it. */
function spendsUpkeep(step: FrontierStep): boolean {
  if (step.startsWith('place') || step.startsWith('upgrade') || step.startsWith('buildPen'))
    return true;
  if (!step.startsWith('make ')) return false;
  const recipe = FRONTIER_RECIPES.find((r) => r.id === step.slice('make '.length));
  return (recipe?.inputs ?? []).some((stack) => stack.item === 'wood' || isFood(stack.item));
}

/**
 * The careful policy: never
 * spend wood or food on a camp if that leaves too little for the next 4
 * shifts' upkeep; otherwise play as the gatherer, gathering for upkeep first.
 */
function carefulStep(state: FrontierState): FrontierStep | null {
  if (state.status !== 'active') return null;
  if (state.marketOpen) return gathererStep(state); // the market first, then the day
  if (state.tapsLeft === 0) {
    return 'endShift';
  }
  const woodNeed = upkeepAhead(state, 'wood', 4);
  const foodNeed = upkeepAhead(state, 'food', 4);
  const short =
    (state.inventory.get('wood') ?? 0) < woodNeed
      ? 'wood'
      : foodHeld(state) < foodNeed
        ? 'food'
        : null;
  if (short !== null) {
    // Gather what upkeep needs first: trees for wood; apples, grass or animals for food.
    const near = state.camps[state.camps.length - 1] ?? { x: 0, y: 0 };
    const taps = usefulTaps(state).sort(
      (a, b) =>
        Math.abs(a.x - near.x) +
        Math.abs(a.y - near.y) -
        (Math.abs(b.x - near.x) + Math.abs(b.y - near.y)),
    );
    const wanted = taps.find((s) => {
      if (isBareAppleTree(state, s.x, s.y)) return false; // left for its apples
      const item = previewTap(state, s.x, s.y).gain[0]?.item;
      return short === 'wood' ? item === 'wood' : isFood(item);
    });
    if (wanted !== undefined) return `tap ${wanted.x},${wanted.y}`;
  }
  const step = gathererStep(state);
  // The gatherer would spend the stock on a camp, an upgrade, or a recipe
  // that takes wood or food: only if upkeep is covered after.
  if (step !== null && spendsUpkeep(step) && short !== null) {
    return 'endShift';
  }
  return step;
}

/**
 * The digger: keeps upkeep paid (as the careful policy does), and otherwise
 * mines the square nearest a pit centre 3 squares east of the first camp,
 * going down wherever the level rule and the camps' levels allow.
 */
function diggerStep(state: FrontierState): FrontierStep | null {
  if (state.status !== 'active') return null;
  if (state.tapsLeft === 0) {
    return 'endShift';
  }
  const woodShort = (state.inventory.get('wood') ?? 0) < upkeepAhead(state, 'wood', 2);
  const foodShort = foodHeld(state) < upkeepAhead(state, 'food', 2);
  const first = state.camps[0];
  if (first === undefined) return null;
  const pit = { x: first.x + 4, y: first.y };
  const width = state.cube.size.x;
  const taps = usefulTaps(state).sort(
    (a, b) =>
      Math.abs(a.x - pit.x) +
      Math.abs(a.y - pit.y) -
      (Math.abs(b.x - pit.x) + Math.abs(b.y - pit.y)),
  );
  if (woodShort || foodShort) {
    const wanted = taps.find((s) => {
      if (isBareAppleTree(state, s.x, s.y)) return false; // left for its apples
      const item = previewTap(state, s.x, s.y).gain[0]?.item;
      return woodShort ? item === 'wood' : isFood(item);
    });
    if (wanted !== undefined) return `tap ${wanted.x},${wanted.y}`;
  }
  // Dig: the nearest square to the pit's centre that can be mined, clearing what grows first.
  const dig = taps.find(
    (s) =>
      campAt(state.camps, s.x, s.y) === null &&
      (state.features[s.x + width * s.y] !== NO_FEATURE ||
        previewTap(state, s.x, s.y).kind === 'mined'),
  );
  return dig === undefined ? 'endShift' : `tap ${dig.x},${dig.y}`;
}
