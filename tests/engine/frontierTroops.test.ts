// Troops (docs/plans/encounters.md, PR 2; owner: "You need to deploy troops or
// defenses", "Maybe we add new resources you build for the battles like guards
// and knights"): the barracks, guards, and their orders in an encounter.
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_ARCHER,
  FRONTIER_BARRACKS,
  FRONTIER_ENCOUNTER,
  FRONTIER_GUARD,
  FRONTIER_KNIGHT,
  FRONTIER_MARAUDER_KINDS,
  FRONTIER_SHIFT,
} from '../../src/data/frontier';
import { frontierAct, marauderDef, startRaid, upkeepDue } from '../../src/engine';
import type { FrontierMarauder, FrontierState, Raid } from '../../src/engine';
import { stripCamp } from '../../src/engine/frontier/fire';
import { MID, world } from './frontierHelpers';

/** The plain marauder: what every marauder was until engine 0.40.0. */
const RAIDER = marauderDef('raider');

/** `w` with camp 1 changed. */
function campWith(
  w: FrontierState,
  change: Partial<FrontierState['camps'][number]>,
): FrontierState {
  return { ...w, camps: w.camps.map((c) => (c.id === 1 ? { ...c, ...change } : c)) };
}

/** A world whose camp has a barracks and `guards` guards, in a raid with marauders where `at` says. */
function battle(
  guards: number,
  at: Partial<FrontierMarauder>[],
  inventory: Record<string, number> = {},
): FrontierState {
  const w = startRaid(campWith(world({ inventory }), { level: 2, barracks: true, guards }), 1, 1, {
    s: 7,
  });
  const e = w.hazards.encounter;
  if (e === null) throw new Error('no raid');
  const marauders = at.map((m, i) => ({
    id: i + 1,
    x: 0,
    y: 0,
    leaving: false,
    loot: [],
    kind: 'raider' as const,
    hits: RAIDER.hits,
    ...m,
  }));
  return { ...w, hazards: { ...w.hazards, encounter: { ...e, strength: at.length, marauders } } };
}

/** Do `action`, which must be done; the state after it. */
function must(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.refusal).toBeNull();
  expect(out.done).toBe(true);
  return out.state;
}

describe('the barracks and its guards', () => {
  const stocked = { wood: 100, stone: 100, coin: 100, sword: 2 };

  it('a barracks is built at a camp of level 2 or more, for its cost and a tap', () => {
    const low = world({ inventory: stocked });
    expect(frontierAct(low, { kind: 'buildBarracks', id: 1 }).refusal).toBe('campLevel');
    const poor = campWith(world(), { level: FRONTIER_BARRACKS.minLevel });
    expect(frontierAct(poor, { kind: 'buildBarracks', id: 1 }).refusal).toBe('cost');
    const w = campWith(world({ inventory: stocked }), { level: FRONTIER_BARRACKS.minLevel });
    const built = must(w, { kind: 'buildBarracks', id: 1 });
    expect(built.camps[0]?.barracks).toBe(true);
    expect(built.tapsLeft).toBe(w.tapsLeft - 1);
    for (const stack of FRONTIER_BARRACKS.cost) {
      expect(built.inventory.get(stack.item)).toBe(100 - stack.count);
    }
    expect(frontierAct(built, { kind: 'buildBarracks', id: 1 }).refusal).toBe('hasBarracks');
  });

  it('a guard is hired for coins and a sword, up to the barracks capacity', () => {
    const none = campWith(world({ inventory: stocked }), { level: 2 });
    expect(frontierAct(none, { kind: 'hireGuard', id: 1 }).refusal).toBe('noBarracks');
    const w = campWith(world({ inventory: stocked }), { level: 2, barracks: true });
    const hired = must(w, { kind: 'hireGuard', id: 1 });
    expect(hired.camps[0]?.guards).toBe(1);
    expect(hired.inventory.get('coin')).toBe(100 - FRONTIER_GUARD.coins);
    expect(hired.inventory.get('sword')).toBe(1);
    expect(hired.tapsLeft).toBe(w.tapsLeft - 1);
    const noSword = campWith(world({ inventory: { coin: 100 } }), { level: 2, barracks: true });
    expect(frontierAct(noSword, { kind: 'hireGuard', id: 1 }).refusal).toBe('cost');
    const full = campWith(w, { guards: FRONTIER_BARRACKS.capacity });
    expect(frontierAct(full, { kind: 'hireGuard', id: 1 }).refusal).toBe('full');
  });

  it('a fire or a raid that takes the barracks takes its guards', () => {
    const camp = campWith(world(), { barracks: true, guards: 2 }).camps[0];
    if (camp === undefined) throw new Error('no camp');
    const out = stripCamp(camp, 1);
    expect(out.taken).toBe(1);
    expect(out.camp.barracks).toBe(false);
    expect(out.camp.guards).toBe(0);
  });
});

