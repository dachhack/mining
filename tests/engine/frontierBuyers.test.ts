// The buyers' data (src/data/buyers.ts), step 1 of
// docs/plans/contracts-and-rapport.md: the tables hang together. Nothing in
// the engine reads them yet.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FRONTIER_BUYERS, FRONTIER_RAPPORT } from '../../src/data/buyers';
import { FRONTIER_CONTRACTS } from '../../src/data/frontier';
import { ITEMS } from '../../src/data/items';

const ids = FRONTIER_BUYERS.map((b) => b.id);

describe('the buyers', () => {
  it('are eight, each named once', () => {
    expect(ids).toEqual([
      'builder',
      'smith',
      'jeweler',
      'cook',
      'potter',
      'brewer',
      'mint',
      'quartermaster',
    ]);
    expect(new Set(FRONTIER_BUYERS.map((b) => b.name)).size).toBe(8);
  });

  it('every contract has one of them as its buyer, and each buyer offers some', () => {
    for (const c of FRONTIER_CONTRACTS) expect(ids, c.id).toContain(c.buyer);
    for (const id of ids) {
      expect(
        FRONTIER_CONTRACTS.some((c) => c.buyer === id),
        id,
      ).toBe(true);
    }
  });

  it('every stage-1 contract comes from the Builder, the Cook or the Potter, so a run meets them first', () => {
    for (const c of FRONTIER_CONTRACTS.filter((c) => c.stage === 1)) {
      expect(['builder', 'cook', 'potter'], c.id).toContain(c.buyer);
    }
  });

  it("each buyer's favourite is an item one of their own contracts asks for", () => {
    for (const b of FRONTIER_BUYERS) {
      expect(Object.hasOwn(ITEMS, b.favourite), b.favourite).toBe(true);
      const asked = FRONTIER_CONTRACTS.filter((c) => c.buyer === b.id).flatMap((c) =>
        c.asks.map((a) => a.item),
      );
      expect(asked, b.id).toContain(b.favourite);
    }
  });

  it('each dislike is an item that buyer never asks for', () => {
    for (const b of FRONTIER_BUYERS) {
      expect(Object.hasOwn(ITEMS, b.dislike), b.dislike).toBe(true);
      const asked = FRONTIER_CONTRACTS.filter((c) => c.buyer === b.id).flatMap((c) =>
        c.asks.map((a) => a.item),
      );
      expect(asked, b.id).not.toContain(b.dislike);
    }
  });

  it("no buyer wants the family's heirlooms or keystones", () => {
    for (const b of FRONTIER_BUYERS) {
      expect(['relic', 'keystone']).not.toContain(b.favourite);
    }
  });

  it('each has a line for every rapport tier, and a headshot in public/art', () => {
    for (const b of FRONTIER_BUYERS) {
      expect(b.lines.length, b.id).toBe(FRONTIER_RAPPORT.tiers.length);
      expect(existsSync(`public/art/${b.portrait}`), b.portrait).toBe(true);
    }
  });
});

describe('the rapport numbers', () => {
  it('tiers start at 0 and each needs more than the one before', () => {
    const needs = FRONTIER_RAPPORT.tiers.map((t) => t.needs);
    expect(needs[0]).toBe(0);
    for (let i = 1; i < needs.length; i++) expect(needs[i]).toBeGreaterThan(needs[i - 1] ?? 0);
  });

  it('a contract earns rapport for each of the three contract tiers, more for bigger ones', () => {
    const per = FRONTIER_RAPPORT.perContract;
    expect(per.length).toBe(3);
    expect(per[0]).toBeGreaterThan(0);
    expect(per[1]).toBeGreaterThan(per[0] ?? 0);
    expect(per[2]).toBeGreaterThan(per[1] ?? 0);
  });

  it('saturation never takes pay below its floor, and the floor is above nothing', () => {
    const s = FRONTIER_RAPPORT.saturation;
    expect(s.floor).toBeGreaterThan(0);
    expect(s.floor).toBeLessThan(1);
    expect(s.fadePerMarketDay).toBeGreaterThan(0);
  });
});
