// The play interface for the new game (Lab 2 becomes the game, plan B2): the
// view (what the player may know), the choices, the play log, and the
// one-shot modes. `runFrontierCli` does everything but the interactive
// prompt (tools/playFrontier.ts), and returns the text to print, so the
// tests can call it directly.
//
// A play log is JSON: { engineVersion, seed, steps }, where each step is one
// of the steps of tools/frontierRun.ts ("tap 3,4", "place 5,6", "upgrade 2",
// "demolish 1", "endShift", "rest 1", "sell wood 3", "close"). Only steps that did something
// are logged; an undone step is taken out of the log. Replaying the steps on
// the seed gives the same run, on the engine version the log names.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { BLOCKS, ITEMS, blockDefByCode } from '../../src/data';
import { FRONTIER_BUYERS } from '../../src/data/buyers';
import { nextTierText, tierName } from '../../src/app/lab/buyerText';
import type { BlockId, ItemId, ItemStack } from '../../src/data';
import {
  FRONTIER_CONTRACTS,
  FRONTIER_DEEP_CAMP,
  FRONTIER_DEFENSE,
  FRONTIER_ENCOUNTER,
  FRONTIER_PUMP,
  FRONTIER_DRILL,
  FRONTIER_MARKET,
  FRONTIER_TRENDS,
  FRONTIER_NEW_CAMP_COST,
  FRONTIER_PEN,
  FRONTIER_RECIPES,
  FRONTIER_PHASES,
  FRONTIER_RUN,
  FRONTIER_SMELTER,
  FRONTIER_GUARD,
  HIRED_KINDS,
} from '../../src/data/frontier';
import {
  ENGINE_VERSION,
  actLogged,
  animalAt,
  campAt,
  campRing,
  canAfford,
  coinsHeld,
  createFrontier,
  depthAt,
  frontierTap,
  hashFrontier,
  marketIsOpen,
  levelNeededFor,
  toolNeededFor,
  lanternRefusal,
  towerRefusal,
  barracksRefusal,
  guardRefusal,
  deepUpgradeRefusal,
  sinkRefusal,
  defenseRefusal,
  makeRefusal,
  marketEvery,
  contractBoard,
  contractLimit,
  contractPay,
  lotNow,
  lotIsOpen,
  trendsNow,
  deliverRefusal,
  heldContracts,
  runPhase,
  takeRefusal,
  fillRefusal,
  penRefusal,
  newlyCovered,
  nextMarketShift,
  previewTap,
  placeRefusal,
  shiftUndoCount,
  sightMap,
  smelterRefusal,
  smelterUpgradeRefusal,
  loadRefusal,
  startLog,
  topBlockAt,
  undoLastAction,
  upgradeCostFrom,
  upkeepDue,
  guardsHired,
  healingOf,
  troopsOf,
  minersHeld,
  emergencyPay,
  emergencyRefusal,
  contractRapport,
} from '../../src/engine';
import type {
  FrontierAction,
  FrontierEncounter,
  FrontierState,
  ShiftLog,
  ShiftReport,
} from '../../src/engine';
import { tapsPerShift } from '../../src/engine/frontier/crew';
import { buildingAt } from '../../src/engine/frontier/buildings';
import { APPLE_TREE, GRASS, MAPLE_TREE, NO_FEATURE, TREE } from '../../src/engine/frontier/state';
import { actionOf, replayFrontier } from '../frontierRun';
import type { FrontierStep } from '../frontierRun';
import { frontierHelpText } from './frontierHelp';
import { contractTiming } from '../../src/app/lab/contractTiming';

/** A play log, as saved to a file. */
export interface FrontierLog {
  engineVersion: string;
  seed: number;
  steps: FrontierStep[];
}

/** A run being played: the log, the state, and the shift's undo log. */
export interface FrontierSession {
  log: FrontierLog;
  state: FrontierState;
  shiftLog: ShiftLog;
  /** Where in `log.steps` the current shift's steps begin. */
  shiftStart: number;
}

// ----- Sessions and logs -----

/** A new run on `seed`. */
export function newFrontierSession(seed: number): FrontierSession {
  const state = createFrontier(seed);
  return {
    log: { engineVersion: ENGINE_VERSION, seed, steps: [] },
    state,
    shiftLog: startLog(state),
    shiftStart: 0,
  };
}

/** A run that has played `log`. Throws if a step is refused (the rules changed). */
export function sessionFromLog(log: FrontierLog): FrontierSession {
  let session = newFrontierSession(log.seed);
  for (const step of log.steps) {
    const result = act(session, step);
    if (result.refused !== null) {
      throw new Error(`the logged step "${step}" is refused now: ${result.refused}`);
    }
    session = result.session;
  }
  return session;
}

/** A log as text, for its file. */
export function logText(log: FrontierLog): string {
  return `${JSON.stringify(log, null, 2)}\n`;
}

/** A log read from text. Throws with a message for the user if it is not one. */
export function logFrom(text: string): FrontierLog {
  // `as`: each field is checked just below.
  const parsed = JSON.parse(text) as Partial<FrontierLog>;
  if (
    typeof parsed.seed !== 'number' ||
    !Array.isArray(parsed.steps) ||
    typeof parsed.engineVersion !== 'string'
  ) {
    throw new Error('not a play log of the new game');
  }
  return { engineVersion: parsed.engineVersion, seed: parsed.seed, steps: parsed.steps };
}

/** Save `log` to `path`, all at once (a new file, then renamed over the old one). */
export function saveFrontierLog(path: string, log: FrontierLog): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(`${path}.tmp`, logText(log));
  renameSync(`${path}.tmp`, path);
}

// ----- Acting -----

/** What one step did. */
export interface StepResult {
  session: FrontierSession;
  /** Why it was refused, for the player; `null` if it was done. */
  refused: string | null;
  /** What happened, in a line or two, for the player. */
  lines: string[];
}

/** Why the engine refused an action, in words for the player. */
function refusalText(refusal: string | null): string {
  const texts: Record<string, string> = {
    over: 'The run is over.',
    noTaps: 'No taps left this shift: end the shift ("end").',
    fog: 'That square is in the fog.',
    greyed: 'That square is out of range now: no camp lights it.',
    camp: 'A camp stands there; it is never mined.',
    tooHard: 'Too hard for the camps over it.',
    flooded: 'That square is flooded: buy a pump at the market and tap the water to set it.',
    max: 'That camp has every level of defenses already.',
    level: 'Defenses go only at a camp of level 2 or more.',
    dragon:
      'A dragon is there: a tap does nothing to it. Only troops beat one, in its encounter in the morning.',
    outside: 'That square is off the map.',
    neighbourHigher:
      'Too steep: a neighbour is more than 1 level higher. Mine the higher blocks first.',
    bottom: 'Nothing left to mine there.',
    place: 'A camp cannot go there now (see "look").',
    upgrade: 'That camp cannot be upgraded now.',
    demolish: 'That camp cannot be demolished: other camps must cover its 3 x 3 first.',
    market: 'The market is open: trade, then "leave" to start the day.',
    encounter:
      'Marauders are on the map: "deploy N X,Y", "move T X,Y" and "strike T M" order your guards, "round" ends a round. Nothing else can be done until they are gone.',
    noEncounter: 'There is no encounter: that is done only while marauders are on the map.',
    hasBarracks: 'That camp has a barracks already.',
    noBarracks: 'That camp has no barracks: "barracks N" builds one.',
    noTroops:
      'That camp has no troop of that kind ready: none hired, or all wounded or on the map. ("deploy N X,Y archer", "knight" or "dog" names the kind; without one it is a guard.)',
    far: 'Too far: a troop deploys near its camp, and moves no further than its kind walks in one action.',
    blocked: 'Nobody can stand there: it is not open ground, or somebody is on it.',
    acted: 'That troop has struck this round: its turn is over.',
    moved: 'That troop has moved this round ("back T" takes the move back, until it strikes).',
    notMoved: 'That troop has no move to take back.',
    noSight: 'A tree is in the way of the shot.',
    notBeside:
      'Not beside: a troop strikes a marauder on one of the 8 squares round it (an archer: further).',
    notYet:
      'The market does not sell that yet: tools from a level-3 camp, a camp kit, wood and apples after a tier-1 contract.',
    owned: 'You already have one, and another would add nothing.',
    placeDeep: `A deep camp cannot go there now (see "look"): it needs the kit, wood and stone, and a lit 3 x 3 whose deepest square is at depth ${FRONTIER_DEEP_CAMP.minDepth} or more (its foundation digs the rest level).`,
    holding:
      "You hold as many contracts as your best camp's level allows: deliver or drop one first.",
    none: 'You hold no such contract.',
    hasPen: 'That camp has a pen already.',
    campLevel: "That camp's level is too low for it.",
    noPen: 'That camp has no pen: build one first ("pen N").',
    full: 'That is full: a pen holds only so many animals, a barracks only so many troops.',
    empty: 'That pen holds no animals.',
    closed: 'The market is not open: it opens only after the night before a market day.',
    unknown: 'The market does not trade that item that way.',
    lots: 'Trade a whole number of lots, 1 or more.',
    cost: 'You do not hold enough for that.',
  };
  return texts[refusal ?? ''] ?? `Refused: ${refusal ?? 'unknown'}.`;
}