describe('orders in an encounter', () => {
  it('orders are refused when there is no encounter', () => {
    const w = campWith(world(), { level: 2, barracks: true, guards: 1 });
    expect(frontierAct(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID }).refusal).toBe(
      'noEncounter',
    );
    expect(frontierAct(w, { kind: 'moveTroop', troop: 1, x: MID, y: MID }).refusal).toBe(
      'noEncounter',
    );
    expect(frontierAct(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 }).refusal).toBe(
      'noEncounter',
    );
  });

  it('a ready guard is deployed on an open square near its camp, for no tap', () => {
    const w = battle(1, [{ x: 0, y: MID }]);
    const far = FRONTIER_ENCOUNTER.deployReach + 1;
    expect(frontierAct(w, { kind: 'deployTroop', id: 1, x: MID + far, y: MID }).refusal).toBe(
      'far',
    );
    const out = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    expect(out.tapsLeft).toBe(w.tapsLeft);
    expect(out.hazards.encounter?.troops).toEqual([
      {
        id: 1,
        kind: 'guard',
        campId: 1,
        x: MID + 2,
        y: MID,
        hits: FRONTIER_GUARD.hits,
        stepsLeft: 0,
        struck: false,
      },
    ]);
    // The only guard is on the map: none is left to deploy, and its square is taken.
    expect(frontierAct(out, { kind: 'deployTroop', id: 1, x: MID - 2, y: MID }).refusal).toBe(
      'noTroops',
    );
    const two = must(battle(2, [{ x: 0, y: MID }]), {
      kind: 'deployTroop',
      id: 1,
      x: MID + 2,
      y: MID,
    });
    expect(frontierAct(two, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID }).refusal).toBe(
      'blocked',
    );
  });

  it('a troop steps to a face neighbour, a set number of squares a round', () => {
    let w = must(battle(1, [{ x: 0, y: 0 }]), { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    // Deployed this round: it has no steps left until the next.
    expect(frontierAct(w, { kind: 'moveTroop', troop: 1, x: MID + 3, y: MID }).refusal).toBe(
      'noSteps',
    );
    w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter?.troops[0]?.stepsLeft).toBe(FRONTIER_GUARD.steps);
    expect(frontierAct(w, { kind: 'moveTroop', troop: 1, x: MID + 4, y: MID }).refusal).toBe(
      'notBeside',
    );
    for (let k = 1; k <= FRONTIER_GUARD.steps; k += 1) {
      w = must(w, { kind: 'moveTroop', troop: 1, x: MID + 2 + k, y: MID });
    }
    expect(w.hazards.encounter?.troops[0]).toMatchObject({
      x: MID + 2 + FRONTIER_GUARD.steps,
      y: MID,
    });
    expect(
      frontierAct(w, { kind: 'moveTroop', troop: 1, x: MID + 3 + FRONTIER_GUARD.steps, y: MID })
        .refusal,
    ).toBe('noSteps');
  });

  // Owner, on the build of pull request 204: "Raiders should be able to go
  // over mined levels so should defenders."
  it('a troop is deployed in, and steps into, a dry pit; not into water', () => {
    const base = battle(2, [{ x: 0, y: 0 }]);
    // Dig the square 2 east of the camp's middle and the one beyond it.
    const cube = world({
      special: [
        { x: MID + 2, y: MID, char: '.' },
        { x: MID + 3, y: MID, char: '.' },
      ],
    }).cube;
    const flooded = base.hazards.flooded.slice();
    flooded[MID + 3 + cube.size.x * MID] = true;
    const pits: FrontierState = { ...base, cube, hazards: { ...base.hazards, flooded } };
    let w = must(pits, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    expect(frontierAct(w, { kind: 'deployTroop', id: 1, x: MID + 3, y: MID }).refusal).toBe(
      'blocked',
    );
    w = must(w, { kind: 'endRound' });
    expect(frontierAct(w, { kind: 'moveTroop', troop: 1, x: MID + 3, y: MID }).refusal).toBe(
      'blocked',
    );
    // Out of the pit again, onto level ground.
    w = must(w, { kind: 'moveTroop', troop: 1, x: MID + 2, y: MID + 1 });
    expect(w.hazards.encounter?.troops[0]).toMatchObject({ x: MID + 2, y: MID + 1 });
  });

  it('a troop strikes a marauder beside it once a round; with no hits left the marauder is beaten', () => {
    let w = battle(1, [
      { x: MID + 3, y: MID + 1 },
      { x: 0, y: 0 },
    ]);
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    expect(frontierAct(w, { kind: 'strikeMarauder', troop: 1, marauder: 2 }).refusal).toBe(
      'notBeside',
    );
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(w.hazards.encounter?.marauders[0]?.hits).toBe(RAIDER.hits - 1);
    expect(frontierAct(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 }).refusal).toBe(
      'struck',
    );
    // The marauder, beside a guard, fights it and does not walk on.
    w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter?.marauders[0]).toMatchObject({ x: MID + 3, y: MID + 1 });
    expect(w.hazards.encounter?.troops[0]?.hits).toBe(FRONTIER_GUARD.hits - 1);
    for (let k = 1; k < RAIDER.hits; k += 1) {
      w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
      if (k < RAIDER.hits - 1) w = must(w, { kind: 'endRound' });
    }
    expect(w.hazards.encounter?.marauders.map((m) => m.id)).toEqual([2]);
    expect(w.hazards.encounter?.beaten).toBe(1);
  });

  it('a marauder beaten on its way out drops its loot: the store has it back', () => {
    const loot = [{ item: 'wood' as const, count: 12 }];
    let w = battle(1, [{ x: MID + 3, y: MID, leaving: true, loot, hits: 1 }], { wood: 30 });
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(w.inventory.get('wood')).toBe(42);
    expect(w.hazards.encounter?.wonBack).toEqual(loot);
    // Nobody is left: the round's end ends the raid, and says what was won back.
    const out = frontierAct(w, { kind: 'endRound' });
    const raid: Raid | undefined = out.raid;
    expect(out.state.hazards.encounter).toBeNull();
    expect(raid?.beaten).toBe(1);
    expect(raid?.wonBack).toEqual(loot);
    expect(raid?.stolen).toEqual([]);
  });

  it('a marauder leaving with loot does not stop to fight', () => {
    let w = battle(1, [{ x: MID + 3, y: MID, leaving: true, loot: [] }]);
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter?.troops[0]?.hits).toBe(FRONTIER_GUARD.hits);
    expect(w.hazards.encounter?.marauders[0]?.x).toBe(MID + 3 + RAIDER.steps);
  });

  it('a guard with no hits left is wounded: it rests some shifts before it can be deployed again', () => {
    let w = battle(1, [{ x: MID + 3, y: MID, hits: 99 }]);
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    for (let k = 0; k < FRONTIER_GUARD.hits; k += 1) w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter?.troops).toEqual([]);
    expect(w.hazards.encounter?.wounded).toBe(1);
    expect(w.camps[0]?.guards).toBe(1);
    expect(w.camps[0]?.guardsHealing).toEqual([FRONTIER_GUARD.woundedShifts]);
    expect(frontierAct(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID }).refusal).toBe(
      'noTroops',
    );
    // Out of the raid, each night is a shift of rest.
    let day: FrontierState = { ...w, hazards: { ...w.hazards, encounter: null }, shift: 1 };
    for (let n = 1; n <= FRONTIER_GUARD.woundedShifts; n += 1) {
      expect(day.camps[0]?.guardsHealing).toEqual([FRONTIER_GUARD.woundedShifts - n + 1]);
      day = must({ ...day, tapsLeft: FRONTIER_SHIFT.taps }, { kind: 'endShift' });
      day = { ...day, hazards: { ...day.hazards, encounter: null }, marketOpen: false };
    }
    expect(day.camps[0]?.guardsHealing).toEqual([]);
  });

  it('when the raid is over the troops go home, and can be deployed in the next', () => {
    let w = battle(1, [{ x: MID + 3, y: MID, hits: 1 }]);
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter).toBeNull();
    expect(w.camps[0]?.guards).toBe(1);
    const again = startRaid(w, 1, 1, { s: 3 });
    expect(frontierAct(again, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID }).done).toBe(true);
  });

  // Owner, on build 320: "I think we should still have food upkeep, apples,
  // crops, bought rations, sheep."
  it('each guard eats when the crew eats, and rations are food', () => {
    const food = (d: { item: string }[]): number => d.filter((x) => x.item === 'food').length;
    expect(food(upkeepDue(2, 1, 0, 0))).toBe(1);
    expect(food(upkeepDue(2, 1, 1, 2))).toBe(1 + 1 + 2 * FRONTIER_GUARD.foodEach);
    expect(food(upkeepDue(1, 1, 0, 2))).toBe(0); // only on the shifts food is due
    // A camp with 2 guards, one of them wounded and resting: both eat. Rations pay.
    const w = campWith(world({ inventory: { wood: 9, ration: 9 } }), {
      level: 2,
      barracks: true,
      guards: 2,
      guardsHealing: [2],
    });
    const fed = frontierAct({ ...w, shift: 2 }, { kind: 'endShift' }).state;
    expect(fed.inventory.get('ration')).toBe(9 - 3);
    // Unfed, each costs taps of the next shift, as the crew does.
    const hungry = frontierAct(
      {
        ...campWith(world({ inventory: { wood: 9 } }), { level: 2, barracks: true, guards: 2 }),
        shift: 2,
      },
      { kind: 'endShift' },
    ).state;
    expect(hungry.tapsLeft).toBe(FRONTIER_SHIFT.taps - 3 * FRONTIER_SHIFT.tapsLostPerUnpaid);
  });

  // Owner, on build 320: "Let's use the existing images as strengths and
  // multiple raiders can appear in a raid."
  it('marauders come in kinds: each steps, takes strikes and strikes as its kind does', () => {
    // Over many raids every kind is drawn, and each starts with its kind's hits.
    const seen = new Set<string>();
    for (let s = 1; s <= 40; s += 1) {
      const e = startRaid(world(), 1, 4, { s }).hazards.encounter;
      expect(e?.marauders.length).toBe(4);
      for (const m of e?.marauders ?? []) {
        seen.add(m.kind);
        expect(m.hits).toBe(marauderDef(m.kind).hits);
      }
    }
    expect([...seen].sort()).toEqual(FRONTIER_MARAUDER_KINDS.map((d) => d.kind).sort());
    // A thief leaving runs further in a round than a brute.
    for (const kind of ['thief', 'brute'] as const) {
      const w = must(battle(0, [{ x: MID + 3, y: MID, leaving: true, kind }]), {
        kind: 'endRound',
      });
      expect(w.hazards.encounter?.marauders[0]?.x).toBe(MID + 3 + marauderDef(kind).steps);
    }
    // A brute takes more strikes than a raider...
    let w = battle(1, [{ x: MID + 3, y: MID, kind: 'brute', hits: marauderDef('brute').hits }]);
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID });
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(w.hazards.encounter?.marauders[0]?.hits).toBe(marauderDef('brute').hits - 1);
    expect(marauderDef('brute').hits).toBeGreaterThan(RAIDER.hits);
    // ...and strikes harder: its one strike wounds a guard a raider's would only hurt.
    expect(marauderDef('brute').strike).toBeGreaterThanOrEqual(FRONTIER_GUARD.hits);
    w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter?.troops).toEqual([]);
    expect(w.hazards.encounter?.wounded).toBe(1);
  });

  // Encounters PR 3: archers and knights.
  it('archers and knights are hired at a barracks for their own costs, and share its room', () => {
    const rich = { coin: 500, sword: 3, wood: 50, ironIngot: 20 };
    let w = campWith(world({ inventory: rich }), { level: 2, barracks: true });
    w = must(w, { kind: 'hireTroop', id: 1, troop: 'archer' });
    expect(w.camps[0]?.archers).toBe(1);
    expect(w.inventory.get('coin')).toBe(500 - FRONTIER_ARCHER.coins);
    expect(w.inventory.get('wood')).toBe(50 - 10);
    expect(w.inventory.get('ironIngot')).toBe(20 - 2);
    expect(w.tapsLeft).toBe(FRONTIER_SHIFT.taps - 1);
    w = must(w, { kind: 'hireTroop', id: 1, troop: 'knight' });
    expect(w.camps[0]?.knights).toBe(1);
    expect(w.inventory.get('sword')).toBe(2);
    w = must(w, { kind: 'hireGuard', id: 1 });
    // The barracks is full, whatever the kind.
    expect(FRONTIER_BARRACKS.capacity).toBe(3);
    expect(frontierAct(w, { kind: 'hireTroop', id: 1, troop: 'archer' }).refusal).toBe('full');
    expect(frontierAct(w, { kind: 'hireGuard', id: 1 }).refusal).toBe('full');
    // Too poor for a knight.
    const poor = campWith(world({ inventory: { coin: 500 } }), { level: 2, barracks: true });
    expect(frontierAct(poor, { kind: 'hireTroop', id: 1, troop: 'knight' }).refusal).toBe('cost');
    // Each of the three eats when the crew eats.
    const fed = frontierAct(
      {
        ...w,
        shift: 2,
        inventory: new Map([
          ['wood', 9],
          ['ration', 9],
        ]),
      },
      { kind: 'endShift' },
    ).state;
    expect(fed.inventory.get('ration')).toBe(9 - 4);
  });

  it('an archer strikes from afar, and one hit wounds it', () => {
    const far = FRONTIER_ARCHER.range;
    let w = battle(0, [
      { x: MID + 2 + far, y: MID, hits: 2 },
      { x: MID + 3 + far, y: MID },
    ]);
    w = campWith(w, { archers: 1 });
    // No guard to send; the archer is asked for by name.
    expect(frontierAct(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID }).refusal).toBe(
      'noTroops',
    );
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID, troop: 'archer' });
    expect(w.hazards.encounter?.troops[0]?.kind).toBe('archer');
    // One past its range is too far; at its range it hits.
    expect(frontierAct(w, { kind: 'strikeMarauder', troop: 1, marauder: 2 }).refusal).toBe(
      'notBeside',
    );
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(w.hazards.encounter?.marauders[0]?.hits).toBe(1);
    // A raider that reaches it wounds it with one strike: it rests as an archer.
    let hurt = battle(0, [{ x: MID + 3, y: MID }]);
    hurt = campWith(hurt, { archers: 1 });
    hurt = must(hurt, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID, troop: 'archer' });
    hurt = must(hurt, { kind: 'endRound' });
    expect(hurt.hazards.encounter?.troops).toEqual([]);
    expect(hurt.camps[0]?.archersHealing).toEqual([FRONTIER_ARCHER.woundedShifts]);
    expect(hurt.camps[0]?.guardsHealing).toEqual([]);
  });

  it('a knight strikes twice as hard as a guard, steps further and takes more', () => {
    let w = battle(0, [{ x: MID + 3, y: MID, kind: 'brute', hits: 4 }]);
    w = campWith(w, { knights: 1 });
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID, troop: 'knight' });
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(w.hazards.encounter?.marauders[0]?.hits).toBe(4 - FRONTIER_KNIGHT.strike);
    // The brute strikes back for 2: the knight is hurt, not wounded, and next round may step 3.
    w = must(w, { kind: 'endRound' });
    expect(w.hazards.encounter?.troops[0]?.hits).toBe(FRONTIER_KNIGHT.hits - 2);
    expect(w.hazards.encounter?.troops[0]?.stepsLeft).toBe(FRONTIER_KNIGHT.steps);
    expect(FRONTIER_KNIGHT.steps).toBeGreaterThan(FRONTIER_GUARD.steps);
    // Its second strike beats the brute.
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: 1 });
    expect(w.hazards.encounter?.marauders).toEqual([]);
  });

  // Found by the acceptance simulation: troops were left on the map with no barracks to belong to.
  it('a barracks looted away in a raid takes its troops off the map with it', () => {
    let w = battle(0, [{ x: MID + 2, y: MID }]);
    w = campWith(w, { archers: 1 });
    w = must(w, { kind: 'deployTroop', id: 1, x: MID - 2, y: MID, troop: 'archer' });
    // The marauder is at the camp: it loots, and the barracks is the upgrade it strips.
    w = must(w, { kind: 'endRound' });
    expect(w.camps[0]?.barracks).toBe(false);
    expect(w.camps[0]?.archers).toBe(0);
    expect(w.hazards.encounter?.troops).toEqual([]);
  });
});
