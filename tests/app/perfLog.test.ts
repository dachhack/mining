// The performance log (owner, on build 377: "Would it help to put additional
// logging in the APK?"): what it counts and what its report says.
import { describe, expect, it } from 'vitest';
import { createPerfLog, summary } from '../../src/app/lab/perfLog';

describe('the performance log', () => {
  it('sums a list of times as count, median, 95th and worst', () => {
    expect(summary([])).toBe('none');
    const times = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(summary(times)).toBe('100 · median 51 ms · 95% 96 ms · worst 100 ms');
    expect(summary([1.26])).toBe('1 · median 1.3 ms · 95% 1.3 ms · worst 1.3 ms');
  });

  it('reports frames by kind, the ground they drew, gaps and taps', () => {
    let clock = 0;
    const log = createPerfLog(() => clock);
    log.frame('copy', 2, '', 'day');
    log.frame('full', 30, 'strip', 'fight');
    log.gap(16, true, 'day');
    log.gap(120, true, 'fight');
    log.gap(17, false, 'day');
    log.tap(12, 140, 'day');
    log.timed('end of shift', 80);
    clock = 12_000;
    const text = log.report(['Build v1 · 1']);
    expect(text).toContain('Build v1 · 1');
    expect(text).toContain('Logged for 12 s');
    expect(text).toContain('copy: 1 · median 2.0 ms');
    expect(text).toContain('full: 1 · median 30 ms');
    expect(text).toContain('strip: 1 · median 30 ms');
    expect(text).toContain('all: none');
    expect(text).toContain('while the map was being drawn: 2 ·');
    expect(text).toContain('over 25 ms: 50.0% · over 50 ms: 50.0%');
    expect(text).toContain('tap to screen: 1 · median 140 ms');
    expect(text).toContain('end of shift: 1 · median 80 ms');
    // The slowest things, longest first, each with what was going on.
    const slowest = text.slice(text.indexOf('slowest things'));
    expect(slowest.indexOf('140 ms')).toBeLessThan(slowest.indexOf('120 ms'));
    expect(slowest).toContain('gap between refreshes (map drawn; fight)');
    expect(slowest).toContain('drawing a frame (full, ground strip; fight)');
  });

  it('gives refreshes a second and the worst gap for the readout, and clears', () => {
    const log = createPerfLog(() => 0);
    expect(log.recent()).toEqual({ fps: 0, worst: 0 });
    for (let i = 0; i < 9; i += 1) log.gap(20, false, 'day');
    log.gap(70, true, 'day');
    expect(log.recent()).toEqual({ fps: 40, worst: 70 });
    log.clear();
    expect(log.recent()).toEqual({ fps: 0, worst: 0 });
    expect(log.report([])).toContain('The 15 slowest things:\n  none');
  });
});