/** Why a sapling cannot be planted, in words for the player. */
function plantText(refusal: string | null): string {
  const texts: Record<string, string> = {
    unknown: 'Only a sapling or an apple sapling can be planted.',
    cost: 'You hold none of those.',
    notShown: 'That square is not lit by a camp.',
    camp: 'A camp stands there.',
    animal: 'An animal stands there.',
    ground: 'Saplings grow only on dirt at the surface, never on ground that was mined.',
    occupied: 'Something grows there already, or a sapling is planted.',
    noTaps: 'No taps left this shift: end the shift ("end").',
    over: 'The run is over.',
  };
  return texts[refusal ?? ''] ?? `Refused: ${refusal ?? 'unknown'}.`;
}

/** What a tap does to a square, as a verb: "cut the grass on", "mine"... */
const TAP_VERBS: Record<string, string> = {
  grass: 'cut the grass on',
  felled: 'fell the tree on',
  apple: 'pick an apple from',
  caught: 'catch the animal on',
  mined: 'mine',
};

/** What a tap did, in the past: "cut the grass", "mined"... */
const TAP_DONE: Record<string, string> = {
  grass: 'cut the grass',
  felled: 'felled the tree',
  apple: 'picked an apple',
  caught: 'caught the animal',
  mined: 'mined',
};

/** "iron drill" or "steel drill": a tool's name for the player. */
function toolName(item: string): string {
  return item === FRONTIER_DRILL.item ? 'iron drill' : itemName(item);
}

/** "2 wood, 1 apple". */
function stacksText(stacks: ItemStack[]): string {
  return stacks.map((s) => `${s.count} ${itemName(s.item)}`).join(', ');
}

/** The display name of an item, in lower case. */
function itemName(item: string): string {
  return (item in ITEMS ? ITEMS[item as ItemId].name : item).toLowerCase();
}

/** What End shift did, in one line. */
function shiftLine(report: ShiftReport, state: FrontierState): string {
  const paid = report.paid.length === 0 ? 'nothing paid' : `paid ${stacksText(report.paid)}`;
  const hunger =
    report.unpaid.length > 0
      ? `; no ${report.unpaid.map((s) => s.item).join(' or ')}: the next shift has ${report.tapsLost} fewer taps`
      : '';
  const more = [
    report.smelted.length > 0 ? `the smelters made ${stacksText(report.smelted)}` : '',
    report.regrown > 0 ? `${report.regrown} apple tree(s) regrew` : '',
    report.treesRegrown > 0 ? `${report.treesRegrown} felled tree(s) grew back` : '',
    report.newAnimals > 0 ? 'an animal walked in' : '',
    report.born > 0 ? `${report.born} animal(s) born in pens` : '',
    report.grassRegrown > 0 ? `grass grew back on ${report.grassRegrown} square(s)` : '',
    report.rained ? `it rained: ${report.rainFilled} low square(s) filled` : '',
    report.burned > 0
      ? `fire burned out ${report.burned} square(s)${report.campUpgradesBurned > 0 ? ` (camps lost ${report.campUpgradesBurned} upgrade(s))` : ''}${report.fireSpread > 0 ? ` and spread to ${report.fireSpread} more` : ''}`
      : '',
    report.raidComing === null
      ? ''
      : `${report.raidComing.strength} marauder(s) are on the map, making for camp ${report.raidComing.campId}: "round" ends a round`,
    report.trollCame === null
      ? ''
      : `a cave troll smashed its way out at ${report.trollCame.x},${report.trollCame.y} (now ${report.trollCame.depth} deep), making for camp ${report.trollCame.campId}: "round" ends a round`,
    ...report.trendsStarted.map(
      (t) => `${t.item} is ${t.up ? 'in demand' : 'plentiful'} today (market day only)`,
    ),
    report.dragonCame ? 'a dragon flew in' : '',
    report.dragonAttacks
      ? 'the dragon attacks: "deploy N X,Y" a troop beside where it will land, "strike T dragon" when it has, "round" ends a round'
      : '',
    report.drained > 0
      ? `pumps drained ${report.drained} flooded square(s)${report.pumpsBack > 0 ? `, ${report.pumpsBack} pump(s) back in the store` : ''}`
      : '',
    report.waterSpread > 0 ? `water spread to ${report.waterSpread} more square(s)` : '',
  ].filter((t) => t !== '');
  const end =
    state.status === 'finished'
      ? ` That was the last shift: the run is over. Score: ${coinsHeld(state)} coins.`
      : report.marketOpens
        ? ' Market day: the market is open this shift.'
        : '';
  return `Shift ${report.shift} over: ${paid}${hunger}.${more.length > 0 ? ` ${more.join('; ')}.` : ''}${end}`;
}

