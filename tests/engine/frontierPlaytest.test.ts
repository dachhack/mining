// The combat playtest world (owner, on build 341: "We need a combat playtest
// APK"; asked: "Ready army, fights daily").
import { describe, expect, it } from 'vitest';
import { FRONTIER_BARRACKS, FRONTIER_PLAYTEST, FRONTIER_SHIFT } from '../../src/data/frontier';
import { createCombatPlaytest, createFrontier, frontierAct, hashFrontier } from '../../src/engine';
import type { FrontierState } from '../../src/engine';

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

/** `state` with its encounter played out by ending every round. */
function fightOut(state: FrontierState): FrontierState {
  let s = state;
  for (let i = 0; i < 200 && s.hazards.encounter !== null; i += 1) {
    const outcome = frontierAct(s, { kind: 'endRound' });
    if (!outcome.done) throw new Error('a round did not end');
    s = outcome.state;
  }
  return s;
}

describe('the combat playtest world', () => {
  it('is a new game with nothing of the playtest in it', () => {
    expect(createFrontier(7).playtest).toBeNull();
  });

  it('starts with the camp built up, an army, a pen, barricades and a full store, on 30 seeds', () => {
    for (const seed of SEEDS) {
      const world = createCombatPlaytest(seed);
      const camp = world.camps[0];
      if (camp === undefined) throw new Error('no camp');
      expect(world.playtest).toBe('combat');
      expect(world.shift).toBe(1);
      expect(world.status).toBe('active');
      expect(world.tapsLeft).toBe(FRONTIER_SHIFT.taps);
      expect(camp.level, `seed ${seed}`).toBe(FRONTIER_PLAYTEST.campLevel);
      expect(camp.barracks).toBe(true);
      expect(camp.lantern).toBe(true);
      expect(camp.tower).toBe(true);
      expect(camp.pen).toBe(true);
      expect(camp.penned).toBe(FRONTIER_PLAYTEST.penned);
      expect([camp.guards, camp.archers, camp.knights]).toEqual([1, 1, 1]);
      expect(camp.guards + camp.archers + camp.knights).toBeLessThanOrEqual(
        FRONTIER_BARRACKS.capacity,
      );
      expect(
        world.buildings.filter((b) => b.kind === 'barricade').length,
        `seed ${seed}: barricades`,
      ).toBe(FRONTIER_PLAYTEST.barricades);
      for (const stack of FRONTIER_PLAYTEST.inventory) {
        expect(world.inventory.get(stack.item)).toBe(stack.count);
      }
    }
  });

  it('is the same world every time on one seed', () => {
    expect(hashFrontier(createCombatPlaytest(5))).toBe(hashFrontier(createCombatPlaytest(5)));
    expect(hashFrontier(createCombatPlaytest(5))).not.toBe(hashFrontier(createFrontier(5)));
  });

  it('brings a fight every morning, from the first night: marauders or the dragon', () => {
    const kinds = new Set<string>();
    for (const seed of [1, 2, 3]) {
      let s = createCombatPlaytest(seed);
      for (let night = 0; night < 8; night += 1) {
        const outcome = frontierAct(s, { kind: 'endShift' });
        expect(outcome.done).toBe(true);
        const encounter = outcome.state.hazards.encounter;
        expect(encounter, `seed ${seed}, night ${night + 1}`).not.toBeNull();
        if (encounter !== null) kinds.add(encounter.kind);
        // Never both (owner, on build 361: "Let's never have both happen"):
        // on the marauders' morning no dragon is on the map.
        if (encounter?.kind === 'raid') {
          expect(outcome.state.hazards.dragons, `seed ${seed}, night ${night + 1}`).toEqual([]);
        }
        s = fightOut(outcome.state);
        if (s.marketOpen) s = frontierAct(s, { kind: 'closeMarket' }).state;
        if (s.status !== 'active') break;
      }
    }
    expect([...kinds].sort()).toEqual(['dragon', 'raid']);
  });

  it("leaves the game proper alone: no fight on a new game's first morning", () => {
    for (const seed of SEEDS) {
      const outcome = frontierAct(createFrontier(seed), { kind: 'endShift' });
      expect(outcome.state.hazards.encounter).toBeNull();
      expect(outcome.state.hazards.dragons).toEqual([]);
    }
  });
});
