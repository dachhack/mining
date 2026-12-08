// Hazards PR 5 (docs/plans/hazards.md, section 5): marauders and camp
// defenses. The owner: "Marauders can come and steal things from your camps
// and remove their upgrades and put them back to basic. If the camp has
// defenses though, they can be turned away. The strength of the marauders
// depends on how far you have dug. The damage they do depends on what level
// of defense your targeted camp has."
import { describe, expect, it } from 'vitest';
import { FRONTIER_DEFENSE, FRONTIER_RAID } from '../../src/data/frontier';
import {
  defenseRefusal,
  drawRaidStrength,
  frontierAct,
  raidCamp,
  rollRaid,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { createRng, nextFloat } from '../../src/engine/rng';
import { world } from './frontierHelpers';

/** A generator whose first roll brings marauders. */
function raidRng(): { s: number } {
  for (let seed = 1; ; seed += 1) {
    if (nextFloat(createRng(seed)) < FRONTIER_RAID.chance) return createRng(seed);
  }
}

/** `state` with its one camp changed by `change`. */
function campWith(
  state: FrontierState,
  change: Partial<FrontierState['camps'][number]>,
): FrontierState {
  return { ...state, camps: state.camps.map((c) => ({ ...c, ...change })) };
}

describe('defenses (hazards plan, section 5)', () => {
  it('are built a level at a time from the data, for 1 tap each', () => {
    const w = campWith(world({ inventory: { wood: 100, stone: 100, ironIngot: 40 } }), {
      level: 2,
    });
    expect(defenseRefusal(campWith(w, { level: 1 }), 1)).toBe('level');
    let state = w;
    FRONTIER_DEFENSE.forEach((level, k) => {
      const out = frontierAct(state, { kind: 'buildDefense', id: 1 });
      expect(out.done, level.name).toBe(true);
      expect(out.state.camps[0]?.defense).toBe(k + 1);
      expect(out.state.tapsLeft).toBe(state.tapsLeft - 1);
      for (const c of level.cost) {
        expect(out.state.inventory.get(c.item) ?? 0).toBe(
          (state.inventory.get(c.item) ?? 0) - c.count,
        );
      }
      state = out.state;
    });
    expect(defenseRefusal(state, 1)).toBe('max');
    expect(defenseRefusal(campWith(world(), { level: 2 }), 1)).toBe('cost');
    expect(defenseRefusal(w, 9)).toBe('none');
  });
});

describe('marauders (hazards plan, section 5)', () => {
  // Owner, after the 0.25.0 build: "Let's get randomized strength back into
  // marauders. 1-4 strength with declining probability as strength goes
  // up." Asked, a 4th defense level, so a fully fortified camp repels them all.
  it('come 1 to 4 strong, drawn with falling chances; 4 defense levels match the strongest', () => {
    expect(FRONTIER_RAID.strengthChances).toEqual([0.5, 0.3, 0.15, 0.05]);
    expect(FRONTIER_RAID.strengthChances.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(FRONTIER_DEFENSE).toHaveLength(FRONTIER_RAID.strengthChances.length);
    expect(FRONTIER_DEFENSE[3]?.name).toBe('Fortress');
    const counts = [0, 0, 0, 0, 0];
    const rng = createRng(7);
    for (let k = 0; k < 4000; k += 1) {
      const n = drawRaidStrength(rng);
      counts[n] = (counts[n] ?? 0) + 1;
    }
    expect(counts[0]).toBe(0);
    for (let n = 1; n <= 3; n += 1) expect(counts[n] ?? 0).toBeGreaterThan(counts[n + 1] ?? 0);
    expect(counts[4]).toBeGreaterThan(0);
  });

  it('take less the better the camp is defended, and nothing from a camp defended to their strength', () => {
    const w = campWith(
      { ...world({ inventory: { wood: 100 } }), shift: 30 },
      { level: 4, smelter: true, lantern: true, pen: true, penned: 1 },
    );
    const taken = [0, 1, 2, 3, 4].map(
      (defense) => raidCamp(campWith(w, { defense }), 1, 4).raid.stolen[0]?.count ?? 0,
    );
    expect(taken).toEqual([40, 30, 20, 10, 0]);
    for (let strength = 1; strength <= 4; strength += 1) {
      const fort = raidCamp(campWith(w, { defense: 4 }), 1, strength);
      expect(fort.raid.turnedAway, `strength ${strength}`).toBe(true);
    }
  });

  it(`do not come before shift ${FRONTIER_RAID.fromShift}`, () => {
    const w = { ...world(), shift: FRONTIER_RAID.fromShift - 1 };
    expect(rollRaid(w, raidRng())).toBe(null);
  });

  it('are turned away by a camp with defenses at least their strength', () => {
    const w = campWith({ ...world({ inventory: { wood: 50 } }), shift: 30 }, { defense: 4 });
    // The night only rolls who comes; the raid is an encounter (frontierEncounter.test.ts).
    const coming = rollRaid(w, raidRng());
    if (coming === null) throw new Error('no raid');
    const out = raidCamp(w, coming.campId, coming.strength);
    expect(out.raid.turnedAway).toBe(true);
    expect(out.state).toBe(w);
  });

  it('otherwise steal a share of each stack (never coins) and tear down upgrades', () => {
    const w = campWith(
      { ...world({ inventory: { wood: 50, stone: 9, coin: 500, pump: 30 } }), shift: 30 },
      { level: 3, smelter: true, lantern: true, pen: true, penned: 2 },
    );
    const out = raidCamp(w, 1, 1);
    const raid = out.raid;
    expect(raid.turnedAway).toBe(false);
    expect(raid.strength).toBe(1);
    // Shortfall 1: 10% of each stack, rounded down; coins are never taken.
    expect(raid.stolen).toEqual([{ item: 'wood', count: 5 }]);
    expect(out.state.inventory.get('wood')).toBe(45);
    expect(out.state.inventory.get('stone')).toBe(9);
    expect(out.state.inventory.get('coin')).toBe(500);
    // Nor tools: a pump stays, however many are held.
    expect(out.state.inventory.get('pump')).toBe(30);
    // Two upgrades for a shortfall of 1: the lantern, then the pen and its animals.
    expect(raid.upgradesLost).toBe(FRONTIER_RAID.upgradesPerShortfall);
    expect(out.state.camps[0]).toMatchObject({
      lantern: false,
      tower: false,
      barracks: false,
      guards: 0,
      guardsHealing: [],
      archers: 0,
      archersHealing: [],
      knights: 0,
      knightsHealing: [],
      dogsHealing: [],
      shaft: false,
      pen: false,
      penned: 0,
      smelter: true,
      level: 3,
    });
    expect(raid.animalsTaken).toBe(2);
  });

  it('take more for a bigger shortfall, and can put a camp back to basic', () => {
    const base = campWith(
      { ...world({ inventory: { wood: 50 } }), shift: 30 },
      { level: 4, smelter: true, lantern: true, pen: true, penned: 1 },
    );
    const out = raidCamp(base, 1, 3);
    // Shortfall 3: 30% of each stack; 6 upgrades, which is all of them.
    expect(out.raid.stolen).toEqual([{ item: 'wood', count: 15 }]);
    expect(out.state.camps[0]).toMatchObject({
      level: 1,
      smelter: false,
      lantern: false,
      tower: false,
      barracks: false,
      guards: 0,
      guardsHealing: [],
      archers: 0,
      archersHealing: [],
      knights: 0,
      knightsHealing: [],
      dogsHealing: [],
      shaft: false,
      pen: false,
      penned: 0,
    });
    // A palisade and a wall make the shortfall 1.
    const walled = raidCamp(campWith(base, { defense: 2 }), 1, 3);
    expect(walled.raid.stolen).toEqual([{ item: 'wood', count: 5 }]);
    expect(walled.state.camps[0]?.level).toBe(4);
  });

  it('are rolled at End shift: the report says they are coming, and the encounter starts', () => {
    let state = {
      ...world({ inventory: { wood: 200, apple: 50 } }),
      shift: FRONTIER_RAID.fromShift,
    };
    let seen = false;
    for (let night = 0; night < 80 && !seen; night += 1) {
      const out = frontierAct(state, { kind: 'endShift' });
      const coming = out.report?.raidComing ?? null;
      // (A dragon's morning is an encounter too: only a raid's is looked at here.)
      expect(out.state.hazards.encounter?.kind === 'raid').toBe(coming !== null);
      if (coming !== null) {
        seen = true;
        expect(coming.campId).toBe(1);
        expect(out.state.hazards.encounter?.marauders).toHaveLength(coming.strength);
      }
      state = {
        ...out.state,
        marketOpen: false,
        hazards: { ...out.state.hazards, encounter: null, dragons: [] },
      };
    }
    expect(seen).toBe(true);
  });
});