/** Take one step: a choice the player typed, as a step of the log ("tap 3,4"), or "undo". */
export function act(session: FrontierSession, step: FrontierStep): StepResult {
  if (step === 'undo') {
    return undo(session);
  }
  const action: FrontierAction = actionOf(step);
  const before = session.state;
  const { outcome, log } = actLogged(before, session.shiftLog, action);
  if (!outcome.done) {
    const tap = outcome.tap;
    let why = refusalText(tap?.kind === 'refused' ? tap.refusal : (outcome.refusal ?? null));
    if (action.kind === 'plant') why = plantText(outcome.refusal);
    if (tap?.kind === 'tooHard') {
      why =
        tap.needs !== null
          ? `Too hard: it needs a level ${tap.needs} camp over it.`
          : tap.needsTool !== null
            ? `Too hard: it needs a ${toolName(tap.needsTool)} in your store (buy one at the market).`
            : 'Nothing can mine that block.';
    }
    return { session, refused: why, lines: [] };
  }
  const steps = [...session.log.steps, step];
  // Closing the market starts a new undo log too (undo.ts).
  const newShift =
    action.kind === 'endShift' ||
    action.kind === 'endRound' ||
    action.kind === 'close' ||
    action.kind === 'closeMarket';
  const next: FrontierSession = {
    log: { ...session.log, steps },
    state: outcome.state,
    shiftLog: log,
    shiftStart: newShift ? steps.length : session.shiftStart,
  };
  const lines: string[] = [];
  if (outcome.tap !== null && outcome.tap.kind === 'fire') {
    const left = outcome.state.hazards.fires.filter((f) => f).length;
    lines.push(`${step}: fire put out; ${left} still burning.`);
  } else if (outcome.tap !== null && outcome.tap.kind === 'pump') {
    lines.push(
      outcome.tap.pump === 'set'
        ? `${step}: pump set; it drains ${FRONTIER_PUMP.drainPerShift} flooded squares a night, then comes back to your store.`
        : `${step}: pump picked up.`,
    );
  } else if (outcome.tap !== null) {
    const gain = outcome.tap.gain.length > 0 ? `+${stacksText(outcome.tap.gain)}` : 'nothing';
    const what = TAP_DONE[outcome.tap.harvest ?? 'mined'] ?? 'done';
    const water =
      outcome.tap.flooded.length > 0
        ? ` You hit water: ${outcome.tap.flooded.length} square(s) flooded.`
        : '';
    const gas =
      outcome.tap.gas === 'exploded'
        ? ` Gas exploded: ${outcome.tap.blown.length} block(s) blown away, ${outcome.tap.fires.length} fire(s) started (tap each to put it out).`
        : outcome.tap.gas === 'vented'
          ? ' A gas pocket vented harmlessly.'
          : '';
    lines.push(`${step}: ${what}, ${gain}.${water}${gas}`);
  } else if (outcome.report !== null) {
    lines.push(shiftLine(outcome.report, outcome.state));
  } else if (action.kind === 'endRound') {
    const e = outcome.state.hazards.encounter;
    const raid = outcome.raid;
    const morning = outcome.dragon;
    if (morning !== undefined) {
      const did = morning.attacks
        .map((a) =>
          a.kind === 'eat'
            ? `ate an animal at ${a.x},${a.y}`
            : a.kind === 'pen'
              ? `ate an animal from camp ${a.campId ?? 0}'s pen`
              : a.kind === 'camp'
                ? `set camp ${a.campId ?? 0} on fire (${a.upgradesLost ?? 0} upgrade(s) lost)`
                : `set ${a.x},${a.y} on fire`,
        )
        .join('; ');
      lines.push(
        `The dragon's morning is over: it ${did || 'did nothing'}. ${morning.wounded} troop(s) wounded. ${morning.left ? 'With no animal it wants, it lost interest and flew off the map.' : `It can take ${morning.hitsLeft} more hit(s) and waits on the edge.`} The day can start.`,
      );
    } else if (e?.dragon != null) {
      const d = outcome.state.hazards.dragons.find((x) => x.id === e.dragon?.dragonId);
      const t = e.dragon.target;
      lines.push(
        t === null
          ? `Dragon, round ${e.round}: nothing here for it to attack. It circles at ${d?.x ?? 0},${d?.y ?? 0} and flies off in ${e.dragon.searchLeft} round(s). ${d?.hits ?? 0} hit(s) left.${troopsText(e)}`
          : e.dragon.phase === 'circling'
            ? `Dragon, round ${e.round}: it circles at ${d?.x ?? 0},${d?.y ?? 0} and will land on ${t.x},${t.y}${t.campId > 0 ? ` (camp ${t.campId}${t.pen ? "'s pen" : ''})` : ''}${e.dragon.bored ? ' for a last fire: it has lost interest' : ''}. ${d?.hits ?? 0} hit(s) left.${troopsText(e)}`
            : `Dragon, round ${e.round}: it has landed on ${t.x},${t.y} and breathes when the round ends. ${d?.hits ?? 0} hit(s) left.${troopsText(e)}`,
      );
    } else if (raid !== undefined) {
      lines.push(
        raid.turnedAway
          ? `The marauders (${raid.strength}) were turned away from camp ${raid.campId}. The day can start.`
          : `The marauders (${raid.strength}) are gone from camp ${raid.campId}: they stole ${stacksText(raid.stolen) || 'nothing'}, and tore down ${raid.upgradesLost} upgrade(s). The day can start.`,
      );
      if (raid.beaten > 0 || raid.wounded > 0)
        lines.push(
          `Your guards beat ${raid.beaten}${raid.wonBack.length > 0 ? ` and won back ${stacksText(raid.wonBack)}` : ''}; ${raid.wounded} guard(s) wounded (resting ${FRONTIER_GUARD.woundedShifts} shifts).`,
        );
      if (raid.loot.length > 0) lines.push(`The beaten dropped ${stacksText(raid.loot)}.`);
      if (raid.defenseLost > 0)
        lines.push(
          `The defenses turned ${raid.defenseLost} away and lost ${raid.defenseLost} level(s): camp ${raid.campId} now has ${raid.defense - raid.defenseLost}.`,
        );
      lines.push(raid.won ? 'Victory.' : 'Not a victory.');
    } else if (e !== null) {
      const where = e.marauders
        .map(
          (m) =>
            `${m.id}: ${m.kind} at ${m.x},${m.y}, ${m.hits} hit(s) left${m.leaving ? ' (leaving)' : ''}`,
        )
        .join('; ');
      lines.push(
        `Round ${e.round} of ${FRONTIER_ENCOUNTER.rounds}: marauders at ${where}.${troopsText(e)}`,
      );
    }
  } else if (
    action.kind === 'deployTroop' ||
    action.kind === 'moveTroop' ||
    action.kind === 'unmoveTroop'
  ) {
    const e = outcome.state.hazards.encounter;
    lines.push(`${step}: done.${e === null ? '' : troopsText(e)}`);
  } else if (action.kind === 'strikeDragon') {
    const d = outcome.state.hazards.dragons[0];
    lines.push(
      outcome.dragon?.beaten === true
        ? `${step}: the dragon is beaten, and gone for good. It dropped ${outcome.dragon.loot.map((st) => `${st.count} ${itemName(st.item)}`).join(', ')}.`
        : `${step}: a hit; the dragon can take ${d?.hits ?? 0} more.`,
    );
  } else if (action.kind === 'strikeMarauder') {
    const e = outcome.state.hazards.encounter;
    const m = e?.marauders.find((x) => x.id === action.marauder);
    lines.push(
      m === undefined
        ? `${step}: marauder ${action.marauder} is beaten; what it carried is back in the store.`
        : `${step}: a hit; marauder ${m.id} can take ${m.hits} more.`,
    );
  } else if (action.kind === 'close') {
    lines.push('The mine is closed: the run is over.');
  } else {
    lines.push(`${step}: done.`);
  }
  return { session: next, refused: null, lines };
}

/** The troops on the map, for a line of an encounter (' Guards at 1: 12,9.'), or '' with none. */
function troopsText(e: FrontierEncounter): string {
  if (e.troops.length === 0) return '';
  return ` Troops at ${e.troops.map((t) => `${t.id}: ${t.kind} ${t.x},${t.y}, ${t.hits} hit(s) left`).join('; ')}.`;
}

/** Undo the newest undoable step of the shift (plan A5). */
function undo(session: FrontierSession): StepResult {
  const result = undoLastAction(session.shiftLog);
  if (result === null) {
    return { session, refused: 'Nothing to undo in this shift.', lines: [] };
  }
  if ('refused' in result) {
    return { session, refused: 'That cannot be undone now.', lines: [] };
  }
  // The shift's steps in the log and the engine's shift log match one to
  // one (both hold only the steps that did something), so the undone step is
  // the newest one the shift log marks undoable.
  let index = -1;
  session.shiftLog.actions.forEach((entry, i) => {
    if (entry.undoable) index = i;
  });
  const steps = [...session.log.steps];
  const [undone] = steps.splice(session.shiftStart + index, 1);
  return {
    session: {
      ...session,
      log: { ...session.log, steps },
      state: result.state,
      shiftLog: result.log,
    },
    refused: null,
    lines: [`Undone: ${undone ?? ''}. The tap is back.`],
  };
}

