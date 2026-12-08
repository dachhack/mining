// Cave trolls (owner, on build 373: "Let's have cave trolls demolish a mine
// able block at level 12 or lower and appear at night"; asked: "Smash the
// camp", and the block is "Lost").
import { describe, expect, it } from 'vitest';
import { FRONTIER_MARAUDER_KINDS, FRONTIER_TROLL } from '../../src/data/frontier';
import {
  createCombatPlaytest,
  createFrontier,
  frontierAct,
  rollTroll,
  smashTop,
  startTrollRaid,
  trollHoles,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { depthAt } from '../../src/engine/heightmap';

const TROLL = FRONTIER_MARAUDER_KINDS.find((d) => d.kind === 'troll');

/**
 * `state` with a 3 x 3 pit dug `depth` deep round (x, y), as a troll's
 * smashing digs: nothing is gained. Its middle square is one the level rule
 * would let be mined (its neighbours are as deep); its rim squares are not.
 */
function shaft(state: FrontierState, x: number, y: number, depth: number): FrontierState {
  let cube = state.cube;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      while (depthAt(cube, x + dx, y + dy) < depth) cube = smashTop(cube, x + dx, y + dy);
    }
  }
  return { ...state, cube };
}

/** A world with a level-3 camp that has things to tear down, and a pit 12 deep whose middle is 6 squares east of it. */
function deep(defense = 0): { state: FrontierState; at: { x: number; y: number }; campId: number } {
  const start = createFrontier(110);
  const camp = start.camps[0];
  if (camp === undefined) throw new Error('no camp');
  const at = { x: camp.x + 6, y: camp.y };
  const built: FrontierState = {
    ...start,
    // Bare ground, so the way to the camp is open.
    features: start.features.map(() => 0),
    animals: [],
    camps: start.camps.map((c) => ({ ...c, level: 3, lantern: true, pen: true, defense })),
    inventory: new Map([
      ['wood', 100],
      ['stone', 100],
    ]),
  };
  return { state: shaft(built, at.x, at.y, FRONTIER_TROLL.fromDepth), at, campId: camp.id };
}

/** End rounds until the raid is over; the last outcome. */
function playOut(state: FrontierState): ReturnType<typeof frontierAct> {
  let out = frontierAct(state, { kind: 'endRound' });
  for (let k = 0; k < 40 && out.state.hazards.encounter !== null; k += 1) {
    out = frontierAct(out.state, { kind: 'endRound' });
  }
  return out;
}

