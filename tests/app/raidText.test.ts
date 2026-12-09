// The night's line about a raid (owner, after the 0.28.0 build: "Show
// strength vs defense in the night message").
import { describe, expect, it } from 'vitest';
import { raidText } from '../../src/app/lab/raidText';

const base = {
  campId: 2,
  stolen: [],
  upgradesLost: 0,
  animalsTaken: 0,
  beaten: 0,
  wonBack: [],
  wounded: 0,
  troll: false,
  loot: [],
  defenseLost: 0,
  won: false,
};

describe('the raid line of the night message', () => {
  it('gives the marauders’ strength and the camp’s defense when they are turned away', () => {
    const text = raidText({ ...base, strength: 2, defense: 3, turnedAway: true });
    expect(text).toContain('strength 2');
    expect(text).toContain('defense 3');
    expect(text).toContain('camp 2');
    expect(text).toContain('turned them away');
  });

  it('gives both, how far short the camp was, and what was taken, when they get in', () => {
    const text = raidText({
      ...base,
      strength: 4,
      defense: 1,
      turnedAway: false,
      stolen: [{ item: 'wood', count: 30 }],
      upgradesLost: 2,
    });
    expect(text).toContain('strength 4');
    expect(text).toContain('defense 1');
    expect(text).toContain('3 short');
    expect(text).toContain('30 wood');
    expect(text).toContain('2 upgrades');
    // What would have stopped them.
    expect(text).toContain('defense 4');
  });

  it('names the camp’s defenses and what would have stopped them', () => {
    // Owner, after the 0.31.0 build: "This camp was a fortress": the line
    // gave only numbers, so the level they stood for could not be checked.
    const text = raidText({ ...base, strength: 3, defense: 2, turnedAway: false });
    expect(text).toContain('defense 2 (stone wall)');
    expect(text).toContain('defense 3 (gatehouse)');
    const held = raidText({ ...base, strength: 4, defense: 4, turnedAway: true });
    expect(held).toContain('defense 4 (fortress)');
  });

  it('says so when a camp has no defenses, and when nothing was there to take', () => {
    const text = raidText({ ...base, strength: 1, defense: 0, turnedAway: false });
    expect(text).toContain('strength 1');
    expect(text).toContain('no defenses');
    expect(text).toContain('took nothing');
  });
});

describe('loot and worn walls in the raid line', () => {
  it('says what the beaten dropped', () => {
    const text = raidText({
      ...base,
      strength: 2,
      defense: 0,
      turnedAway: true,
      won: true,
      beaten: 2,
      loot: [{ item: 'coin', count: 25 }],
    });
    expect(text).toContain('Your troops ⚔️ beat 2.');
    expect(text).toContain('They dropped 25 coins 💰.');
  });

  it('says how many the walls turned away, and what they are now', () => {
    const text = raidText({
      ...base,
      strength: 2,
      defense: 3,
      defenseLost: 2,
      turnedAway: true,
      won: true,
    });
    expect(text).toContain(
      'The walls 🛡 turned 2 away and lost 2 levels: now defense 1 (palisade).',
    );
    const gone = raidText({ ...base, strength: 1, defense: 1, defenseLost: 1, turnedAway: true });
    expect(gone).toContain('lost a level: none left.');
  });
});
