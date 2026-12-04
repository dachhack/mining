// What a prospector's hut says (owner, at shift 79 of a run; asked, a prospector).
import { describe, expect, it } from 'vitest';
import { prospectText, prospectsText } from '../../src/app/lab/prospectText';

const hut = { x: 10, y: 10 };

describe('the prospector’s line', () => {
  it('names the find, where it lies from the hut, and how deep', () => {
    const text = prospectText({ hut, block: 'goldOre', x: 16, y: 7, z: 14, under: 9 });
    expect(text).toContain('a gold ore');
    expect(text).toContain('6 east and 3 north of the hut');
    expect(text).toContain('at depth 14');
    expect(text).toContain('9 blocks to dig');
  });

  it('says west and south, one direction alone, and "an" before a vowel', () => {
    const text = prospectText({ hut, block: 'emerald', x: 8, y: 10, z: 22, under: 1 });
    expect(text).toContain('an emerald');
    expect(text).toContain('2 west of the hut');
    expect(text).toContain('1 block to dig');
    expect(prospectText({ hut, block: 'relic', x: 10, y: 13, z: 12, under: 0 })).toContain(
      '3 south of the hut',
    );
    expect(prospectText({ hut, block: 'ruby', x: 10, y: 10, z: 15, under: 15 })).toContain(
      'right under the hut',
    );
  });

  it('says the old hold by name when it points at its masonry (owner, on build 297)', () => {
    expect(prospectText({ hut, block: 'holdStone', x: 14, y: 12, z: 22, under: 22 })).toBe(
      'The prospector 🧭 senses old masonry, the old hold: 4 east and 2 south of the hut, at depth 22 (22 blocks to dig).',
    );
  });

  it('is a line a hut, and nothing with no hut', () => {
    expect(prospectsText([])).toBe('');
    expect(
      prospectsText([{ hut, block: 'crystal', x: 11, y: 10, z: 13, under: 2 }]).startsWith(' The'),
    ).toBe(true);
  });
});
