// Dragons as an encounter (docs/plans/encounters.md, section 4; decision note
// 0112). The owner, asked on build 330: a dragon attacks "Each morning", is
// beaten by "Troops only", and makes "3 attacks". Before engine 0.43.0 it
// attacked every 1 to 3 taps and at night, and a sword drove it off
// (hazards PR 4).
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_ARCHER,
  FRONTIER_DRAGON,
  FRONTIER_ENCOUNTER,
  FRONTIER_GUARD,
  FRONTIER_MARKET,
  FRONTIER_RECIPES,
  FRONTIER_RAID,
} from '../../src/data/frontier';
import { frontierAct, previewTap, rollRaid, startDragonFight, startRaid } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { nightOfDragons } from '../../src/engine/frontier/dragons';
import { GRASS } from '../../src/engine/frontier/state';
import type { FrontierTroop } from '../../src/engine/frontier/state';
import { createRng } from '../../src/engine/rng';
import { MID, SIDE, world } from './frontierHelpers';

/** The dragon's edge square in these tests, and the sheep it goes for: east of the camp. */
const EDGE = { x: SIDE - 1, y: MID };
const BAIT_AT = { x: MID + 4, y: MID };

/** `state` with a dragon on (x, y) with `hits` hits left. */
function withDragon(
  state: FrontierState,
  x = EDGE.x,
  y = EDGE.y,
  hits: number = FRONTIER_DRAGON.hits,
): FrontierState {
  return {
    ...state,
    hazards: { ...state.hazards, dragons: [{ id: 1, x, y, hits }], nextDragonId: 2 },
  };
}

/** A world with one animal in the open (BAIT_AT), a barracks with `guards` guards and `archers` archers, and a dragon on EDGE. */
function field(guards = 0, archers = 0, hits: number = FRONTIER_DRAGON.hits): FrontierState {
  const w = world({ animals: [{ id: 1, ...BAIT_AT, restTaps: 3 }] });
  const camps = w.camps.map((c) => ({ ...c, level: 2, barracks: true, guards, archers }));
  return withDragon({ ...w, camps }, EDGE.x, EDGE.y, hits);
}

/**
 * `w` with its dragon's morning begun, on a seed whose first target is not a
 * camp (1 time in 20 it is).
 */
function morning(w: FrontierState): FrontierState {
  for (let seed = 1; seed < 50; seed += 1) {
    const begun = startDragonFight(w, createRng(seed));
    if (begun.hazards.encounter?.dragon?.target?.campId === 0) return begun;
  }
  throw new Error('no seed');
}

/** Do `action` and expect it done. */
function must(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.done, `${action.kind}: ${out.refusal ?? ''}`).toBe(true);
  return out.state;
}

const end = (w: FrontierState): FrontierState => must(w, { kind: 'endRound' });

/** `w` with `troops` on the map in its encounter. */
function withTroops(w: FrontierState, troops: Partial<FrontierTroop>[]): FrontierState {
  const e = w.hazards.encounter;
  if (e === null) throw new Error('no encounter');
  const made = troops.map((t, i) => ({
    id: i + 1,
    kind: 'guard' as const,
    campId: 1,
    x: 0,
    y: 0,
    hits: FRONTIER_GUARD.hits,
    moved: false,
    acted: false,
    from: null,
    ...t,
  }));
  return {
    ...w,
    hazards: { ...w.hazards, encounter: { ...e, troops: made, nextTroopId: made.length + 1 } },
  };
}

describe('a dragon comes at night', () => {
  it(`only from shift ${FRONTIER_DRAGON.fromShift}, at the edge, at most ${FRONTIER_DRAGON.most} at a time, with all its hits`, () => {
    let came = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const early = nightOfDragons(
        { ...world(), shift: FRONTIER_DRAGON.fromShift - 1 },
        createRng(seed),
      );
      expect(early.came).toBe(false);
      const late = nightOfDragons(
        { ...world(), shift: FRONTIER_DRAGON.fromShift },
        createRng(seed),
      );
      if (late.came) {
        came += 1;
        const d = late.state.hazards.dragons[0];
        if (d === undefined) throw new Error('it came');
        expect(d.x === 0 || d.y === 0 || d.x === SIDE - 1 || d.y === SIDE - 1).toBe(true);
        expect(d.hits).toBe(FRONTIER_DRAGON.hits);
      }
      const full = nightOfDragons(
        { ...withDragon(world(), MID, MID), shift: FRONTIER_DRAGON.fromShift },
        createRng(seed),
      );
      expect(full.came).toBe(false);
    }
    expect(came / 300).toBeGreaterThan(FRONTIER_DRAGON.chance - 0.05);
    expect(came / 300).toBeLessThan(FRONTIER_DRAGON.chance + 0.05);
  });

  it('does nothing in the night itself, and nothing between taps', () => {
    const w = field();
    const tapped = must(
      { ...w, inventory: new Map([['wood', 9]]) },
      {
        kind: 'tap',
        x: MID + 2,
        y: MID + 2,
      },
    );
    expect(tapped.hazards.dragons).toEqual(w.hazards.dragons);
    expect(tapped.hazards.fires.some((f) => f)).toBe(false);
  });
});