// ----- Choices -----

/**
 * The step a typed choice stands for, or `null` if it is not one. Accepts
 * "tap 3,4" (or "t 3 4"), "place 3,4", "upgrade 2", "demolish 1", "end",
 * "sell wood 3", "buy animal 1",
 * "plant 3,4 sapling", "saw 3,4", "shack 3,4", "dirt 3,4", "area 3,4", "take t1-coal", "fill t1-coal", "deliver t1-coal", "drop t1-coal", "deep 3,4",
 * "close", "undo", or the number of a listed choice.
 */
export function stepOf(typed: string, listed: FrontierStep[]): FrontierStep | null {
  const text = typed.trim().toLowerCase().replace(/\s+/g, ' ');
  if (/^\d+$/.test(text)) {
    return listed[Number(text) - 1] ?? null;
  }
  const square = /^(tap|t|place|p|deep) (\d+)[ ,]+(\d+)$/.exec(text);
  if (square !== null) {
    const verbs: Record<string, string> = { t: 'tap', p: 'place', deep: 'placeDeep' };
    const verb = verbs[square[1] ?? ''] ?? square[1] ?? '';
    return `${verb} ${square[2] ?? ''},${square[3] ?? ''}`;
  }
  // "demolish 2 1,-,1": where each of its troops goes ("-": let go).
  const homes = /^demolish (\d+) ([\d,-]+)$/.exec(text);
  if (homes !== null) {
    return `demolish ${homes[1] ?? ''} ${homes[2] ?? ''}`;
  }
  const camp = /^(upgrade|demolish|rest) (\d+)$/.exec(text);
  if (camp !== null) {
    return `${camp[1] ?? ''} ${camp[2] ?? ''}`;
  }
  const smelter = /^(smelter|buildsmelter|build smelter) (\d+)$/.exec(text);
  if (smelter !== null) {
    return `buildSmelter ${smelter[2] ?? ''}`;
  }
  // "load 1 iron" / "load 1 copper": load camp 1's smelter; "kit 1": upgrade it with a kit.
  const load = /^(load|loadsmelter) (\d+) (iron|copper|tin|silver|gold)$/.exec(text);
  if (load !== null) {
    const word = load[3] ?? 'iron';
    const ore = `raw${word.charAt(0).toUpperCase()}${word.slice(1)}Ore`; // "tin" -> "rawTinOre"
    return `loadSmelter ${load[2] ?? ''} ${ore}`;
  }
  const kit = /^(kit|upgradesmelter|smelterkit) (\d+)$/.exec(text);
  if (kit !== null) {
    return `upgradeSmelter ${kit[2] ?? ''}`;
  }
  const pen = /^(pen|buildpen|penin|penout) (\d+)$/.exec(text);
  if (pen !== null) {
    const verbs: Record<string, string> = {
      pen: 'buildPen',
      buildpen: 'buildPen',
      penin: 'penIn',
      penout: 'penOut',
    };
    return `${verbs[pen[1] ?? ''] ?? ''} ${pen[2] ?? ''}`;
  }
  const defend = /^(defend|defense|defence|builddefense) (\d+)$/.exec(text);
  if (defend !== null) {
    return `buildDefense ${defend[2] ?? ''}`;
  }
  const lantern = /^(lantern|hang|hang lantern|hanglantern) (\d+)$/.exec(text);
  if (lantern !== null) {
    return `hangLantern ${lantern[2] ?? ''}`;
  }
  // "deepen 2": upgrade deep camp 2 to its second level; "sink 2": dig its own ground down a level.
  const deepen = /^(deepen|upgradedeep) (\d+)$/.exec(text);
  if (deepen !== null) {
    return `upgradeDeep ${deepen[2] ?? ''}`;
  }
  const sink = /^(sink|sinkcamp|digcamp) (\d+)$/.exec(text);
  if (sink !== null) {
    return `sinkCamp ${sink[2] ?? ''}`;
  }
  // "barracks 1": build a barracks at camp 1; "guard 1": hire a guard there.
  const barracks = /^(barracks|buildbarracks) (\d+)$/.exec(text);
  if (barracks !== null) return `buildBarracks ${barracks[2] ?? ''}`;
  const guard = /^(guard|hireguard) (\d+)$/.exec(text);
  if (guard !== null) return `hireGuard ${guard[2] ?? ''}`;
  // "archer 1", "knight 1": hire one at camp 1's barracks.
  const troopHire = /^(archer|knight) (\d+)$/.exec(text);
  if (troopHire !== null) return `hireTroop ${troopHire[2] ?? ''} ${troopHire[1] ?? ''}`;
  // Orders in an encounter: "deploy 1 12,9" (a guard of camp 1), "move 1 12,10" (troop 1), "strike 1 2" (troop 1, marauder 2).
  // "deploy 1 12,9 archer" names the kind (a camp's guard dogs are "dog"); without one it is a guard.
  const deploy = /^(deploy|deploytroop) (\d+) (\d+)[ ,]+(\d+)( (guard|archer|knight|dog))?$/.exec(
    text,
  );
  if (deploy !== null)
    return `deployTroop ${deploy[2] ?? ''} ${deploy[3] ?? ''},${deploy[4] ?? ''}${deploy[5] ?? ''}`;
  const move = /^(move|movetroop) (\d+) (\d+)[ ,]+(\d+)$/.exec(text);
  if (move !== null) return `moveTroop ${move[2] ?? ''} ${move[3] ?? ''},${move[4] ?? ''}`;
  // "back 1": troop 1 takes its move back.
  const back = /^(back|unmovetroop) (\d+)$/.exec(text);
  if (back !== null) return `unmoveTroop ${back[2] ?? ''}`;
  // "strike 1 dragon": troop 1 strikes the dragon of a dragon encounter.
  const strikeDragon = /^(strike|strikedragon) (\d+)( dragon)?$/.exec(text);
  if (strikeDragon !== null) return `strikeDragon ${strikeDragon[2] ?? ''}`;
  const strike = /^(strike|strikemarauder) (\d+) (\d+)$/.exec(text);
  if (strike !== null) return `strikeMarauder ${strike[2] ?? ''} ${strike[3] ?? ''}`;
  // "tower 1": build a watch tower over camp 1's lantern.
  const tower = /^(tower|watchtower|buildtower) (\d+)$/.exec(text);
  if (tower !== null) {
    return `buildTower ${tower[2] ?? ''}`;
  }
  const saw = /^(saw|sawhouse|buildsawhouse) (\d+)[ ,]+(\d+)$/.exec(text);
  if (saw !== null) {
    return `build sawHouse ${saw[2] ?? ''},${saw[3] ?? ''}`;
  }
  const area = /^(area|digarea) (\d+)[ ,]+(\d+)$/.exec(text);
  if (area !== null) {
    return `digArea ${area[2] ?? ''},${area[3] ?? ''}`;
  }
  const dirt = /^(dirt|fillsquare) (\d+)[ ,]+(\d+)$/.exec(text);
  if (dirt !== null) {
    return `fillSquare ${dirt[2] ?? ''},${dirt[3] ?? ''}`;
  }
  const shack = /^(shack|sugarshack) (\d+)[ ,]+(\d+)$/.exec(text);
  if (shack !== null) {
    return `build sugarShack ${shack[2] ?? ''},${shack[3] ?? ''}`;
  }
  // "blast X,Y" sets a blasting charge off; "prospector X,Y" builds a prospector's hut.
  const charge = /^(blast|charge) (\d+)[ ,]+(\d+)$/.exec(text);
  if (charge !== null) {
    return `blast ${charge[2] ?? ''},${charge[3] ?? ''}`;
  }
  // "barricade X,Y" and "trench X,Y" build fieldworks against marauders.
  const work = /^(barricade|trench) (\d+)[ ,]+(\d+)$/.exec(text);
  if (work !== null) return `build ${work[1] ?? ''} ${work[2] ?? ''},${work[3] ?? ''}`;
  const hut = /^(prospector|prospect) (\d+)[ ,]+(\d+)$/.exec(text);
  if (hut !== null) {
    return `build prospector ${hut[2] ?? ''},${hut[3] ?? ''}`;
  }
  // "remove X,Y" demolishes the building on X,Y, for half its cost back.
  const remove = /^(remove|removebuilding|demolishbuilding) (\d+)[ ,]+(\d+)$/.exec(text);
  if (remove !== null) {
    return `removeBuilding ${remove[2] ?? ''},${remove[3] ?? ''}`;
  }
  // "cider X,Y" builds a cider house.
  const cider = /^(cider|ciderhouse) (\d+)[ ,]+(\d+)$/.exec(text);
  if (cider !== null) {
    return `build ciderHouse ${cider[2] ?? ''},${cider[3] ?? ''}`;
  }
  const plantStep = /^plant (\d+)[ ,]+(\d+) ([a-z]+)$/.exec(text);
  if (plantStep !== null) {
    // "sapling" or "applesapling" (the typed text is lower case).
    const item = [
      'sapling',
      'appleSapling',
      'mapleSapling',
      'wheatSeed',
      'cornSeed',
      'carrotSeed',
      'potatoSeed',
    ].find((id) => id.toLowerCase() === plantStep[3]);
    return item === undefined ? null : `plant ${plantStep[1] ?? ''},${plantStep[2] ?? ''} ${item}`;
  }
  const tradeStep = /^(sell|buy) ([a-z]+) (\d+)$/.exec(text);
  if (tradeStep !== null) {
    // Item ids are camelCase ("rawIronOre"); the typed text is lower case.
    const lots = tradeStep[1] === 'sell' ? FRONTIER_MARKET.sellPrices : FRONTIER_MARKET.buyPrices;
    const lot = lots.find((l) => l.item.toLowerCase() === tradeStep[2]);
    return lot === undefined ? null : `${tradeStep[1] ?? ''} ${lot.item} ${tradeStep[3] ?? ''}`;
  }
  const fill = /^fill ([a-z0-9-]+)(?: (\d+))?$/.exec(text);
  if (fill !== null) {
    return fill[2] === undefined
      ? `fillContract ${fill[1] ?? ''}`
      : `fillContract ${fill[1] ?? ''} ${fill[2]}`;
  }
  const take = /^take ([a-z0-9-]+)$/.exec(text);
  if (take !== null) {
    return `takeContract ${take[1] ?? ''}`;
  }
  // "urgent ID" (or "urgent ID 25"): delivers an emergency need.
  const urgent = /^urgent ([a-z0-9-]+)(?: (\d+))?$/.exec(text);
  if (urgent !== null) {
    return urgent[2] === undefined
      ? `deliverEmergency ${urgent[1] ?? ''}`
      : `deliverEmergency ${urgent[1] ?? ''} ${urgent[2]}`;
  }
  // "deliver ID 25": sold 25% cheaper for more rapport (selling cheap).
  const cheapDeliver = /^deliver ([a-z0-9-]+) (\d+)$/.exec(text);
  if (cheapDeliver !== null) {
    return `deliver ${cheapDeliver[1] ?? ''} ${cheapDeliver[2] ?? ''}`;
  }
  const contractVerb = /^(deliver|drop) ([a-z0-9-]+)$/.exec(text);
  if (contractVerb !== null) {
    return `${contractVerb[1] === 'drop' ? 'dropContract' : 'deliver'} ${contractVerb[2] ?? ''}`;
  }
  const make = /^make ([a-z-]+)$/.exec(text);
  if (make !== null) {
    return `make ${make[1] ?? ''}`;
  }
  const words: Record<string, FrontierStep> = {
    end: 'endShift',
    'end shift': 'endShift',
    endshift: 'endShift',
    round: 'endRound',
    'end round': 'endRound',
    endround: 'endRound',
    close: 'close',
    'close mine': 'close',
    leave: 'closeMarket',
    'close market': 'closeMarket',
    'leave market': 'closeMarket',
    undo: 'undo',
  };
  return words[text] ?? null;
}

