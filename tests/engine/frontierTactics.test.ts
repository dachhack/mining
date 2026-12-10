// A fight like a tactical RPG (owner, on the test build of pull request 210:
// "Let's do it like a tactical RPG"; asked: "Move, then act", and all of
// ranges and threat, preview and confirm, counterattacks, terrain).
// Move-then-act itself is in frontierTroops.test.ts; here: the ground, the
// answers, and what the screen is told.
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_ARCHER,
  FRONTIER_GUARD,
  FRONTIER_TROOPS,
  FRONTIER_TACTICS,
} from '../../src/data/frontier';
import {
  frontierAct,
  marauderDef,
  marauderPlan,
  moveRefusal,
  startRaid,
  strikePreview,
  strikeRefusal,
  troopReach,
} from '../../src/engine';
import type { FrontierMarauder, FrontierState, FrontierTroop } from '../../src/engine';
import { TREE } from '../../src/engine/frontier/state';
import { MID, world } from './frontierHelpers';
import { checkStep } from '../../tools/frontierInvariants';
import type { WorldOptions } from './frontierHelpers';

const RAIDER = marauderDef('raider');

/** A raid on a hand-made world, with these troops and marauders on the map (fresh: nobody has moved). */
function fight(
  options: WorldOptions,
  troops: Partial<FrontierTroop>[],
  marauders: Partial<FrontierMarauder>[],
): FrontierState {
  const base = world(options);
  const camped: FrontierState = {
    ...base,
    camps: base.camps.map((c) => ({
      ...c,
      level: 2,
      barracks: true,
      guards: troops.filter((t) => (t.kind ?? 'guard') === 'guard').length,
      archers: troops.filter((t) => t.kind === 'archer').length,
      knights: troops.filter((t) => t.kind === 'knight').length,
    })),
  };
  const w = startRaid(camped, 1, 1, { s: 7 });
  const e = w.hazards.encounter;
  if (e === null) throw new Error('no raid');
  const made: FrontierTroop[] = troops.map((t, i) => ({
    id: i + 1,
    kind: 'guard' as const,
    campId: 1,
    x: 0,
    y: 0,
    hits: FRONTIER_TROOPS[t.kind ?? 'guard'].hits,
    moved: false,
    acted: false,
    from: null,
    ...t,
  }));
  const foes: FrontierMarauder[] = marauders.map((m, i) => ({
    id: i + 1,
    x: 0,
    y: 0,
    leaving: false,
    loot: [],
    kind: 'raider' as const,
    hits: RAIDER.hits,
    ...m,
  }));
  return {
    ...w,
    hazards: {
      ...w.hazards,
      encounter: {
        ...e,
        strength: foes.length,
        marauders: foes,
        troops: made,
        nextTroopId: made.length + 1,
      },
    },
  };
}

/** Do `action`, which must be done; the state after it. */
function must(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.refusal).toBeNull();
  return out.state;
}

/** A square mined one deep. */
const pit = (x: number, y: number) => ({ x, y, char: '.' });
const troopOf = (w: FrontierState, id = 1) => w.hazards.encounter?.troops.find((t) => t.id === id);
const foeOf = (w: FrontierState, id = 1) => w.hazards.encounter?.marauders.find((m) => m.id === id);

describe('terrain: climbing', () => {
  it('a step into or out of a dig costs more movement than a level step', () => {
    expect(FRONTIER_TACTICS.climbSteps).toBe(2);
    const r = FRONTIER_GUARD.steps;
    // Level ground: its whole radius east.
    const flat = fight({}, [{ x: MID + 2, y: MID }], [{ x: 0, y: 0 }]);
    expect(moveRefusal(flat, 1, MID + 2 + r, MID)).toBeNull();
    // A trench of pits across its way, north to south: down and up again cost 2 each, so the
    // far side of the row is 2 squares nearer than on the level.
    const pits = Array.from({ length: 2 * r + 5 }, (_, k) => pit(MID + 4, MID - r - 2 + k));
    const dug = fight({ special: pits }, [{ x: MID + 2, y: MID }], [{ x: 0, y: 0 }]);
    const reach = troopReach(dug, 1);
    const has = (x: number, y: number): boolean => reach.some((sq) => sq.x === x && sq.y === y);
    // 1 (to MID + 3) + 2 (down) = 3: in the pit.
    expect(has(MID + 4, MID)).toBe(true);
    // + 2 (up) = 5: just out of it, and no further.
    expect(has(MID + 5, MID)).toBe(true);
    expect(has(MID + 6, MID)).toBe(false);
    expect(moveRefusal(dug, 1, MID + 2 + r, MID)).toBe('far');
    // Along the bottom of the pits a step is level again: 1 + 2 + 1 + 1.
    expect(has(MID + 4, MID + 2)).toBe(true);
  });
});

