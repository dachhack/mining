// The game's pictures (src/app/lab/art.ts, public/art): each picture the
// code names is a file that is there, and the story has one slot a page.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOMENTS, STORY_ART, STORY_PAGES } from '../../src/app/lab/story';

describe('the pictures', () => {
  it('the story has a slot for a picture on each page, and each picture named is in public/art', () => {
    expect(STORY_ART.length).toBe(STORY_PAGES.length);
    expect(STORY_ART[0]).not.toBeNull();
    for (const path of STORY_ART) {
      if (path !== null) expect(existsSync(`public/art/${path}`), path).toBe(true);
    }
  });

  it('the night, the dragon night, the market and the two ends have their pictures', () => {
    for (const path of [
      'scenes/night.webp',
      'scenes/dragon.webp',
      'scenes/market.webp',
      'scenes/end-hold.webp',
      'scenes/end-winter.webp',
      'scenes/raid.webp',
      'scenes/rain.webp',
    ]) {
      expect(existsSync(`public/art/${path}`), path).toBe(true);
    }
  });

  it('each icon the map names is in public/art/icons', () => {
    // The names are read from art.ts as text: importing it would start
    // loading images, which the test's Node has none of.
    const source = readFileSync('src/app/lab/art.ts', 'utf8');
    const block = /const ICONS = \{([^}]*)\}/.exec(source)?.[1] ?? '';
    const files = [...block.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1] ?? '');
    expect(files.length).toBeGreaterThanOrEqual(19);
    for (const file of files) {
      expect(existsSync(`public/art/icons/${file}.webp`), file).toBe(true);
    }
  });

  it('each moment (the hold found, the first keystone) has its picture', () => {
    for (const moment of Object.values(MOMENTS)) {
      expect(existsSync(`public/art/${moment.picture}`), moment.picture).toBe(true);
    }
  });
});
