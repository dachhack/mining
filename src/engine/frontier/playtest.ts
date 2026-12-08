// The combat playtest world (owner, on build 341: "We need a combat playtest
// APK"; asked: "Ready army, fights daily", started from a button in
// Options).
//
// `createCombatPlaytest(seed)` is `createFrontier(seed)` made ready for a
// fight: the store filled, then the first camp built up by the game's own
// actions (upgrade, barracks, lantern, watch tower, pen, hiring, barricades), so the
// world is one the player could have reached and every rule about it holds.
// It is marked `playtest: 'combat'`, which changes two night rolls only
// (dragons.ts `nightOfDragons`, raids.ts `rollRaid`): from the first night,
// each night draws one fight for the morning (owner, on build 361: "let's
// just randomly pick one each shift"): the marauders' with chance
// FRONTIER_PLAYTEST.raidChance, else a dragon's. (A dragon left on the map
// by a run saved before engine 0.51.0 flies off on a marauders' night.)
//
// The numbers are in src/data/frontier.ts (FRONTIER_PLAYTEST).

import { FRONTIER_PLAYTEST, FRONTIER_SHIFT } from '../../data/frontier';
import { createFrontier } from './generation';
import { frontierAct } from './shift';
import type { FrontierAction } from './shift';
import type { FrontierState } from './state';

/** `state` after `action` if the game allows it, or `state` itself if not. */
function attempt(state: FrontierState, action: FrontierAction): FrontierState {
  // Setting up costs no taps: each action starts from a full shift of them.
  const outcome = frontierAct({ ...state, tapsLeft: FRONTIER_SHIFT.taps }, action);
  return outcome.done ? outcome.state : state;
}

/** A combat playtest world on `seed`: see the top of this file. */
export function createCombatPlaytest(seed: number): FrontierState {
  const plan = FRONTIER_PLAYTEST;
  let state: FrontierState = { ...createFrontier(seed), playtest: 'combat' };
  const stocked = (): Map<string, number> =>
    new Map<string, number>(plan.inventory.map((stack) => [stack.item, stack.count]));
  state = { ...state, inventory: stocked() };
  const id = state.camps[0]?.id ?? 1;
  for (let level = 1; level < plan.campLevel; level += 1) {
    state = attempt(state, { kind: 'upgrade', id });
  }
  state = attempt(state, { kind: 'buildBarracks', id });
  // A watch tower needs the camp's lantern hung first.
  state = attempt(state, { kind: 'hangLantern', id });
  state = attempt(state, { kind: 'buildTower', id });
  state = attempt(state, { kind: 'buildPen', id });
  for (let i = 0; i < plan.penned; i += 1) state = attempt(state, { kind: 'penIn', id });
  for (const troop of plan.troops) state = attempt(state, { kind: 'hireTroop', id, troop });
  // Barricades around the camp, `barricadeReach` squares out: east, west,
  // south, north, then the diagonals, until `barricades` stand.
  const camp = state.camps[0];
  if (camp !== undefined) {
    const r = plan.barricadeReach;
    const around = [
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
      [r, r],
      [-r, -r],
      [r, -r],
      [-r, r],
    ];
    let built = 0;
    for (const [dx, dy] of around) {
      if (built >= plan.barricades) break;
      const before = state.buildings.length;
      state = attempt(state, {
        kind: 'build',
        building: 'barricade',
        x: camp.x + (dx ?? 0),
        y: camp.y + (dy ?? 0),
      });
      if (state.buildings.length > before) built += 1;
    }
  }
  // The day starts fresh: the full store again, and a full shift of taps.
  return { ...state, inventory: stocked(), tapsLeft: FRONTIER_SHIFT.taps };
}