/** How many places for a new camp the view lists, best first. */
const LISTED_PLACES = 5;

/**
 * The choices listed under the view, numbered: every upgrade, demolish,
 * smelter, lantern and recipe that would work, the places for a new camp that light the most new ground
 * (if one can be paid for), then undo, end shift, and close. Taps are
 * not listed one by one (there are hundreds): the view counts them, and
 * "tap X,Y" takes any of them.
 */
export function listedSteps(session: FrontierSession): FrontierStep[] {
  const state = session.state;
  if (state.status !== 'active') return [];
  const steps: FrontierStep[] = [];
  const width = state.cube.size.x;
  const height = state.cube.size.y;
  // While the market is open, only its choices: the board, and leaving.
  if (state.marketOpen) {
    for (const offer of contractBoard(state)) {
      if (fillRefusal(state, offer.id) === null) steps.push(`fillContract ${offer.id}`);
      if (takeRefusal(state, offer.id) === null) steps.push(`takeContract ${offer.id}`);
    }
    for (const c of state.contracts) {
      if (deliverRefusal(state, c.id) === null) steps.push(`deliver ${c.id}`);
    }
    return [...steps, 'closeMarket', 'close'];
  }
  if (state.tapsLeft > 0) {
    for (const camp of state.camps) {
      if (act(session, `upgrade ${camp.id}`).refused === null) steps.push(`upgrade ${camp.id}`);
      if (act(session, `demolish ${camp.id}`).refused === null) steps.push(`demolish ${camp.id}`);
      if (smelterRefusal(state, camp.id) === null) steps.push(`buildSmelter ${camp.id}`);
      if (smelterUpgradeRefusal(state, camp.id) === null) steps.push(`upgradeSmelter ${camp.id}`);
      for (const ore of FRONTIER_SMELTER.ores) {
        if (loadRefusal(state, camp.id, ore) === null) steps.push(`loadSmelter ${camp.id} ${ore}`);
      }
      if (lanternRefusal(state, camp.id) === null) steps.push(`hangLantern ${camp.id}`);
      if (towerRefusal(state, camp.id) === null) steps.push(`buildTower ${camp.id}`);
      if (barracksRefusal(state, camp.id) === null) steps.push(`buildBarracks ${camp.id}`);
      if (guardRefusal(state, camp.id) === null) steps.push(`hireGuard ${camp.id}`);
      if (deepUpgradeRefusal(state, camp.id) === null) steps.push(`upgradeDeep ${camp.id}`);
      if (sinkRefusal(state, camp.id) === null) steps.push(`sinkCamp ${camp.id}`);
      if (defenseRefusal(state, camp.id) === null) steps.push(`buildDefense ${camp.id}`);
      for (const kind of ['buildPen', 'penIn', 'penOut'] as const) {
        if (penRefusal(state, kind, camp.id) === null) steps.push(`${kind} ${camp.id}`);
      }
    }
    for (const recipe of FRONTIER_RECIPES) {
      if (makeRefusal(state, recipe.id) === null) steps.push(`make ${recipe.id}`);
    }
    for (const offer of contractBoard(state)) {
      if (takeRefusal(state, offer.id) === null) steps.push(`takeContract ${offer.id}`);
    }
    for (const c of state.contracts) {
      if (deliverRefusal(state, c.id) === null) steps.push(`deliver ${c.id}`);
      steps.push(`dropContract ${c.id}`);
    }
    if (canAfford(state.inventory, FRONTIER_DEEP_CAMP.cost)) {
      // The deepest places for a deep camp, deepest first (ties row by row).
      const deeps: { step: FrontierStep; depth: number }[] = [];
      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          if (placeRefusal(state, x, y, true) === null) {
            deeps.push({ step: `placeDeep ${x},${y}`, depth: depthAt(state.cube, x, y) });
          }
        }
      }
      deeps.sort((a, b) => b.depth - a.depth);
      steps.push(...deeps.slice(0, LISTED_PLACES).map((p) => p.step));
    }
    if (canAfford(state.inventory, FRONTIER_NEW_CAMP_COST)) {
      // The places that light the most new ground, best first (ties row by row).
      const places: { step: FrontierStep; fresh: number }[] = [];
      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          if (placeRefusal(state, x, y) === null) {
            places.push({ step: `place ${x},${y}`, fresh: newlyCovered(state, x, y).length });
          }
        }
      }
      places.sort((a, b) => b.fresh - a.fresh);
      steps.push(...places.slice(0, LISTED_PLACES).map((p) => p.step));
    }
  }
  if (shiftUndoCount(session.shiftLog) > 0) steps.push('undo');
  steps.push('endShift', 'close');
  return steps;
}

