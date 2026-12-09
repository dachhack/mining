// The performance log (owner, on build 377: "Would it help to put additional
// logging in the APK? Seems like the display is laggy").
//
// Off unless turned on in Options. While on, the screen tells it about every
// frame the map draws, every gap between two screen refreshes, and every tap;
// `report()` turns that into text the owner can copy and send. It only
// counts: it draws nothing and knows nothing of the game.

/** How a frame of the map was made: the kept picture copied, the kept picture made, or everything drawn. */
export type FrameKind = 'copy' | 'keep' | 'full';
/** How much of the ground a frame drew: none, round a tap, a pan's strips, or all of it. */
export type GroundKind = '' | 'part' | 'strip' | 'all';

/** One thing that took long, kept for the report's list of the slowest. */
interface SlowEntry {
  /** Seconds since the log was started. */
  at: number;
  what: string;
  ms: number;
}

/** A list of times in ms, summed up as text: how many, the middle one, the 95th in 100, the longest. */
export function summary(times: readonly number[]): string {
  if (times.length === 0) return 'none';
  const sorted = [...times].sort((a, b) => a - b);
  const at = (share: number): number =>
    sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0;
  const ms = (value: number): string => value.toFixed(value < 10 ? 1 : 0);
  return `${sorted.length} · median ${ms(at(0.5))} ms · 95% ${ms(at(0.95))} ms · worst ${ms(at(1))} ms`;
}

export interface PerfLog {
  /** A frame of the map was drawn: how, how long the drawing code ran, how much ground it drew, and what was going on. */
  frame(kind: FrameKind, ms: number, ground: GroundKind, context: string): void;
  /** The time between two screen refreshes, and whether the map was drawn in it. */
  gap(ms: number, drew: boolean, context: string): void;
  /** A tap: how long its own code ran, and how long until the screen had shown it. */
  tap(handlerMs: number, toPaintMs: number, context: string): void;
  /** Anything else timed: a name and how long it ran. */
  timed(what: string, ms: number): void;
  /** Refreshes a second over the last second or so of gaps, and the longest gap in it: for the readout. */
  recent(): { fps: number; worst: number };
  /** Everything so far, as text. `about` lines (the phone, the build) go first. */
  report(about: readonly string[]): string;
  clear(): void;
}

/** A gap longer than this many ms is a missed refresh on a 60 Hz screen; longer than `STALL_MS`, a visible stall. */
const MISSED_MS = 25;
const STALL_MS = 50;
/** The log keeps this many of each kind of time, the newest; and this many of the slowest things. */
const KEEP = 4000;
const SLOWEST = 15;

export function createPerfLog(now: () => number): PerfLog {
  let started = now();
  let frames = new Map<string, number[]>();
  let grounds = new Map<string, number[]>();
  let gapsDrawing: number[] = [];
  let gapsIdle: number[] = [];
  let handlers: number[] = [];
  let paints: number[] = [];
  let timedThings = new Map<string, number[]>();
  let slow: SlowEntry[] = [];
  let lastGaps: number[] = [];

  const push = (list: number[], value: number): void => {
    list.push(value);
    if (list.length > KEEP) list.shift();
  };
  const pushTo = (map: Map<string, number[]>, key: string, value: number): void => {
    const list = map.get(key) ?? [];
    push(list, value);
    map.set(key, list);
  };
  const noteSlow = (what: string, ms: number): void => {
    slow.push({ at: (now() - started) / 1000, what, ms });
    slow.sort((a, b) => b.ms - a.ms);
    slow = slow.slice(0, SLOWEST);
  };

  return {
    frame(kind, ms, ground, context) {
      pushTo(frames, kind, ms);
      if (ground !== '') pushTo(grounds, ground, ms);
      if (ms > MISSED_MS) {
        noteSlow(
          `drawing a frame (${kind}${ground === '' ? '' : `, ground ${ground}`}; ${context})`,
          ms,
        );
      }
    },
    gap(ms, drew, context) {
      push(drew ? gapsDrawing : gapsIdle, ms);
      lastGaps.push(ms);
      if (lastGaps.length > 60) lastGaps.shift();
      if (ms > STALL_MS) {
        noteSlow(`gap between refreshes (${drew ? 'map drawn' : 'map not drawn'}; ${context})`, ms);
      }
    },
    tap(handlerMs, toPaintMs, context) {
      push(handlers, handlerMs);
      push(paints, toPaintMs);
      if (toPaintMs > 100) noteSlow(`tap to screen (${context})`, toPaintMs);
    },
    timed(what, ms) {
      pushTo(timedThings, what, ms);
      if (ms > STALL_MS) noteSlow(what, ms);
    },
    recent() {
      if (lastGaps.length === 0) return { fps: 0, worst: 0 };
      const total = lastGaps.reduce((sum, ms) => sum + ms, 0);
      return {
        fps: total > 0 ? Math.round((1000 * lastGaps.length) / total) : 0,
        worst: Math.round(Math.max(...lastGaps)),
      };
    },
    report(about) {
      const share = (list: readonly number[], over: number): string => {
        if (list.length === 0) return '0%';
        const count = list.filter((ms) => ms > over).length;
        return `${((100 * count) / list.length).toFixed(1)}%`;
      };
      const lines: string[] = [
        'Cosy Miner performance log',
        ...about,
        `Logged for ${((now() - started) / 1000).toFixed(0)} s`,
        '',
        'Time between screen refreshes (16.7 ms is smooth at 60 a second):',
        `  while the map was being drawn: ${summary(gapsDrawing)}`,
        `    over ${MISSED_MS} ms: ${share(gapsDrawing, MISSED_MS)} · over ${STALL_MS} ms: ${share(gapsDrawing, STALL_MS)}`,
        `  while it was not: ${summary(gapsIdle)}`,
        `    over ${MISSED_MS} ms: ${share(gapsIdle, MISSED_MS)} · over ${STALL_MS} ms: ${share(gapsIdle, STALL_MS)}`,
        '',
        'Drawing code per frame of the map:',
        ...['copy', 'keep', 'full'].map((kind) => `  ${kind}: ${summary(frames.get(kind) ?? [])}`),
        'Frames that drew ground:',
        ...['part', 'strip', 'all'].map((kind) => `  ${kind}: ${summary(grounds.get(kind) ?? [])}`),
        '',
        'Taps:',
        `  the tap's own code: ${summary(handlers)}`,
        `  tap to screen: ${summary(paints)}`,
      ];
      if (timedThings.size > 0) {
        lines.push('', 'Other things timed:');
        for (const [what, times] of timedThings) lines.push(`  ${what}: ${summary(times)}`);
      }
      lines.push('', `The ${SLOWEST} slowest things:`);
      if (slow.length === 0) lines.push('  none');
      for (const entry of slow) {
        lines.push(`  ${entry.ms.toFixed(0)} ms at ${entry.at.toFixed(1)} s: ${entry.what}`);
      }
      return lines.join('\n');
    },
    clear() {
      started = now();
      frames = new Map();
      grounds = new Map();
      gapsDrawing = [];
      gapsIdle = [];
      handlers = [];
      paints = [];
      timedThings = new Map();
      slow = [];
      lastGaps = [];
    },
  };
}