describe('a dragon attacks in the morning, as an encounter', () => {
  it('End shift starts it: the shift is paused with its target marked', () => {
    const out = frontierAct(
      { ...field(), inventory: new Map([['wood', 9]]) },
      { kind: 'endShift' },
    );
    expect(out.report?.dragonAttacks).toBe(true);
    const e = out.state.hazards.encounter;
    expect(e?.kind).toBe('dragon');
    expect(e?.dragon).toMatchObject({ phase: 'circling', passesLeft: FRONTIER_DRAGON.passes });
    expect(frontierAct(out.state, { kind: 'tap', x: MID + 2, y: MID }).refusal).toBe('encounter');
  });

  it('does not start while a raid is on', () => {
    const raided = startRaid(field(), 1, 1, createRng(7));
    expect(startDragonFight(raided, createRng(1))).toBe(raided);
  });

  it('marauders never raid on a morning a dragon is on the map (owner, on build 361)', () => {
    // Owner: "Can't attack the dragon and he stuck around when the combat
    // was over and bandits were gone", then: "Let's never have both happen."
    // Until engine 0.51.0 the raid went first and the dragon waited a day,
    // on the map where no troop could strike it.
    const w = { ...field(1), shift: FRONTIER_RAID.fromShift, inventory: new Map([['wood', 9]]) };
    const calm = { ...w, hazards: { ...w.hazards, dragons: [] } };
    let raids = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      // With the dragon: its morning, whatever the night rolls.
      expect(rollRaid(w, createRng(seed))).toBeNull();
      const out = frontierAct({ ...w, rng: createRng(seed) }, { kind: 'endShift' });
      expect(out.state.hazards.encounter?.kind, `seed ${seed}`).toBe('dragon');
      // Without it, the same rolls do bring raids.
      if (rollRaid(calm, createRng(seed)) !== null) raids += 1;
    }
    expect(raids).toBeGreaterThan(0);
  });

  it('each pass: a round circling, it lands on its target for a round, then it eats it', () => {
    let w = morning(field());
    expect(w.hazards.encounter?.dragon?.target).toEqual({ ...BAIT_AT, campId: 0, pen: false });
    expect(w.hazards.dragons[0]).toMatchObject(EDGE);
    w = end(w);
    expect(w.hazards.encounter?.dragon?.phase).toBe('landed');
    expect(w.hazards.dragons[0]).toMatchObject(BAIT_AT);
    expect(w.animals).toHaveLength(1);
    const out = frontierAct(w, { kind: 'endRound' });
    expect(out.state.animals).toEqual([]);
    expect(out.dragon?.attacks).toEqual([{ dragonId: 1, kind: 'eat', ...BAIT_AT }]);
    // That was the last animal in the open: the morning is over, and it has flown off the map.
    expect(out.state.hazards.encounter).toBe(null);
    expect(out.dragon).toMatchObject({ beaten: false, left: true });
  });

  it(`makes ${FRONTIER_DRAGON.passes} attacks, then flies off the map, animals or no (owner, on build 361)`, () => {
    // Owner: "Dragon encounter should last until it is defeated or flys
    // away. Sitting in the map noninteractive is weird." Until engine 0.51.0
    // it waited on the edge for the next morning.
    // Animals enough in the open that it does not go for want of them (below).
    const herd = [0, 1, 2, 3, 4].map((i) => ({
      id: i + 1,
      x: MID - 4 + 2 * i,
      y: MID + 4,
      restTaps: 3,
    }));
    const many = world({ everywhere: GRASS, animals: herd });
    let w = morning(withDragon(many));
    let last = frontierAct(w, { kind: 'endRound' });
    let rounds = 1;
    while (last.state.hazards.encounter !== null) {
      w = last.state;
      last = frontierAct(w, { kind: 'endRound' });
      rounds += 1;
    }
    expect(rounds).toBe(2 * FRONTIER_DRAGON.passes);
    expect(last.dragon?.attacks).toHaveLength(FRONTIER_DRAGON.passes);
    expect(last.dragon).toMatchObject({ left: true, beaten: false });
    expect(last.state.hazards.dragons).toEqual([]);
    // Animals are still out: it did not go for want of them.
    expect(last.state.animals.length).toBeGreaterThan(0);
  });

  it('an animal in the open is bait: it goes for one before any grass, and eats it', () => {
    const w = world({
      everywhere: GRASS,
      animals: [{ id: 5, x: MID - 4, y: MID, restTaps: 3 }],
    });
    let begun = morning(withDragon(w));
    expect(begun.hazards.encounter?.dragon?.target).toEqual({
      x: MID - 4,
      y: MID,
      campId: 0,
      pen: false,
    });
    begun = end(end(begun));
    expect(begun.animals).toEqual([]);
    expect(begun.hazards.fires[MID - 4 + SIDE * MID]).not.toBe(true);
  });

  // Owner, on the build of pull request 205: "The dragon should fly off after
  // only a few rounds if there are no animals or animals in pens"; "It's
  // there to eat all your sheep"; and then: "it should still cause other
  // mischief, it just loses interest after a bit if there are no animals
  // wandering or the animals in camps are heavily protected. Sometimes it
  // still goes for protected animals, but the chance is a lot less."
  it('with no animal it wants it has lost interest: one last fire on a tree or grass, then it flies off the map, not beaten', () => {
    const w = startDragonFight(withDragon(world({ everywhere: GRASS })), createRng(1));
    const fight = w.hazards.encounter?.dragon;
    expect(fight).toMatchObject({ phase: 'circling', bored: true });
    const mark = fight?.target ?? { x: -1, y: -1 };
    expect(w.features[mark.x + SIDE * mark.y]).toBe(GRASS);
    const out = frontierAct(end(w), { kind: 'endRound' });
    expect(out.state.hazards.fires[mark.x + SIDE * mark.y]).toBe(true);
    expect(out.dragon?.attacks).toEqual([{ dragonId: 1, kind: 'burn', x: mark.x, y: mark.y }]);
    expect(out.state.hazards.encounter).toBe(null);
    expect(out.state.hazards.dragons).toEqual([]);
    expect(out.dragon).toMatchObject({ beaten: false, left: true });
    expect(out.feats ?? []).not.toContain('dragon-slayer');
  });

  it(`with nothing at all to attack it circles ${FRONTIER_DRAGON.searchRounds} rounds and flies off`, () => {
    let w = startDragonFight(withDragon(world()), createRng(1));
    expect(w.hazards.encounter?.dragon).toMatchObject({
      target: null,
      searchLeft: FRONTIER_DRAGON.searchRounds,
    });
    for (let round = 1; round < FRONTIER_DRAGON.searchRounds; round += 1) w = end(w);
    expect(w.hazards.dragons).toHaveLength(1);
    const out = frontierAct(w, { kind: 'endRound' });
    expect(out.state.hazards.dragons).toEqual([]);
    expect(out.dragon).toMatchObject({ beaten: false, left: true, attacks: [] });
  });

  /** Of 400 mornings with no animal in the open, the share that go for the pen of a camp with `defense` and `guards`. */
  function penShare(defense: number, guards: number): number {
    const base = world({ everywhere: GRASS });
    const camps = base.camps.map((c) => ({ ...c, pen: true, penned: 3, defense, guards }));
    let pens = 0;
    for (let seed = 1; seed <= 400; seed += 1) {
      const t = startDragonFight(withDragon({ ...base, camps }), createRng(seed)).hazards.encounter
        ?.dragon?.target;
      if (t?.pen === true) pens += 1;
    }
    return pens / 400;
  }

  it('with none in the open it sometimes goes for the animals in a pen: a lot less often at a protected camp', () => {
    const open = penShare(0, 0);
    // 1 attack in 20 of those is the camp itself instead.
    expect(open).toBeGreaterThan(FRONTIER_DRAGON.penChance - 0.1);
    expect(open).toBeLessThan(FRONTIER_DRAGON.penChance + 0.06);
    // Defenses at level 3 and 3 guards at home: a seventh of the chance.
    const kept = penShare(3, 3);
    expect(kept).toBeLessThan(FRONTIER_DRAGON.penChance / 7 + 0.04);
    expect(kept).toBeLessThan(open / 3);
  });

  it('at a pen it eats one of the penned animals, and sets nothing on fire', () => {
    const base = world({ everywhere: GRASS });
    const camps = base.camps.map((c) => ({ ...c, pen: true, penned: 3 }));
    let begun: FrontierState | null = null;
    for (let seed = 1; seed <= 60 && begun === null; seed += 1) {
      const s = startDragonFight(withDragon({ ...base, camps }), createRng(seed));
      if (s.hazards.encounter?.dragon?.target?.pen === true) begun = s;
    }
    if (begun === null) throw new Error('never a pen');
    expect(begun.hazards.encounter?.dragon).toMatchObject({
      bored: false,
      target: { x: MID, y: MID, campId: 1, pen: true },
    });
    const out = frontierAct(end(begun), { kind: 'endRound' });
    expect(out.state.camps[0]?.penned).toBe(2);
    expect(out.state.hazards.fires.some((f) => f)).toBe(false);
    const attacks = out.dragon?.attacks ?? out.state.hazards.encounter?.dragon?.attacks ?? [];
    expect(attacks).toEqual([{ dragonId: 1, kind: 'pen', x: MID, y: MID, campId: 1 }]);
  });

  it('a pen left with one animal stops counting to breed (the acceptance sim found it still counting)', () => {
    const base = world({ everywhere: GRASS });
    const camps = base.camps.map((c) => ({ ...c, level: 2, pen: true, penned: 2, breedIn: 3 }));
    let begun: FrontierState | null = null;
    for (let seed = 1; seed <= 60 && begun === null; seed += 1) {
      const s = startDragonFight(withDragon({ ...base, camps }), createRng(seed));
      if (s.hazards.encounter?.dragon?.target?.pen === true) begun = s;
    }
    if (begun === null) throw new Error('never a pen');
    const after = end(end(begun));
    expect(after.camps[0]).toMatchObject({ penned: 1, breedIn: 0 });
  });

  it('while an animal roams it goes for that one, not for a pen or the grass', () => {
    const base = world({
      everywhere: GRASS,
      animals: [{ id: 1, x: MID - 4, y: MID, restTaps: 3 }],
    });
    const camps = base.camps.map((c) => ({ ...c, pen: true, penned: 3 }));
    for (let seed = 1; seed <= 40; seed += 1) {
      const fight = startDragonFight(withDragon({ ...base, camps }), createRng(seed)).hazards
        .encounter?.dragon;
      const t = fight?.target;
      expect(fight?.bored).toBe(false);
      expect(t?.pen).toBe(false);
      expect(t?.campId === 1 || (t?.x === MID - 4 && t?.y === MID)).toBe(true);
    }
  });

  it('it stays while there is an animal in the open, and flies off once it has eaten the last', () => {
    const w = world({
      everywhere: GRASS,
      animals: [
        { id: 1, x: MID - 4, y: MID, restTaps: 3 },
        { id: 2, x: MID + 4, y: MID, restTaps: 3 },
      ],
    });
    const first = end(end(morning(withDragon(w))));
    expect(first.animals).toHaveLength(1);
    expect(first.hazards.encounter?.dragon?.phase).toBe('circling');
    const out = frontierAct(end(first), { kind: 'endRound' });
    expect(out.state.animals).toEqual([]);
    expect(out.state.hazards.dragons).toEqual([]);
    expect(out.dragon?.left).toBe(true);
  });

  it('1 time in 20 the target is the nearest camp: it is set on fire and loses an upgrade', () => {
    const w = field();
    let begun: FrontierState | null = null;
    let camps = 0;
    for (let seed = 1; seed <= 400; seed += 1) {
      const s = startDragonFight(w, createRng(seed));
      if (s.hazards.encounter?.dragon?.target?.campId === 1) {
        camps += 1;
        begun = begun ?? s;
      }
    }
    expect(camps / 400).toBeGreaterThan(FRONTIER_DRAGON.campChance - 0.04);
    expect(camps / 400).toBeLessThan(FRONTIER_DRAGON.campChance + 0.04);
    if (begun === null) throw new Error('never a camp');
    const out = frontierAct(end(begun), { kind: 'endRound' });
    expect(out.state.hazards.fires[MID + SIDE * MID]).toBe(true);
    expect(out.state.camps[0]?.barracks).toBe(false);
  });
});