describe('terrain: high ground', () => {
  it('a fighter on higher ground strikes harder, a troop or a marauder', () => {
    expect(FRONTIER_TACTICS.highGround).toBe(1);
    // The raider stands in a pit, the guard on the rim.
    const below = fight(
      { special: [pit(MID + 3, MID)] },
      [{ x: MID + 2, y: MID }],
      [{ x: MID + 3, y: MID, hits: 5 }],
    );
    expect(strikePreview(below, 1, 1)).toMatchObject({
      damage: FRONTIER_GUARD.strike + 1,
      // From the pit the raider's answer is no harder.
      counter: RAIDER.strike,
    });
    const w = must(below, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(foeOf(w)?.hits).toBe(5 - FRONTIER_GUARD.strike - 1);
    // The other way round: the guard in the pit, the raider on the rim.
    const above = fight(
      { special: [pit(MID + 2, MID)] },
      [{ x: MID + 2, y: MID }],
      [{ x: MID + 3, y: MID, hits: 5 }],
    );
    expect(strikePreview(above, 1, 1)).toMatchObject({
      damage: FRONTIER_GUARD.strike,
      counter: RAIDER.strike + 1,
    });
    // And at the round's end the raider's own strike is harder too.
    const ended = must(above, { kind: 'endRound' });
    expect(troopOf(ended)?.hits).toBe(FRONTIER_GUARD.hits - RAIDER.strike - 1);
  });
});

describe('terrain: trees block arrows', () => {
  it('an archer cannot strike past a tree; beside its target it always can', () => {
    const far = FRONTIER_ARCHER.range;
    expect(far).toBeGreaterThanOrEqual(3);
    const archer = { kind: 'archer' as const, x: MID + 2, y: MID };
    const open = fight({}, [archer], [{ x: MID + 2 + far, y: MID }]);
    expect(strikeRefusal(open, 1, 1)).toBeNull();
    const tree = { x: MID + 3, y: MID, feature: TREE } as const;
    const wooded = fight({ features: [tree] }, [archer], [{ x: MID + 2 + far, y: MID }]);
    expect(strikeRefusal(wooded, 1, 1)).toBe('noSight');
    expect(strikePreview(wooded, 1, 1)).toBeNull();
    expect(frontierAct(wooded, { kind: 'strikeMarauder', troop: 1, marauder: 1 }).refusal).toBe(
      'noSight',
    );
    // A tree off the line is no matter.
    const beside = { x: MID + 3, y: MID + 1, feature: TREE } as const;
    expect(
      strikeRefusal(fight({ features: [beside] }, [archer], [{ x: MID + 2 + far, y: MID }]), 1, 1),
    ).toBeNull();
    // Neither is one when the marauder is on the next square.
    const close = fight({ features: [beside] }, [archer], [{ x: MID + 3, y: MID }]);
    expect(strikeRefusal(close, 1, 1)).toBeNull();
  });
});

describe('counterattacks', () => {
  it('a strike from range is not answered; one from beside is', () => {
    const archer = { kind: 'archer' as const, x: MID + 2, y: MID };
    const ranged = fight({}, [archer], [{ x: MID + 4, y: MID, hits: 3 }]);
    expect(strikePreview(ranged, 1, 1)).toMatchObject({ counter: 0, wounded: false });
    const shot = must(ranged, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(troopOf(shot)?.hits).toBe(FRONTIER_ARCHER.hits);
    // The same archer beside it: the answer wounds it (an archer takes 1 hit).
    const close = fight({}, [archer], [{ x: MID + 3, y: MID, hits: 3 }]);
    expect(strikePreview(close, 1, 1)).toMatchObject({
      counter: RAIDER.strike,
      troopLeft: 0,
      wounded: true,
    });
    const hurt = must(close, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(hurt.hazards.encounter?.troops).toEqual([]);
    expect(hurt.hazards.encounter?.wounded).toBe(1);
    expect(hurt.camps[0]?.archersHealing).toEqual([FRONTIER_ARCHER.woundedShifts]);
    // Its arrow still landed.
    expect(foeOf(hurt)?.hits).toBe(3 - FRONTIER_ARCHER.strike);
  });

  it('the strike that beats the last marauder ends the raid at once (owner, on build 371)', () => {
    // Owner: "Marauders are finished but it still says next round and waits."
    const w = fight({}, [{ x: MID + 2, y: MID }], [{ x: MID + 3, y: MID, hits: 1 }]);
    const out = frontierAct(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(out.refusal).toBeNull();
    // No encounter is left to end a round of, and the raid's outcome comes with the strike.
    expect(out.state.hazards.encounter).toBeNull();
    expect(out.raid).toMatchObject({ beaten: 1, turnedAway: true, stolen: [] });
    // With another marauder still on the map the raid goes on.
    const two = fight(
      {},
      [{ x: MID + 2, y: MID }],
      [
        { x: MID + 3, y: MID, hits: 1 },
        { x: 0, y: 0 },
      ],
    );
    const on = frontierAct(two, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(on.state.hazards.encounter?.marauders).toHaveLength(1);
    expect(on.raid ?? null).toBeNull();
  });

  it('a marauder beaten by the strike does not answer', () => {
    const w = fight(
      {},
      [{ x: MID + 2, y: MID }],
      [
        { x: MID + 3, y: MID, hits: 1 },
        { x: 0, y: 0 },
      ],
    );
    expect(strikePreview(w, 1, 1)).toMatchObject({ beaten: true, counter: 0 });
    const out = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(troopOf(out)?.hits).toBe(FRONTIER_GUARD.hits);
    expect(out.hazards.encounter?.beaten).toBe(1);
  });

  it("at the round's end a troop still standing answers the marauder that struck it", () => {
    const w = fight({}, [{ x: MID + 2, y: MID }], [{ x: MID + 3, y: MID, hits: 3 }]);
    const out = must(w, { kind: 'endRound' });
    expect(troopOf(out)?.hits).toBe(FRONTIER_GUARD.hits - RAIDER.strike);
    expect(foeOf(out)?.hits).toBe(3 - FRONTIER_GUARD.strike);
    // A troop it wounds does not.
    const weak = fight({}, [{ x: MID + 2, y: MID, hits: 1 }], [{ x: MID + 3, y: MID, hits: 3 }]);
    const down = must(weak, { kind: 'endRound' });
    expect(down.hazards.encounter?.troops).toEqual([]);
    expect(foeOf(down)?.hits).toBe(3);
  });
  it('a marauder the answer beats drops its loot, and the rule checker allows exactly that', () => {
    // Its loot came in with #225; the checker still said a round adds nothing.
    const w = fight(
      {},
      [{ x: MID + 2, y: MID }],
      [
        { x: MID + 3, y: MID, hits: 1 },
        { x: 0, y: 0 },
      ],
    );
    const out = frontierAct(w, { kind: 'endRound' });
    expect(out.refusal).toBeNull();
    expect(out.state.hazards.encounter?.beaten).toBe(1);
    for (const stack of RAIDER.loot) {
      expect(out.state.inventory.get(stack.item) ?? 0).toBe(
        (w.inventory.get(stack.item) ?? 0) + stack.count,
      );
    }
    // (The hand-made world is not a whole run: only the store's check is looked at.)
    const added = (problems: string[]): string[] =>
      problems.filter((p) => p.includes('a round added'));
    expect(added(checkStep(w, 'endRound', out))).toEqual([]);
    // One coin more than the loot is still caught.
    const inventory = new Map(out.state.inventory);
    inventory.set('coins', (inventory.get('coins') ?? 0) + 1);
    const more = checkStep(w, 'endRound', { ...out, state: { ...out.state, inventory } });
    expect(added(more)).toEqual([expect.stringContaining('a round added coins')]);
  });
});

describe("what the screen is told of a marauder's turn", () => {
  it('its walk this round, and the squares round it where a troop would be struck', () => {
    const w = fight({}, [{ x: MID + 2, y: MID - 4 }], [{ x: MID + 8, y: MID }]);
    const plan = marauderPlan(w, 1);
    expect(plan?.strikes).toBeNull();
    expect(plan?.path).toEqual(
      Array.from({ length: RAIDER.steps }, (_, k) => ({ x: MID + 7 - k, y: MID })),
    );
    expect(plan?.threat).toHaveLength(8);
    // The round's end does exactly that.
    const out = must(w, { kind: 'endRound' });
    expect(foeOf(out)).toMatchObject(plan?.path[RAIDER.steps - 1] ?? {});
    expect(marauderPlan(w, 99)).toBeNull();
  });

  it('with a troop beside it, it strikes that troop and does not walk', () => {
    const w = fight({}, [{ x: MID + 7, y: MID }], [{ x: MID + 8, y: MID }]);
    expect(marauderPlan(w, 1)).toMatchObject({ strikes: 1, path: [] });
    // One leaving with loot threatens nobody.
    const leaving = fight({}, [{ x: MID + 7, y: MID }], [{ x: MID + 8, y: MID, leaving: true }]);
    expect(marauderPlan(leaving, 1)).toMatchObject({ strikes: null, threat: [] });
  });
});