// ----- The view -----

/** The character for each block's top, at ground level and below. */
const BLOCK_SYMBOLS: Partial<Record<BlockId, string>> = {
  dirt: '.',
  stone: '#',
  clay: 'k',
  coalSeam: 'o',
  hardRock: 'H',
  ironOre: 'i',
  copperOre: 'u',
  crystal: 'x',
  unstableOre: 'U',
  relic: 'r',
  keystone: 'K',
  tinOre: 't',
  silverOre: 's',
  goldOre: 'g',
  ruby: 'y',
  sapphire: 'p',
  emerald: 'e',
  holdStone: 'M',
  hoard: '$',
  rubble: 'R',
  sealed: 'S',
  bedrock: 'B',
};

/** A square's depth as one character: 0-9, then a, b, c... */
function depthChar(depth: number): string {
  return depth < 10 ? String(depth) : String.fromCharCode(87 + depth); // 10 -> 'a'
}

/** The two characters of square (x, y): what is on it, and its depth. */
function squareChars(state: FrontierState, sight: string, x: number, y: number): string {
  if (sight === 'fog') return '??';
  if (sight === 'greyed') return '--';
  const depth = depthAt(state.cube, x, y);
  const i = x + state.cube.size.x * y;
  const camp = campAt(state.camps, x, y);
  let first: string;
  const flooded = state.hazards.flooded[i] === true;
  if (state.hazards.dragons.some((d) => d.x === x && d.y === y)) first = 'D';
  else if (state.hazards.fires[i] === true) first = '*';
  else if (animalAt(state, x, y) !== null) first = 'm';
  else if (flooded) first = state.hazards.pumps.some((p) => p.x === x && p.y === y) ? 'P' : '~';
  else if (camp !== null) first = camp.x === x && camp.y === y ? String(camp.id % 10) : '+';
  else if (state.features[i] === GRASS) first = '"';
  else if (state.features[i] === TREE) first = 'T';
  else if (state.features[i] === APPLE_TREE) first = (state.apples[i] ?? 0) > 0 ? 'A' : 'a';
  else if (state.features[i] === MAPLE_TREE) first = (state.apples[i] ?? 0) > 0 ? 'M' : 'y';
  else if (buildingAt(state, x, y) !== null)
    first =
      { sawHouse: 'H', ciderHouse: 'C', prospector: 'Q', barricade: 'X', trench: 'U' }[
        buildingAt(state, x, y)?.kind as string
      ] ?? 'S';
  else if (state.planted[i] === true) first = 's';
  else if (depth >= state.cube.size.z) first = '_';
  else {
    const code = topBlockAt(state.cube, x, y);
    const id = Object.keys(BLOCKS).find((b) => BLOCKS[b as BlockId].code === code) as
      BlockId | undefined;
    first = (id === undefined ? undefined : BLOCK_SYMBOLS[id]) ?? '?';
  }
  return first + depthChar(depth);
}

/** The map of every square ever lit, with x and y numbers round it. */
function mapLines(state: FrontierState): string[] {
  const sights = sightMap(state);
  const width = state.cube.size.x;
  const height = state.cube.size.y;
  // Only the rows and columns with something seen.
  let x0 = width;
  let x1 = -1;
  let y0 = height;
  let y1 = -1;
  sights.forEach((sight, i) => {
    if (sight === 'fog') return;
    const x = i % width;
    const y = Math.floor(i / width);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  });
  const lines: string[] = [];
  let tens = '    ';
  let units = '    ';
  for (let x = x0; x <= x1; x += 1) {
    tens += `${Math.floor(x / 10)} `;
    units += `${x % 10} `;
  }
  lines.push(tens, units);
  for (let y = y0; y <= y1; y += 1) {
    let row = `${String(y).padStart(2)}  `;
    for (let x = x0; x <= x1; x += 1) {
      row += squareChars(state, sights[x + width * y] ?? 'fog', x, y);
    }
    lines.push(row);
  }
  return lines;
}