describe('troops against a dragon', () => {
  it('a guard beside it strikes it at the edge too: it is never out of reach in the air', () => {
    // Owner, on build 365: "Let's have the dragon never in the air and
    // always attackable from adjacent ground troops." Until engine 0.52.0
    // only an archer could strike it while it waited at the edge.
    const beside = withTroops(morning(field()), [
      { kind: 'guard', hits: FRONTIER_GUARD.hits, x: EDGE.x - 1, y: EDGE.y },
      { id: 2, kind: 'guard', hits: FRONTIER_GUARD.hits, x: EDGE.x - 2, y: EDGE.y },
    ]);
    expect(beside.hazards.encounter?.dragon?.phase).toBe('circling');
    expect(frontierAct(beside, { kind: 'strikeDragon', troop: 2 }).refusal).toBe('notBeside');
    const struck = must(beside, { kind: 'strikeDragon', troop: 1 });
    expect(struck.hazards.dragons[0]?.hits).toBe(FRONTIER_DRAGON.hits - FRONTIER_GUARD.strike);
  });

  it('a guard strikes it beside it when it has landed', () => {
    let w = must(morning(field(1)), {
      kind: 'deployTroop',
      id: 1,
      x: BAIT_AT.x - 1,
      y: BAIT_AT.y,
    });
    expect(frontierAct(w, { kind: 'strikeDragon', troop: 1 }).refusal).toBe('notBeside');
    w = end(w);
    w = must(w, { kind: 'strikeDragon', troop: 1 });
    expect(w.hazards.dragons[0]?.hits).toBe(FRONTIER_DRAGON.hits - FRONTIER_GUARD.strike);
    // One strike a round.
    expect(frontierAct(w, { kind: 'strikeDragon', troop: 1 }).refusal).toBe('acted');
  });

  it('troops are deployed near their own camp, as in a raid, and walk from there', () => {
    // Owner, on build 356: "Looks like you can deploy troops from their camp
    // to any square on the map. It should be you can deploy them to any
    // square withing two of their camp. Then they move on their turn."
    const w = morning(field(1));
    const reach = FRONTIER_ENCOUNTER.deployReach;
    // One square past the reach, though the camp lights it: refused.
    expect(frontierAct(w, { kind: 'deployTroop', id: 1, x: MID + reach + 1, y: MID }).refusal).toBe(
      'far',
    );
    // The camp is 3 squares across: its reach is 2 squares past its edge.
    expect(reach).toBe(1 + 2);
    let out = must(w, { kind: 'deployTroop', id: 1, x: MID + reach, y: MID });
    // Then it moves on its turn, the same round.
    out = must(out, { kind: 'moveTroop', troop: 1, x: MID + reach + 2, y: MID });
    expect(out.hazards.encounter?.troops[0]).toMatchObject({ x: MID + reach + 2, y: MID });
  });

  it('an archer reaches it from afar, at the edge too', () => {
    const circling = withTroops(morning(field()), [
      { kind: 'archer', hits: FRONTIER_ARCHER.hits, x: EDGE.x - FRONTIER_ARCHER.range, y: EDGE.y },
      {
        id: 2,
        kind: 'archer',
        hits: FRONTIER_ARCHER.hits,
        x: EDGE.x - FRONTIER_ARCHER.range - 1,
        y: EDGE.y,
      },
    ]);
    expect(frontierAct(circling, { kind: 'strikeDragon', troop: 2 }).refusal).toBe('notBeside');
    const shot = must(circling, { kind: 'strikeDragon', troop: 1 });
    expect(shot.hazards.dragons[0]?.hits).toBe(FRONTIER_DRAGON.hits - FRONTIER_ARCHER.strike);
  });

  it('its breath scorches every troop on its square or beside it', () => {
    const landed = end(morning(field(1, 1)));
    const w = withTroops(landed, [
      { x: BAIT_AT.x + 1, y: BAIT_AT.y },
      { id: 2, kind: 'archer', hits: FRONTIER_ARCHER.hits, x: BAIT_AT.x, y: BAIT_AT.y + 1 },
      { id: 3, x: BAIT_AT.x + 2, y: BAIT_AT.y },
    ]);
    // A second animal in the open, so the morning goes on and the troops are still on the map.
    const more: FrontierState = {
      ...w,
      animals: [...w.animals, { id: 2, x: MID - 4, y: MID, restTaps: 3 }],
      nextAnimalId: 3,
    };
    const out = frontierAct(more, { kind: 'endRound' });
    const troops = out.state.hazards.encounter?.troops ?? [];
    // The guard beside it lost a hit; the archer (1 hit) is wounded; the guard 2 away is whole.
    expect(troops.map((t) => [t.id, t.hits])).toEqual([
      [1, FRONTIER_GUARD.hits - FRONTIER_DRAGON.strike],
      [3, FRONTIER_GUARD.hits],
    ]);
    expect(out.state.camps[0]?.archersHealing).toHaveLength(1);
    expect(out.state.hazards.encounter?.wounded).toBe(1);
  });

  it('with no hits left it is beaten: gone for good, the morning over at once, an accomplishment', () => {
    const landed = end(morning(field(0, 0, 1)));
    const w = withTroops(landed, [{ x: BAIT_AT.x + 1, y: BAIT_AT.y }]);
    const out = frontierAct(w, { kind: 'strikeDragon', troop: 1 });
    expect(out.done).toBe(true);
    expect(out.state.hazards.dragons).toEqual([]);
    expect(out.state.hazards.encounter).toBe(null);
    expect(out.dragon).toMatchObject({ beaten: true, hitsLeft: 0 });
    expect(out.feats).toContain('dragon-slayer');
    // The animal it had landed on is not eaten.
    expect(out.state.animals).toHaveLength(1);
  });

  it('a beaten dragon drops its loot into the store (owner, on build 373)', () => {
    // Owner: "Let's make the dragon drop some loot."
    const landed = end(morning(field(0, 0, 1)));
    const w = withTroops(landed, [{ x: BAIT_AT.x + 1, y: BAIT_AT.y }]);
    const out = frontierAct(w, { kind: 'strikeDragon', troop: 1 });
    expect(FRONTIER_DRAGON.loot.length).toBeGreaterThan(0);
    expect(out.dragon?.loot).toEqual(FRONTIER_DRAGON.loot);
    for (const stack of FRONTIER_DRAGON.loot) {
      const had = w.inventory.get(stack.item) ?? 0;
      expect(out.state.inventory.get(stack.item)).toBe(had + stack.count);
    }
    // One that is only hurt, or flies off, drops nothing.
    const whole = withTroops(end(morning(field(0, 0))), [{ x: BAIT_AT.x + 1, y: BAIT_AT.y }]);
    const hurt = frontierAct(whole, { kind: 'strikeDragon', troop: 1 });
    expect(hurt.state.inventory).toEqual(whole.inventory);
  });

  it('keeps the hits it has lost from one morning to the next', () => {
    // Two animals in the open, so it does not fly off after the first.
    const f = field();
    const herd = [
      { id: 1, ...BAIT_AT, restTaps: 3 },
      { id: 2, x: MID - 4, y: MID, restTaps: 3 },
    ];
    const landed = end(morning({ ...f, animals: herd, nextAnimalId: 3 }));
    const w = withTroops(landed, [{ x: BAIT_AT.x + 1, y: BAIT_AT.y }]);
    let over = end(must(w, { kind: 'strikeDragon', troop: 1 }));
    while (over.hazards.encounter !== null && over.animals.length > 1) over = end(over);
    expect(over.animals).toHaveLength(1);
    expect(over.hazards.dragons[0]?.hits).toBe(FRONTIER_DRAGON.hits - FRONTIER_GUARD.strike);
  });
});

describe('the sword', () => {
  it('no longer drives a dragon off: a tap on one does nothing and costs nothing', () => {
    const w = withDragon(world({ inventory: { sword: 1 } }), MID + 3, MID);
    expect(previewTap(w, MID + 3, MID).kind).toBe('dragon');
    const out = frontierAct(w, { kind: 'tap', x: MID + 3, y: MID });
    expect(out.done).toBe(false);
    expect(out.state.hazards.dragons).toHaveLength(1);
    expect(out.state.tapsLeft).toBe(w.tapsLeft);
  });

  it('is made at a smelter from 3 iron ingots and 2 wood, or bought from a level-3 camp', () => {
    const recipe = FRONTIER_RECIPES.find((r) => r.id === 'sword');
    expect(recipe?.needsSmelter).toBe(true);
    expect(recipe?.inputs).toEqual([
      { item: 'ironIngot', count: 3 },
      { item: 'wood', count: 2 },
    ]);
    const lot = FRONTIER_MARKET.buyPrices.find((l) => l.item === 'sword');
    expect(lot).toMatchObject({ coins: 60, fromLevel: 3 });
  });
});
