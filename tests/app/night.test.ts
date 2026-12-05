// Night between shifts (owner, after the playtest of PR #146): the moon's
// phase comes from the shift number only, one step a shift.
import { describe, expect, it } from 'vitest';
import {
  MOON_PHASES,
  moonPhase,
  nightParts,
  nightScene,
  sentencesOf,
} from '../../src/app/lab/night';

describe('the moon between shifts', () => {
  it('has 8 phases, from new to full and back', () => {
    expect(MOON_PHASES).toHaveLength(8);
    expect(MOON_PHASES[0]).toBe('New moon');
    expect(MOON_PHASES[4]).toBe('Full moon');
  });

  it('steps one phase a shift and comes round every 8 shifts', () => {
    for (let shift = 1; shift <= 40; shift += 1) {
      expect(moonPhase(shift)).toBe((shift - 1) % 8);
      expect(moonPhase(shift + 8)).toBe(moonPhase(shift));
    }
  });
});

describe('what the night brought, one sentence a line', () => {
  it('cuts the summary after each full stop, keeping numbers and emoji whole', () => {
    expect(
      sentencesOf(
        'Shift 3 of 100 over: paid 1 wood. Rain 🌧 washed soil into 4 low squares. Market day: the market 🏪 is open.',
      ),
    ).toEqual([
      'Shift 3 of 100 over: paid 1 wood.',
      'Rain 🌧 washed soil into 4 low squares.',
      'Market day: the market 🏪 is open.',
    ]);
    expect(sentencesOf('')).toEqual([]);
  });
});

// Owner's art review, on build 299: the phone's emoji differ from phone to
// phone; where the game has its own picture, the night's news shows that.
describe("the night's news shows the game's own pictures", () => {
  it('cuts a line into words and the emoji that have a picture', () => {
    expect(nightParts('The prospector 🧭 points at a silver ore.')).toEqual([
      { words: 'The prospector ' },
      { emoji: '🧭', file: 'prospector' },
      { words: ' points at a silver ore.' },
    ]);
    expect(nightParts('🐉 A dragon ate an animal at 3, 4.')[0]).toEqual({
      emoji: '🐉',
      file: 'dragon',
    });
  });

  it('leaves an emoji without a picture, and plain words, as they are', () => {
    expect(nightParts('It rained 🌧.')).toEqual([{ words: 'It rained 🌧.' }]);
    expect(nightParts('Paid 1 wood.')).toEqual([{ words: 'Paid 1 wood.' }]);
  });
});

// Owner, on build 299: nights with marauders and rainy nights have their own pictures.
describe("the night's picture", () => {
  it("is the dragon's first, then the raid's, then the rain's, else the plain night's", () => {
    expect(nightScene({ dragon: true, raid: true, rain: true })).toBe('dragon');
    expect(nightScene({ raid: true, rain: true })).toBe('raid');
    expect(nightScene({ rain: true })).toBe('rain');
    expect(nightScene({ rain: false })).toBe('night');
  });
});
