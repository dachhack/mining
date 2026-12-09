// The card after a battle (owner, on build 385: "We need a victory card
// after battle and you should earn loot for every battle won").
import { describe, expect, it } from 'vitest';
import { dragonCard, raidCard } from '../../src/app/lab/battleCard';
import type { DragonMorning } from '../../src/engine/frontier/dragons';
import type { Raid } from '../../src/engine/frontier/raids';

const raid: Raid = {
  campId: 1,
  strength: 3,
  defense: 0,
  turnedAway: true,
  stolen: [],
  upgradesLost: 0,
  animalsTaken: 0,
  beaten: 0,
  wonBack: [],
  wounded: 0,
  troll: false,
  loot: [],
  defenseLost: 0,
  won: true,
};

const morning: DragonMorning = {
  dragonId: 1,
  attacks: [],
  beaten: false,
  left: false,
  hitsLeft: 4,
  wounded: 0,
  loot: [],
};

describe('the card after a battle', () => {
  it('a raid won by the troops is a victory, with who was beaten and the loot', () => {
    const card = raidCard({ ...raid, beaten: 3, loot: [{ item: 'coin', count: 55 }], wounded: 1 });
    expect(card.won).toBe(true);
    expect(card.title).toBe('⚔️ Victory!');
    expect(card.lines).toContain('⚔️ Marauders beaten: 3 of 3');
    expect(card.lines).toContain('💰 Loot: 55 coins');
    expect(card.lines.join(' ')).toContain('1 troop wounded');
  });

  it('a raid the walls turned away is won, says what the walls lost, and how to earn loot', () => {
    const card = raidCard({ ...raid, strength: 2, defense: 3, defenseLost: 2 });
    expect(card.title).toBe('⚔️ Victory!');
    const text = card.lines.join(' ');
    expect(text).toContain('Turned away at the walls: 2');
    expect(text).toContain('now has level 1 (palisade)');
    expect(text).toContain('to earn loot');
    expect(text).not.toContain('💰');
  });

  it('walls worn to nothing say so', () => {
    const card = raidCard({ ...raid, strength: 1, defense: 1, defenseLost: 1 });
    expect(card.lines.join(' ')).toContain('now has none');
  });

  it('a raid that got in is not a victory, and lists what was lost', () => {
    const card = raidCard({
      ...raid,
      won: false,
      turnedAway: false,
      stolen: [{ item: 'wood', count: 4 }],
      upgradesLost: 2,
      beaten: 1,
      loot: [{ item: 'coin', count: 10 }],
    });
    expect(card.won).toBe(false);
    expect(card.title).toBe('🏴 Camp 1 was raided');
    expect(card.lines).toContain('🏴 Stolen: 4 wood');
    expect(card.lines).toContain('🏴 Torn down at camp 1: 2 upgrades');
    // What was beaten on the way still dropped its loot.
    expect(card.lines).toContain('💰 Loot: 10 coins');
  });

  it('a beaten troll is a victory with its loot; one that got away is not', () => {
    const won = raidCard({
      ...raid,
      troll: true,
      strength: 1,
      beaten: 1,
      loot: [
        { item: 'coin', count: 60 },
        { item: 'crystal', count: 2 },
      ],
    });
    expect(won.title).toBe('⚔️ Victory!');
    expect(won.lines).toContain('💰 Loot: 60 coins, 2 crystal');
    const lost = raidCard({ ...raid, troll: true, won: false, upgradesLost: 2 });
    expect(lost.title).toBe('🧌 The troll got away');
    expect(lost.lines[0]).toContain('tore down 2 upgrades');
  });

  it('a beaten dragon is a victory with its loot; one that flew off or rests is not', () => {
    const won = dragonCard(
      { ...morning, beaten: true, hitsLeft: 0, loot: [{ item: 'ruby', count: 1 }] },
      3,
    );
    expect(won.title).toBe('⚔️ Victory!');
    expect(won.lines).toContain('💰 Loot: 1 rubies');
    expect(dragonCard({ ...morning, left: true }, 3).title).toBe('🐉 The dragon flew off');
    const rests = dragonCard({ ...morning, wounded: 2 }, 3);
    expect(rests.won).toBe(false);
    expect(rests.lines[0]).toContain('4 more hits beat it');
    expect(rests.lines.join(' ')).toContain('2 troops wounded');
  });
});
