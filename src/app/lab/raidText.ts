// The night's line about a raid (owner, after the 0.28.0 build: "Show
// strength vs defense in the night message"). What marauders take depends on
// how far their strength is above the raided camp's defense level (the
// engine's raids.ts), so the line gives both numbers and the gap.

import { ITEMS } from '../../data';
import type { ItemId } from '../../data';
import { FRONTIER_DEFENSE, FRONTIER_GUARD } from '../../data/frontier';
import type { Raid } from '../../engine/frontier/raids';

/** An item's name in lower case, for a sentence. */
function nameOf(item: string): string {
  return (item in ITEMS ? ITEMS[item as ItemId].name : item).toLowerCase();
}

/** "defense 2 (stone wall)": a defense level and the name of what it is (FRONTIER_DEFENSE). */
function defenseText(level: number): string {
  const name = FRONTIER_DEFENSE[level - 1]?.name.toLowerCase();
  return name === undefined ? `defense ${level}` : `defense ${level} (${name})`;
}

/** One sentence (with a leading space, as the night's other lines) for `raid`. */
export function raidText(raid: Raid): string {
  return `${raidSummary(raid)}${troopsSummary(raid)}`;
}

/** What the guards did in the raid (encounters PR 2), or '' if they did nothing. */
function troopsSummary(raid: Raid): string {
  const parts: string[] = [];
  if (raid.beaten > 0) {
    const back =
      raid.wonBack.length > 0
        ? ` and won back ${raid.wonBack.map((st) => `${st.count} ${nameOf(st.item)}`).join(', ')}`
        : '';
    // A beaten troll is said in the raid's own line.
    if (!raid.troll) parts.push(`Your troops ⚔️ beat ${raid.beaten}${back}.`);
    // What the beaten dropped (a troll's is said in the raid's own line).
    if (!raid.troll && raid.loot.length > 0) {
      parts.push(
        `They dropped ${raid.loot.map((st) => `${st.count} ${nameOf(st.item)}`).join(', ')} 💰.`,
      );
    }
  }
  if (raid.defenseLost > 0) {
    const now = raid.defense - raid.defenseLost;
    parts.push(
      `The walls 🛡 turned ${raid.defenseLost} away and lost ${raid.defenseLost === 1 ? 'a level' : `${raid.defenseLost} levels`}: ${now === 0 ? 'none left' : `now ${defenseText(now)}`}.`,
    );
  }
  if (raid.wounded > 0) {
    parts.push(
      `${raid.wounded === 1 ? 'One of your troops was' : `${raid.wounded} of your troops were`} wounded 🩹: resting ${FRONTIER_GUARD.woundedShifts} shifts.`,
    );
  }
  return parts.length === 0 ? '' : ` ${parts.join(' ')}`;
}

function raidSummary(raid: Raid): string {
  if (raid.troll) {
    // A cave troll (trolls.ts): no strength against defenses, and nothing stolen.
    const dropped =
      raid.loot.length > 0
        ? ` It dropped ${raid.loot.map((st) => `${st.count} ${nameOf(st.item)}`).join(', ')}.`
        : '';
    if (raid.beaten > 0) return ` The cave troll 🧌 is beaten.${dropped}`;
    if (raid.upgradesLost === 0) {
      return ` The cave troll 🧌 went back down its hole: it did not reach camp ${raid.campId}.`;
    }
    return ` The cave troll 🧌 tore down ${raid.upgradesLost === 1 ? 'an upgrade' : `${raid.upgradesLost} upgrades`} at camp ${raid.campId} and went back down its hole.`;
  }
  const versus = `strength ${raid.strength} against ${
    raid.defense === 0 ? 'no defenses' : defenseText(raid.defense)
  }`;
  if (raid.turnedAway) {
    return ` Marauders 🏴 came for camp ${raid.campId} (${versus}): its defenses turned them away.`;
  }
  const short = raid.strength - raid.defense;
  const took: string[] = [];
  if (raid.stolen.length > 0) {
    took.push(`stole ${raid.stolen.map((st) => `${st.count} ${nameOf(st.item)}`).join(', ')}`);
  }
  if (raid.upgradesLost > 0) {
    took.push(
      `tore down ${raid.upgradesLost === 1 ? 'an upgrade' : `${raid.upgradesLost} upgrades`}`,
    );
  }
  const what = took.length === 0 ? 'took nothing' : took.join(' and ');
  return ` Marauders 🏴 raided camp ${raid.campId} (${versus}: ${short} short) and ${what}. A camp with ${defenseText(raid.strength)} 🛡 would have turned them away.`;
}
