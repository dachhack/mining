// The night's line about work camps that went unfed (owner, after the 0.31.0
// build, on "A work camp went unfed and did no work.": "Need more details on
// the unfed camp"). It names each camp, what it is due each time the crew
// eats, and what the store was short of.

import type { UnfedCamp } from '../../engine/frontier/workers';

/** What the screen calls each kind of work camp, in a sentence. */
const CAMP_NAMES: Record<string, string> = {
  lumberCamp: 'lumberjack camp 🪓',
  farmCamp: 'farm camp 🚜',
  hermitCamp: 'hermit camp 🛖',
};

/** "2 food and 2 syrup": what a camp is due. */
function dueText(camp: UnfedCamp): string {
  const parts: string[] = [];
  if (camp.food > 0) parts.push(`${camp.food} food`);
  if (camp.syrup > 0) parts.push(`${camp.syrup} syrup`);
  return parts.join(' and ');
}

/** One sentence a camp (each with a leading space, as the night's other lines); '' if none went unfed. */
export function unfedText(camps: UnfedCamp[]): string {
  return camps
    .map((camp) => {
      const name = CAMP_NAMES[camp.kind] ?? 'work camp';
      const lack =
        camp.short === 'syrup'
          ? 'the store had too little syrup'
          : 'the store had too little food left after the crew ate';
      return ` Your ${name} went unfed and did no work: it needs ${dueText(camp)} on the nights the crew eats, and ${lack}.`;
    })
    .join('');
}
