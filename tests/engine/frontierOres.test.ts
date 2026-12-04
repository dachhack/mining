// More ores, their bars and three gems; the family's heirlooms (owner, after
// the 0.28.0 build: "Let's do the ores and three gems. Don't change the tool
// ladder, just fit the new ores and gems into the existing. They should sell
// for contracts. Family heirlooms are good with the key stones and no
// contracts for those, they are just game goals.").
import { describe, expect, it } from 'vitest';
import { BLOCKS, ITEMS } from '../../src/data';
import type { BlockId } from '../../src/data';
import {
  FRONTIER_CONTRACTS,
  FRONTIER_DRILL,
  FRONTIER_FEATS,
  FRONTIER_GAS,
  FRONTIER_HEIRLOOMS,
  FRONTIER_MARKET,
  FRONTIER_ORES,
  FRONTIER_RAID,
  FRONTIER_SMELTER,
  FRONTIER_STEEL_DRILL,
  FRONTIER_TREASURE,
} from '../../src/data/frontier';
import {
  createFrontier,
  holdBox,
  earnFeats,
  frontierAct,
  miningGain,
  previewTap,
  raidCamp,
  worldStock,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';
import { MID, rich, world } from './frontierHelpers';

const NEW_BLOCKS: BlockId[] = ['tinOre', 'silverOre', 'goldOre', 'ruby', 'sapphire', 'emerald'];

/** A square inside the first camp's ring, beside its 3 x 3. */
const AT = { x: MID + 3, y: MID };

/** A world whose first camp is level 2 with a smelter, holding `inventory`. */
function withSmelter(inventory: Record<string, number>): FrontierState {
  const upgraded = frontierAct(world({ inventory: rich() }), { kind: 'upgrade', id: 1 }).state;
  const built = frontierAct(upgraded, { kind: 'buildSmelter', id: 1 }).state;
  return { ...built, inventory: new Map(Object.entries(inventory)) };
}

describe('where the new ores and gems lie', () => {
  it('every world has each of them, between its depths, and nowhere else', () => {
    expect(FRONTIER_ORES.map((o) => o.block)).toEqual(NEW_BLOCKS);
    for (let seed = 1; seed <= 12; seed += 1) {
      const cube = createFrontier(seed).cube;
      const layer = cube.size.x * cube.size.y;
      const hold = holdBox(seed, cube.size);
      for (const ore of FRONTIER_ORES) {
        const code = BLOCKS[ore.block].code;
        let count = 0;
        for (let i = 0; i < cube.blocks.length; i += 1) {
          if (cube.blocks[i] !== code) continue;
          const z = Math.floor(i / layer);
          // The buried old hold has a gem of each kind of its own (hold.ts): not a vein.
          const x = i % cube.size.x;
          const y = Math.floor((i % layer) / cube.size.x);
          if (
            x >= hold.x0 &&
            x <= hold.x1 &&
            y >= hold.y0 &&
            y <= hold.y1 &&
            z >= hold.z0 &&
            z <= hold.z1
          )
            continue;
          count += 1;
          expect(z, `${ore.block}, seed ${seed}`).toBeGreaterThanOrEqual(ore.fromDepth);
          expect(z, `${ore.block}, seed ${seed}`).toBeLessThanOrEqual(ore.toDepth);
        }
        // At least half the veins found room, and no vein is over its size.
        expect(count, `${ore.block}, seed ${seed}`).toBeGreaterThanOrEqual(ore.veins / 2);
        expect(count, `${ore.block}, seed ${seed}`).toBeLessThanOrEqual(ore.veins * ore.maxSize);
      }
    }
  });

  it('tin lies with iron and copper; silver, gold and the gems below them; gems are single cells', () => {
    const of = (block: BlockId) => FRONTIER_ORES.find((o) => o.block === block);
    expect(of('tinOre')?.toDepth).toBeLessThan(12);
    for (const deep of ['silverOre', 'goldOre', 'ruby', 'sapphire', 'emerald'] as BlockId[]) {
      expect(of(deep)?.fromDepth, deep).toBeGreaterThanOrEqual(12);
    }
    for (const gem of ['ruby', 'sapphire', 'emerald'] as BlockId[]) {
      expect(of(gem)?.maxSize, gem).toBe(1);
    }
  });

  it('the same seed gives the same world', () => {
    expect(createFrontier(7).cube.blocks).toEqual(createFrontier(7).cube.blocks);
  });
});

describe('the tools that mine them: the ladder is as it was', () => {
  it('the iron drill mines tin; the steel drill mines them all', () => {
    expect(FRONTIER_DRILL.mines).toContain('tinOre');
    for (const deep of ['silverOre', 'goldOre', 'ruby', 'sapphire', 'emerald'] as BlockId[]) {
      expect(FRONTIER_DRILL.mines, deep).not.toContain(deep);
    }
    for (const block of NEW_BLOCKS) expect(FRONTIER_STEEL_DRILL.mines, block).toContain(block);
  });

  it('a square of each is mined with its tool, and not without', () => {
    const cases: [string, BlockId, string, string][] = [
      ['n', 'tinOre', 'drill', 'rawTinOre'],
      ['s', 'silverOre', 'steelDrill', 'rawSilverOre'],
      ['g', 'goldOre', 'steelDrill', 'rawGoldOre'],
      ['y', 'ruby', 'steelDrill', 'ruby'],
      ['p', 'sapphire', 'steelDrill', 'sapphire'],
      ['e', 'emerald', 'steelDrill', 'emerald'],
    ];
    for (const [char, block, tool, item] of cases) {
      const special = [{ ...AT, char }];
      const bare = world({ special });
      expect(previewTap(bare, AT.x, AT.y).kind, block).toBe('tooHard');
      const refused = frontierAct(bare, { kind: 'tap', x: AT.x, y: AT.y });
      expect(refused.done, block).toBe(false);
      expect(refused.tap?.needsTool, block).toBe(tool);
      const armed = world({ special, inventory: { [tool]: 1 } });
      const out = frontierAct(armed, { kind: 'tap', x: AT.x, y: AT.y });
      expect(out.done, block).toBe(true);
      expect(out.state.inventory.get(item), block).toBe(1);
    }
    // Silver with only the iron drill: it asks for the steel drill.
    const iron = world({ special: [{ ...AT, char: 's' }], inventory: { drill: 1 } });
    expect(previewTap(iron, AT.x, AT.y).kind).toBe('tooHard');
  });
});

describe('bars and bronze at the smelter', () => {
  it('a smelter is loaded with tin, silver and gold ore; every ore shares its room', () => {
    expect(FRONTIER_SMELTER.ores).toEqual([
      'rawIronOre',
      'rawCopperOre',
      'rawTinOre',
      'rawSilverOre',
      'rawGoldOre',
    ]);
    const w = withSmelter({ rawTinOre: 8, rawSilverOre: 8, rawGoldOre: 8, coal: 10 });
    let s = frontierAct(w, { kind: 'loadSmelter', id: 1, ore: 'rawTinOre' }).state;
    s = frontierAct(s, { kind: 'loadSmelter', id: 1, ore: 'rawSilverOre' }).state;
    s = frontierAct(s, { kind: 'loadSmelter', id: 1, ore: 'rawGoldOre' }).state;
    // Room for 20 ore: 8 tin, 8 silver, and only 4 of the gold.
    expect(s.camps[0]).toMatchObject({ smeltTin: 8, smeltSilver: 8, smeltGold: 4, smeltCoal: 10 });
    expect(s.inventory.get('rawGoldOre')).toBe(4);
    expect(frontierAct(s, { kind: 'loadSmelter', id: 1, ore: 'rawGoldOre' }).refusal).toBe('full');
    expect(frontierAct(w, { kind: 'loadSmelter', id: 1, ore: 'ruby' }).refusal).toBe('unknown');
  });

  it('silver and gold smelt as iron does: 2 ore and 1 coal for 2 ingots', () => {
    const w = withSmelter({ rawSilverOre: 4, rawGoldOre: 2, coal: 5, wood: 9, apple: 9 });
    let s = frontierAct(w, { kind: 'loadSmelter', id: 1, ore: 'rawSilverOre' }).state;
    s = frontierAct(s, { kind: 'loadSmelter', id: 1, ore: 'rawGoldOre' }).state;
    const night = frontierAct(s, { kind: 'endShift' });
    expect(night.report?.smelted).toEqual([
      { item: 'silverIngot', count: 4 },
      { item: 'goldIngot', count: 2 },
    ]);
    expect(night.state.camps[0]).toMatchObject({ smeltSilver: 0, smeltGold: 0, smeltCoal: 2 });
  });

  it('tin and copper together smelt into bronze, half of each; bronze comes before copper', () => {
    const w = withSmelter({ rawTinOre: 3, rawCopperOre: 7, coal: 10, wood: 9, apple: 9 });
    let s = frontierAct(w, { kind: 'loadSmelter', id: 1, ore: 'rawTinOre' }).state;
    s = frontierAct(s, { kind: 'loadSmelter', id: 1, ore: 'rawCopperOre' }).state;
    const night = frontierAct(s, { kind: 'endShift' });
    // 3 tin + 3 copper -> 6 bronze (3 coal); the 4 copper left -> 4 copper ingots (2 coal).
    expect(night.report?.smelted).toEqual([
      { item: 'bronzeIngot', count: 6 },
      { item: 'copperIngot', count: 4 },
    ]);
    expect(night.state.camps[0]).toMatchObject({ smeltTin: 0, smeltCopper: 0, smeltCoal: 5 });
    expect(night.state.inventory.get('bronzeIngot')).toBe(6);
  });

  it('tin alone smelts into nothing, and stays loaded', () => {
    const w = withSmelter({ rawTinOre: 6, coal: 5, wood: 9, apple: 9 });
    const s = frontierAct(w, { kind: 'loadSmelter', id: 1, ore: 'rawTinOre' }).state;
    const night = frontierAct(s, { kind: 'endShift' });
    expect(night.report?.smelted).toEqual([]);
    expect(night.state.camps[0]).toMatchObject({ smeltTin: 6, smeltCoal: 5 });
  });

  it('the world’s stock counts the bronze its tin and copper could make', () => {
    const none = withSmelter({ rawTinOre: 10, coal: 50 });
    const some = withSmelter({ rawTinOre: 10, rawCopperOre: 4, coal: 50 });
    const base = worldStock(none).get('bronzeIngot') ?? 0;
    // 4 copper more: 4 tin + 4 copper -> 8 bronze more.
    expect((worldStock(some).get('bronzeIngot') ?? 0) - base).toBe(8);
  });
});

describe('they sell, and contracts ask for them', () => {
  const NEW_ITEMS = [
    'rawTinOre',
    'rawSilverOre',
    'rawGoldOre',
    'bronzeIngot',
    'silverIngot',
    'goldIngot',
    'ruby',
    'sapphire',
    'emerald',
  ];
  it('each has a name, a sell price, and a contract that asks for it', () => {
    for (const item of NEW_ITEMS) {
      expect(item in ITEMS, item).toBe(true);
      expect(
        FRONTIER_MARKET.sellPrices.some((l) => l.item === item),
        `${item} sells`,
      ).toBe(true);
      expect(
        FRONTIER_CONTRACTS.some((c) => c.asks.some((a) => a.item === item)),
        `${item} in a contract`,
      ).toBe(true);
    }
  });

  it('a bar sells for more than the ore in it; gold over silver over bronze', () => {
    const price = (item: string): number => {
      const lot = FRONTIER_MARKET.sellPrices.find((l) => l.item === item);
      return lot === undefined ? 0 : lot.coins / lot.count;
    };
    expect(price('silverIngot')).toBeGreaterThan(price('rawSilverOre'));
    expect(price('goldIngot')).toBeGreaterThan(price('rawGoldOre'));
    expect(price('bronzeIngot')).toBeGreaterThan(price('rawTinOre') + price('rawCopperOre'));
    expect(price('goldIngot')).toBeGreaterThan(price('silverIngot'));
    expect(price('silverIngot')).toBeGreaterThan(price('bronzeIngot'));
  });

  it('tin is asked for from stage 2, bronze from stage 4, the deep ores and gems at stage 5', () => {
    const stages = (item: string): number[] =>
      FRONTIER_CONTRACTS.filter((c) => c.asks.some((a) => a.item === item)).map((c) => c.stage);
    expect(Math.min(...stages('rawTinOre'))).toBe(2);
    expect(Math.min(...stages('bronzeIngot'))).toBe(4);
    for (const item of ['rawSilverOre', 'silverIngot', 'rawGoldOre', 'goldIngot', 'ruby']) {
      expect(Math.min(...stages(item)), item).toBe(5);
    }
  });
});

describe('heirlooms and keystones are the family’s: goals, not goods', () => {
  it('there is a name for every heirloom', () => {
    expect(FRONTIER_HEIRLOOMS).toHaveLength(FRONTIER_TREASURE.relics);
    expect(new Set(FRONTIER_HEIRLOOMS).size).toBe(FRONTIER_TREASURE.relics);
    expect(ITEMS.relic.name).toBe('Heirlooms');
  });

  it('no contract asks for one, and the market does not buy one', () => {
    for (const item of ['relic', 'keystone']) {
      expect(
        FRONTIER_CONTRACTS.some((c) => c.asks.some((a) => a.item === item)),
        item,
      ).toBe(false);
      expect(
        FRONTIER_MARKET.sellPrices.some((l) => l.item === item),
        item,
      ).toBe(false);
    }
  });

  it('a pickaxe never doubles one: there is one of each', () => {
    const pick = new Map([['ironPickaxe', 1]]);
    expect(miningGain(pick, [{ item: 'relic', count: 1 }])).toEqual([{ item: 'relic', count: 1 }]);
    expect(miningGain(pick, [{ item: 'keystone', count: 1 }])).toEqual([
      { item: 'keystone', count: 1 },
    ]);
    // Everything else is doubled as before, the new ores and gems too.
    expect(miningGain(pick, [{ item: 'ruby', count: 1 }])).toEqual([{ item: 'ruby', count: 2 }]);
  });

  it('marauders never take one', () => {
    expect(FRONTIER_RAID.neverStolen).toContain('relic');
    expect(FRONTIER_RAID.neverStolen).toContain('keystone');
    const w = { ...world({ inventory: { relic: 30, keystone: 20, wood: 50 } }), shift: 30 };
    const out = raidCamp(w, 1, 4);
    expect(out.state.inventory.get('relic')).toBe(30);
    expect(out.state.inventory.get('keystone')).toBe(20);
    expect(out.state.inventory.get('wood')).toBeLessThan(50);
  });

  it('a blast spares them', () => {
    expect(FRONTIER_GAS.spares).toEqual(['relic', 'keystone']);
  });

  it('bringing up both keystones is an accomplishment of its own', () => {
    expect(FRONTIER_FEATS.some((f) => f.id === 'both-keystones')).toBe(true);
    const news = { dragonDriven: false, raidTurnedAway: false, dug: [], hoardOpened: false };
    const one = earnFeats(world({ inventory: { keystone: 1 } }), news);
    expect(one.earned).toContain('keystone');
    expect(one.earned).not.toContain('both-keystones');
    const both = earnFeats(world({ inventory: { keystone: FRONTIER_TREASURE.keystones } }), news);
    expect(both.earned).toContain('both-keystones');
  });
});
