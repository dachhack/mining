// The night card's few short lines (owner, on the night of shift 41: "Too
// much text"). The whole report still goes to the hint once it is morning
// (campScreen.ts `shiftText`); the night says only what matters at a glance.

import { ITEMS } from '../../data';
import type { ItemId } from '../../data';
import { LAB_ITEMS } from '../../data/labCamps';
import { FRONTIER_BUYERS, FRONTIER_EMERGENCIES } from '../../data/buyers';
import { FRONTIER_CONTRACTS } from '../../data/frontier';
import type { FrontierCamp, FrontierEmergency } from '../../engine';
import { readyText } from './campReady';
import type { CampTurn, ShiftReport } from './campWorld';
import { sentencesOf } from './night';
import { unfedLines } from './unfedText';

/** `text` that never breaks across two lines: its spaces are no-break spaces ("+24 wood" stays whole). */
function whole(text: string): string {
  return text.replace(/ /g, '\u00a0');
}

/** An item's name in lower case: "iron ingot". */
function name(item: string): string {
  const lab = LAB_ITEMS[item];
  if (lab !== undefined) return lab.toLowerCase();
  return (item in ITEMS ? ITEMS[item as ItemId].name : item).toLowerCase();
}

/** An item's name as it starts a line: "Iron ingot". */
function title(item: string): string {
  const n = name(item);
  return n.charAt(0).toUpperCase() + n.slice(1);
}

/**
 * What the night card shows (owner, on the night of shift 41: "Too much
 * text"): a few short lines, not the whole report, which still goes to the
 * hint once it is morning (`shiftText`).
 * - what needs doing first, a short line each: upkeep not paid, marauders,
 *   a troll, a dragon, fire, water, smelters and pens to see to, and work
 *   camps that went unfed, each with what ran short and what it needs;
 * - what the night brought, on one line: "🐑 +1 · 🌾 5 ripe · 🔥 +20 iron ingot";
 * - a market day, with its price news, on one line: "🏪 Market day · 📈 Coal".
 * Routine upkeep paid and the prospectors' finds are left to the hint.
 */
export function nightLines(
  report: ShiftReport,
  turn: CampTurn,
  campsBefore: FrontierCamp[],
  campsAfter: FrontierCamp[],
): string[] {
  if (turn.status === 'finished') return ['That was the last shift: the run is over.'];
  const lines: string[] = [];
  const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);
  // What needs seeing to.
  if (report.unpaid.length > 0) {
    lines.push(
      `⚠️ No ${report.unpaid.map((st) => name(st.item)).join(' or ')} for upkeep: ${report.tapsLost} fewer taps.`,
    );
  }
  if (report.raidComing !== null) {
    lines.push(
      `🏴 ${report.raidComing.strength} ${plural(report.raidComing.strength, 'marauder is', 'marauders are')} coming for camp ${report.raidComing.campId}!`,
    );
  }
  if (report.trollCame !== null) {
    lines.push(`🧌 A cave troll is out, making for camp ${report.trollCame.campId}!`);
  }
  if (report.dragonAttacks) lines.push('🐉 A dragon attacks!');
  else if (report.dragonCame) lines.push('🐉 A dragon flew in.');
  if (report.burned > 0 || report.fireSpread > 0) {
    lines.push(
      report.fireSpread > 0
        ? `🔥 Fire is spreading: ${report.fireSpread} more ${plural(report.fireSpread, 'square', 'squares')}.`
        : `🔥 Fire burned out ${report.burned} ${plural(report.burned, 'square', 'squares')}.`,
    );
  }
  if (report.waterSpread > 0) lines.push('💧 Water is spreading: set a pump.');
  // Smelters to load and pens that filled, in their own short words.
  lines.push(...sentencesOf(readyText(campsBefore, campsAfter)).map(shortReady));
  // Which camp, what ran short and what it needs (unfedText.ts).
  lines.push(...unfedLines(report.workCampsUnfed));
  // An emergency need (emergencies.ts): who needs what, and by when.
  if (report.emergency !== null) lines.push(emergencyLine(report.emergency));
  // What it brought, on one line.
  const gains: string[] = [];
  if (report.born > 0) gains.push(`🐑 +${report.born}`);
  if (report.cropsRipened > 0) gains.push(`🌾 ${report.cropsRipened} ripe`);
  if (report.mushroomsCame > 0) gains.push(`🍄 +${report.mushroomsCame}`);
  for (const st of report.smelted) gains.push(`🔥 +${st.count} ${name(st.item)}`);
  if (report.workerWood > 0) gains.push(`🪓 +${report.workerWood} wood`);
  if (report.workerCrops > 0) gains.push(`🚜 +${report.workerCrops}`);
  if (report.workerGathered > 0) gains.push(`🛖 +${report.workerGathered}`);
  if (report.drained > 0) gains.push(`💧 ${report.drained} drained`);
  if (gains.length > 0) lines.push(gains.map(whole).join(' · '));
  // A market day, and its news.
  if (report.marketOpens) {
    const news = report.trendsStarted.map((t) => `${t.up ? '📈' : '📉'} ${title(t.item)}`);
    lines.push(['🏪 Market day', ...news].map(whole).join(' · '));
  }
  return lines.length > 0 ? lines : ['A quiet night.'];
}

/** A line of `readyText`, shorter for the night card. */
function shortReady(sentence: string): string {
  if (sentence.includes('smelted all')) return '🔥 Smelter empty: load it again.';
  if (sentence.includes('out of coal')) return '🔥 Smelter out of coal.';
  if (sentence.includes('full')) return '🐑 Pen full.';
  return sentence;
}

/**
 * The night card's line for an emergency need: "🚨 The Builder urgently
 * needs 100 stone by shift 13: double pay."
 */
export function emergencyLine(emergency: FrontierEmergency): string {
  const buyer = FRONTIER_BUYERS.find((b) => b.id === emergency.buyer)?.name ?? 'A buyer';
  const def = FRONTIER_CONTRACTS.find((c) => c.id === emergency.contract);
  const asks = (def?.asks ?? []).map((a) => `${a.count} ${name(a.item)}`).join(', ');
  const percent = FRONTIER_EMERGENCIES.payPercent;
  const pays = percent === 200 ? 'double pay' : `${percent}% pay`;
  return `🚨 ${buyer} urgently needs ${asks} by shift ${emergency.due}: ${pays}.`;
}
