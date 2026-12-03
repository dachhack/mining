import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from '../../src/engine';
import { GAME_TITLE, versionText } from '../../src/app/version';

describe('the game title and version', () => {
  it('is Cosy Miner', () => {
    expect(GAME_TITLE).toBe('Cosy Miner');
  });
  it('shows the engine version, then the build number when there is one', () => {
    expect(versionText(undefined)).toBe(`v${ENGINE_VERSION}`);
    expect(versionText('')).toBe(`v${ENGINE_VERSION}`);
    expect(versionText('412')).toBe(`v${ENGINE_VERSION} · 412`);
  });
});
