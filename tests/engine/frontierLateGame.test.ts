// The late game (owner, at shift 79 of a run: "I'm at shift 79 and it's just
// a slog of mining stone"; asked: blasting charges, a prospector, bigger
// stone contracts).
import { describe, expect, it } from 'vitest';
import { BLOCKS } from '../../src/data';
import {
  FRONTIER_BLAST,
  FRONTIER_CONTRACTS,
  FRONTIER_MARKET,
  FRONTIER_PROSPECTOR,
  FRONTIER_RAID,
  FRONTIER_RECIPES,
} from '../../src/data/frontier';
import { blastPlan, blastRefusal, frontierAct, makeRefusal, prospects } from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { depthAt } from '../../src/engine/heightmap';
import { MID, SIDE, world } from './frontierHelpers';

/** Do `action` and expect it to be done. */
function act(state: FrontierState, action: Parameters<typeof frontierAct>[1]): FrontierState {
  const out = frontierAct(state, action);
  expect(out.done, `${action.kind}: ${out.refusal ?? ''}`).toBe(true);
  return out.state;
}

const C = { x: MID + 5, y: MID };

describe('blasting charges', () => {
  it('are made at a smelter from coal and iron ingots', () => {
    const recipe = FRONTIER_RECIPES.find((r) => r.id === 'blasting-charge');
    expect(recipe?.inputs).toEqual([
      { item: 'coal', count: 5 },
      { item: 'ironIngot', count: 2 },
    ]);
    expect(recipe?.output).toEqual({ item: FRONTIER_BLAST.item, count: 1 });
    const w = world({ inventory: { coal: 5, ironIngot: 2 } });
    expect(makeRefusal(w, 'blasting-charge')).toBe('noSmelter');
    const smelter = { ...w, camps: w.camps.map((c) => ({ ...c, smelter: true, smelterLevel: 1 })) };
    const made = act(smelter, { kind: 'make', recipe: 'blasting-charge' });
    expect(made.inventory.get(FRONTIER_BLAST.item)).toBe(1);
    // Marauders do not carry charges off.
    expect(FRONTIER_RAID.neverStolen).toContain(FRONTIER_BLAST.item);
  });

  it('clear the 5 x 5 round the square, one level down, for 1 charge and 1 tap, and keep what is dug', () => {
    expect(FRONTIER_BLAST.radius).toBe(2);
    const w = world({ inventory: { [FRONTIER_BLAST.item]: 2 }, top: 'C' }); // clay on top: a base camp digs it
    const plan = blastPlan(w, C.x, C.y);
    expect(plan.dug).toHaveLength(25);
    const out = act(w, { kind: 'blast', ...C });
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        expect(depthAt(out.cube, C.x + dx, C.y + dy)).toBe(1);
      }
    }
    expect(depthAt(out.cube, C.x + 3, C.y)).toBe(0);
    expect(out.mined).toBe(25);
    expect(out.inventory.get('clay')).toBe(25);
    expect(out.inventory.get(FRONTIER_BLAST.item)).toBe(1);
    expect(out.tapsLeft).toBe(w.tapsLeft - 1);
  });

  it('leave alone what a tap would not mine: a camp, plants, rock too hard', () => {
    const hard = world({ inventory: { [FRONTIER_BLAST.item]: 1 }, top: 'H' });
    expect(blastRefusal(hard, C.x, C.y)).toBe('nothing');
    const refused = frontierAct(hard, { kind: 'blast', ...C });
    expect(refused.done).toBe(false);
    expect(refused.state).toBe(hard);
    // Beside the camp: its 3 x 3 is not touched.
    const near = world({ inventory: { [FRONTIER_BLAST.item]: 1 }, top: 'C' });
    const out = act(near, { kind: 'blast', x: MID + 3, y: MID });
    expect(depthAt(out.cube, MID + 1, MID)).toBe(0);
    expect(out.mined).toBe(22); // 25 less the 3 squares of the camp it overlaps
  });

  it('are refused without a charge', () => {
    const w = world({ top: 'C' });
    expect(blastRefusal(w, C.x, C.y)).toBe('noCharge');
    expect(frontierAct(w, { kind: 'blast', ...C }).refusal).toBe('noCharge');
  });

  it('keep an heirloom they reach: it is mined, never destroyed', () => {
    const w = world({
      inventory: { [FRONTIER_BLAST.item]: 1, steelDrill: 1 },
      top: 'C',
      special: [{ ...C, char: 'r' }],
    });
    const out = act(w, { kind: 'blast', ...C });
    expect(out.inventory.get('relic')).toBe(1);
  });
});

