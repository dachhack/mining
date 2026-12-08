// Guard dogs (owner, on build 367: "Let's have a level of camp defenses come
// with guard dogs"; asked which level and what they do: "Stone wall, level 2"
// and "Fight as free troops").
import { describe, expect, it } from 'vitest';
import {
  FRONTIER_DEFENSE,
  FRONTIER_DOG,
  FRONTIER_DOGS,
  FRONTIER_GUARD,
  HIRED_KINDS,
  TROOP_KINDS,
} from '../../src/data/frontier';
import {
  deployRefusal,
  frontierAct,
  guardsHired,
  marauderDef,
  readyTroops,
  startRaid,
  troopRefusal,
  troopsOf,
  upkeepDue,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { stripCamp } from '../../src/engine/frontier/fire';
import { restGuards } from '../../src/engine/frontier/troops';
import { MID, world } from './frontierHelpers';

/** `w` with camp 1 changed. */
function campWith(
  w: FrontierState,
  change: Partial<FrontierState['camps'][number]>,
): FrontierState {
  return { ...w, camps: w.camps.map((c) => (c.id === 1 ? { ...c, ...change } : c)) };
}

/** A world whose level-2 camp has defenses `defense`, in a raid of one marauder far off. */
function raid(
  defense: number,
  change: Partial<FrontierState['camps'][number]> = {},
): FrontierState {
  return startRaid(campWith(world(), { level: 2, defense, ...change }), 1, 1, { s: 7 });
}

/** Camp 1 of `w`. */
function campOf(w: FrontierState): FrontierState['camps'][number] {
  const c = w.camps[0];
  if (c === undefined) throw new Error('no camp');
  return c;
}

function must(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.refusal).toBeNull();
  expect(out.done).toBe(true);
  return out.state;
}

describe('guard dogs', () => {
  it('come with the stone wall: 2 dogs, and none below it', () => {
    expect(FRONTIER_DEFENSE[FRONTIER_DOGS.defenseLevel - 1]?.name).toBe('Stone wall');
    expect(FRONTIER_DOGS.count).toBe(2);
    const camp = (defense: number) => campWith(world(), { defense }).camps[0];
    for (let level = 0; level <= FRONTIER_DEFENSE.length; level += 1) {
      const c = camp(level);
      if (c === undefined) throw new Error('no camp');
      expect(troopsOf(c, 'dog')).toBe(
        level >= FRONTIER_DOGS.defenseLevel ? FRONTIER_DOGS.count : 0,
      );
    }
  });

  it('are a kind of troop, but not one a barracks hires or the crew feeds', () => {
    expect(TROOP_KINDS).toContain('dog');
    expect(HIRED_KINDS).toEqual(['guard', 'archer', 'knight']);
    expect(FRONTIER_DOG.foodEach).toBe(0);
    const w = campWith(world({ inventory: { coin: 500, sword: 5 } }), {
      level: 2,
      defense: 2,
      barracks: true,
    });
    expect(troopRefusal(w, 1, 'dog')).toBe('notHired');
    expect(frontierAct(w, { kind: 'hireTroop', id: 1, troop: 'dog' }).done).toBe(false);
    // They take no room in the barracks and eat nothing.
    expect(guardsHired(w)).toBe(0);
    expect(upkeepDue(w.shift, 1, 0, guardsHired(w))).toEqual(upkeepDue(w.shift, 1, 0, 0));
    for (let i = 0; i < 3; i += 1) expect(troopRefusal(w, 1, 'guard')).toBeNull();
  });

  it('are deployed in a raid with no barracks, and move and strike as troops do', () => {
    const none = raid(1);
    expect(deployRefusal(none, 1, MID + 2, MID, 'dog')).toBe('noTroops');
    let w = raid(2);
    const camp = w.camps[0];
    if (camp === undefined) throw new Error('no camp');
    expect(camp.barracks).toBe(false);
    expect(readyTroops(camp, w.hazards.encounter, 'dog')).toBe(2);
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID, troop: 'dog' });
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID + 1, troop: 'dog' });
    expect(deployRefusal(w, 1, MID + 2, MID - 1, 'dog')).toBe('noTroops');
    const dog = w.hazards.encounter?.troops[0];
    expect(dog).toMatchObject({ kind: 'dog', hits: FRONTIER_DOG.hits });
    // Faster than a guard, and weaker.
    expect(FRONTIER_DOG.steps).toBeGreaterThan(FRONTIER_GUARD.steps);
    expect(FRONTIER_DOG.hits).toBeLessThan(FRONTIER_GUARD.hits);
    w = must(w, { kind: 'moveTroop', troop: 1, x: MID + 2 + FRONTIER_DOG.steps, y: MID });
    expect(w.hazards.encounter?.troops[0]).toMatchObject({ x: MID + 2 + FRONTIER_DOG.steps });
  });

  it('a dog strikes a marauder beside it', () => {
    const base = raid(2);
    const e = base.hazards.encounter;
    if (e === null) throw new Error('no raid');
    const first = e.marauders[0];
    if (first === undefined) throw new Error('no marauder');
    const foe = { ...first, x: MID + 3, y: MID, hits: marauderDef('raider').hits };
    let w: FrontierState = {
      ...base,
      hazards: { ...base.hazards, encounter: { ...e, marauders: [foe] } },
    };
    w = must(w, { kind: 'deployTroop', id: 1, x: MID + 2, y: MID, troop: 'dog' });
    w = must(w, { kind: 'strikeMarauder', troop: 1, marauder: foe.id });
    const left = w.hazards.encounter?.marauders.find((m) => m.id === foe.id);
    expect(left === undefined ? 0 : left.hits).toBe(
      Math.max(0, marauderDef('raider').hits - FRONTIER_DOG.strike),
    );
  });

  it('a beaten dog rests, and is back after its shifts', () => {
    let w = campWith(world(), { level: 2, defense: 2, dogsHealing: [FRONTIER_DOG.woundedShifts] });
    const fight = startRaid(w, 1, 1, { s: 7 });
    expect(readyTroops(campOf(fight), fight.hazards.encounter, 'dog')).toBe(1);
    for (let i = 0; i < FRONTIER_DOG.woundedShifts; i += 1) w = restGuards(w);
    expect(campOf(w).dogsHealing).toEqual([]);
  });

  it('stay when the barracks is lost: their home is the wall', () => {
    const w = campWith(world(), { level: 2, defense: 2, barracks: true, guards: 1 });
    const stripped = stripCamp(campOf(w), 1).camp;
    expect(stripped.barracks).toBe(false);
    expect(stripped.guards).toBe(0);
    expect(troopsOf(stripped, 'dog')).toBe(FRONTIER_DOGS.count);
  });
});