/** What the player sees: the run's numbers, the map, the camps, and the choices. */
export function frontierView(session: FrontierSession): string {
  const state = session.state;
  const lines: string[] = [];
  const status =
    state.status === 'active'
      ? ''
      : state.status === 'finished'
        ? ' · RUN OVER: the last shift is done'
        : ' · RUN OVER: mine closed';
  lines.push(
    `Seed ${state.seed} · Shift ${state.shift}/${FRONTIER_RUN.shifts} · Coins ${coinsHeld(state)} · Taps ${state.tapsLeft}/${tapsPerShift(state.inventory)} · Dug ${state.mined}${status}`,
  );
  const held = [...state.inventory.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  lines.push(
    `Held: ${held.length === 0 ? 'nothing' : held.map(([item, n]) => `${n} ${itemName(item)}`).join(', ')}`,
  );
  lines.push(
    `Upkeep at the end of this shift: ${stacksText(upkeepDue(state.shift, state.camps.length, minersHeld(state.inventory), guardsHired(state))) || 'nothing'}`,
  );
  lines.push(`New camp costs ${stacksText(FRONTIER_NEW_CAMP_COST)}.`);
  lines.push(...goalLines(state));
  lines.push(...marketLines(state));
  for (const camp of state.camps) {
    const cost = upgradeCostFrom(camp.level);
    const up = cost === null ? 'top level' : `upgrade costs ${stacksText(cost)}`;
    const smelter = camp.smelter
      ? `; a smelter level ${camp.smelterLevel} (${camp.smeltIron} iron, ${camp.smeltCopper} copper, ${camp.smeltTin} tin, ${camp.smeltSilver} silver, ${camp.smeltGold} gold ore and ${camp.smeltCoal} coal loaded)`
      : camp.level >= FRONTIER_SMELTER.minLevel
        ? `; a smelter costs ${stacksText(FRONTIER_SMELTER.cost)}`
        : '';
    const lantern = camp.lantern ? '; a lantern' : '';
    const barracks = camp.barracks
      ? `; barracks with ${HIRED_KINDS.map((k) => `${troopsOf(camp, k)} ${k}(s)${healingOf(camp, k).length > 0 ? ` (${healingOf(camp, k).length} wounded)` : ''}`).join(', ')}`
      : '';
    const dogs = troopsOf(camp, 'dog');
    const dogsText =
      dogs > 0
        ? ` with ${dogs} guard dogs${camp.dogsHealing.length > 0 ? ` (${camp.dogsHealing.length} resting)` : ''}`
        : '';
    const defense =
      camp.defense > 0
        ? `; defenses ${camp.defense}/${FRONTIER_DEFENSE.length}${dogsText}`
        : '; no defenses';
    const pen = camp.pen
      ? `; a pen of ${camp.penned}/${FRONTIER_PEN.capacity}${camp.breedIn > 0 ? `, an animal born in ${camp.breedIn} shift(s) for ${FRONTIER_PEN.hayPerBirth} hay` : ''}`
      : '';
    lines.push(
      `${camp.deep ? 'Deep camp' : 'Camp'} ${camp.id} at ${camp.x},${camp.y}: level ${camp.level}, ring ${campRing(camp)}; ${camp.deep ? 'never upgraded' : up}${smelter}${lantern}${pen}${barracks}${defense}.`,
    );
  }
  lines.push('', ...mapLines(state), '');
  lines.push(
    'Map: two characters a square: what is on it, then its depth. ?? fog, -- out of range now.',
    '  m animal  " grass  T tree  A apple tree (a: no apples)  M maple (y: no sap)  H saw house  S sugar shack  C cider house  s sapling  N camp N\'s middle  + camp ground',
    '  . dirt  # stone  k clay  o coal  H hard rock  i iron  u copper  x crystal  R rubble  _ nothing left',
    '  ~ flooded  P pump on the water  * fire  D dragon',
  );
  const listed = listedSteps(session);
  if (listed.length > 0) {
    lines.push('', 'Choices:');
    if (state.tapsLeft > 0) {
      lines.push(
        `  tap X,Y on any lit square: ${usefulTaps(state)} squares would take or mine something now.`,
      );
    }
    const numbered = (s: FrontierStep, i: number): string => `${i + 1}) ${s}`;
    lines.push(`  ${listed.map(numbered).join('  ')}`);
    lines.push('  Also: "look X,Y" to see what a square is and what a tap would do.');
  }
  return lines.join('\n');
}

/** "5 grass for 1 coin" for each lot. */
function lotsText(lots: { item: string; count: number; coins: number }[]): string {
  return lots.map((l) => `${l.count} ${l.item} for ${l.coins}`).join(', ');
}

/** The price trends running, a line each. */
function trendLines(state: FrontierState): string[] {
  return trendsNow(state).map(
    (t) =>
      `  Trend, today only: ${t.item} is ${t.up ? `in demand (sells x${FRONTIER_TRENDS.upSellTimes}, costs x${FRONTIER_TRENDS.upBuyTimes}, contracts +${FRONTIER_TRENDS.contractUpPercent}%)` : `plentiful (sells for 1/${FRONTIER_TRENDS.downSellTimes}, contracts ${FRONTIER_TRENDS.contractDownPercent}%)`}.`,
  );
}

/** A buyer's name: "The Builder". */
function buyerName(id: string): string {
  return FRONTIER_BUYERS.find((b) => b.id === id)?.name ?? id;
}

/** The phase, its goal, the contract held, and contracts done. */
function goalLines(state: FrontierState): string[] {
  const phase = runPhase(state);
  const goal = FRONTIER_PHASES[phase - 1] ?? { title: '', next: '' };
  const lines = [`Phase ${phase} of 5: ${goal.title}. Next: ${goal.next}`];
  const held = heldContracts(state);
  lines.push(`Contracts held: ${held.length} of ${contractLimit(state)} (your best camp's level).`);
  for (const c of held) {
    const ready = deliverRefusal(state, c.id) === null ? ` READY: "deliver ${c.id}".` : '';
    lines.push(
      `  Contract ${c.id}: ${c.name} (tier ${c.tier}, ${buyerName(c.buyer)}, +${contractRapport(state, c.id)} rapport): ${stacksText(c.asks)} for ${contractPay(state, c.id)} coins today (${contractTiming(state, c).text}).${ready} "drop ${c.id}" gives it up.`,
    );
  }
  for (const e of state.emergencies) {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === e.contract);
    if (def === undefined) continue;
    const ready =
      emergencyRefusal(state, e.contract) === null ? ` READY: "urgent ${e.contract}".` : '';
    lines.push(
      `  URGENT ${e.contract}: ${FRONTIER_BUYERS.find((b) => b.id === e.buyer)?.name ?? 'A buyer'} needs ${stacksText(def.asks)} by shift ${e.due} for ${emergencyPay(e.contract)} coins.${ready}`,
    );
  }
  const met = FRONTIER_BUYERS.filter((b) => state.rapport[b.id] > 0);
  if (met.length > 0) {
    lines.push(
      `Buyers: ${met.map((b) => `${b.name} ${tierName(state.rapport[b.id])} (${nextTierText(state.rapport[b.id])})`).join('; ')}.`,
    );
  }
  const done = state.contractsDone;
  if (done.some((n) => n > 0)) {
    lines.push(
      `Contracts done: tier 1 ${done[0] ?? 0}, tier 2 ${done[1] ?? 0}, tier 3 ${done[2] ?? 0}.`,
    );
  }
  return lines;
}

/** The market: open today, with its prices, or when it opens next. */
function marketLines(state: FrontierState): string[] {
  if (state.status !== 'active') return [];
  if (!marketIsOpen(state)) {
    return [
      `Market: opens after the night before shift ${nextMarketShift(state)} (every ${marketEvery(state)} shifts with your best camp).`,
    ];
  }
  return [
    'Market: OPEN, before the day. "sell ITEM N" or "buy ITEM N" trades N lots, "take ID" a contract, "fill ID" fills one at once',
    '  from your store, "deliver ID" delivers one held, "urgent ID" an emergency need; no taps. "leave" starts the day.',
    // Today's lots, with the price trends (trends.ts).
    `  Sell (coins a lot): ${lotsText(FRONTIER_MARKET.sellPrices.map((l) => lotNow(state, 'sell', l.item) ?? l))}.`,
    `  Buy (coins a lot): ${lotsText(FRONTIER_MARKET.buyPrices.filter((l) => lotIsOpen(state, l)).map((l) => lotNow(state, 'buy', l.item) ?? l))}.`,
    ...trendLines(state),
    ...contractBoard(state).map(
      (c) =>
        `  Contract "${fillRefusal(state, c.id) === null ? 'fill' : 'take'} ${c.id}" (tier ${c.tier}, ${c.name}, ${buyerName(c.buyer)}): ${stacksText(c.asks)} for ${contractPay(state, c.id)} coins.`,
    ),
  ];
}

/** How many squares a tap would take or mine something on now. */
function usefulTaps(state: FrontierState): number {
  let count = 0;
  for (let y = 0; y < state.cube.size.y; y += 1) {
    for (let x = 0; x < state.cube.size.x; x += 1) {
      const kind = previewTap(state, x, y).kind;
      if (kind === 'mined' || kind === 'harvested') count += 1;
    }
  }
  return count;
}

