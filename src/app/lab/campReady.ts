// What at a camp is waiting for the player (owner, on the build with the
// camp's marks in squares: "We need to show when the smelter is done and when
// there are sheep ready to be removed from pens").
//
// - A smelter is 'done' when it holds no ore: it has smelted all it was
//   given (or was never loaded) and makes nothing until it is loaded again.
//   It is 'noCoal' when it holds ore but no coal, so it cannot work.
// - A pen is full when it holds FRONTIER_PEN.capacity animals: no more are
//   born until some are taken out.
//
// Pure (no DOM), so it is tested in plain Node. The map marks these on the
// smelter's and the pen's squares (campScreen.ts), and the night's news says
// when one became so that night.

import { FRONTIER_PEN } from '../../data/frontier';
import type { FrontierCamp } from '../../engine';

export type SmelterState = 'none' | 'working' | 'done' | 'noCoal';

/** How much ore, of every kind, camp's smelter holds. */
function oreIn(camp: FrontierCamp): number {
  return camp.smeltIron + camp.smeltCopper + camp.smeltTin + camp.smeltSilver + camp.smeltGold;
}

export function smelterState(camp: FrontierCamp): SmelterState {
  if (!camp.smelter) return 'none';
  if (oreIn(camp) === 0) return 'done';
  return camp.smeltCoal === 0 ? 'noCoal' : 'working';
}

export function penFull(camp: FrontierCamp): boolean {
  return camp.pen && camp.penned >= FRONTIER_PEN.capacity;
}

/**
 * The night's lines about smelters that finished and pens that filled this
 * night (they were not so in `before`), each starting with a space, as the
 * rest of the night's news; '' when there is nothing to say.
 */
export function readyText(before: FrontierCamp[], after: FrontierCamp[]): string {
  let finished = 0;
  let outOfCoal = 0;
  let filled = 0;
  for (const camp of after) {
    const was = before.find((c) => c.id === camp.id);
    if (was === undefined) continue;
    const now = smelterState(camp);
    if (now !== smelterState(was) && now === 'done') finished += 1;
    if (now !== smelterState(was) && now === 'noCoal') outOfCoal += 1;
    if (penFull(camp) && !penFull(was)) filled += 1;
  }
  const lines: string[] = [];
  if (finished > 0)
    lines.push(
      finished === 1
        ? ' A smelter 🔥 has smelted all its ore: load it again.'
        : ` ${finished} smelters 🔥 have smelted all their ore: load them again.`,
    );
  if (outOfCoal > 0)
    lines.push(
      outOfCoal === 1
        ? ' A smelter 🔥 is out of coal with ore still in it.'
        : ` ${outOfCoal} smelters 🔥 are out of coal with ore still in them.`,
    );
  if (filled > 0)
    lines.push(
      filled === 1
        ? ' A pen 🐑 is full: take animals out to make room for more.'
        : ` ${filled} pens 🐑 are full: take animals out to make room for more.`,
    );
  return lines.join('');
}
