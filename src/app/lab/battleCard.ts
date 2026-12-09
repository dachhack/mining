// The card after a battle (owner, on build 385: "We need a victory card
// after battle and you should earn loot for every battle won").
//
// What it says, as plain text: the screen (campScreen.ts) only lays it out.
// A battle is a raid by marauders, a cave troll's raid, or a dragon's
// morning; it is won when no marauder got into the camp, or the troll or
// the dragon was beaten.

import { ITEMS } from '../../data';
import type { ItemId, ItemStack } from '../../data';
import { FRONTIER_DEFENSE, FRONTIER_GUARD } from '../../data/frontier';
import type { DragonMorning } from '../../engine/frontier/dragons';
import type { Raid } from '../../engine/frontier/raids';

/** What the card shows: a title, and its lines in order. */
export interface BattleCard {
  won: boolean;
  title: string;
  lines: string[];
}

/** "30 coin, 2 crystal": stacks as words. */
function stacksText(stacks: readonly ItemStack[]): string {
  return stacks
    .map(
      (s) =>
        `${s.count} ${(s.item in ITEMS ? ITEMS[s.item as ItemId].name : s.item).toLowerCase()}`,
    )
    .join(', ');
}

/** "1 troop wounded 🩹: resting 3 shifts", or `null` for none. */
function woundedLine(wounded: number): string | null {
  if (wounded === 0) return null;
  return `🩹 ${wounded} ${wounded === 1 ? 'troop' : 'troops'} wounded: resting ${FRONTIER_GUARD.woundedShifts} shifts`;
}

/** The defenses' name at `level` ("stone wall"), or "no defenses" at 0. */
function defenseName(level: number): string {
  return FRONTIER_DEFENSE[level - 1]?.name.toLowerCase() ?? 'no defenses';
}

/** The card for a raid that is over: marauders, or a cave troll. */
export function raidCard(raid: Raid): BattleCard {
  const lines: string[] = [];
  const add = (line: string | null): void => {
    if (line !== null) lines.push(line);
  };
  if (raid.troll) {
    if (raid.won) {
      lines.push('The cave troll 🧌 is beaten.');
    } else if (raid.upgradesLost === 0) {
      lines.push(`The cave troll 🧌 went back down its hole without reaching camp ${raid.campId}.`);
    } else {
      lines.push(
        `The cave troll 🧌 tore down ${raid.upgradesLost === 1 ? 'an upgrade' : `${raid.upgradesLost} upgrades`} at camp ${raid.campId}.`,
      );
    }
    if (raid.loot.length > 0) lines.push(`💰 Loot: ${stacksText(raid.loot)}`);
    add(woundedLine(raid.wounded));
    return { won: raid.won, title: raid.won ? '⚔️ Victory!' : '🧌 The troll got away', lines };
  }
  if (raid.beaten > 0) {
    lines.push(`⚔️ Marauders beaten: ${raid.beaten} of ${raid.strength}`);
  }
  if (raid.defenseLost > 0) {
    const now = raid.defense - raid.defenseLost;
    lines.push(
      `🛡 Turned away at the walls: ${raid.defenseLost}. Each cost a level of defenses: camp ${raid.campId} now has ${now === 0 ? 'none' : `level ${now} (${defenseName(now)})`}.`,
    );
  }
  if (raid.loot.length > 0) lines.push(`💰 Loot: ${stacksText(raid.loot)}`);
  if (raid.wonBack.length > 0) lines.push(`Won back: ${stacksText(raid.wonBack)}`);
  if (raid.stolen.length > 0) lines.push(`🏴 Stolen: ${stacksText(raid.stolen)}`);
  if (raid.upgradesLost > 0) {
    lines.push(
      `🏴 Torn down at camp ${raid.campId}: ${raid.upgradesLost === 1 ? 'an upgrade' : `${raid.upgradesLost} upgrades`}`,
    );
  }
  if (raid.animalsTaken > 0) {
    lines.push(`🏴 Animals taken: ${raid.animalsTaken}`);
  }
  add(woundedLine(raid.wounded));
  if (raid.won && raid.loot.length === 0 && raid.beaten === 0) {
    lines.push(
      'Beat marauders with troops before they reach the walls to earn loot and keep the defenses whole.',
    );
  }
  if (lines.length === 0) lines.push('The marauders left with nothing.');
  return {
    won: raid.won,
    title: raid.won ? '⚔️ Victory!' : `🏴 Camp ${raid.campId} was raided`,
    lines,
  };
}

/** The card for a dragon's morning that is over. `passes` is how many attacks send it off for good. */
export function dragonCard(morning: DragonMorning, passes: number): BattleCard {
  const lines: string[] = [];
  if (morning.beaten) {
    lines.push('The dragon 🐉 is beaten. It will not be back.');
    if (morning.loot.length > 0) lines.push(`💰 Loot: ${stacksText(morning.loot)}`);
  } else if (morning.left) {
    lines.push(
      morning.attacks.length >= passes
        ? 'The dragon 🐉 has had its fill and flown off.'
        : 'The dragon 🐉 has lost interest and flown off.',
    );
  } else {
    lines.push(
      `The dragon 🐉 is done for today. ${morning.hitsLeft} more ${morning.hitsLeft === 1 ? 'hit beats' : 'hits beat'} it.`,
    );
  }
  const wounded = woundedLine(morning.wounded);
  if (wounded !== null) lines.push(wounded);
  return {
    won: morning.beaten,
    title: morning.beaten
      ? '⚔️ Victory!'
      : morning.left
        ? '🐉 The dragon flew off'
        : '🐉 The dragon rests',
    lines,
  };
}