describe('cave trolls', () => {
  it('come out only of a square dug 12 deep or more', () => {
    const { state, at } = deep();
    expect(trollHoles(createFrontier(110))).toEqual([]);
    expect(trollHoles(state)).toEqual([at]);
    // One level short: no hole.
    const start = createFrontier(110);
    const shallow = shaft(start, at.x, at.y, FRONTIER_TROLL.fromDepth - 1);
    expect(trollHoles(shallow)).toEqual([]);
    // Only a block that could be mined: a lone shaft with shallower squares
    // round it is no hole (the level rule would refuse a mine there).
    let lone = start.cube;
    while (depthAt(lone, at.x, at.y) < FRONTIER_TROLL.fromDepth) lone = smashTop(lone, at.x, at.y);
    expect(trollHoles({ ...start, cube: lone })).toEqual([]);
    // No roll is made, and the generator is not touched, with no hole.
    const rng = { s: 5 };
    expect(rollTroll(shallow, rng)).toBeNull();
    expect(rng.s).toBe(5);
  });

  it('smash the top block of the square, which is lost, and stand in the hole', () => {
    const { state, at, campId } = deep();
    const out = startTrollRaid(state, { ...at, campId });
    expect(depthAt(out.cube, at.x, at.y)).toBe(FRONTIER_TROLL.fromDepth + 1);
    // Nothing was gained from the block.
    expect(out.inventory).toEqual(state.inventory);
    const e = out.hazards.encounter;
    expect(e?.kind).toBe('raid');
    expect(e?.hole).toEqual(at);
    expect(e?.marauders).toEqual([
      { id: 1, ...at, leaving: false, loot: [], kind: 'troll', hits: TROLL?.hits },
    ]);
  });

  it('walk to the camp through any defenses, tear down upgrades, steal nothing, and go back down the hole', () => {
    const { state, at, campId } = deep(4); // a fortress turns every marauder away
    const out = playOut(startTrollRaid(state, { ...at, campId }));
    expect(out.state.hazards.encounter).toBeNull();
    expect(out.raid).toMatchObject({
      troll: true,
      upgradesLost: FRONTIER_TROLL.upgradesTorn,
      stolen: [],
      beaten: 0,
      loot: [],
    });
    // The lantern and the pen are gone; the store is as it was.
    const camp = out.state.camps[0];
    expect(camp?.lantern).toBe(false);
    expect(camp?.pen).toBe(false);
    expect(out.state.inventory).toEqual(state.inventory);
    // A troll that got away is not an accomplishment.
    expect(out.feats ?? []).not.toContain('raid-turned-away');
  });

  it('goes back to its hole, not to the edge of the map', () => {
    const { state, at, campId } = deep();
    let w = startTrollRaid(state, { ...at, campId });
    // Rounds until it has been at the camp and is leaving.
    for (let k = 0; k < 20 && w.hazards.encounter?.marauders[0]?.leaving !== true; k += 1) {
      w = frontierAct(w, { kind: 'endRound' }).state;
    }
    const leaving = w.hazards.encounter?.marauders[0];
    expect(leaving?.leaving).toBe(true);
    const far = (m: { x: number; y: number }): number =>
      Math.abs(m.x - at.x) + Math.abs(m.y - at.y);
    const before = far(leaving ?? at);
    const next = frontierAct(w, { kind: 'endRound' }).state.hazards.encounter?.marauders[0];
    // A step nearer its hole (or gone, if it was beside it).
    expect(next === undefined || far(next) < before).toBe(true);
  });

  it('beaten, drop loot into the store', () => {
    const { state, at, campId } = deep();
    const armed: FrontierState = {
      ...state,
      camps: state.camps.map((c) => ({ ...c, barracks: true, knights: 1 })),
    };
    const raid = startTrollRaid(armed, { ...at, campId });
    const e = raid.hazards.encounter;
    if (e === null) throw new Error('no raid');
    // One hit left, and a knight beside it.
    const set: FrontierState = {
      ...raid,
      hazards: {
        ...raid.hazards,
        encounter: {
          ...e,
          marauders: e.marauders.map((m) => ({ ...m, hits: 1 })),
          nextTroopId: 2,
          troops: [
            {
              id: 1,
              campId,
              kind: 'knight',
              x: at.x - 1,
              y: at.y,
              hits: 5,
              moved: false,
              acted: false,
              from: null,
            },
          ],
        },
      },
    };
    const out = frontierAct(set, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(out.refusal).toBeNull();
    expect(out.state.hazards.encounter).toBeNull();
    expect(out.raid).toMatchObject({ troll: true, beaten: 1, loot: FRONTIER_TROLL.loot });
    for (const stack of FRONTIER_TROLL.loot) {
      const had = set.inventory.get(stack.item) ?? 0;
      expect(out.state.inventory.get(stack.item)).toBe(had + stack.count);
    }
  });

  it('come at night in the combat playtest, alone: never with marauders or a dragon', () => {
    let trolls = 0;
    for (let seed = 1; seed <= 12; seed += 1) {
      const start = createCombatPlaytest(seed);
      expect(trollHoles(start).length).toBeGreaterThan(0);
      const out = frontierAct(start, { kind: 'endShift' });
      const came = out.report?.trollCame ?? null;
      if (came === null) continue;
      trolls += 1;
      const e = out.state.hazards.encounter;
      expect(e?.marauders.map((m) => m.kind)).toEqual(['troll']);
      expect(out.state.hazards.dragons).toEqual([]);
      expect(out.report?.raidComing).toBeNull();
      expect(came.depth).toBe(depthAt(out.state.cube, came.x, came.y));
      expect(came.depth).toBeGreaterThan(FRONTIER_TROLL.fromDepth);
    }
    expect(trolls).toBeGreaterThan(0);
    expect(trolls).toBeLessThan(12);
  });
});