/** "look X,Y": what square (x, y) is, as far as the player can know, and what a tap would do. */
export function lookText(session: FrontierSession, x: number, y: number): string {
  const state = session.state;
  const size = state.cube.size;
  if (x < 0 || y < 0 || x >= size.x || y >= size.y) return `${x},${y} is off the map.`;
  const sight = sightMap(state)[x + size.x * y] ?? 'fog';
  if (sight === 'fog') return `${x},${y}: fog. Nothing is known of it.`;
  if (sight === 'greyed')
    return `${x},${y}: out of range now (no camp lights it). It cannot be mined.`;
  const depth = depthAt(state.cube, x, y);
  const code = topBlockAt(state.cube, x, y);
  const parts = [`${x},${y}: depth ${depth}`];
  if (depth < size.z) {
    const needs = levelNeededFor(code);
    const tool = toolNeededFor(code);
    const how =
      needs !== null
        ? `a level ${needs} camp mines it`
        : tool !== null
          ? `any camp mines it with a ${toolName(tool)}`
          : 'nothing mines it';
    parts.push(`top block ${blockDefByCode(code).name} (${how})`);
  }
  const i = x + size.x * y;
  const feature = state.features[i];
  if (feature === GRASS) parts.push('grass on it');
  if (feature === TREE) parts.push('a tree on it');
  if (feature === APPLE_TREE) parts.push(`an apple tree with ${state.apples[i] ?? 0} apple(s)`);
  if (feature === MAPLE_TREE) parts.push(`a maple tree with ${state.apples[i] ?? 0} sap`);
  const building = buildingAt(state, x, y);
  if (building !== null)
    parts.push(
      building.kind === 'sawHouse'
        ? 'a saw house'
        : building.kind === 'ciderHouse'
          ? 'a cider house'
          : 'a sugar shack',
    );
  const stump = state.stumps[i] ?? NO_FEATURE;
  if (stump !== NO_FEATURE) {
    const tree =
      stump === APPLE_TREE ? 'an apple tree' : stump === MAPLE_TREE ? 'a maple tree' : 'a tree';
    const what = state.planted[i] === true ? 'a sapling' : 'a stump';
    parts.push(`${what}: ${tree} grows in ${state.regrowIn[i] ?? 0} shift(s)`);
  }
  if ((state.grassIn[i] ?? -1) >= 0) {
    parts.push(
      `cut grass: it grows back in ${state.grassIn[i] ?? 0} shift(s) if grass grows beside it`,
    );
  }
  if (animalAt(state, x, y) !== null) parts.push('an animal on it');
  if (state.hazards.dragons.some((d) => d.x === x && d.y === y))
    parts.push('a dragon on it (a tap with a sword drives it off)');
  if (state.hazards.fires[i] === true) parts.push('on fire (a tap puts it out)');
  if (state.hazards.flooded[i] === true) {
    const pumped = state.hazards.pumps.some((p) => p.x === x && p.y === y);
    parts.push(pumped ? 'flooded, with a pump draining it' : 'flooded');
  }
  const camp = campAt(state.camps, x, y);
  if (camp !== null) parts.push(`camp ${camp.id}'s ground`);
  const tap = frontierTap(state, x, y);
  const would =
    tap.kind === 'dragon'
      ? 'a tap does nothing to the dragon'
      : tap.kind === 'fire'
        ? 'a tap would put the fire out'
        : tap.kind === 'pump'
          ? `a tap would ${tap.pump === 'set' ? 'set a pump' : 'pick up the pump'}`
          : tap.kind === 'mined' || tap.kind === 'harvested'
            ? `a tap would ${TAP_VERBS[tap.harvest ?? 'mined'] ?? 'take'} it, for ${stacksText(tap.gain) || 'nothing'}`
            : `a tap would do nothing: ${refusalText(tap.kind === 'refused' ? tap.refusal : tap.kind)}`;
  const place = placeRefusal(state, x, y);
  parts.push(would, place === null ? 'a camp could go here' : `no camp here (${place})`);
  return `${parts.join('; ')}.`;
}

// ----- The command line -----

export interface FrontierCliOptions {
  help: boolean;
  interactive: boolean;
  seed: number | null;
  logPath: string | null;
  replayPath: string | null;
  /** The choices of `--do`, split at the semicolons. */
  choices: string[];
}

/** Read the arguments. Throws an `Error` with a message for the user on a bad one. */
export function parseFrontierArgs(args: string[]): FrontierCliOptions {
  const options: FrontierCliOptions = {
    help: false,
    interactive: false,
    seed: null,
    logPath: null,
    replayPath: null,
    choices: [],
  };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const value = (): string => {
      const v = args[i + 1];
      if (v === undefined) throw new Error(`${arg ?? ''} needs a value`);
      i += 1;
      return v;
    };
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--interactive' || arg === '-i') options.interactive = true;
    else if (arg === '--seed') {
      const v = value();
      if (!/^\d+$/.test(v)) throw new Error(`--seed must be a whole number, but is ${v}`);
      options.seed = Number(v);
    } else if (arg === '--log') options.logPath = value();
    else if (arg === '--replay') options.replayPath = value();
    else if (arg === '--do')
      options.choices = value()
        .split(';')
        .map((c) => c.trim())
        .filter((c) => c !== '');
    else throw new Error(`unknown argument ${arg ?? ''}`);
  }
  return options;
}

/** The run to play: from the log file if it exists, else a new one on the seed (or a random seed). */
export function openFrontierSession(options: FrontierCliOptions): {
  session: FrontierSession;
  notes: string[];
} {
  if (options.logPath !== null && existsSync(options.logPath)) {
    const log = logFrom(readFileSync(options.logPath, 'utf8'));
    if (log.engineVersion !== ENGINE_VERSION) {
      throw new Error(
        `the log was played on engine ${log.engineVersion}; this is engine ${ENGINE_VERSION}`,
      );
    }
    if (options.seed !== null && options.seed !== log.seed) {
      throw new Error(`the log is on seed ${log.seed}, not ${options.seed}`);
    }
    return {
      session: sessionFromLog(log),
      notes: [`Carrying on the run in ${options.logPath} (${log.steps.length} steps).`],
    };
  }
  // A random seed is fine here: this is the tool, not the engine.
  const seed = options.seed ?? Math.floor(Math.random() * 1_000_000);
  return { session: newFrontierSession(seed), notes: [] };
}

/** Take typed choices in order, stopping at the first that is refused or not understood. */
export function takeFrontierChoices(
  session: FrontierSession,
  choices: string[],
): { session: FrontierSession; lines: string[]; refused: string | null; taken: number } {
  let s = session;
  const lines: string[] = [];
  let taken = 0;
  for (const choice of choices) {
    const look = /^look (\d+)[ ,]+(\d+)$/.exec(choice.trim().toLowerCase());
    if (look !== null) {
      lines.push(lookText(s, Number(look[1]), Number(look[2])));
      continue;
    }
    const step = stepOf(choice, listedSteps(s));
    if (step === null) {
      return { session: s, lines, refused: `"${choice}" is not a choice. ${USAGE_HINT}`, taken };
    }
    const result = act(s, step);
    if (result.refused !== null) {
      return { session: s, lines, refused: `"${choice}": ${result.refused}`, taken };
    }
    s = result.session;
    lines.push(...result.lines);
    taken += 1;
  }
  return { session: s, lines, refused: null, taken };
}

const USAGE_HINT = 'Run "npm run play -- --help" for usage and the rules.';

/** Everything but the interactive prompt: help, replay, and one-shot choices. */
export function runFrontierCli(args: string[]): { output: string; exitCode: number } {
  let options: FrontierCliOptions;
  try {
    options = parseFrontierArgs(args);
  } catch (error) {
    return { output: `play: ${(error as Error).message}\n${USAGE_HINT}`, exitCode: 1 };
  }
  if (options.help) {
    return { output: frontierHelpText(), exitCode: 0 };
  }
  try {
    if (options.replayPath !== null) {
      const log = logFrom(readFileSync(options.replayPath, 'utf8'));
      const state = replayFrontier(log.seed, log.steps);
      const session = sessionFromLog(log);
      return {
        output: `${frontierView(session)}\n\nReplayed ${log.steps.length} steps on seed ${log.seed}. Hash ${hashFrontier(state)}.`,
        exitCode: 0,
      };
    }
    const opened = openFrontierSession(options);
    const result = takeFrontierChoices(opened.session, options.choices);
    if (options.logPath !== null && (result.taken > 0 || !existsSync(options.logPath))) {
      saveFrontierLog(options.logPath, result.session.log);
    }
    const out = [...opened.notes, ...result.lines];
    if (result.refused !== null) out.push(result.refused);
    out.push(frontierView(result.session));
    return { output: out.join('\n'), exitCode: result.refused === null ? 0 : 1 };
  } catch (error) {
    return { output: `play: ${(error as Error).message}`, exitCode: 1 };
  }
}
