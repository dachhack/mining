// What a prospector's hut says (owner, at shift 79 of a run: "it's just a
// slog of mining stone"; asked, a prospector): the nearest find out of
// sight, where it lies from the hut, and how deep. Pure: no DOM.

import { BLOCKS } from '../../data';
import type { Prospect } from '../../engine/frontier/prospect';

/** "6 east and 3 south of the hut", or "right under the hut's square". */
function whereText(p: Prospect): string {
  const dx = p.x - p.hut.x;
  const dy = p.y - p.hut.y;
  const parts: string[] = [];
  if (dx !== 0) parts.push(`${Math.abs(dx)} ${dx > 0 ? 'east' : 'west'}`);
  if (dy !== 0) parts.push(`${Math.abs(dy)} ${dy > 0 ? 'south' : 'north'}`);
  return parts.length === 0 ? 'right under the hut' : `${parts.join(' and ')} of the hut`;
}

/** One sentence for what a hut points at: the find, where, and how deep. */
export function prospectText(p: Prospect): string {
  const name = BLOCKS[p.block].name.toLowerCase();
  const article = /^[aeiou]/.test(name) ? 'an' : 'a';
  const dig =
    p.under === 0
      ? 'nothing lies over it'
      : `${p.under} ${p.under === 1 ? 'block' : 'blocks'} to dig`;
  // The buried old hold (owner, on build 297): its masonry is not "a find" but the hold itself.
  if (p.block === 'holdStone') {
    return `The prospector 🧭 senses old masonry, the old hold: ${whereText(p)}, at depth ${p.z} (${dig}).`;
  }
  return `The prospector 🧭 points at ${article} ${name}: ${whereText(p)}, at depth ${p.z} (${dig}).`;
}

/** The night's lines (each with a leading space) for every hut; '' with no hut or nothing left to find. */
export function prospectsText(all: Prospect[]): string {
  return all.map((p) => ` ${prospectText(p)}`).join('');
}
