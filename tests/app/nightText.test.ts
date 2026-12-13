// The night card's few short lines (owner, on the night of shift 41: "Too much text").
import { describe, expect, it } from 'vitest';
import { nightLines } from '../../src/app/lab/nightText';
import { firstTurn } from '../../src/app/lab/campWorld';
import type { ShiftReport } from '../../src/app/lab/campWorld';

/** The lines with their no-break spaces (which keep "+24 wood" whole) as plain ones. */
const plain = (lines: string[]): string[] => lines.map((l) => l.replace(/\u00a0/g, ' '));

const quiet: ShiftReport = {
  shift: 41,
  paid: [{ item: 'wood', count: 1 }],
  unpaid: [],
  tapsLost: 0,
  regrown: 0,
  treesRegrown: 0,
  grassRegrown: 0,
  born: 0,
  newAnimals: 0,
  marketOpens: false,
  rained: false,
  rainFilled: 0,
  mushroomsCame: 0,
  cropsRipened: 0,
  workerWood: 0,
  workerCrops: 0,
  workerGathered: 0,
  workCampsIdle: 0,
  workCampsUnfed: [],
  smelted: [],
  drained: 0,
  pumpsBack: 0,
  waterSpread: 0,
  burned: 0,
  fireSpread: 0,
  campUpgradesBurned: 0,
  dragonCame: false,
  trendsStarted: [],
  emergency: null,
  dragonAttacks: false,
  raidComing: null,
  trollCame: null,
};
const turn = firstTurn();

describe('the night card', () => {
  it('says the owner’s night 41 in two lines, not ten', () => {
    // Before: upkeep, a lamb, ripe crops, the smelters, the lumberjacks, two
    // price trends with their contracts, the market and two prospector finds,
    // a sentence each.
    const lines = plain(
      nightLines(
        {
          ...quiet,
          born: 1,
          cropsRipened: 5,
          smelted: [{ item: 'ironIngot', count: 20 }],
          workerWood: 24,
          marketOpens: true,
          trendsStarted: [
            { item: 'ironIngot', up: false, until: 41 },
            { item: 'rawIronOre', up: true, until: 41 },
          ],
        },
        turn,
        [],
        [],
      ),
    );
    expect(lines).toEqual([
      '🐑 +1 · 🌾 5 ripe · 🔥 +20 iron ingot · 🪓 +24 wood',
      '🏪 Market day · 📉 Iron ingot · 📈 Raw iron ore',
    ]);
  });

  it('puts what needs doing first, a short line each', () => {
    const lines = plain(
      nightLines(
        {
          ...quiet,
          unpaid: [{ item: 'wood', count: 2 }],
          tapsLost: 4,
          raidComing: { campId: 2, strength: 3 },
          workerWood: 6,
        },
        turn,
        [],
        [],
      ),
    );
    expect(lines).toEqual([
      '⚠️ No wood for upkeep: 4 fewer taps.',
      '🏴 3 marauders are coming for camp 2!',
      '🪓 +6 wood',
    ]);
  });

  it('a night with nothing to say says so; the upkeep paid is left to the morning', () => {
    expect(nightLines(quiet, turn, [], [])).toEqual(['A quiet night.']);
  });

  it('the last night says the run is over', () => {
    expect(nightLines(quiet, { ...turn, status: 'finished' }, [], [])).toEqual([
      'That was the last shift: the run is over.',
    ]);
  });

  it('names each unfed work camp, what ran short and what it needs (owner, night 48: "Still need more info on this")', () => {
    const lines = plain(
      nightLines(
        {
          ...quiet,
          workCampsUnfed: [
            { kind: 'lumberCamp', x: 3, y: 4, food: 2, syrup: 1, short: 'syrup' },
            { kind: 'farmCamp', x: 5, y: 6, food: 2, syrup: 0, short: 'food' },
          ],
        },
        turn,
        [],
        [],
      ),
    );
    expect(lines).toEqual([
      '🪓 Lumberjack camp did no work: out of syrup. It needs 2 food and 1 syrup each time the crew eats.',
      '🚜 Farm camp did no work: not enough food after the crew ate. It needs 2 food each time the crew eats.',
    ]);
  });

  it('says who urgently needs what after a fire', () => {
    const lines = plain(
      nightLines(
        {
          ...quiet,
          emergency: { contract: 't1-stone', buyer: 'builder', cause: 'fire', cameOn: 12, due: 15 },
        },
        turn,
        [],
        [],
      ),
    );
    expect(lines).toEqual(['🚨 The Builder urgently needs 100 stone by shift 15: double pay.']);
  });
});
