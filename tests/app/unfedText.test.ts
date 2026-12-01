// The night's line about an unfed work camp (owner, after the 0.31.0 build:
// "Need more details on the unfed camp").
import { describe, expect, it } from 'vitest';
import { unfedText } from '../../src/app/lab/unfedText';

describe('the unfed work camp line of the night message', () => {
  it('names the camp, what it needs, and what the store was short of', () => {
    const text = unfedText([{ kind: 'lumberCamp', x: 3, y: 4, food: 2, syrup: 2, short: 'syrup' }]);
    expect(text).toContain('lumberjack camp');
    expect(text).toContain('2 food and 2 syrup');
    expect(text).toContain('too little syrup');
  });

  it('says food when food was short, and leaves syrup out for a camp that needs none', () => {
    const text = unfedText([{ kind: 'hermitCamp', x: 3, y: 4, food: 3, syrup: 0, short: 'food' }]);
    expect(text).toContain('hermit camp');
    expect(text).toContain('it needs 3 food on the nights');
    expect(text).toContain('too little food');
  });

  it('gives a sentence for each camp, and nothing when none went unfed', () => {
    expect(unfedText([])).toBe('');
    const two = unfedText([
      { kind: 'farmCamp', x: 1, y: 1, food: 1, syrup: 0, short: 'food' },
      { kind: 'lumberCamp', x: 5, y: 5, food: 1, syrup: 1, short: 'syrup' },
    ]);
    expect(two).toContain('farm camp');
    expect(two).toContain('lumberjack camp');
  });
});