describe('the prospector', () => {
  const HUT = { x: MID - 4, y: MID };
  const cost = Object.fromEntries(FRONTIER_PROSPECTOR.cost.map((c) => [c.item, c.count]));

  it('is a one-square building, for lumber, stone and copper ingots', () => {
    expect(FRONTIER_PROSPECTOR.cost).toEqual([
      { item: 'lumber', count: 20 },
      { item: 'stone', count: 30 },
      { item: 'copperIngot', count: 5 },
    ]);
    const built = act(world({ inventory: cost }), {
      kind: 'build',
      building: 'prospector',
      ...HUT,
    });
    expect(built.buildings).toEqual([{ kind: 'prospector', ...HUT, workers: 0, horses: 0 }]);
    for (const item of Object.keys(cost)) expect(built.inventory.get(item) ?? 0).toBe(0);
  });

  it('points at the nearest find out of sight, and says how far down it is', () => {
    // An heirloom 2 down, far off; a ruby 1 down, near the hut.
    const far = { x: MID + 6, y: MID + 6, z: 2, char: 'r' };
    const near = { x: HUT.x - 1, y: HUT.y, z: 1, char: 'y' };
    const w = world({ inventory: cost, special: [far, near] });
    expect(prospects(w)).toEqual([]); // no hut: nothing is said
    const built = act(w, { kind: 'build', building: 'prospector', ...HUT });
    expect(prospects(built)).toEqual([
      { hut: HUT, block: 'ruby', x: near.x, y: near.y, z: 1, under: 1 },
    ]);
    // With the ruby gone, it points at the heirloom.
    const blocks = built.cube.blocks.slice();
    blocks[near.x + SIDE * (near.y + SIDE * near.z)] = BLOCKS.stone.code;
    const dug = { ...built, cube: { ...built.cube, blocks } };
    expect(prospects(dug)).toEqual([
      { hut: HUT, block: 'relic', x: far.x, y: far.y, z: 2, under: 2 },
    ]);
  });

  it('says nothing of a find already in plain sight, nor of common ore', () => {
    // A ruby as the top block of a lit square; iron below ground.
    const w = world({
      inventory: cost,
      special: [
        { x: MID + 3, y: MID, z: 0, char: 'y' },
        { x: MID + 3, y: MID + 2, z: 1, char: 'i' },
      ],
    });
    const built = act(w, { kind: 'build', building: 'prospector', ...HUT });
    expect(prospects(built)).toEqual([]);
    expect(FRONTIER_PROSPECTOR.finds).not.toContain('ironOre');
  });
});

describe('stone by the thousand', () => {
  it('two late contracts take stone in bulk, and pay more than the market does', () => {
    const lot = FRONTIER_MARKET.sellPrices.find((l) => l.item === 'stone');
    const big = FRONTIER_CONTRACTS.filter(
      (c) => c.asks.length === 1 && c.asks[0]?.item === 'stone' && (c.asks[0]?.count ?? 0) >= 1000,
    );
    expect(big.map((c) => [c.stage, c.asks[0]?.count])).toEqual([
      [4, 1000],
      [5, 3000],
    ]);
    for (const c of big) {
      const fetch = ((c.asks[0]?.count ?? 0) / (lot?.count ?? 1)) * (lot?.coins ?? 0);
      expect(c.pays, c.id).toBeGreaterThan(fetch * 2);
    }
  });
});
