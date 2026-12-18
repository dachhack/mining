// UI lab 2 (issue #118): fog of war around camps, with camps you place and
// upgrade.
//
// Built on Lab 1: the same blocks, shadows, tap-to-mine, level rule and
// counter, drawn with the same code (labDraw.ts, labDom.ts, labGestures.ts).
// Lab 2 adds:
//
// - fog: only squares inside a camp's ring are lit and can be mined; squares
//   lit once but out of range now are greyed; the rest is dark;
// - camps: a 3 x 3 base with a tent on it; tap one to see its level, ring and what
//   it mines, and to upgrade it;
// - a camp tool (or a long press on a lit square) to place a new camp,
//   showing its cost and the ring it would light before you confirm.
//
// The rules are in campWorld.ts; this file only draws and reacts to taps.
// It never edits a world: it replaces it with the one campWorld returns.
//
// The map never moves: the panel under it (the "tray") has a fixed height,
// and opening the camp tool or a camp's panel only swaps what is inside it.

import { BLOCKS, blockDefByCode, ITEMS } from '../../data';
import type { ItemId, ItemStack } from '../../data';
import {
  FRONTIER_AXE,
  FRONTIER_CROPS,
  FRONTIER_MINERS,
  FRONTIER_WORK_CAMPS,
  FRONTIER_SURFACE,
  FRONTIER_DEEP_CAMP,
  FRONTIER_BARRACKS,
  FRONTIER_BARRICADE,
  FRONTIER_GUARD,
  FRONTIER_DOG,
  FRONTIER_DOGS,
  FRONTIER_TROOPS,
  HIRED_KINDS,
  TROOP_KINDS,
  FRONTIER_DEFENSE,
  FRONTIER_DEFENSE_MIN_LEVEL,
  FRONTIER_DRAGON,
  FRONTIER_DRILL,
  FRONTIER_LANTERN,
  FRONTIER_ENCOUNTER,
  FRONTIER_MARKET,
  FRONTIER_PEN,
  FRONTIER_PHASES,
  FRONTIER_PICKAXE,
  FRONTIER_PUMP,
  FRONTIER_FEATS,
  FRONTIER_HEIRLOOMS,
  FRONTIER_TREASURE,
  FRONTIER_BLAST,
  FRONTIER_WATCH_TOWER,
  FRONTIER_RAID,
  FRONTIER_STAGES,
  FRONTIER_RUN,
  FRONTIER_SAPLINGS,
  FRONTIER_SAW_HOUSE,
  FRONTIER_SMELTER,
  FRONTIER_STEEL_DRILL,
  FRONTIER_AUGER,
  FRONTIER_CAMP_PLACE,
  FRONTIER_CONTRACTS,
} from '../../data/frontier';
import type { FrontierContractDef, FrontierLot, TroopKind } from '../../data/frontier';
import { FRONTIER_BUYERS, FRONTIER_RAPPORT } from '../../data/buyers';
import type { BuyerId } from '../../data/buyers';
import {
  buyerOf,
  buyerSays,
  cheapChoices,
  cheapLabel,
  heartsText,
  nextTierText,
  tierName,
} from './buyerText';
import { LAB_ITEMS, LAB_NEW_CAMP_COST } from '../../data/labCamps';
import type { HigherNeighbour, SquareDirection } from '../../engine';
import {
  BUILDING_COSTS,
  SQUARE_STEPS,
  emergencyPay,
  emergencyRapport,
  contractRapport,
  isBuildingKind,
  isWorkCamp,
  areaCost,
  buildingFootprint,
  campReach,
  campUpkeep,
  tapsPerShift,
  contractBoard,
  anyDeliverable,
  contractLimit,
  contractPay,
  lotNow,
  trendOf,
  trendsNow,
  contractStage,
  contractsDelivered,
  gloryOf,
  standingOf,
  heldContracts,
  loadFrontier,
  mostLots,
  ownsUseful,
  lotIsOpen,
  runPhase,
  previewTap,
  refundOf,
  buildingWorth,
  marauderDef,
  campRefund,
  barracksFor,
  campTroops,
  letGoRefund,
  suggestedHomes,
  saveFrontier,
} from '../../engine';
import type {
  BuildingKind,
  DragonAttack,
  FrontierBuilding,
  FrontierEmergency,
  TradeSide,
  CampTroop,
} from '../../engine';
import { randomSeed } from '../previewSession';
import { CAMP_LOOK, CAMP_MARKS } from './campLook';
import {
  campWorldOf,
  barracksRefusal,
  buildCampBarracks,
  guardRefusal,
  hireCampGuard,
  deployRefusal,
  deploySquares,
  deployGuard,
  moveRefusal,
  troopPath,
  troopReach,
  stepTroop,
  unmoveRefusal,
  takeBackMove,
  strikePreview,
  strikeSquares,
  marauderPlan,
  strikeRefusal,
  strikeWith,
  dragonStrikeRefusal,
  strikeDragonWith,
  takeDragonNews,
  toFrontier,
  endRound,
  endShift,
  turnRefusal,
  campAt,
  campRadius,
  campRing,
  campTap,
  canAfford,
  addedNamesAt,
  minesText,
  newCampWorld,
  newCombatPlaytest,
  newlyCovered,
  buildCampSmelter,
  loadCampSmelter,
  loadSmelterPlan,
  loadSmelterRefusal,
  smelterKitRefusal,
  upgradeCampSmelter,
  hangCampLantern,
  lanternRefusal,
  towerRefusal,
  buildCampTower,
  blastRefusal,
  blastPreview,
  removeBuildingRefusal,
  removeCampBuilding,
  deepUpgradeRefusal,
  upgradeCampDeep,
  sinkRefusal,
  sinkCost,
  sinkCampGround,
  blastCampSquare,
  campProspects,
  demolishCamp,
  demolishRefusal,
  footprintOf,
  makeCampRecipe,
  makeRefusal,
  contractCamp,
  contractRefusal,
  penCamp,
  penRefusal,
  foundationDepthOf,
  buildCampDefense,
  defenseRefusal,
  closeCampMarket,
  plantCamp,
  plantRefusal,
  buildCampBuilding,
  buildRefusal,
  digAreaPreview,
  digAreaRefusal,
  digCampArea,
  hireAtCamp,
  hireCampRefusal,
  fillCampSquare,
  fillSquareRefusal,
  nextMarketShift,
  smelterRefusal,
  tradeCamp,
  tradeRefusal,
  placeCamp,
  PREPARED_LAB2_KEY,
  placeRefusal,
  replayCampSteps,
  sightMap,
  upgradeCamp,
  upgradeCostFrom,
} from './campWorld';
import type {
  Camp,
  CampStep,
  CampTurn,
  CampWorld,
  PlaceRefusal,
  ShiftReport,
  Sight,
} from './campWorld';
import { centredLabCamera, clampLabCamera, rowsOf } from './labCamera';
import type { LabCamera, ViewSize } from './labCamera';
import { blockIcon, button, element, labCounter, labKey, labTopBar, showKey } from './labDom';
import {
  cueLoop,
  drawBlockSquare,
  drawFloatingLabel,
  drawMinedCue,
  drawRefusedCue,
  prepareCanvas,
  squareBox,
} from './labDraw';
import type { SquareBox } from './labDraw';
import { attachLabGestures } from './labGestures';
import type { LabGestures } from './labGestures';
import { LAB_LOOK, LAB_MARKS } from './labLook';
import { topBlocksOf } from './labWorld';
import { APPLE_TREE, GRASS, MAPLE_TREE, NO_FEATURE, TREE, isTree } from './surface';
import type { Animal } from './surface';
import { healingOf, readyTroops, troopsAt, troopsOf } from '../../engine';
import type { FrontierDragon, FrontierTrend, FrontierTroop } from '../../engine';
import {
  clayTexture,
  drawAnimal,
  drawAppleTree,
  drawMapleTree,
  drawForest,
  drawSapling,
  drawStump,
  drawGrass,
  featureSwatch,
  labItemIcon,
} from './surfaceArt';
import { resourceEntries } from './resources';
import { PINS_KEY, labRecipes, parsePins, recipeById } from './recipes';
import type { Recipe } from './recipes';
import { emptyHistory, noteAction, undoCount, undoLast } from './undoHistory';
import type { UndoHistory } from './undoHistory';
import { shadowEdges, steepEdges } from './shadows';
import {
  drawCampWall,
  drawDefenseTag,
  drawDragon,
  drawFire,
  drawPump,
  drawWater,
  drawDragonPointer,
  drawMarauder,
  drawMarauderPointer,
} from './hazardArt';
import { itemInfo } from './itemInfo';
import {
  drawMushroom,
  drawSawHouse,
  drawSugarShack,
  drawCiderHouse,
  drawProspector,
  drawBarricade,
  drawBridge,
  drawTrench,
  drawWorkCamp,
  mushroomLook,
} from './buildingArt';
import { drawCrop } from './cropArt';
import { showNight } from './night';
import { nightLines } from './nightText';
import { raidText } from './raidText';
import { dragonCard, raidCard } from './battleCard';
import type { BattleCard } from './battleCard';
import { unfedText } from './unfedText';
import type { SpriteName } from './art';
import {
  SHEEP_LOOKS,
  artUrl,
  drawIcon,
  DRAGON_LOOKS,
  FROST_DRAGON_LOOK,
  MARAUDER_LOOKS,
  SPRITE_ROWS,
  drawSprite,
  iconsSettled,
  loadIcons,
  loadSprites,
  MUSHROOM_ICONS,
} from './art';
import { penFull, readyText, smelterState } from './campReady';
import type { IconName } from './art';
import { runSummary, showRunEnd } from './runEnd';
import type { RunEnd } from './runEnd';
import { prospectText, prospectsText } from './prospectText';
import { showStory, showMoment } from './story';
import {
  ROTATING_TIPS,
  TUTORIAL_STEPS,
  TUTORIAL_TIPS,
  nextTip,
  tipsDue,
  tutorialStep,
} from './tutorial';
import type { TutorialFacts, TutorialTarget } from './tutorial';
import type { Night } from './night';
import { GAME_TITLE, GAME_VERSION } from '../version';
import { CHANGE_LOG, HOW_TO_PLAY } from './changeLog';
import { createPerfLog } from './perfLog';
import type { FrameKind } from './perfLog';
import { contractTiming } from './contractTiming';

const HINT = 'Tap to gather and dig · tap a camp to upgrade it';
/** Said when the combat playtest starts (Options). */
const COMBAT_PLAYTEST_HINT = '⚔️ Combat playtest: End shift brings a fight.';
const STEEP_HINT = 'Too steep: mine the higher blocks around it first.';
const BOTTOM_HINT = 'Nothing left to mine here: this is the bottom.';
/** A face for each kind of troop, on buttons and in hints. */
const TROOP_FACES: Record<TroopKind, string> = {
  guard: '⚔️',
  archer: '🏹',
  knight: '🛡️',
  dog: '🐕',
};

/** What the line under the map says after a tap that took something from the surface. */
const HARVEST_HINTS = {
  grass: 'Grass cut. The ground under it can be dug now.',
  felled: 'Tree felled. The ground under it can be dug now.',
  apple: 'An apple picked. Empty trees regrow their apples after a while.',
  sap: 'Sap tapped. Boil it into syrup at a sugar shack.',
  mushroom: 'A mushroom picked. Sell it, or fill a mushroom contract.',
  crop: 'Harvested. The soil is bare again: sow another seed (one may have come with it).',
  caught: 'Animal caught!',
};
const GREYED_HINT = 'Out of range now: put a camp nearby to mine here.';
const PLANT_HINT = `Tap bare dirt: trees in ${FRONTIER_SAPLINGS.saplingGrowShifts} shifts, apple and maple trees in ${FRONTIER_SAPLINGS.appleSaplingGrowShifts}.`;
/** What the 🌱 tool plants, in its order: saplings, then seeds (owner, after the 0.19.0 build). */
const PLANTABLES: { item: string; label: string }[] = [
  { item: 'sapling', label: '🌲 Sapling' },
  { item: 'appleSapling', label: '🍎 Apple' },
  { item: 'mapleSapling', label: '🍁 Maple' },
  { item: 'wheatSeed', label: '🌾 Wheat' },
  { item: 'cornSeed', label: '🌽 Corn' },
  { item: 'carrotSeed', label: '🥕 Carrot' },
  { item: 'potatoSeed', label: '🥔 Potato' },
];
/** What the planting line says for `item`. */
function plantHint(item: string): string {
  const crop = FRONTIER_CROPS.find((c) => c.seed === item);
  if (crop === undefined) return PLANT_HINT;
  return `Tap bare dirt: ripe in ${crop.growShifts} shifts, then tap it for ${crop.yield} ${itemName(crop.crop).toLowerCase()}.`;
}
/** Why a sapling cannot be planted, for the hint (progression PR 3). */
const PLANT_REFUSALS: Record<string, string> = {
  noTaps: 'No taps left this shift: tap End shift to carry on.',
  over: 'This run is over. Start another from the button at the top right.',
  cost: 'You have none of those left.',
  notShown: 'Plant only inside a camp’s ring.',
  camp: 'Not on a camp’s ground.',
  animal: 'An animal stands there.',
  ground: 'Saplings grow only on surface dirt that was never dug.',
  occupied: 'Something grows or stands there already.',
};
/** How far a saw house reaches: a level-1 camp's ring (owner, after the 0.17.0 build). */
const SAW_REACH = campRadius(FRONTIER_SAW_HOUSE.radiusOfLevel);
const FILL_HINT = 'Tap a dug square to fill it 1 level. Free.';
/** Why a square cannot be filled, for the hint. */
const FILL_REFUSALS: Record<string, string> = {
  noTaps: 'No taps left this shift: tap End shift to carry on.',
  over: 'This run is over. Start another from the button at the top right.',
  notShown: 'Fill only inside a camp’s ring.',
  surface: 'Nothing to fill: that ground was never dug.',
  camp: 'Not on a camp’s ground.',
  building: 'A building stands there.',
  hazard: 'Not on water, fire or a dragon.',
  neighbourDeeper: 'Too high: fill the deeper squares beside it first.',
};
/** The one-square buildings the 🔨 tool builds, in its order: name, icon, and what it does. */
const BUILDINGS: { kind: BuildingKind; name: string; short: string; icon: string; does: string }[] =
  [
    {
      kind: 'sawHouse',
      name: 'Saw house',
      short: 'Saw',
      icon: '🪚',
      does: `+${FRONTIER_SAW_HOUSE.bonus} wood a tree within ${SAW_REACH}.`,
    },
    {
      kind: 'sugarShack',
      name: 'Sugar shack',
      short: 'Shack',
      icon: '🍁',
      does: 'Boils maple sap into syrup.',
    },
    {
      kind: 'ciderHouse',
      name: 'Cider house',
      short: 'Cider',
      icon: '🍎',
      does: 'Presses apples into cider.',
    },
    {
      kind: 'prospector',
      name: 'Prospector’s hut',
      short: 'Prospect',
      icon: '🧭',
      does: 'Points at the nearest treasure, gem or rare ore out of sight. Tap it to ask.',
    },
    // Fieldworks against marauders (encounters PR 3).
    {
      kind: 'barricade',
      name: 'Barricade',
      short: 'Barricade',
      icon: '🚧',
      does: `Marauders go round it, or spend ${FRONTIER_BARRICADE.hits} strikes breaking it.`,
    },
    {
      kind: 'trench',
      name: 'Trench',
      short: 'Trench',
      icon: '🕳️',
      does: 'A marauder that steps in stops for the round.',
    },
    // Work camps (owner, after the 0.20.0 build), one square like the others.
    {
      kind: 'lumberCamp',
      name: 'Lumberjack camp',
      short: 'Lumber',
      icon: '🪓',
      does: 'Next to a saw house. Lumberjacks fell a tree each a night.',
    },
    {
      kind: 'farmCamp',
      name: 'Farm camp',
      short: 'Farm',
      icon: '🚜',
      does: 'Farmers harvest every ripe crop in reach each night.',
    },
    {
      kind: 'hermitCamp',
      name: 'Hermit camp',
      short: 'Hermit',
      icon: '🛖',
      does: 'Gatherers take apples, sap and mushrooms in reach each night.',
    },
  ];
/** The building of kind `kind`'s entry in BUILDINGS. */
function buildingInfo(kind: BuildingKind): {
  name: string;
  short: string;
  icon: string;
  does: string;
} {
  return (
    BUILDINGS.find((b) => b.kind === kind) ?? { name: kind, short: kind, icon: '🏠', does: '' }
  );
}
/** Why a building cannot be built, for the hint. */
const BUILD_REFUSALS: Record<string, string> = {
  noTaps: 'No taps left this shift: tap End shift to carry on.',
  over: 'This run is over. Start another from the button at the top right.',
  cost: 'Not enough to build it.',
  notShown: 'Build only inside a camp’s ring.',
  camp: 'Not on a camp’s ground.',
  occupied: 'A building stands there already.',
  ground: 'Only on surface ground that was never dug.',
  growing: 'Something grows there: clear it first.',
  animal: 'An animal stands there.',
  hazard: 'Not on water, fire or a dragon.',
  sawHouse: 'A lumberjack camp must touch a saw house.',
};
/** Why a worker or a horse cannot be hired at a work camp, for its button. */
const HIRE_REFUSALS: Record<string, string> = {
  noTaps: 'No taps left this shift.',
  over: 'This run is over.',
  full: 'This camp holds as many as it can.',
  horse: 'The next lumberjack needs a horse first.',
  noHorses: 'No horses here.',
  cost: 'Not enough coins.',
  none: 'No camp here.',
};
const PLACE_HINT = 'Tap the middle of a flat, lit 3 × 3 patch for the new camp.';
const PLACE_CHOSEN_HINT = 'Tap Place camp to build here, or tap another spot.';
// The deep camp's own words (owner, after the 0.29.0 build: "Can't place the
// deep camp": the camp's hint asked for a flat patch, which a deep camp does not need).
const PLACE_DEEP_HINT = `Tap a lit square at depth ${FRONTIER_DEEP_CAMP.minDepth} or more for the deep camp.`;
const PLACE_DEEP_CHOSEN_HINT = 'Tap Place deep to build here, or tap another spot.';
const NOT_LEVEL_TEXT = 'Ground not level: a camp needs a flat 3 × 3.';
const DEMOLISH_FIRST = 'Build another camp that covers this one first.';
const NO_TAPS_HINT = 'No taps left this shift: tap End shift to carry on.';
const OVER_HINT = 'This run is over. Start another from the button at the top right.';
const CLOSE_CONFIRM_MS = 3000;
/** Where the tutorial's step is kept (tutorial.ts): {"step": 2, "dugArea": false}, or nothing before it starts. */
const TUTORIAL_KEY = 'mining-game.tutorial';
/** Where the tip the ? is on is kept (tutorial.ts, ROTATING_TIPS): a number. */
const TIP_AT_KEY = 'mining-game.tipAt';
/** Where the ids of the tips already shown are kept (tutorial.ts). */
const TIPS_KEY = 'mining-game.tips';

/** Where the tutorial stands: its step (TUTORIAL_STEPS.length or more: over), and whether a hold dig has been done. */
interface TutorialState {
  step: number;
  dugArea: boolean;
  /** True while the card is minimized into the ? (owner, after the 0.27.0 build). */
  min?: boolean;
}

/** `key`'s JSON from the phone's storage, or `null` (nothing kept, bad JSON, or no storage). */
function loadJson(key: string): unknown {
  try {
    const text = window.localStorage.getItem(key);
    return text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

/** Where the choice of the map-alone view is kept. */
const WIDE_KEY = 'mining-game.wide';
/** Where it is kept whether the performance log is on (perfLog.ts). */
const PERF_KEY = 'mining-game.perf';

/** Keep `value` as JSON under `key`; nothing happens without storage. */
function saveJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // No storage (private mode): it is just not kept.
  }
}

/** The tutorial as kept, or `null` if it has never started. */
function loadTutorial(): TutorialState | null {
  const kept = loadJson(TUTORIAL_KEY);
  if (typeof kept !== 'object' || kept === null) return null;
  const { step, dugArea, min } = kept as { step?: unknown; dugArea?: unknown; min?: unknown };
  return typeof step === 'number' ? { step, dugArea: dugArea === true, min: min === true } : null;
}

/** The ids of the tips already shown. */
function loadTips(): string[] {
  const kept = loadJson(TIPS_KEY);
  return Array.isArray(kept) ? kept.filter((id): id is string => typeof id === 'string') : [];
}

/** How long an accomplishment's toast stays, in milliseconds. */
const FEAT_TOAST_MS = 4500;
/** Where the best glory of any run is kept (accomplishments). */
const BEST_GLORY_KEY = 'mining-game.bestGlory';

/** The best glory of any run on this phone, or 0. */
function loadBestGlory(): number {
  try {
    const n = Number(window.localStorage.getItem(BEST_GLORY_KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Keep `glory` if it beats the best so far. */
function saveBestGlory(glory: number): void {
  try {
    if (glory > loadBestGlory()) window.localStorage.setItem(BEST_GLORY_KEY, String(glory));
  } catch {
    // No storage (private mode): the best is just not kept.
  }
}

/** Where the game keeps its run (plan B1). */
export const RUN_KEY = 'mining-game.run';

/** A dragon's attack in its encounter (dragons.ts), in one short sentence for the hint. */
function dragonText(attack: DragonAttack): string {
  if (attack.kind === 'camp') {
    const lost = attack.upgradesLost ?? 0;
    return `🐉 A dragon set camp ${attack.campId ?? ''} on fire${lost > 0 ? ' and tore down an upgrade' : ''}! Tap the fire to put it out.`;
  }
  if (attack.kind === 'eat') return `🐉 A dragon ate an animal at ${attack.x}, ${attack.y}.`;
  if (attack.kind === 'pen')
    return `🐉 A dragon ate an animal from camp ${attack.campId ?? ''}'s pen!`;
  return `🐉 A dragon set ${attack.x}, ${attack.y} on fire.`;
}

/** What End shift did, in one short line for the hint. */
function shiftText(report: ShiftReport, turn: CampTurn): string {
  const paid = report.paid.map((s) => `${s.count} ${itemName(s.item).toLowerCase()}`).join(', ');
  const lacking = report.unpaid.map((s) => s.item).join(' or ');
  const start = `Shift ${report.shift} of ${FRONTIER_RUN.shifts} over`;
  // The last shift (progression plan section 7): the coins held are the score.
  const born =
    report.born > 0
      ? ` ${report.born === 1 ? 'An animal was' : `${report.born} animals were`} born in a pen.`
      : '';
  // Hazards (docs/plans/hazards.md): what the night brought.
  const rain =
    report.rainFilled > 0
      ? ` Rain 🌧 washed soil into ${report.rainFilled} low ${report.rainFilled === 1 ? 'square' : 'squares'}.`
      : report.rained
        ? ' It rained 🌧.'
        : '';
  const pumped =
    report.drained > 0
      ? ` Pumps drained ${report.drained} flooded ${report.drained === 1 ? 'square' : 'squares'}${report.pumpsBack > 0 ? `; ${report.pumpsBack === 1 ? 'a pump is' : `${report.pumpsBack} pumps are`} back in your store` : ''}.`
      : '';
  // Water nobody pumped (owner: "Water should spread if you don't pump it").
  const spread =
    report.waterSpread > 0
      ? ` Water 💧 spread to ${report.waterSpread} more ${report.waterSpread === 1 ? 'square' : 'squares'}: set a pump.`
      : '';
  const burnt =
    report.burned > 0
      ? ` Fire 🔥 burned out ${report.burned} ${report.burned === 1 ? 'square' : 'squares'}${report.campUpgradesBurned > 0 ? `, and a camp lost ${report.campUpgradesBurned === 1 ? 'an upgrade' : `${report.campUpgradesBurned} upgrades`}` : ''}${report.fireSpread > 0 ? `; it spread to ${report.fireSpread} more: put them out` : ''}.`
      : '';
  // Its attack is played in rounds once it is morning (dragons.ts).
  const dragon = [
    report.dragonCame ? ' A dragon 🐉 flew in.' : '',
    report.dragonAttacks ? ' A dragon 🐉 attacks!' : '',
  ].join('');
  // The raid itself is played in rounds once it is morning (encounters).
  const coming = report.raidComing;
  const raided =
    coming === null
      ? ''
      : ` Marauders 🏴 are coming for camp ${coming.campId}: ${coming.strength} of them.`;
  // A cave troll (trolls.ts): it has smashed a block of the mine already.
  const troll =
    report.trollCame === null
      ? ''
      : ` A cave troll 🧌 smashed its way out of the mine, ${report.trollCame.depth} deep, and makes for camp ${report.trollCame.campId}!`;
  // Mushrooms (owner, after the 0.17.0 build) come up some nights after rain.
  const mushrooms =
    report.mushroomsCame > 0
      ? ` ${report.mushroomsCame === 1 ? 'A mushroom 🍄 came' : `${report.mushroomsCame} mushrooms 🍄 came`} up under the trees.`
      : '';
  const ripened =
    report.cropsRipened > 0
      ? ` ${report.cropsRipened === 1 ? 'A crop is' : `${report.cropsRipened} crops are`} ripe 🌾: tap to harvest.`
      : '';
  // The work camps (owner, after the 0.20.0 build).
  const work = [
    report.smelted.length > 0
      ? ` The smelters 🔥 made ${report.smelted.map((s) => `${s.count} ${itemName(s.item).toLowerCase()}`).join(' and ')}.`
      : '',
    report.workerWood > 0 ? ` Lumberjacks 🪓 brought in ${report.workerWood} wood.` : '',
    report.workerCrops > 0
      ? ` Farmers 🚜 harvested ${report.workerCrops} ${report.workerCrops === 1 ? 'crop' : 'crops'}.`
      : '',
    report.workerGathered > 0
      ? ` Gatherers 🛖 took ${report.workerGathered} apples, sap and mushrooms.`
      : '',
    // Which camp, what it needs, and what was short (unfedText.ts).
    unfedText(report.workCampsUnfed),
  ].join('');
  // Price trends, on market days only (owner, after the helmet-icon build:
  // "just say x is in demand this day and fetching higher prices").
  const trends = report.trendsStarted.map((t) => ` ${trendLine(t)}`).join('');
  const market = `${born}${rain}${mushrooms}${ripened}${work}${pumped}${spread}${burnt}${dragon}${raided}${troll}${trends}${report.marketOpens ? ' Market day: the market 🏪 is open.' : ''}`;
  if (turn.status === 'finished') {
    return `${start}. That was the last shift: the run is over.`;
  }
  if (report.unpaid.length > 0) {
    // Upkeep not paid costs taps of the next shift (owner, after the 0.22.0 build).
    const part = paid === '' ? '' : `paid ${paid}; `;
    return `${start}: ${part}no ${lacking}, so this shift has ${report.tapsLost} fewer taps.${market}`;
  }
  return `${start}: ${paid === '' ? 'nothing due' : `paid ${paid}`}.${market}`;
}

/**
 * A market day's price trend in one line, for the shift report, the market
 * and the goals card (owner, after the helmet-icon build: "just say x is in
 * demand this day and fetching higher prices. Contract values for that item
 * go up").
 */
function trendLine(trend: FrontierTrend): string {
  const name = itemName(trend.item);
  return trend.up
    ? `📈 ${name} is in demand today and fetching higher prices. Contracts for it pay more.`
    : `📉 ${name} is plentiful today and fetching lower prices. Contracts for it pay less.`;
}

/** What the place-camp tool says about a target the rules refuse. */
function placeRefusalText(refusal: PlaceRefusal): string {
  if (refusal === 'noTaps') return NO_TAPS_HINT;
  if (refusal === 'over') return OVER_HINT;
  if (refusal === 'notShown') return 'The 3 × 3 must be lit, inside a camp’s ring.';
  if (refusal === 'occupied') return 'It overlaps another camp.';
  if (refusal === 'notLevel') return NOT_LEVEL_TEXT;
  if (refusal === 'flooded') return 'The ground is flooded 💧: a pump must drain it first.';
  if (refusal === 'tooShallow')
    return `A deep camp's foundation levels the patch to its deepest square, which must be at depth ${FRONTIER_DEEP_CAMP.minDepth} or more: dig deeper first.`;
  if (refusal === 'animal')
    return 'An animal stands where the foundation would dig: catch it first.';
  if (refusal === 'tooDeep')
    return `Camps stand only in the top ${FRONTIER_CAMP_PLACE.maxDepth + 1} levels: this ground is dug too deep.`;
  return 'Not enough to build it yet: mine more first.';
}

/** A contract action, as a step (progression PR 5). */
type ContractStep =
  | { kind: 'takeContract'; id: string }
  | { kind: 'fillContract'; id: string; off?: number }
  | { kind: 'deliver'; id: string; off?: number }
  | { kind: 'deliverEmergency'; id: string; off?: number }
  | { kind: 'dropContract'; id: string };

/** Something drawn over the map for a short while. */
interface Effect {
  kind: 'mined' | 'refused' | 'tooHard' | 'ring';
  x: number;
  y: number;
  start: number;
  /** 'mined': "+1 Stone"; 'tooHard': "Needs Lv 2". */
  label: string;
  /** 'refused': the neighbours that are too high. */
  higher: HigherNeighbour[];
  /** 'ring': the ring spreads from this radius to `toRadius`, in squares. */
  fromRadius: number;
  toRadius: number;
}

/** What the tray under the map shows. */
type Mode =
  | { kind: 'idle' }
  | { kind: 'placing'; target: { x: number; y: number } | null }
  | { kind: 'camp'; id: number }
  // The recipe book is open in the tray.
  | { kind: 'book' }
  // The market's card is open (progression PR 1): only after a market day's night.
  | { kind: 'market' }
  // The goals card: the phase, its goal, and the contract held.
  | { kind: 'goals' }
  | { kind: 'options' }
  // Planting saplings: each tap on the map plants one `item` (progression PR 3).
  | { kind: 'planting'; item: string }
  // Building saw houses: each tap on the map builds one (owner, after the 0.17.0 build).
  // Building (a saw house or a sugar shack), or filling squares with dirt
  // ('dirt'): each tap on the map builds or fills one (owner, after the 0.17.0 build).
  // ('blast': each tap sets a blasting charge off; owner, at shift 79 of a run.)
  | { kind: 'building'; what: BuildingKind | 'dirt' | 'blast' }
  // A work camp's panel: its workers, reach and upkeep, and Hire (owner, after the 0.20.0 build).
  | { kind: 'workCamp'; x: number; y: number }
  // What can be placed (owner, UI rework: the Place button): camps, buildings, dirt, plants.
  | { kind: 'placeMenu' };

/** How long each kind of effect lasts, in milliseconds. */
function effectMs(kind: Effect['kind']): number {
  if (kind === 'mined') return LAB_LOOK.gainMs;
  if (kind === 'refused') return LAB_LOOK.refusedMs;
  if (kind === 'tooHard') return CAMP_LOOK.tooHardMs;
  return CAMP_LOOK.ringMs;
}

/** The display name of an item. */
/** What the market asks for a pump (hazards PR 2). */
function pumpCoins(): number {
  return FRONTIER_MARKET.buyPrices.find((l) => l.item === FRONTIER_PUMP.item)?.coins ?? 0;
}

function itemName(item: string): string {
  const lab = LAB_ITEMS[item];
  if (lab !== undefined) {
    return lab; // the lab's own items: wood, grass, apples, animals, clay
  }
  return item in ITEMS ? ITEMS[item as ItemId].name : item;
}

/** The "+2 Wood" label for what a tap gave. */
function gainText(gains: ItemStack[]): string {
  return gains.map((g) => `+${g.count} ${itemName(g.item)}`).join('  ');
}

/** The prepared world in localStorage, or `null` if there is none or it cannot be read. */
function loadPrepared(): CampWorld | null {
  try {
    const text = window.localStorage.getItem(PREPARED_LAB2_KEY);
    if (text === null) {
      return null;
    }
    // `as`: the shape is checked just below, field by field.
    const parsed = JSON.parse(text) as { seed?: unknown; steps?: unknown };
    if (typeof parsed.seed !== 'number' || !Array.isArray(parsed.steps)) {
      return null;
    }
    return replayCampSteps(parsed.seed, parsed.steps as CampStep[]);
  } catch {
    return null;
  }
}

function clearPrepared(): void {
  try {
    window.localStorage.removeItem(PREPARED_LAB2_KEY);
  } catch {
    // No storage: nothing to remove.
  }
}

/** The saved run of the game (plan B1), or `null` if there is none or it cannot be read. */
function loadRun(): CampWorld | null {
  try {
    const state = loadFrontier(window.localStorage.getItem(RUN_KEY));
    return state === null ? null : campWorldOf(state);
  } catch {
    return null; // no storage
  }
}

/**
 * Save the run (question 152: saved every shift). It is saved at the start
 * of each shift, so reopening the app carries on from there; taps since are
 * not kept, as Undo could take them back anyway.
 */
function saveRun(world: CampWorld): void {
  try {
    window.localStorage.setItem(RUN_KEY, saveFrontier(toFrontier(world)));
  } catch {
    // No storage, or it is full: the run goes on, unsaved.
  }
}

/** The pinned recipes saved last time, or the first pins (recipes.ts). */
function loadPins(): string[] {
  try {
    return parsePins(window.localStorage.getItem(PINS_KEY));
  } catch {
    return parsePins(null); // no storage: the first pins
  }
}

/** Save the pinned recipes, so they come back next time (owner, question 143). */
function savePins(pins: string[]): void {
  try {
    window.localStorage.setItem(PINS_KEY, JSON.stringify(pins));
  } catch {
    // No storage, or it is full: the pins still work until Lab 2 closes.
  }
}

/** Build Lab 2 inside `root`. `seed` opens that world; `null` picks a random one. */
export function mountCampLab(
  root: HTMLElement,
  seed: number | null,
  onBack: () => void,
  asGame = false,
): void {
  // As the game (plan B1), the run is loaded from its save, or a new one
  // started; a seed in the address starts a new run on that seed. As Lab 2
  // (the sandbox), nothing is saved, and a prepared world may be opened.
  const prepared = asGame ? null : loadPrepared();
  /** True while the world on screen is the prepared one (e2e tests only). */
  let isPrepared = prepared !== null;
  const saved = asGame && seed === null ? loadRun() : null;
  let world: CampWorld = prepared ?? saved ?? newCampWorld(seed ?? randomSeed(Math.random));
  if (asGame) {
    saveRun(world);
  }
  let tops: number[] = topBlocksOf(world.lab.state);
  let sights: Sight[] = sightMap(world);
  let camera: LabCamera = { x: 0, y: 0, cells: CAMP_LOOK.startCells };
  let effects: Effect[] = [];
  let mode: Mode = { kind: 'idle' };
  /**
   * The recipes pinned to the tray's top row, by id, in the order they were
   * pinned. They stay pinned through New world and Undo, and are saved, so
   * they come back when Lab 2 opens again (question 143).
   */
  let pins: string[] = loadPins();
  function setPins(next: string[]): void {
    pins = next;
    savePins(pins);
  }
  /** True while the placing tool places a deep camp, not a camp (progression PR 6). */
  let placingDeep = false;
  /** What the player did, to undo it (undoHistory.ts). A new world starts with none. */
  let history: UndoHistory = emptyHistory(world);
  /**
   * Where each animal was before the last End shift, and when (screen time,
   * in milliseconds): it slides across from there (A4: animals move only
   * when a shift ends).
   */
  const lastStep = new Map<number, { x: number; y: number; at: number; facing: number }>();
  /** Where each dragon flew from in the last night, and when the morning began (hazards PR 4). */
  /** The market rows whose info chip is open, by "side:item" (kept while the card is drawn again). */
  const openInfo = new Set<string>();
  const lastFlight = new Map<number, { x: number; y: number; at: number; ms: number }>();
  /**
   * Those just beaten (a marauder turned away, a dragon driven off): each
   * plays its defeat frames where it was, then fades (owner: "Including
   * defeat sprites"). `at` is screen time, in milliseconds.
   */
  let fallen: {
    sheet: SpriteName;
    row: number;
    x: number;
    y: number;
    size: number;
    mirror: boolean;
    at: number;
  }[] = [];
  /**
   * The dragons breathing now, by dragon: when it began (screen time) and the
   * square it breathes at. The fire is a sprite of its own, drawn from the
   * dragon's mouth (owner: "so it can have its own movement").
   */
  const breaths = new Map<number, { x: number; y: number; at: number }>();
  let breathsBegun = 0;
  /** The troop picked to give orders to in an encounter, by its number, or `null` (encounters PR 2). */
  let pickedTroop: number | null = null;
  // A strike shown but not yet ordered (owner: "Preview and confirm"): the
  // troop, and the marauder it would strike (`null`: the dragon).
  let pendingStrike: { troop: number; marauder: number | null } | null = null;
  // The marauder whose plan for the round is shown (its way and its threat).
  let plannedMarauder: number | null = null;
  /** The kind the barracks' Hire button hires, and the kind a tap in a raid deploys (encounters PR 3). */
  let hireKind: TroopKind = 'guard';
  let deployKind: TroopKind = 'guard';
  // The deploy card (owner, on build 349: "When combat begins, we need a
  // deploy troops card that lists available troops"): open when a fight
  // starts with troops ready, until they are all out or Fight is pressed.
  let deployOpen = false;
  // A kind has been picked on the card and waits for its square: the card is
  // out of the way and the squares are outlined (owner, on build 351: "Have
  // the card disappear when you select the troop to place").
  let deployPlacing = false;
  // The fight the card was last opened for, so it opens once for each.
  let deployFight = '';
  // The deploy squares of the kind picked, worked out once for each world.
  let deployCache: {
    world: CampWorld;
    kind: TroopKind;
    squares: { x: number; y: number }[];
  } | null = null;
  /** Where each troop stood before its last step, and when it stepped: it walks from there. */
  // Each troop's last walk: the squares of its way, the one it left first,
  // and when it set off. It is drawn walking them one at a time (owner, on
  // build 367: "Let's have troops follow square by square paths").
  const lastTroopStep = new Map<number, { path: { x: number; y: number }[]; at: number }>();
  /** How long the walk along `path` takes to draw. */
  const walkMs = (path: { x: number; y: number }[]): number =>
    Math.max(1, path.length - 1) * CAMP_LOOK.troopSquareMs;
  /**
   * Each troop's last strike: when, and the square it struck at. It plays its
   * attack frames; `second` for its other attack (a shield bash, a kneeling
   * shot, a thrust, a bark), which is how it strikes back. `at` may be a
   * moment ahead: an answer comes after the blow it answers.
   */
  const lastStrike = new Map<number, { x: number; y: number; at: number; second?: boolean }>();
  /** When each marauder last struck (a troop, or a barricade in its way): it plays its attack frames. */
  const lastMarauderStrike = new Map<number, number>();
  /** When each dragon was last struck and not beaten: it plays its hit frames. */
  const lastDragonHit = new Map<number, number>();
  /** When each marauder was last hit: it plays its hit frames. */
  const lastHit = new Map<number, number>();
  /** When each troop was last hurt: it plays its hit frames too (owner, on build 367: "Receive damage"). */
  const lastTroopHurt = new Map<number, number>();
  /** Note every troop of `after` with fewer hits than it had in `before`. */
  function noteTroopHurt(before: FrontierTroop[], after: FrontierTroop[]): void {
    const at = performance.now();
    for (const troop of after) {
      const was = before.find((t) => t.id === troop.id);
      if (was !== undefined && troop.hits < was.hits) lastTroopHurt.set(troop.id, at);
    }
  }
  /** Where each marauder stood before the last round, and when it ended: it walks from there (encounters). */
  const lastMarch = new Map<number, { x: number; y: number; at: number }>();

  // ----- The page -----
  const page = element('main', 'lab lab2');
  page.dataset['testid'] = 'lab2';
  const top = asGame
    ? labTopBar(GAME_TITLE, GAME_VERSION, onBack, 'Other versions')
    : labTopBar('Lab 2', 'Camps and fog', onBack);
  if (asGame) {
    top.newWorld.textContent = 'New run';
    top.newWorld.dataset['testid'] = 'new-run';
  }
  const counter = labCounter();

  const frame = element('div', 'lab-map-frame');

  // ----- The performance log (perfLog.ts; owner, on build 377: "Would it
  // help to put additional logging in the APK? Seems like the display is
  // laggy") -----

  /** The log itself, and whether it is on (Options turns it on; it stays on over a reload). */
  const perf = createPerfLog(() => performance.now());
  let perfOn = loadJson(PERF_KEY) === true;
  /** How the last frame was made, for the log. */
  let frameKind: FrameKind = 'full';
  /** True once the map has been drawn since the last screen refresh the log saw. */
  let perfDrew = false;
  /** What is going on, for the log's list of slow things. */
  function perfContext(): string {
    const doing = world.hazards.encounter !== null ? 'fight' : mode.kind;
    return `${doing}, ${Math.round(camera.cells)} squares across`;
  }
  /** The small readout over the map while the log is on. */
  const perfReadout = element('div', 'lab2-perf');
  perfReadout.dataset['testid'] = 'lab2-perf';
  perfReadout.hidden = !perfOn;
  frame.append(perfReadout);
  /** How often the readout's text is written again, in ms (a look of the readout, not a rule). */
  const PERF_READOUT_MS = 500;
  /**
   * While the log is on, a callback on every screen refresh measures the
   * time since the last one: the only measure that includes the phone's own
   * drawing, which the code's timers cannot see.
   */
  let perfWatching = false;
  function watchRefreshes(): void {
    if (perfWatching || !perfOn) return;
    perfWatching = true;
    let last = performance.now();
    let wrote = last;
    const step = (now: number): void => {
      if (!perfOn || !frame.isConnected) {
        perfWatching = false;
        return;
      }
      // A long gap while the app is hidden is not a slow frame.
      if (document.visibilityState === 'visible') perf.gap(now - last, perfDrew, perfContext());
      perfDrew = false;
      last = now;
      if (now - wrote > PERF_READOUT_MS) {
        wrote = now;
        const recent = perf.recent();
        perfReadout.textContent = `${recent.fps} fps · worst ${recent.worst} ms`;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function setPerfOn(on: boolean): void {
    perfOn = on;
    saveJson(PERF_KEY, on);
    perfReadout.hidden = !on;
    if (on) {
      perf.clear();
      watchRefreshes();
    }
  }
  /** The log as text, with the phone and the build first. */
  function perfReport(): string {
    return perf.report([
      `${GAME_TITLE} ${GAME_VERSION} · Seed ${world.lab.seed} · Shift ${world.turn.shift}`,
      `Screen ${window.innerWidth} x ${window.innerHeight} css px at ${window.devicePixelRatio} · map canvas ${canvas.width} x ${canvas.height} px`,
      navigator.userAgent,
    ]);
  }
  /** Run `work`, and tell the log how long it took, if the log is on. */
  function timedForLog(what: string, work: () => void): void {
    if (!perfOn) {
      work();
      return;
    }
    const startedAt = performance.now();
    work();
    perf.timed(what, performance.now() - startedAt);
  }
  // On from an earlier visit: it starts watching once the screen is set up.
  window.setTimeout(watchRefreshes, 0);

  const canvas = element('canvas', 'lab-map');
  canvas.dataset['testid'] = 'lab-map';
  frame.append(canvas);

  // Undo (owner: "Undo button"): over the map's bottom-right corner, near the
  // thumb, so it takes no room from the tray and never moves the map.
  const undoButton = button('lab2-undo', '↶ Undo');
  undoButton.dataset['testid'] = 'lab2-undo';
  undoButton.setAttribute('aria-label', 'Undo the last action');
  undoButton.addEventListener('click', undo);
  frame.append(undoButton);
  // The deploy button (encounters PR 3): stands in Undo's place during a raid.
  const deployButton = button('lab2-undo lab2-deploy-kind', '');
  deployButton.dataset['testid'] = 'lab2-deploy-kind';
  deployButton.hidden = true;
  deployButton.setAttribute('aria-label', 'Open the deploy card');
  deployButton.addEventListener('click', () => {
    deployOpen = true;
    deployPlacing = false;
    pendingStrike = null;
    pickedTroop = null;
    showDeploy();
    setHint('Pick a troop to place', false);
    draw();
  });
  frame.append(deployButton);
  // The deploy card: a row for each kind with a troop ready, and Fight.
  const deployCard = element('div', 'lab2-fight lab2-deploy');
  deployCard.dataset['testid'] = 'lab2-deploy';
  deployCard.hidden = true;
  const deployTitle = element('span', 'lab2-fight-text');
  deployTitle.textContent = 'Deploy';
  const deployRows = element('div', 'lab2-deploy-rows');
  const deployDone = button('lab2-fight-button lab2-fight-strike', 'Fight ▸');
  deployDone.dataset['testid'] = 'lab2-deploy-done';
  deployDone.addEventListener('click', () => {
    deployOpen = false;
    deployPlacing = false;
    showDeploy();
    setHint(encounterText(), true);
    draw();
  });
  deployCard.append(deployTitle, deployRows, deployDone);
  frame.append(deployCard);
  // The fight bar (owner: "Let's do it like a tactical RPG"): over the map,
  // under the shift counts. It shows what a strike would do, with Strike and
  // Cancel. (Undo for a move is its own small chip, below.)
  const fightBar = element('div', 'lab2-fight');
  fightBar.dataset['testid'] = 'lab2-fight';
  fightBar.hidden = true;
  const fightText = element('span', 'lab2-fight-text');
  fightText.dataset['testid'] = 'lab2-fight-text';
  const strikeButton = button('lab2-fight-button lab2-fight-strike', '⚔️ Strike');
  strikeButton.dataset['testid'] = 'lab2-strike-confirm';
  strikeButton.addEventListener('click', () => {
    confirmStrike();
    showFight();
  });
  const cancelButton = button('lab2-fight-button', 'Cancel');
  cancelButton.dataset['testid'] = 'lab2-strike-cancel';
  cancelButton.addEventListener('click', () => {
    pendingStrike = null;
    setHint(encounterText(), true);
    showFight();
    draw();
  });
  fightBar.append(fightText, strikeButton, cancelButton);
  frame.append(fightBar);
  // Undo for a troop's move: a small chip in Undo's place, not a bar across
  // the map (owner, on build 358: "Take back move chip covers the map. Just
  // an undo chip would work"). It stands above the Deploy button when both show.
  const takeBackButton = button('lab2-undo lab2-take-back', '↶ Undo');
  takeBackButton.dataset['testid'] = 'lab2-take-back';
  takeBackButton.hidden = true;
  takeBackButton.setAttribute('aria-label', "Undo this troop's move");
  takeBackButton.addEventListener('click', () => takeBack());
  frame.append(takeBackButton);

  // Shifts (plan A4): the HUD (shift, taps left) over the map's
  // top-left corner; End shift over its bottom-left, by the thumb. Like Undo, they sit over the map, so they
  // take no room from the tray and never move the map.
  const hud = element('div', 'lab2-hud');
  hud.dataset['testid'] = 'lab2-hud';
  hud.setAttribute('aria-live', 'polite');
  const hudShift = element('span', 'lab2-hud-shift');
  const hudTaps = element('span', 'lab2-hud-taps');
  hudTaps.dataset['testid'] = 'lab2-hud-taps';
  hud.append(hudShift, hudTaps);
  const shiftButtons = element('div', 'lab2-shift-buttons');
  const endShiftButton = button('lab2-end-shift', 'End shift');
  endShiftButton.dataset['testid'] = 'lab2-end-shift';
  // During an encounter the same button ends a round instead (encounters).
  endShiftButton.addEventListener('click', () =>
    world.hazards.encounter === null
      ? timedForLog('End shift', finishShift)
      : timedForLog('Next round', nextRound),
  );
  shiftButtons.append(endShiftButton);
  // Three small buttons over the map's top-right corner, where Close mine
  // was (owner, UI rework: "Don't need the close mine button. ... Three small
  // buttons where close mine used to be: Contracts, Recipe book/Craft, Place").
  const mapButtons = element('div', 'lab2-map-buttons');
  const goalsButton = button('lab2-map-button', '🎯');
  goalsButton.dataset['testid'] = 'lab2-goals';
  goalsButton.addEventListener('click', () => openGoals());
  const bookButton = button('lab2-map-button', '📖');
  bookButton.dataset['testid'] = 'lab2-book';
  bookButton.setAttribute('aria-label', 'Recipe book: craft');
  bookButton.title = 'Craft';
  bookButton.addEventListener('click', () => openBook());
  const placeButton = button('lab2-map-button', '⊕');
  placeButton.dataset['testid'] = 'lab2-place-tool';
  placeButton.setAttribute('aria-label', 'Place: a camp, a building, dirt or a plant');
  placeButton.title = 'Place';
  placeButton.addEventListener('click', () => setMode({ kind: 'placeMenu' }));
  // Left to right as the owner named them: Place, the recipe book, Contracts.
  mapButtons.append(placeButton, bookButton, goalsButton);
  const overBanner = element('div', 'lab2-over');
  overBanner.dataset['testid'] = 'lab2-over';
  // An accomplishment just earned (the engine's feats.ts): a toast over the
  // map, under the HUD, for a few seconds; a tap sends it away.
  const featToast = element('div', 'lab2-feat-toast');
  featToast.dataset['testid'] = 'lab2-feat-toast';
  featToast.setAttribute('role', 'status');
  featToast.hidden = true;
  featToast.addEventListener('click', () => {
    featToast.hidden = true;
  });
  // The tutorial's card (tutorial.ts): over the map, above End shift and
  // Undo. Taps go through it to the map; only its button takes them.
  // The card after a battle (battleCard.ts; owner, on build 385: "We need a
  // victory card after battle"): a title, what happened and the loot, and
  // Continue. The tutorial's tip and the market wait behind it.
  const battleCardBox = element('div', 'lab2-battle');
  battleCardBox.dataset['testid'] = 'lab2-battle';
  battleCardBox.hidden = true;
  const battleTitle = element('p', 'lab2-battle-title');
  battleTitle.dataset['testid'] = 'lab2-battle-title';
  const battleLines = element('div', 'lab2-battle-lines');
  battleLines.dataset['testid'] = 'lab2-battle-lines';
  const battleContinue = button('lab2-pack lab2-battle-continue', 'Continue');
  battleContinue.dataset['testid'] = 'lab2-battle-continue';
  battleCardBox.append(battleTitle, battleLines, battleContinue);
  frame.append(battleCardBox);
  /** What waits behind the card: run when it is closed. */
  let afterBattle: (() => void) | null = null;
  function showBattleCard(card: BattleCard, then: () => void): void {
    battleCardBox.dataset['won'] = String(card.won);
    battleTitle.textContent = card.title;
    battleLines.replaceChildren(
      ...card.lines.map((line) => element('p', 'lab2-battle-line', line)),
    );
    battleCardBox.hidden = false;
    afterBattle = then;
  }
  /** Close the card, if it is up, and go on to what waited behind it. */
  function closeBattleCard(): void {
    if (battleCardBox.hidden) return;
    battleCardBox.hidden = true;
    const then = afterBattle;
    afterBattle = null;
    then?.();
  }
  battleContinue.addEventListener('click', (event) => {
    event.stopPropagation();
    closeBattleCard();
  });

  const tutorialCard = element('div', 'lab2-tutorial');
  tutorialCard.dataset['testid'] = 'lab2-tutorial';
  tutorialCard.setAttribute('role', 'status');
  tutorialCard.hidden = true;
  const tutorialText = element('p', 'lab2-tutorial-text');
  tutorialText.dataset['testid'] = 'lab2-tutorial-text';
  const tutorialCount = element('span', 'lab2-tutorial-count');
  const tutorialButton = button('lab2-tutorial-button', 'Skip');
  tutorialButton.dataset['testid'] = 'lab2-tutorial-button';
  // Minimize: the card folds into the ? above End shift.
  const tutorialMin = button('lab2-tutorial-min', '–');
  tutorialMin.dataset['testid'] = 'lab2-tutorial-min';
  tutorialMin.setAttribute('aria-label', 'Minimize');
  tutorialMin.title = 'Minimize';
  const tutorialButtons = element('div', 'lab2-tutorial-buttons');
  tutorialButtons.append(tutorialMin, tutorialButton);
  const tutorialFoot = element('div', 'lab2-tutorial-foot');
  tutorialFoot.append(tutorialCount, tutorialButtons);
  tutorialCard.append(tutorialText, tutorialFoot);
  // The ? above End shift: the card minimized, and after the tutorial the tips.
  const helpButton = button('lab2-help', '?');
  helpButton.dataset['testid'] = 'lab2-help';
  helpButton.setAttribute('aria-label', 'Tips');
  helpButton.title = 'Tips';
  helpButton.hidden = true;
  // Above Undo: show every square that can be dug now (owner, after the
  // 0.31.0 build: "Let's have a mode that highlights all dig able squares").
  const showDigButton = button('lab2-show-dig', '⛏');
  showDigButton.dataset['testid'] = 'lab2-show-dig';
  showDigButton.setAttribute('aria-label', 'Show what can be dug');
  showDigButton.setAttribute('aria-pressed', 'false');
  showDigButton.title = 'Show what can be dug';
  // Above it: print each square's depth on it (owner, after the 0.31.0
  // build: "Need a mode that prints the level depth of each square").
  const showDepthButton = button('lab2-show-dig lab2-show-depth', '#');
  showDepthButton.dataset['testid'] = 'lab2-show-depth';
  showDepthButton.setAttribute('aria-label', 'Show each square’s depth');
  showDepthButton.setAttribute('aria-pressed', 'false');
  showDepthButton.title = 'Show each square’s depth';
  // Above the # button: the map alone (owner, on the first build with
  // pictures: "quick snap to a view without the info bars so the mining area
  // is larger"). The title, the counts and the idle tray go; a panel still
  // opens in the tray when something is selected. Kept between visits.
  const wideButton = button('lab2-show-dig lab2-wide-button', '⛶');
  wideButton.dataset['testid'] = 'lab2-wide';
  wideButton.setAttribute('aria-label', 'Show the map alone');
  wideButton.title = 'Show the map alone';
  const setWide = (wide: boolean): void => {
    wideButton.setAttribute('aria-pressed', String(wide));
    wideButton.classList.toggle('lab2-show-dig-on', wide);
    page.classList.toggle('lab2-wide', wide);
  };
  setWide(loadJson(WIDE_KEY) === true);
  wideButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const wide = !page.classList.contains('lab2-wide');
    setWide(wide);
    saveJson(WIDE_KEY, wide);
  });
  page.dataset['mode'] = 'idle';
  frame.append(
    wideButton,
    hud,
    shiftButtons,
    mapButtons,
    overBanner,
    featToast,
    tutorialCard,
    helpButton,
    showDigButton,
    showDepthButton,
  );

  const hint = element('p', 'lab-hint', HINT);
  hint.dataset['testid'] = 'lab-hint';
  hint.setAttribute('aria-live', 'polite');

  // The tray: a fixed height, whatever it shows (see lab.css).
  const tray = element('section', 'lab2-tray');
  tray.dataset['testid'] = 'lab2-tray';

  // The recipe book (owner, after the playtest of PR #146: "The recipe book
  // should be a card that pops up over the entire screen"): a card over the
  // whole screen, inside the system bars. The map and tray stay as they were
  // behind it. × closes it, and so does the phone's back button (see
  // `openBook` and `closeBook`).
  const bookCard = element('section', 'lab2-book-card');
  bookCard.dataset['testid'] = 'lab2-book-card';
  bookCard.setAttribute('role', 'dialog');
  bookCard.setAttribute('aria-modal', 'true');
  bookCard.setAttribute('aria-label', 'Recipe book');
  bookCard.hidden = true;
  /** A line at the top of the book saying what was just made; empty until something is. */
  const bookNote = element('p', 'lab2-book-note');
  bookNote.dataset['testid'] = 'lab2-book-note';

  page.append(top.bar, counter, frame, hint, tray, bookCard);
  root.replaceChildren(page);
  // For the map-alone view's slide (lab.css): each bar's height, kept in a
  // variable as it changes, so a negative margin of that size moves it off.
  if (typeof ResizeObserver !== 'undefined') {
    const bars: [HTMLElement, string][] = [
      [top.bar, '--wide-top'],
      [counter, '--wide-counter'],
      [tray, '--wide-tray'],
    ];
    const keep = new ResizeObserver(() => {
      for (const [bar, name] of bars) page.style.setProperty(name, `${bar.offsetHeight}px`);
    });
    for (const [bar] of bars) keep.observe(bar);
  }
  // Opening the game in the map-alone view: the bars are off from the start, with no slide.
  page.classList.add('lab2-wide-still');
  window.setTimeout(() => page.classList.remove('lab2-wide-still'), 400);

  // The phone's back button: Android's WebView goes back in the page's
  // history. Opening the book adds a history entry (same address, so the
  // screen does not reload), and going back from it closes the book.
  window.addEventListener('popstate', () => {
    if (mode.kind === 'market') {
      leaveMarket(); // going back closes the market, and the day starts
    } else if (mode.kind === 'book' || mode.kind === 'goals' || mode.kind === 'options') {
      setMode({ kind: 'idle' });
    }
  });
  window.addEventListener('keydown', (event) => {
    const card =
      mode.kind === 'book' ||
      mode.kind === 'market' ||
      mode.kind === 'goals' ||
      mode.kind === 'options';
    if (event.key === 'Escape' && card) closeBook();
  });

  // ----- Drawing -----
  /**
   * The map's size on screen. While a frame is being drawn it is read once
   * and kept (`viewInDraw`): `toPx` asks for it for every square, and each
   * read of the page's layout has a cost.
   */
  let viewInDraw: ViewSize | null = null;
  function view(): ViewSize {
    return viewInDraw ?? { width: canvas.clientWidth, height: canvas.clientHeight };
  }
  /**
   * The buttons and cards that lie over the map, as rectangles in the map's
   * own pixels. Measuring them makes the browser lay the page out, so it is
   * done at most every CAMP_LOOK.coverCheckMs, not every frame.
   */
  type Cover = { left: number; top: number; right: number; bottom: number };
  let coversAt = -Infinity;
  /** The timer that measures them again after a drawing with pointers (see where the pointers are drawn). */
  let coverTimer = 0;
  let covers: Cover[] = [];
  function mapCovers(): Cover[] {
    const now = performance.now();
    if (now - coversAt < CAMP_LOOK.coverCheckMs) return covers;
    coversAt = now;
    const map = canvas.getBoundingClientRect();
    covers = [];
    for (const child of Array.from(frame.children)) {
      if (child === canvas || !(child instanceof HTMLElement)) continue;
      // A card or a button is measured whole; of a row of buttons each is
      // measured by itself, so the gaps between them stay free.
      const parts = child.matches('button, .lab2-fight')
        ? [child]
        : Array.from(child.querySelectorAll('button'));
      for (const part of parts) {
        const r = part.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue; // hidden
        covers.push({
          left: r.left - map.left,
          top: r.top - map.top,
          right: r.right - map.left,
          bottom: r.bottom - map.top,
        });
      }
    }
    return covers;
  }

  /**
   * Where to draw the pointer at something off the screen at (mx, my): on
   * the map's edge nearest to it, and clear of every button and card over
   * the map (owner, on build 371: "Marauders pointer gets covered up"). A
   * pointer under one is slid the shortest way out from under it that stays
   * on the map.
   */
  function pointerSpot(mx: number, my: number, edge: number): { x: number; y: number } {
    const v = view();
    const [top, bottom] = CAMP_LOOK.pointerInsets;
    const lowX = edge;
    const highX = v.width - edge;
    const lowY = top + edge;
    const highY = v.height - bottom - edge;
    let x = Math.min(highX, Math.max(lowX, mx));
    let y = Math.min(highY, Math.max(lowY, my));
    const all = mapCovers();
    // A few passes: sliding out from under one button can put it under the next.
    for (let pass = 0; pass < 4; pass += 1) {
      const under = all.find(
        (r) => x > r.left - edge && x < r.right + edge && y > r.top - edge && y < r.bottom + edge,
      );
      if (under === undefined) break;
      const ways = [
        { x: under.left - edge, y },
        { x: under.right + edge, y },
        { x, y: under.top - edge },
        { x, y: under.bottom + edge },
      ].filter((w) => w.x >= lowX && w.x <= highX && w.y >= lowY && w.y <= highY);
      let best: { x: number; y: number } | null = null;
      for (const w of ways) {
        if (best === null || Math.hypot(w.x - x, w.y - y) < Math.hypot(best.x - x, best.y - y)) {
          best = w;
        }
      }
      if (best === null) break;
      x = best.x;
      y = best.y;
    }
    return { x, y };
  }

  function cellPixels(): number {
    return view().width / camera.cells;
  }
  function toPx(x: number, y: number): { px: number; py: number } {
    const c = cellPixels();
    return { px: (x - camera.x) * c, py: (y - camera.y) * c };
  }
  function sightOf(x: number, y: number): Sight {
    const size = world.lab.state.size;
    if (x < 0 || y < 0 || x >= size.x || y >= size.y) {
      return 'fog';
    }
    return sights[x + size.x * y] ?? 'fog';
  }

  /** The squares a new camp on the tool's target would light: for the preview. */
  let preview: Set<number> = new Set();
  /**
   * A held long press (owner, after the 0.22.0 build: "Long press, it
   * highlights squares that will get dug and tells you cost. Release and it
   * digs."): the middle of the 3 x 3 under the finger, and the squares a dig
   * there would dig. `null` when no press is held.
   */
  let held: {
    x: number;
    y: number;
    dug: { x: number; y: number }[];
    /** The squares where the press would gather what is on the surface instead (after the 0.31.0 build). */
    taken: { x: number; y: number }[];
  } | null = null;

  // The ground (fog, blocks, plants, greyed squares, the lit edge) is drawn
  // into `ground`, an offscreen canvas, and each frame copies it; only what
  // moves (animals, the place preview, camps, effects) is drawn every frame.
  // On a fully revealed map, redrawing every square each frame made the game
  // slow (owner, after the playtest of 8842e83). So:
  // - a tap draws the ground again only around the squares it changed;
  // - `ground` reaches GROUND_MARGIN css pixels past each side of the view,
  //   drawn for the camera as it was then (`groundCamera`), so a pan only
  //   shifts the copy, until it nears the margin's edge or the pan stops;
  // - a zoom, or a new canvas size, draws it all again.
  const ground = document.createElement('canvas');
  /** How far, in css pixels, the ground reaches past each side of the view. */
  const GROUND_MARGIN = 160;
  /**
   * When a square changes, the ground is drawn again only within GROUND_REACH
   * squares of it (clipped to that), and to fill that clip rightly every
   * square within GROUND_SPILL more is drawn, since each may paint into it.
   * (Until the 0.28.0 build both were 3: a tap drew 13 x 13 squares again;
   * now 7 x 7. Owner: "just redrawing things that change between taps".)
   */
  const GROUND_REACH = 2;
  const GROUND_SPILL = 1;
  /**
   * While a zoom is under way the kept ground is copied stretched. Copied
   * at over twice its size it is drawn again at once, so it never shows too
   * blurred; so too when, copied smaller, it no longer reaches every edge of
   * the view, and then it is drawn for a zoom this many times further out.
   */
  const GROUND_ZOOM_MOST = 2;
  const GROUND_ZOOM_AHEAD = 1.4;
  /** How long after the camera last moved the ground is drawn again for where it stopped, in ms. */
  const GROUND_SETTLE_MS = 150;
  /** The camera the ground was drawn for. */
  let groundCamera: LabCamera = { ...camera };
  /**
   * Where the map's top edge is on the screen, in css pixels (null until it
   * is first asked for). The canvas's ResizeObserver keeps it.
   */
  let mapTop: number | null = null;
  // When an open camp's card moved the map to keep the camp in view: where
  // the map was before, and where the card put it (see keepOpenCampInView).
  let cardMoved: { before: LabCamera; after: LabCamera } | null = null;
  function mapTopNow(): number {
    if (mapTop === null) {
      mapTop = canvas.getBoundingClientRect().top;
    }
    return mapTop;
  }
  /**
   * The camera as seen from the top of the page, not the top of the map's
   * box: the ground is kept for this one. When the bars slide, the box's top
   * and the camera move by the same amount, so this camera stays put and the
   * ground needs no drawing.
   */
  function pageCamera(): LabCamera {
    const c = cellPixels();
    return c > 0 ? { ...camera, y: camera.y - mapTopNow() / c } : camera;
  }
  /** How far, in css pixels, the page camera has moved since the ground was drawn. */
  function groundShift(): { x: number; y: number } {
    const c = cellPixels();
    const at = pageCamera();
    return { x: (groundCamera.x - at.x) * c, y: (groundCamera.y - at.y) * c };
  }
  /** Less than this many css pixels is not a move (the sums above are not exact). */
  const GROUND_STILL = 0.01;
  /** The world (and what is seen) the ground was last drawn from. */
  let groundKey: unknown[] = [];
  /** The zoom and canvas size the ground was drawn for: a change draws it all again. */
  let drawnView = '';
  /** How many times the ground has been drawn, and whether last time it was all of it or a part: for the e2e tests. */
  let groundDraws = 0;
  let groundDrawn: 'all' | 'part' | 'strip' = 'all';
  /** The timer that draws the ground again once a pan stops. */
  let settleTimer = 0;
  /** The camera that timer was last started for. */
  let settleFor: LabCamera | null = null;

  /**
   * What each square looked like when the ground was last drawn: its top
   * block, depth, plant, apples, stump and sight. A tap changes one or two
   * squares, so only the area around them is drawn again (see `drawGround`).
   */
  let drawnSquares: string[] = [];

  /** A building's look on square `i`, for `squareLook`: its kind and, for a work camp, its workers. */
  function buildingLook(i: number): string {
    const width = world.lab.state.size.x;
    const b = buildingOn(i % width, Math.floor(i / width));
    return b === null ? '' : `${b.kind}${b.workers}`;
  }

  /** How square `i` looks, as one string, for spotting the squares that changed. */
  function squareLook(i: number): string {
    return [
      tops[i],
      world.lab.depths.depths[i],
      world.surface.features[i],
      world.surface.apples[i],
      world.surface.stumps[i],
      sights[i],
      // The hazards drawn on the ground (owner: "Can't see pump when you set it down").
      world.hazards.flooded[i] === true ? 'w' : '',
      world.hazards.fires[i] === true ? 'f' : '',
      world.hazards.pumps.some((p) => p.x + world.lab.state.size.x * p.y === i) ? 'p' : '',
      buildingLook(i),
      world.mushrooms[i] === true ? 'm' : '',
      `${world.crops[i] ?? 0}${world.cropIn[i] === 0 ? 'r' : ''}`,
    ].join(',');
  }

  /**
   * Run `paint` with the camera set to the one the ground was drawn for, so
   * that `toPx` and everything that draws a square place it on the ground.
   */
  function atGroundCamera(paint: () => void): void {
    const now = camera;
    camera = groundCamera;
    try {
      paint();
    } finally {
      camera = now;
    }
  }

  /**
   * Bring `ground` up to date: all of it when the zoom or the canvas changed,
   * when the camera has moved nearly to the edge of its margin, or when
   * `settle` is set (a pan has stopped); otherwise only the squares that
   * changed, with 3 squares round them (shadows, forest edges, the lit edge
   * and the fog's mottle reach that far).
   */
  function drawGround(width: number, height: number, ratio: number, settle: boolean): void {
    // The ground is kept for a view as tall as the whole page, not only the
    // map's box: when the bars slide off (the map-alone view, and while the
    // map is moved) the box grows into rows that are drawn already, so the
    // slide only shifts the picture and draws no ground.
    // It is drawn for the camera as seen from the page's top (`pageCamera`).
    const tall = Math.max(height, page.clientHeight);
    const kept = viewInDraw;
    const cameraNow = camera;
    camera = pageCamera();
    viewInDraw = { width, height: tall };
    try {
      drawGroundTall(width, tall, ratio, settle);
    } finally {
      viewInDraw = kept;
      camera = cameraNow;
    }
  }

  function drawGroundTall(width: number, height: number, ratio: number, settle: boolean): void {
    const c = cellPixels();
    const viewKey = [width, height, ratio].join(',');
    // A zoom under way (owner's performance log of build 381: every stall
    // was at a change of zoom, where each frame of a pinch drew the whole
    // ground): the ground drawn for the old zoom is kept and each frame
    // copies it stretched (`drawStill`). It is drawn whole, sharp, once the
    // zoom stops (`settle`), or at once if it has been stretched too far.
    const zoom = groundCamera.cells / camera.cells;
    const zoomed = Math.abs(zoom - 1) > 1e-9;
    const shiftX = (groundCamera.x - camera.x) * c;
    const shiftY = (groundCamera.y - camera.y) * c;
    // Zooming out makes the kept ground smaller on the screen: it must still
    // reach every edge of the view (owner, on build 383: "It jumps when
    // zooming out now": a blank band showed at an edge until the zoom
    // stopped).
    const left = shiftX - GROUND_MARGIN * zoom;
    const top = shiftY - GROUND_MARGIN * zoom;
    const covers =
      left <= 0 &&
      top <= 0 &&
      left + (width + 2 * GROUND_MARGIN) * zoom >= width &&
      top + (height + 2 * GROUND_MARGIN) * zoom >= height;
    const stretched =
      zoomed && viewKey === drawnView && !settle && covers && zoom < GROUND_ZOOM_MOST;
    const moved = Math.abs(shiftX) > GROUND_STILL || Math.abs(shiftY) > GROUND_STILL;
    const tooFar = Math.abs(shiftX) > GROUND_MARGIN || Math.abs(shiftY) > GROUND_MARGIN;
    const size = world.lab.state.size;
    const pixelWidth = Math.round((width + 2 * GROUND_MARGIN) * ratio);
    const pixelHeight = Math.round((height + 2 * GROUND_MARGIN) * ratio);
    const ctx = ground.getContext('2d');
    if (ctx === null) {
      return;
    }
    // A pan with the same zoom and canvas: the picture is shifted by whole
    // device pixels and only the strips the shift bared are drawn (owner, on
    // build 377: "Game is slowing down again on the full map"; drawing the
    // whole ground each time a pan crossed the margin was the longest pause
    // measured). The ground's camera moves by exactly the shift, so what is
    // kept and what is drawn line up; it may then differ from the real camera
    // by under half a device pixel, which the copy each frame rounds away.
    let shifted = false;
    if (viewKey === drawnView && !zoomed && (tooFar || (settle && moved))) {
      const dx = Math.round(shiftX * ratio);
      const dy = Math.round(shiftY * ratio);
      if (dx === 0 && dy === 0) {
        shifted = true; // under half a device pixel: nothing to do
      } else if (Math.abs(dx) < ground.width && Math.abs(dy) < ground.height && c > 0) {
        shifted = true;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        // "copy" replaces every pixel: what the shift bares is left clear.
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(ground, dx, dy);
        ctx.restore();
        groundCamera = {
          ...groundCamera,
          x: groundCamera.x - dx / (ratio * c),
          y: groundCamera.y - dy / (ratio * c),
        };
        groundDraws += 1;
        groundDrawn = 'strip';
        // The bared strips, in device pixels: one down a side, one along the top or bottom.
        const strips: { left: number; top: number; w: number; h: number }[] = [];
        if (dx !== 0) {
          strips.push({
            left: dx > 0 ? 0 : ground.width + dx,
            top: 0,
            w: Math.abs(dx),
            h: ground.height,
          });
        }
        if (dy !== 0) {
          strips.push({
            left: 0,
            top: dy > 0 ? 0 : ground.height + dy,
            w: ground.width,
            h: Math.abs(dy),
          });
        }
        atGroundCamera(() => {
          for (const strip of strips) {
            // The squares the strip touches: device pixels back to squares.
            const squareX = (px: number): number =>
              groundCamera.x + (px / ratio - GROUND_MARGIN) / c;
            const squareY = (py: number): number =>
              groundCamera.y + (py / ratio - GROUND_MARGIN) / c;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.beginPath();
            ctx.rect(strip.left, strip.top, strip.w, strip.h);
            ctx.clip();
            ctx.setTransform(ratio, 0, 0, ratio, GROUND_MARGIN * ratio, GROUND_MARGIN * ratio);
            drawGroundOn(ctx, {
              x0: Math.floor(squareX(strip.left)) - GROUND_SPILL,
              y0: Math.floor(squareY(strip.top)) - GROUND_SPILL,
              x1: Math.ceil(squareX(strip.left + strip.w)) + GROUND_SPILL,
              y1: Math.ceil(squareY(strip.top + strip.h)) + GROUND_SPILL,
            });
            ctx.restore();
          }
        });
      }
    }
    if (
      viewKey !== drawnView ||
      (zoomed && !stretched) ||
      (!zoomed && !shifted && (tooFar || (settle && moved)))
    ) {
      // All of it, for the camera as it is now.
      if (ground.width !== pixelWidth || ground.height !== pixelHeight) {
        ground.width = pixelWidth;
        ground.height = pixelHeight;
      }
      if (zoomed && !settle && viewKey === drawnView && camera.cells > groundCamera.cells) {
        // In the middle of a zoom out: drawn for a zoom further out still,
        // about the same middle, so it reaches well past the view and the
        // rest of the zoom needs no more drawing. Until the zoom stops it
        // is copied a little larger than drawn, so a little soft.
        const cells = camera.cells * GROUND_ZOOM_AHEAD;
        const rows = (height / width) * camera.cells;
        groundCamera = {
          ...camera,
          cells,
          x: camera.x + camera.cells / 2 - cells / 2,
          y: camera.y + rows / 2 - (rows * GROUND_ZOOM_AHEAD) / 2,
        };
      } else {
        groundCamera = { ...camera };
      }
      drawnView = viewKey;
      groundKey = [
        world.lab.state,
        world.lab.depths,
        world.surface,
        world.camps,
        sights,
        world.hazards,
        world.buildings,
        world.mushrooms,
        world.crops,
        world.cropIn,
      ];
      drawnSquares = [];
      for (let i = 0; i < size.x * size.y; i += 1) drawnSquares.push(squareLook(i));
      groundDraws += 1;
      groundDrawn = 'all';
      ctx.setTransform(ratio, 0, 0, ratio, GROUND_MARGIN * ratio, GROUND_MARGIN * ratio);
      ctx.imageSmoothingEnabled = true;
      atGroundCamera(() => drawGroundOn(ctx, null));
      return;
    }
    const key = [
      world.lab.state,
      world.lab.depths,
      world.surface,
      world.camps,
      sights,
      world.hazards,
      world.buildings,
      world.mushrooms,
      world.crops,
      world.cropIn,
    ];
    if (key.every((k, i) => k === groundKey[i])) {
      return; // the same world: the ground is as it was
    }
    groundKey = key;
    // The squares that look different now: their bounding box, if any.
    const looks: string[] = [];
    for (let i = 0; i < size.x * size.y; i += 1) looks.push(squareLook(i));
    let area: { x0: number; y0: number; x1: number; y1: number } | null = null;
    for (let i = 0; i < looks.length; i += 1) {
      if (looks[i] === drawnSquares[i]) continue;
      const x = i % size.x;
      const y = Math.floor(i / size.x);
      area =
        area === null
          ? { x0: x, y0: y, x1: x, y1: y }
          : {
              x0: Math.min(area.x0, x),
              y0: Math.min(area.y0, y),
              x1: Math.max(area.x1, x),
              y1: Math.max(area.y1, y),
            };
    }
    drawnSquares = looks;
    if (area === null) {
      return; // nothing on the ground changed (camps are drawn on top)
    }
    groundDraws += 1;
    groundDrawn = 'part';
    // A changed square changes how its neighbours look (a shadow along the
    // edge they share, a forest's edge), and a square paints less than one
    // square past its own (the lit edge's glow, a canopy): so the pixels that
    // can change lie within GROUND_REACH squares of it.
    const reach = GROUND_REACH;
    const part = {
      x0: area.x0 - reach,
      y0: area.y0 - reach,
      x1: area.x1 + reach,
      y1: area.y1 + reach,
    };
    atGroundCamera(() => {
      // Only the part is drawn again: clipped to it, on whole device pixels
      // (a clip edge through the middle of a pixel would blend the old
      // ground and the new along it). Squares just outside the part spill
      // into it (the lit edge's glow, a forest's edge, a shadow), so they
      // are drawn too, and clipped.
      const from = toPx(part.x0, part.y0);
      const to = toPx(part.x1 + 1, part.y1 + 1);
      const left = Math.floor((from.px + GROUND_MARGIN) * ratio);
      const top = Math.floor((from.py + GROUND_MARGIN) * ratio);
      const right = Math.ceil((to.px + GROUND_MARGIN) * ratio);
      const bottom = Math.ceil((to.py + GROUND_MARGIN) * ratio);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(left, top, right - left, bottom - top);
      ctx.clip();
      ctx.setTransform(ratio, 0, 0, ratio, GROUND_MARGIN * ratio, GROUND_MARGIN * ratio);
      drawGroundOn(ctx, {
        x0: part.x0 - GROUND_SPILL,
        y0: part.y0 - GROUND_SPILL,
        x1: part.x1 + GROUND_SPILL,
        y1: part.y1 + GROUND_SPILL,
      });
      ctx.restore();
    });
  }

  function draw(now: number = performance.now(), settle = false): void {
    viewInDraw = null;
    if (mapHeld) {
      // Night: the map keeps the evening's picture (see `mapHeld`). The data
      // attributes still follow the world, which has moved on.
      writeCanvasData(cellPixels());
      return;
    }
    const ready = prepareCanvas(canvas);
    if (ready === null) {
      return;
    }
    viewInDraw = { width: ready.width, height: ready.height };
    const drawsBefore = groundDraws;
    const startedAt = perfOn ? performance.now() : 0;
    try {
      drawFrame(ready, now, settle);
    } finally {
      viewInDraw = null;
    }
    if (perfOn) {
      perf.frame(
        frameKind,
        performance.now() - startedAt,
        groundDraws === drawsBefore ? '' : groundDrawn,
        perfContext(),
      );
      perfDrew = true;
    }
  }

  /**
   * True from End shift until the night is over: the map is not drawn, so it
   * shows the evening as it was, and what the night changed is seen in the
   * morning (owner, after the 0.28.0 build: "the map redraws between shifts
   * before the night scene ... It should redraw after the night scene").
   */
  let mapHeld = false;
  /**
   * The world as it will be in the morning, from End shift until the night
   * is over; `null` otherwise. `world` stays the evening's until then, so
   * nothing on the screen changes behind the night as it falls. It is what
   * is saved meanwhile.
   */
  let dawn: CampWorld | null = null;
  function holdMap(on: boolean): void {
    mapHeld = on;
    canvas.dataset['held'] = String(on);
  }

  /** One frame of the map, into the canvas `prepareCanvas` made ready. */
  function drawFrame(
    ready: { ctx: CanvasRenderingContext2D; width: number; height: number },
    now: number,
    settle: boolean,
  ): void {
    const { ctx } = ready;
    const c = cellPixels();
    const ratio = window.devicePixelRatio || 1;
    drawGround(ready.width, ready.height, ratio, settle);
    const off = groundShift();
    // Under half a device pixel is where a shifted ground rests (see `drawGroundTall`).
    const rest = 0.5 / ratio + GROUND_STILL;
    if (
      (Math.abs(off.x) > rest || Math.abs(off.y) > rest || groundCamera.cells !== camera.cells) &&
      settleFor !== camera
    ) {
      // Panning or zooming: once the camera stops, draw the ground for where
      // it stopped. The wait starts when the camera moves, not at every
      // frame, so a cue playing meanwhile does not put it off.
      settleFor = camera;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settleFor = null; // if this drawing does not settle it, the next frame waits again
        draw(performance.now(), true);
      }, GROUND_SETTLE_MS);
    }
    // What stands still (the ground, the animals, the dragons, the camps) is
    // kept as one picture, `still`, and a frame of a cue's animation copies
    // it and draws only what moves on top (owner, after the 0.28.0 build:
    // "just redrawing things that change between taps"). It is not used
    // while something in it moves (an animal sliding, a dragon flying, the
    // camera), nor while a preview is drawn under the camps (placing, a held
    // dig): those frames are drawn in full, as before.
    const moving =
      [...lastStep.values()].some((step) => now - step.at < CAMP_LOOK.animalSlideMs) ||
      [...lastFlight.values()].some((f) => now - f.at < f.ms) ||
      [...lastMarch.values()].some((m) => now - m.at < CAMP_LOOK.marauderStepMs) ||
      [...breaths.values()].some((b) => now - b.at < CAMP_LOOK.breathMs) ||
      [...lastTroopStep.values()].some((t) => now - t.at < walkMs(t.path)) ||
      [...lastStrike.values()].some((t) => now - t.at < CAMP_LOOK.strikeMs) ||
      [...lastMarauderStrike.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      [...lastDragonHit.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      [...lastHit.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      [...lastTroopHurt.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      fallen.some((f) => now - f.at < CAMP_LOOK.defeatMs);
    const preview = (mode.kind === 'placing' && mode.target !== null) || held !== null;
    const stillKey: unknown[] = [
      world,
      sights,
      camera.x,
      camera.y,
      camera.cells,
      ready.width,
      ready.height,
      ratio,
      groundDraws,
      mode.kind === 'camp' ? mode.id : -1,
      showDiggable,
      showDepths,
      artDraws,
      // The fight's marks are part of the picture: the picked troop's ranges,
      // a marauder's plan, and the deploy card's squares.
      pickedTroop,
      plannedMarauder,
      deployOpen,
      deployPlacing,
      deployKind,
    ];
    const canKeep = !moving && !preview && !settle;
    if (canKeep && stillKey.every((k, i) => k === stillFor[i])) {
      // The same picture as last frame: copy it.
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(still, 0, 0);
      ctx.restore();
      stillCopies += 1;
      frameKind = 'copy';
    } else if (canKeep && stillKey.every((k, i) => k === stillSeen[i])) {
      // The camera and the canvas are as they were last frame, so this
      // picture will be wanted again: draw it into `still`, then copy it.
      if (still.width !== canvas.width || still.height !== canvas.height) {
        still.width = canvas.width;
        still.height = canvas.height;
      }
      frameKind = 'keep';
      const sctx = still.getContext('2d');
      if (sctx === null) {
        drawStill(ctx, c, ratio, now);
      } else {
        sctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        sctx.imageSmoothingEnabled = true;
        sctx.fillStyle = LAB_MARKS.gap;
        sctx.fillRect(0, 0, ready.width, ready.height);
        drawStill(sctx, c, ratio, now);
        stillFor = stillKey;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(still, 0, 0);
        ctx.restore();
      }
    } else {
      // Something moves, or the camera has just moved: draw it all, keep nothing.
      stillFor = [];
      frameKind = 'full';
      drawStill(ctx, c, ratio, now, preview);
    }
    stillSeen = stillKey;
    if (canvas.dataset['stillCopies'] !== String(stillCopies)) {
      canvas.dataset['stillCopies'] = String(stillCopies);
    }
    // Fires on a camp's ground go over its marker, so a burning camp shows (hazards PR 3).
    const across = world.lab.state.size.x;
    world.hazards.fires.forEach((burning, i) => {
      const fx = i % across;
      const fy = Math.floor(i / across);
      if (!burning || campAt(world, fx, fy) === null || sightOf(fx, fy) !== 'shown') return;
      const { px, py } = toPx(fx, fy);
      drawFire(ctx, squareBox(px, py, c), fx, fy, now);
    });
    drawEffects(ctx, now, c);
    writeCanvasData(c);
  }

  /** The picture of what stands still, as last drawn; what it was drawn for; and what the last frame was drawn for. */
  const still = document.createElement('canvas');
  /** A small canvas a figure down a pit is drawn and dimmed on, before it is copied to the map. */
  const pitScratch = document.createElement('canvas');
  let stillFor: unknown[] = [];
  let stillSeen: unknown[] = [];
  /** The map's gestures, once attached (at the end of this function). */
  let gestures: LabGestures | null = null;
  /** How many frames copied `still` instead of drawing it: for the e2e tests. */
  let stillCopies = 0;

  /**
   * The ground, the animals, the dragons, the previews (if `withPreviews`)
   * and the camps, onto `ctx`: everything of a frame but the fires on camps
   * and the cues, in the order a frame draws them.
   */
  function drawStill(
    ctx: CanvasRenderingContext2D,
    c: number,
    ratio: number,
    now: number,
    withPreviews = false,
  ): void {
    // The ground, shifted by however far the camera has moved since it was
    // drawn (in whole device pixels, so it is copied, not resampled).
    // The ground is kept from the page's top down, so the map's own top comes off.
    const off = groundShift();
    // While a zoom is under way the ground is the one drawn for the old
    // zoom, stretched to the new (see `drawGroundTall`); else `zoom` is 1.
    const zoom = groundCamera.cells / camera.cells;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (Math.abs(zoom - 1) > 1e-9) {
      ctx.drawImage(
        ground,
        (off.x - GROUND_MARGIN * zoom) * ratio,
        (off.y - GROUND_MARGIN * zoom - mapTopNow()) * ratio,
        ground.width * zoom,
        ground.height * zoom,
      );
    } else {
      const shiftX = Math.round((off.x - GROUND_MARGIN) * ratio);
      const shiftY = Math.round((off.y - GROUND_MARGIN - mapTopNow()) * ratio);
      ctx.drawImage(ground, shiftX, shiftY);
    }
    ctx.restore();

    // The squares that can be dug now, while that is shown: a gold edge and
    // a light wash, under the animals and camps.
    if (showDiggable) {
      const can = diggableSquares();
      const across = world.lab.state.size.x;
      const edge = Math.max(1.5, c * 0.07);
      ctx.save();
      ctx.lineWidth = edge;
      ctx.fillStyle = CAMP_MARKS.diggableWash;
      ctx.strokeStyle = CAMP_MARKS.diggableEdge;
      can.forEach((yes, i) => {
        if (!yes) return;
        const { px, py } = toPx(i % across, Math.floor(i / across));
        ctx.fillRect(px, py, c, c);
        ctx.strokeRect(px + edge / 2, py + edge / 2, c - edge, c - edge);
      });
      ctx.restore();
    }

    // Each lit square's depth, printed on it, while that is shown: how many
    // levels it has been dug below the surface (0 is not printed).
    if (showDepths) {
      const across = world.lab.state.size.x;
      ctx.save();
      ctx.font = `700 ${Math.max(8, Math.round(c * 0.4))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, c * 0.09);
      ctx.strokeStyle = 'rgba(16, 12, 9, 0.85)';
      ctx.fillStyle = '#ffffff';
      world.lab.depths.depths.forEach((depth, i) => {
        if (depth <= 0 || sights[i] !== 'shown') return;
        const { px, py } = toPx(i % across, Math.floor(i / across));
        ctx.strokeText(String(depth), px + c / 2, py + c / 2);
        ctx.fillText(String(depth), px + c / 2, py + c / 2);
      });
      ctx.restore();
    }
    // What each prospector's hut points at: a gold ring on the square, with
    // the depth it lies at (owner, at shift 79 of a run; asked, a prospector).
    for (const p of prospectsNow()) {
      const { px, py } = toPx(p.x, p.y);
      const r = c * 0.36;
      ctx.save();
      ctx.strokeStyle = '#ffd666';
      ctx.lineWidth = Math.max(2, c * 0.1);
      ctx.setLineDash([c * 0.18, c * 0.12]);
      ctx.beginPath();
      ctx.arc(px + c / 2, py + c / 2, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `700 ${Math.max(9, Math.round(c * 0.36))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, c * 0.08);
      ctx.strokeStyle = 'rgba(24, 19, 15, 0.9)';
      ctx.strokeText(String(p.z), px + c / 2, py + c / 2);
      ctx.fillStyle = '#ffd666';
      ctx.fillText(String(p.z), px + c / 2, py + c / 2);
      ctx.restore();
    }

    drawAnimals(ctx, c);
    // Dragons (hazards PR 4), on lit squares only. In the morning one glides
    // from where it was to where it flew in the night, so it is seen to move.
    // Dragons are drawn wherever they are, over the fog too, and one off the
    // screen gets a pointer at the map's edge (owner, after the 0.26.0 build:
    // "The dragon showed up but I couldn't see it").
    let pointers = 0;
    for (const dragon of world.hazards.dragons) {
      const flight = lastFlight.get(dragon.id);
      let fx = dragon.x;
      let fy = dragon.y;
      if (flight !== undefined) {
        const t = Math.min(1, Math.max(0, (now - flight.at) / flight.ms));
        const eased = t * t * (3 - 2 * t);
        fx = flight.x + (dragon.x - flight.x) * eased;
        fy = flight.y + (dragon.y - flight.y) * eased;
      }
      const { px, py } = toPx(fx, fy);
      const mx = px + c / 2;
      const my = py + c / 2;
      const v = view();
      if (mx < 0 || my < 0 || mx > v.width || my > v.height) {
        const size = Math.max(26, Math.min(38, c * 1.2));
        const edge = size * 0.9;
        // Clear of the HUD and map buttons along the top, and of End shift
        // and Undo along the bottom (CAMP_LOOK.pointerInsets).
        const { x, y } = pointerSpot(mx, my, edge);
        drawDragonPointer(ctx, x, y, Math.atan2(my - y, mx - x), size);
        pointers += 1;
      } else {
        // The dragon's picture spreads its wings over its neighbours.
        // Its head points down the screen in the picture: turned to its heading.
        // While it breathes it turns to what it breathes at and opens its jaws.
        const breath = breaths.get(dragon.id);
        const breathAge = breath === undefined ? Infinity : now - breath.at;
        const breathing = breath !== undefined && breathAge < CAMP_LOOK.breathMs;
        // It faces what it is after; with nothing marked, the middle of the map.
        const fight = world.hazards.encounter?.dragon ?? null;
        const aim =
          fight !== null && fight.dragonId === dragon.id && fight.target !== null
            ? fight.target
            : { x: world.lab.state.size.x / 2, y: world.lab.state.size.y / 2 };
        let heading =
          aim.x === dragon.x && aim.y === dragon.y
            ? Math.PI / 2
            : Math.atan2(aim.y - dragon.y, aim.x - dragon.x);
        if (breathing) {
          const target = toPx(breath.x, breath.y);
          const tx = target.px + c / 2 - mx;
          const ty = target.py + c / 2 - my;
          if (Math.hypot(tx, ty) > 1) heading = Math.atan2(ty, tx);
        }
        const look = dragon.id % DRAGON_LOOKS;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(heading - Math.PI / 2);
        // Its look (art.ts, `dragons`), by its number; its wings beat while it flies.
        const flying = flight !== undefined && now - flight.at < flight.ms;
        const beat = flying ? Math.floor(now / CAMP_LOOK.dragonFrameMs) : 0;
        const breathFrame = Math.floor(breathAge / CAMP_LOOK.breathFrameMs);
        // Just struck: it takes the hit and shakes it off (its hit frames).
        const dragonHitAge = now - (lastDragonHit.get(dragon.id) ?? -Infinity);
        const dragonHit = !breathing && dragonHitAge < CAMP_LOOK.strikeMs;
        const hasPicture =
          drawSprite(
            ctx,
            'dragons',
            (breathing
              ? SPRITE_ROWS.dragon.breath
              : dragonHit
                ? SPRITE_ROWS.dragon.hit
                : SPRITE_ROWS.dragon.fly) + look,
            breathing
              ? Math.min(3, breathFrame)
              : dragonHit
                ? Math.min(3, Math.floor((dragonHitAge / CAMP_LOOK.strikeMs) * 4))
                : beat,
            0,
            0,
            c * 2.2,
            false,
          ) || drawIcon(ctx, 'dragon', 0, 0, c * 2.2);
        if (breathing && hasPicture) {
          // The breath: it catches (4 frames), then roars in a loop, then fades.
          // It blows down the dragon's own picture, so it turns with the dragon.
          const frost = look === FROST_DRAGON_LOOK;
          const rows = SPRITE_ROWS.breath;
          const row =
            breathFrame < 4
              ? frost
                ? rows.frostStart
                : rows.fireStart
              : frost
                ? rows.frost
                : rows.fire;
          // One square across, starting at the mouth (owner: "Maybe keep it to one square size").
          const mouth = c * CAMP_LOOK.breathMouth;
          ctx.globalAlpha = Math.min(1, (CAMP_LOOK.breathMs - breathAge) / CAMP_LOOK.breathFadeMs);
          drawSprite(ctx, 'breath', row, breathFrame, 0, mouth + c / 2, c, false);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
        if (!hasPicture) drawDragon(ctx, mx, my, c);
        // Hurt: a pip for each hit it can still take.
        if (dragon.hits < FRONTIER_DRAGON.hits) {
          drawPips(ctx, mx, my + c * 0.9, dragon.hits, FRONTIER_DRAGON.hits);
        }
      }
    }
    // The dragon's mark (encounters PR 4): a ring on the square it will land
    // on, while it circles; the player's troops are sent there.
    const dragonFight = world.hazards.encounter?.dragon ?? null;
    const dragonMark = dragonFight?.target ?? null;
    if (dragonFight !== null && dragonMark !== null && dragonFight.phase === 'circling') {
      const { px, py } = toPx(dragonMark.x, dragonMark.y);
      ctx.save();
      ctx.strokeStyle = CAMP_LOOK.dragonMark;
      ctx.lineWidth = Math.max(2, c * 0.1);
      ctx.beginPath();
      ctx.arc(px + c / 2, py + c / 2, c * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (const [dx, dy] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const) {
        ctx.moveTo(px + c / 2 + dx * c * 0.32, py + c / 2 + dy * c * 0.32);
        ctx.lineTo(px + c / 2 + dx * c * 0.78, py + c / 2 + dy * c * 0.78);
      }
      ctx.stroke();
      ctx.restore();
    }
    // For the tests: the dragon's side of its encounter.
    const dragonData =
      dragonFight === null
        ? ''
        : dragonMark === null
          ? `searching ${dragonFight.searchLeft}`
          : `${dragonFight.phase} ${dragonMark.x},${dragonMark.y} ${dragonFight.passesLeft}`;
    if (canvas.dataset['dragonFight'] !== dragonData) canvas.dataset['dragonFight'] = dragonData;
    // A troop or a marauder, drawn so the depth it stands at shows (owner:
    // "Maybe adjust the shadows to show depth on the sprites"). `draw` draws
    // it centred on (0, 0), `size` pixels across. On ground level it has a
    // shadow at its feet; down a pit it is smaller, dimmer and a little lower
    // in its square, and the pit's own dark is its shadow.
    const drawAtDepth = (
      x: number,
      y: number,
      cx: number,
      cy: number,
      draw: (on: CanvasRenderingContext2D, size: number) => void,
    ): void => {
      const depth = Math.max(0, world.lab.depths.depths[x + world.lab.state.size.x * y] ?? 0);
      ctx.save();
      if (depth === 0) {
        ctx.fillStyle = CAMP_LOOK.footShadow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + c * 0.4, c * 0.3, c * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(cx, cy);
        draw(ctx, c);
      } else {
        const scale = Math.max(CAMP_LOOK.pitScaleLeast, 1 - CAMP_LOOK.pitScalePerLevel * depth);
        const dim = Math.max(CAMP_LOOK.pitDimLeast, CAMP_LOOK.pitDimPerLevel ** depth);
        // Dimmed on a small canvas of its own, then copied: black laid over
        // the figure's own pixels ("source-atop"), which is what
        // `filter = brightness()` did, but a filter is slow on a phone, and
        // every figure in a pit had one on every frame (owner, on build 377:
        // "Game is slowing down again on the full map").
        const side = Math.ceil(c * 2 * ratio);
        const sctx = pitScratch.getContext('2d');
        if (sctx === null || side === 0) {
          ctx.translate(cx, cy + c * CAMP_LOOK.pitDrop);
          draw(ctx, c * scale);
        } else {
          if (pitScratch.width !== side || pitScratch.height !== side) {
            pitScratch.width = side;
            pitScratch.height = side;
          }
          sctx.setTransform(1, 0, 0, 1, 0, 0);
          sctx.globalCompositeOperation = 'source-over';
          sctx.clearRect(0, 0, side, side);
          sctx.setTransform(ratio, 0, 0, ratio, side / 2, side / 2);
          draw(sctx, c * scale);
          sctx.setTransform(1, 0, 0, 1, 0, 0);
          sctx.globalCompositeOperation = 'source-atop';
          sctx.fillStyle = `rgba(0, 0, 0, ${1 - dim})`;
          sctx.fillRect(0, 0, side, side);
          const half = side / ratio / 2;
          ctx.drawImage(
            pitScratch,
            cx - half,
            cy + c * CAMP_LOOK.pitDrop - half,
            half * 2,
            half * 2,
          );
        }
      }
      ctx.restore();
    };
    // Marauders (encounters): drawn wherever they are, over the fog too, as
    // the dragons are. Each walks from where it stood before the round.
    const marauders = world.hazards.encounter?.marauders ?? [];
    let marauderPointers = 0;
    // For the tests: where each pointer was drawn, in the map's own pixels.
    const marauderSpots: string[] = [];
    for (const marauder of marauders) {
      const march = lastMarch.get(marauder.id);
      let fx = marauder.x;
      let fy = marauder.y;
      if (march !== undefined) {
        const t = Math.min(1, Math.max(0, (now - march.at) / CAMP_LOOK.marauderStepMs));
        fx = march.x + (marauder.x - march.x) * t;
        fy = march.y + (marauder.y - march.y) * t;
      }
      const { px, py } = toPx(fx, fy);
      const mx = px + c / 2;
      const my = py + c / 2;
      const v = view();
      if (mx < 0 || my < 0 || mx > v.width || my > v.height) {
        // Off the screen: pointed at from the map's edge, as a dragon is.
        const size = Math.max(26, Math.min(38, c * 1.2));
        const edge = size * 0.9;
        const { x, y } = pointerSpot(mx, my, edge);
        marauderSpots.push(`${Math.round(x)},${Math.round(y)}`);
        drawMarauderPointer(ctx, x, y, Math.atan2(my - y, mx - x), size);
        if (!drawIcon(ctx, 'marauder', x, y, size * 0.8)) drawMarauder(ctx, x, y, size * 0.6);
        marauderPointers += 1;
        continue;
      }
      // It fits its square (owner: "They are twice the size of an apple tree.
      // The sprite should fit in a square").
      // Its walk (art.ts, `SPRITES.marauder`): the frames turn while it is
      // on the move; it stands on the passing frame. It faces the way it
      // walks, or its camp (or the nearer side edge, leaving) when standing.
      const walking =
        march !== undefined &&
        now - march.at < CAMP_LOOK.marauderStepMs &&
        (march.x !== marauder.x || march.y !== marauder.y);
      const camp = world.camps.find((k) => k.id === world.hazards.encounter?.campId);
      const aimX = marauder.leaving
        ? marauder.x < world.lab.state.size.x / 2
          ? -1
          : 1
        : (camp?.x ?? marauder.x) - marauder.x;
      const dx = walking && march !== undefined ? marauder.x - march.x : aimX;
      const dy = walking && march !== undefined ? marauder.y - march.y : 0;
      const upDown = Math.abs(dy) > Math.abs(dx);
      const rows = SPRITE_ROWS.marauder;
      // Just struck by a troop: its hit frames, for a moment.
      const hitAge = now - (lastHit.get(marauder.id) ?? -Infinity);
      const hit = hitAge < CAMP_LOOK.strikeMs;
      // Striking a troop or a barricade: its attack frames (they were in the
      // sheet and never played until build 367).
      const swingAge = now - (lastMarauderStrike.get(marauder.id) ?? -Infinity);
      const swing = !hit && swingAge >= 0 && swingAge < CAMP_LOOK.strikeMs;
      const row = hit
        ? rows.hit
        : swing
          ? rows.attack
          : marauder.leaving
            ? rows.loot
            : !walking
              ? rows.guard
              : upDown
                ? dy < 0
                  ? rows.back
                  : rows.front
                : rows.side;
      // Its picture is its kind (owner, on build 320: "use the existing images as strengths").
      const look = MARAUDER_LOOKS[marauder.kind];
      const frame = hit
        ? Math.min(3, Math.floor((hitAge / CAMP_LOOK.strikeMs) * 4))
        : swing
          ? Math.min(3, Math.floor((swingAge / CAMP_LOOK.strikeMs) * 4))
          : walking
            ? Math.floor(now / CAMP_LOOK.marauderFrameMs)
            : 0;
      drawAtDepth(marauder.x, marauder.y, mx, my, (on, size) => {
        if (!drawSprite(on, look, row, frame, 0, 0, size, dx < 0)) {
          if (!drawIcon(on, 'marauder', 0, 0, size)) drawMarauder(on, 0, 0, size);
        }
      });
      // Hurt: a pip for each hit it can still take.
      const most = marauderDef(marauder.kind).hits;
      if (marauder.hits < most) {
        drawPips(ctx, mx, my + c * 0.44, marauder.hits, most);
      }
    }
    if (canvas.dataset['marauderPointers'] !== String(marauderPointers)) {
      canvas.dataset['marauderPointers'] = String(marauderPointers);
    }
    // A card can come up over the map after this drawing (the tutorial's, a
    // tip) with nothing to draw the map again: so while pointers show, the
    // buttons and cards are measured once more a little later, and the map
    // is drawn again if they have moved.
    window.clearTimeout(coverTimer);
    if (marauderPointers > 0) {
      const drawnFor = JSON.stringify(covers);
      coverTimer = window.setTimeout(() => {
        if (JSON.stringify(mapCovers()) === drawnFor) return;
        stillFor = []; // the kept picture has the pointers where they were
        draw();
      }, CAMP_LOOK.coverCheckMs + 20);
    }
    if (canvas.dataset['marauderPointerAt'] !== marauderSpots.join(' ')) {
      canvas.dataset['marauderPointerAt'] = marauderSpots.join(' ');
    }
    // What the marauders have done to get in (encounters PR 3): planks over
    // each square they bridged, and pips on a barricade they are breaking.
    const works = world.hazards.encounter;
    if (works !== null) {
      const c = cellPixels();
      for (const i of works.bridged) {
        const { px, py } = toPx(i % world.lab.state.size.x, Math.floor(i / world.lab.state.size.x));
        drawBridge(ctx, { left: px, top: py, inner: c });
      }
      for (const b of works.breaking) {
        const { px, py } = toPx(b.x, b.y);
        drawPips(ctx, px + c / 2, py + c * 0.94, b.hits, FRONTIER_BARRICADE.hits);
      }
      const worksData = `${works.bridged.length} ${works.breaking.map((b) => `${b.x},${b.y}:${b.hits}`).join(' ')}`;
      if (canvas.dataset['siege'] !== worksData) canvas.dataset['siege'] = worksData;
    }
    // The troops (encounters PR 2): each on its square, walking from where it
    // stepped, striking, or on guard. The picked one stands in a ring.
    const troops = world.hazards.encounter?.troops ?? [];
    // The picked troop's ranges (owner: "Ranges and threat"), as outlines:
    // blue where it can move this round, red where it could strike from
    // where it stands, a heavy red one on a foe it can strike now.
    const pickedNow = troops.find((t) => t.id === pickedTroop);
    const setData = (key: string, value: string): void => {
      if (canvas.dataset[key] !== value) canvas.dataset[key] = value;
    };
    /** Outline each of `squares` in `colour`, the line `weight` of a square wide; `dashed` for a foe's threat. */
    const outline = (
      squares: { x: number; y: number }[],
      colour: string,
      weight: number,
      dashed = false,
    ): void => {
      ctx.save();
      const line = Math.max(2, c * weight);
      const inset = line / 2 + 1;
      ctx.lineWidth = line;
      if (dashed) ctx.setLineDash([c * 0.22, c * 0.14]);
      for (const sq of squares) {
        const at = toPx(sq.x, sq.y);
        // A dark line under the colour, so it shows on grass, dirt and stone alike.
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.lineWidth = line + 2;
        ctx.strokeRect(at.px + inset, at.py + inset, c - 2 * inset, c - 2 * inset);
        ctx.strokeStyle = colour;
        ctx.lineWidth = line;
        ctx.strokeRect(at.px + inset, at.py + inset, c - 2 * inset, c - 2 * inset);
      }
      ctx.restore();
    };
    const reach =
      pickedNow !== undefined && !pickedNow.moved && !pickedNow.acted
        ? troopReach(world, pickedNow.id)
        : [];
    const inReach = new Set(reach.map((sq) => `${sq.x},${sq.y}`));
    const range = pickedNow === undefined ? [] : strikeSquares(world, pickedNow.id);
    const foes: { x: number; y: number }[] = [
      ...(works?.marauders ?? []),
      ...(works !== null && works.dragon !== null
        ? world.hazards.dragons.filter((d) => d.id === works.dragon?.dragonId)
        : []),
    ];
    const targets = range.filter((sq) => foes.some((f) => f.x === sq.x && f.y === sq.y));
    const landing = deployable();
    // Outlined, not filled, so the ground under them still shows (owner, on build 351).
    ctx.save();
    ctx.strokeStyle = CAMP_LOOK.deploySquare;
    ctx.lineWidth = Math.max(2, c * 0.06);
    for (const sq of landing) {
      const at = toPx(sq.x, sq.y);
      ctx.strokeRect(at.px + 2, at.py + 2, c - 4, c - 4);
    }
    ctx.restore();
    setData('deploySquares', String(landing.length));
    // The ranges are outlines too, as the deploy squares are (owner, on build
    // 365: "Can't really see the movement and attack highlights. Let's go
    // with square outlines again"): the washes were lost on grass and dirt.
    outline(reach, CAMP_LOOK.troopReach, 0.07);
    outline(
      range.filter((sq) => !inReach.has(`${sq.x},${sq.y}`)),
      CAMP_LOOK.strikeRange,
      0.07,
    );
    // A foe it can strike now: a heavier outline, drawn over the others.
    outline(targets, CAMP_LOOK.strikeTarget, 0.13);
    // A marauder's plan, once it is tapped: its way this round, and the
    // squares where a troop standing would be struck.
    const plan = plannedMarauder === null ? null : marauderPlan(world, plannedMarauder);
    if (plan !== null) {
      outline(plan.threat, CAMP_LOOK.foeThreat, 0.07, true);
      outline(plan.path, CAMP_LOOK.foeWay, 0.07);
    }
    setData('troopReach', String(reach.length));
    setData('strikeRange', String(range.length));
    setData('strikeTargets', String(targets.length));
    setData(
      'marauderPlan',
      plan === null ? '' : `${plannedMarauder}:${plan.path.length}:${plan.threat.length}`,
    );
    for (const troop of troops) {
      const stepped = lastTroopStep.get(troop.id);
      const struck = lastStrike.get(troop.id);
      let fx = troop.x;
      let fy = troop.y;
      const walking = stepped !== undefined && now - stepped.at < walkMs(stepped.path);
      // The step of its way it is on now: from one square to its neighbour.
      let stepFrom = { x: troop.x, y: troop.y };
      let stepTo = stepFrom;
      if (walking) {
        const along = (now - stepped.at) / CAMP_LOOK.troopSquareMs;
        const k = Math.min(stepped.path.length - 2, Math.floor(along));
        stepFrom = stepped.path[k] ?? stepFrom;
        stepTo = stepped.path[k + 1] ?? stepFrom;
        const t = Math.min(1, along - k);
        fx = stepFrom.x + (stepTo.x - stepFrom.x) * t;
        fy = stepFrom.y + (stepTo.y - stepFrom.y) * t;
      }
      const { px, py } = toPx(fx, fy);
      const tx = px + c / 2;
      const ty = py + c / 2;
      if (troop.id === pickedTroop) {
        ctx.save();
        ctx.strokeStyle = CAMP_LOOK.troopRing;
        ctx.lineWidth = Math.max(2, c * 0.08);
        ctx.beginPath();
        ctx.arc(tx, ty, c * 0.46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const rows = SPRITE_ROWS.defender;
      let row: number = rows.guard;
      let frame = 0;
      let mirror = false;
      if (struck !== undefined && now >= struck.at && now - struck.at < CAMP_LOOK.strikeMs) {
        row = struck.second === true ? rows.attack2 : rows.attack;
        frame = Math.min(3, Math.floor(((now - struck.at) / CAMP_LOOK.strikeMs) * 4));
        mirror = struck.x < troop.x;
      } else if (now - (lastTroopHurt.get(troop.id) ?? -Infinity) < CAMP_LOOK.strikeMs) {
        // Just hurt: its hit frames, for a moment, as a marauder's are.
        const hurtAge = now - (lastTroopHurt.get(troop.id) ?? 0);
        row = rows.hit;
        frame = Math.min(3, Math.floor((hurtAge / CAMP_LOOK.strikeMs) * 4));
      } else if (walking) {
        const dx = stepTo.x - stepFrom.x;
        const dy = stepTo.y - stepFrom.y;
        row = dx !== 0 ? rows.side : dy < 0 ? rows.back : rows.front;
        frame = Math.floor(now / CAMP_LOOK.marauderFrameMs);
        mirror = dx < 0;
      }
      // One that has struck is done for the round. It was drawn faded, which
      // read as a fault (owner, on build 371: "Why are they transparent?"):
      // it is drawn whole now, and the pips over its head say what it has left.
      ctx.save();
      drawAtDepth(troop.x, troop.y, tx, ty, (on, size) => {
        if (!drawSprite(on, troop.kind, row, frame, 0, 0, size, mirror)) {
          drawIcon(on, 'troopBadge', 0, 0, size * 0.8);
        }
      });
      ctx.restore();
      // Hurt: a pip for each hit it can still take.
      const most = FRONTIER_TROOPS[troop.kind].hits;
      if (troop.hits < most) drawPips(ctx, tx, py + c * 0.94, troop.hits, most);
      // Over its head: a blue pip while it can still move, a red one while it can still strike.
      drawPips(ctx, tx - c * 0.1, py + c * 0.06, troop.moved ? 0 : 1, 1, CAMP_LOOK.movePip);
      drawPips(ctx, tx + c * 0.1, py + c * 0.06, troop.acted ? 0 : 1, 1, CAMP_LOOK.strikePip);
    }
    // For the tests, each troop's turn: "m" once it has moved, "a" once it has struck.
    const turnData = troops.map((t) => `${t.moved ? 'm' : '-'}${t.acted ? 'a' : '-'}`).join(' ');
    if (canvas.dataset['troopTurns'] !== turnData) canvas.dataset['troopTurns'] = turnData;
    // For the tests: where the troops are, and which is picked.
    const troopData = troops.map((t) => `${t.x},${t.y}`).join(' ');
    if (canvas.dataset['troops'] !== troopData) canvas.dataset['troops'] = troopData;
    const kindData = troops.map((t) => t.kind).join(' ');
    if (canvas.dataset['troopKinds'] !== kindData) canvas.dataset['troopKinds'] = kindData;
    // The beaten: 4 defeat frames, the last one held and fading out.
    fallen = fallen.filter((f) => now - f.at < CAMP_LOOK.defeatMs);
    for (const f of fallen) {
      const age = now - f.at;
      const { px, py } = toPx(f.x, f.y);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (CAMP_LOOK.defeatMs - age) / CAMP_LOOK.defeatFadeMs);
      const frame = Math.min(3, Math.floor(age / CAMP_LOOK.defeatFrameMs));
      drawSprite(ctx, f.sheet, f.row, frame, px + c / 2, py + c / 2, c * f.size, f.mirror);
      ctx.restore();
    }
    // For the tests: where the marauders are.
    const marauderData = marauders.map((m) => `${m.x},${m.y}`).join(' ');
    if (canvas.dataset['marauders'] !== marauderData) canvas.dataset['marauders'] = marauderData;
    // For the tests: how many dragons are pointed at from the edge.
    if (canvas.dataset['dragonPointers'] !== String(pointers)) {
      canvas.dataset['dragonPointers'] = String(pointers);
    }
    if (withPreviews) {
      if (mode.kind === 'placing' && mode.target !== null) {
        drawPlacePreview(ctx, mode.target, c, now);
      }
      if (held !== null) drawDigPreview(ctx, held, c);
    }
    for (const camp of world.camps) {
      if (sightOf(camp.x, camp.y) === 'shown') {
        const selected = mode.kind === 'camp' && mode.id === camp.id;
        if (selected) {
          drawRing(ctx, camp.x, camp.y, campRing(camp), c, 1, false);
        }
        drawCampMarker(ctx, camp, c, selected);
      }
    }
  }

  /** True if square (x, y), or one within 2 squares of it, is fog. */
  function fogNear(x: number, y: number): boolean {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (sightOf(x + dx, y + dy) === 'fog') return true;
      }
    }
    return false;
  }

  /**
   * The ground: fog, then every lit or greyed square, then the edge of the
   * lit area. With `part`, only the squares in it (the caller clips to it).
   */
  function drawGroundOn(
    ctx: CanvasRenderingContext2D,
    part: { x0: number; y0: number; x1: number; y1: number } | null,
  ): void {
    const css = view();
    const c = cellPixels();
    const size = world.lab.state.size;
    const margin = GROUND_MARGIN / c; // the ground's margin, in squares
    // The squares in view and in the margin, or in `part` (as far as it is in them).
    const x0 = Math.max(0, Math.floor(camera.x - margin), part?.x0 ?? 0);
    const y0 = Math.max(0, Math.floor(camera.y - margin), part?.y0 ?? 0);
    const x1 = Math.min(
      size.x - 1,
      Math.ceil(camera.x + camera.cells + margin),
      part?.x1 ?? size.x,
    );
    const y1 = Math.min(
      size.y - 1,
      Math.ceil(camera.y + rowsOf(camera, css) + margin),
      part?.y1 ?? size.y,
    );

    // Fog fills everything first, edge to edge (no gaps between fog squares).
    ctx.fillStyle = CAMP_MARKS.fog;
    ctx.fillRect(
      -GROUND_MARGIN,
      -GROUND_MARGIN,
      css.width + 2 * GROUND_MARGIN,
      css.height + 2 * GROUND_MARGIN,
    );
    // A faint, soft mottle, so the fog reads as darkness over ground, not a
    // hole. A patch reaches under 2 squares or so either way; where all of
    // those are lit or greyed, their squares cover it, so it is not drawn.
    // A patch reaches about 3 squares, so those just outside are drawn too.
    for (let y = y0 - 3; y <= y1 + 3; y += 1) {
      for (let x = x0 - 3; x <= x1 + 3; x += 1) {
        if ((x * 7 + y * 13) % 6 === 0 && fogNear(x, y)) {
          const { px, py } = toPx(x, y);
          const glow = ctx.createRadialGradient(
            px + c / 2,
            py + c / 2,
            0,
            px + c / 2,
            py + c / 2,
            c * 1.8,
          );
          glow.addColorStop(0, CAMP_MARKS.fogMottle);
          glow.addColorStop(1, 'rgba(255, 240, 220, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(px - c * 1.8, py - c * 1.8, c * 4.6, c * 4.6);
        }
      }
    }

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const sight = sightOf(x, y);
        if (sight === 'fog') {
          continue;
        }
        const { px, py } = toPx(x, y);
        const box = squareBox(px, py, c);
        const i = x + size.x * y;
        const depth = world.lab.depths.depths[i] ?? 0;
        // A gap-coloured backing, so lit and greyed squares keep Lab 1's thin grid.
        ctx.fillStyle = '#0d0b0a';
        ctx.fillRect(px, py, c, c);
        // Clay is a real block now (plan A1): it is drawn with its own texture.
        const clay = tops[i] === BLOCKS.clay.code ? clayTexture(x, y) : null;
        drawBlockSquare(
          ctx,
          tops[i] ?? 0,
          depth,
          shadowEdges(world.lab.depths, x, y),
          x,
          y,
          box,
          clay,
          steepEdges(world.lab.depths, x, y),
        );
        drawFeature(ctx, i, box, x, y, { px, py, c });
        // Hazards (docs/plans/hazards.md): water, and a pump on it.
        if (world.hazards.flooded[i] === true) {
          drawWater(ctx, box, x, y);
          // A pump set on the water: its picture (art.ts), else drawn by code.
          if (
            world.hazards.pumps.some((p) => p.x === x && p.y === y) &&
            !drawIcon(
              ctx,
              'pump',
              box.left + box.inner / 2,
              box.top + box.inner / 2,
              box.inner * 1.05,
            )
          ) {
            drawPump(ctx, box);
          }
        }
        // A building (owner, after the 0.17.0 build), one square each.
        const building = buildingOn(x, y);
        // A picture where there is one (art.ts), else the code's own drawing.
        // The picture is a little larger than the square: it has its own outline.
        const mid = { x: box.left + box.inner / 2, y: box.top + box.inner / 2 };
        const pictured = (name: IconName): boolean =>
          drawIcon(ctx, name, mid.x, mid.y, box.inner * 1.12);
        if (building?.kind === 'sawHouse' && !pictured('sawHouse')) drawSawHouse(ctx, box);
        if (building?.kind === 'sugarShack' && !pictured('sugarShack')) drawSugarShack(ctx, box);
        if (building?.kind === 'ciderHouse' && !pictured('ciderHouse')) drawCiderHouse(ctx, box);
        if (building?.kind === 'prospector' && !pictured('prospector')) drawProspector(ctx, box);
        // Fieldworks (encounters PR 3): drawn by code.
        if (building?.kind === 'barricade') drawBarricade(ctx, box);
        if (building?.kind === 'trench') drawTrench(ctx, box);
        // A work camp (owner, after the 0.20.0 build), one square since
        // engine 0.58.0 (owner: "Let's have all of the outbuildings be one
        // square"): its picture, the workers' heads drawn over it.
        if (
          building !== null &&
          (building.kind === 'lumberCamp' ||
            building.kind === 'farmCamp' ||
            building.kind === 'hermitCamp')
        ) {
          drawWorkCamp(ctx, box, building.kind, building.workers, pictured(building.kind));
        }
        // A crop (owner, after the 0.19.0 build): sprouts, or ripe.
        const sown = FRONTIER_CROPS[(world.crops[i] ?? 0) - 1];
        if (sown !== undefined) drawCrop(ctx, box, sown.crop, world.cropIn[i] === 0);
        // A mushroom (owner, after the 0.17.0 build): one of 7 looks, at a
        // spot of its square, both fixed by the square (mushroomLook).
        if (world.mushrooms[i] === true) {
          // A picture where there is one (art.ts), small, standing on the look's spot.
          const look = mushroomLook(i);
          const size = box.inner * 0.42;
          const icon = MUSHROOM_ICONS[i % MUSHROOM_ICONS.length];
          const pictured =
            icon !== undefined &&
            drawIcon(
              ctx,
              icon,
              box.left + box.inner * look.fx,
              box.top + box.inner * look.fy - size / 2,
              size,
            );
          if (!pictured) drawMushroom(ctx, box, look);
        }
        // A fire (hazards PR 3), drawn still: the ground is drawn once and kept.
        if (world.hazards.fires[i] === true) drawFire(ctx, box, x, y, 0);
        if (sight === 'greyed') {
          drawGreyed(ctx, px, py, c);
        }
      }
    }

    // The edge of the lit area: a soft shade inside, a glow spilling outside, a thin line on it.
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (sightOf(x, y) === 'shown') {
          drawLitEdges(ctx, x, y, c);
        }
      }
    }
  }

  /** The canvas's data attributes as last written, and the world they were worked out for: see `writeCanvasData`. */
  const canvasData = new Map<string, string>();
  let canvasDataWorld: CampWorld | null = null;
  let canvasDataSights: Sight[] | null = null;

  /** What the map shows, as data attributes on the canvas, for the e2e tests. */
  function writeCanvasData(c: number): void {
    // Every frame calls this: write an attribute only when its value changed
    // (each write makes the browser look at the page's styles again), and
    // work out the world's part only when the world changed (owner, after the
    // 0.28.0 build: "The game still slows down when the map is full").
    const put = (key: string, value: string): void => {
      if (canvasData.get(key) === value) return;
      canvasData.set(key, value);
      canvas.dataset[key] = value;
    };
    put('groundDraws', String(groundDraws));
    put('groundDrawn', groundDrawn);
    put('camX', String(camera.x));
    put('camY', String(camera.y));
    put('cells', String(camera.cells));
    put('cellPx', String(c));
    put('mode', mode.kind);
    // The square a new camp would go on, while placing: '' if none yet.
    put(
      'target',
      mode.kind === 'placing' && mode.target !== null ? `${mode.target.x},${mode.target.y}` : '',
    );
    if (canvasDataWorld === world && canvasDataSights === sights) return;
    canvasDataWorld = world;
    canvasDataSights = sights;
    canvas.dataset['shown'] = String(sights.filter((s) => s === 'shown').length);
    canvas.dataset['greyed'] = String(sights.filter((s) => s === 'greyed').length);
    canvas.dataset['camps'] = String(world.camps.length);
    // The camps whose barracks is drawn on the map, by number (for the tests).
    canvas.dataset['barracks'] = world.camps
      .filter((camp) => camp.barracks)
      .map((camp) => camp.id)
      .join(' ');
    // What waits for the player (campReady.ts): badges on the map.
    canvas.dataset['smeltersDone'] = String(
      world.camps.filter((k) => smelterState(k) === 'done').length,
    );
    canvas.dataset['pensFull'] = String(world.camps.filter((k) => penFull(k)).length);
    // For the e2e tests: the shift, and where the animals are.
    canvas.dataset['shift'] = String(world.turn.shift);
    canvas.dataset['animals'] = world.surface.animals.map((a) => `${a.x},${a.y}`).join(' ');
    // ...and the stumps (felled trees that will grow back), drawn as rings.
    const width = world.lab.state.size.x;
    const stumps: string[] = [];
    world.surface.stumps.forEach((stump, i) => {
      if (stump !== NO_FEATURE) stumps.push(`${i % width},${Math.floor(i / width)}`);
    });
    canvas.dataset['stumps'] = stumps.join(' ');
    // ...and the hazards: flooded squares and pumps (hazards PR 2).
    const flooded: string[] = [];
    world.hazards.flooded.forEach((wet, i) => {
      if (wet) flooded.push(`${i % width},${Math.floor(i / width)}`);
    });
    canvas.dataset['flooded'] = flooded.join(' ');
    canvas.dataset['pumps'] = world.hazards.pumps.map((p) => `${p.x},${p.y}`).join(' ');
    const fires: string[] = [];
    world.hazards.fires.forEach((burning, i) => {
      if (burning) fires.push(`${i % width},${Math.floor(i / width)}`);
    });
    canvas.dataset['fires'] = fires.join(' ');
    canvas.dataset['dragons'] = world.hazards.dragons.map((d) => `${d.x},${d.y}`).join(' ');
    const mushrooms: string[] = [];
    world.mushrooms.forEach((m, i) => {
      if (m) mushrooms.push(`${i % width},${Math.floor(i / width)}`);
    });
    canvas.dataset['mushrooms'] = mushrooms.join(' ');
    // The crops, as "x,y:crop" with ":ripe" once ripe.
    const crops: string[] = [];
    world.crops.forEach((k, i) => {
      const def = FRONTIER_CROPS[k - 1];
      if (def === undefined) return;
      const ripe = world.cropIn[i] === 0 ? ':ripe' : '';
      crops.push(`${i % width},${Math.floor(i / width)}:${def.crop}${ripe}`);
    });
    canvas.dataset['crops'] = crops.join(' ');
    // The buildings, as "kind@x,y".
    canvas.dataset['buildings'] = world.buildings.map((b) => `${b.kind}@${b.x},${b.y}`).join(' ');
    // Each camp's defense level, as drawn on its marker: "id:level".
    canvas.dataset['defenses'] = world.camps.map((camp) => `${camp.id}:${camp.defense}`).join(' ');
  }

  /** The building on square (x, y), or `null`. */
  function buildingOn(x: number, y: number): FrontierBuilding | null {
    return (
      world.buildings.find((b) =>
        buildingFootprint(b.kind, b.x, b.y).some((s) => s.x === x && s.y === y),
      ) ?? null
    );
  }

  /** True if square (x, y) is on the map, not in fog, and has a tree or an apple tree: part of a forest. */
  function forestAt(x: number, y: number): boolean {
    const size = world.lab.state.size;
    if (x < 0 || y < 0 || x >= size.x || y >= size.y || sightOf(x, y) === 'fog') {
      return false;
    }
    const feature = world.surface.features[x + size.x * y];
    return isTree(feature);
  }

  /**
   * What grows on square `i` (grass, a tree, an apple tree), drawn over its
   * block and hiding it. Trees join the forest squares beside them. A stump
   * is drawn small, over the block.
   */
  function drawFeature(
    ctx: CanvasRenderingContext2D,
    i: number,
    box: SquareBox,
    x: number,
    y: number,
    cell: { px: number; py: number; c: number },
  ): void {
    const feature = world.surface.features[i];
    if (feature === GRASS) {
      drawGrass(ctx, box, x, y);
      return;
    }
    if (!isTree(feature)) {
      const stump = world.surface.stumps[i] ?? NO_FEATURE;
      if (stump !== NO_FEATURE && world.surface.planted[i] === true) {
        drawSapling(ctx, box, stump === APPLE_TREE, stump === MAPLE_TREE); // a planted sapling
      } else if (stump !== NO_FEATURE) {
        drawStump(ctx, box); // a felled tree that will grow back
      }
      return;
    }
    const joins = {
      n: forestAt(x, y - 1),
      e: forestAt(x + 1, y),
      s: forestAt(x, y + 1),
      w: forestAt(x - 1, y),
    };
    if (feature === TREE) {
      drawForest(ctx, cell, box, x, y, joins);
    } else if (feature === MAPLE_TREE) {
      drawMapleTree(ctx, cell, box, x, y, joins, world.surface.apples[i] ?? 0);
    } else {
      drawAppleTree(ctx, cell, box, x, y, joins, world.surface.apples[i] ?? 0);
    }
  }

  /**
   * The animals on lit squares (never in fog or on greyed ground). An animal
   * that has just stepped slides across from where it was.
   */
  function drawAnimals(ctx: CanvasRenderingContext2D, c: number): void {
    const now = performance.now();
    for (const animal of world.surface.animals) {
      if (sightOf(animal.x, animal.y) !== 'shown') {
        continue;
      }
      const step = lastStep.get(animal.id);
      let ax = animal.x;
      let ay = animal.y;
      let facing = 0;
      if (step !== undefined) {
        facing = step.facing;
        const t = Math.min(1, Math.max(0, (now - step.at) / CAMP_LOOK.animalSlideMs));
        ax = step.x + (animal.x - step.x) * t;
        ay = step.y + (animal.y - step.y) * t;
      }
      const { px, py } = toPx(ax, ay);
      // A picture of a sheep, upright (turned round, it looked like a bug:
      // owner, on the first build with it). Each animal keeps one of the
      // looks; one drawn walking left is mirrored after a step to the right.
      const look = SHEEP_LOOKS[animal.id % SHEEP_LOOKS.length];
      let hasPicture = false;
      if (look !== undefined) {
        ctx.save();
        ctx.translate(px + c / 2, py + c / 2);
        if (look.side && step !== undefined && Math.cos(facing) > 0.5) ctx.scale(-1, 1);
        hasPicture = drawIcon(ctx, look.icon, 0, 0, c * 0.92);
        ctx.restore();
      }
      if (!hasPicture) drawAnimal(ctx, px + c / 2, py + c / 2, c, facing);
    }
  }

  /** Note each animal that moved between `before` and the world now, for `drawAnimals`. */
  /** Note each dragon that flew in the night, so it glides there in the morning. */
  function noteFlights(before: FrontierDragon[], ms = CAMP_LOOK.dragonFlightMs, wait = 0): void {
    for (const dragon of world.hazards.dragons) {
      const was = before.find((d) => d.id === dragon.id);
      if (was !== undefined && (was.x !== dragon.x || was.y !== dragon.y)) {
        // `wait`: it stays where it was that long first (its breath plays there).
        lastFlight.set(dragon.id, { x: was.x, y: was.y, at: performance.now() + wait, ms });
      }
    }
    if (lastFlight.size > 0) cues.start();
  }

  /** A row of `of` small pips centred on (x, y), `left` of them full: the hits someone can still take. */
  function drawPips(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    left: number,
    of: number,
    full: string = CAMP_LOOK.pipFull,
  ): void {
    const r = Math.max(2, cellPixels() * 0.07);
    ctx.save();
    for (let i = 0; i < of; i += 1) {
      ctx.beginPath();
      ctx.arc(x + (i - (of - 1) / 2) * r * 2.6, y, r, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? full : CAMP_LOOK.pipEmpty;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = CAMP_LOOK.pipEdge;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Take the dragons' news (campWorld.ts): each attack starts that dragon's breath at its square. */
  function dragonNewsNow(): DragonAttack[] {
    const news = takeDragonNews();
    for (const attack of news) {
      breaths.set(attack.dragonId, { x: attack.x, y: attack.y, at: performance.now() });
    }
    if (news.length > 0) {
      cues.start();
      // For the tests: how many breaths have begun.
      breathsBegun += news.length;
      canvas.dataset['breaths'] = String(breathsBegun);
    }
    return news;
  }

  function noteSteps(before: Animal[]): void {
    for (const animal of world.surface.animals) {
      const was = before.find((a) => a.id === animal.id);
      if (was !== undefined && (was.x !== animal.x || was.y !== animal.y)) {
        const facing = Math.atan2(animal.y - was.y, animal.x - was.x);
        lastStep.set(animal.id, { x: was.x, y: was.y, at: performance.now(), facing });
      }
    }
  }

  /** A greyed square: its colour drained, and darker. */
  function drawGreyed(ctx: CanvasRenderingContext2D, px: number, py: number, c: number): void {
    ctx.save();
    // "saturation" keeps the picture's brightness but takes the colour of
    // what is drawn on top: grey, so the square loses its colour.
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(px, py, c, c);
    ctx.restore();
    ctx.fillStyle = `rgba(8, 7, 6, ${CAMP_LOOK.greyedDim})`;
    ctx.fillRect(px, py, c, c);
  }

  /** Along each edge of lit square (x, y) that borders a square that is not lit. */
  function drawLitEdges(ctx: CanvasRenderingContext2D, x: number, y: number, c: number): void {
    const { px, py } = toPx(x, y);
    for (const step of SQUARE_STEPS) {
      if (sightOf(x + step.dx, y + step.dy) === 'shown') {
        continue;
      }
      // Inside: a shade fading in from the edge, like dusk at the lantern's reach.
      edgeGradient(
        ctx,
        step.direction,
        px,
        py,
        c,
        CAMP_LOOK.edgeWidth,
        `0, 0, 0`,
        CAMP_LOOK.edgeAlpha,
        false,
      );
      // Outside: the lantern light spilling a little way into the dark.
      edgeGradient(
        ctx,
        step.direction,
        px,
        py,
        c,
        CAMP_LOOK.spillWidth,
        CAMP_MARKS.spill,
        CAMP_LOOK.spillAlpha,
        true,
      );
      // On the edge: a thin warm line, so the reach of the camps reads at a glance.
      const line = Math.max(1.5, c * 0.05);
      ctx.fillStyle = CAMP_MARKS.border;
      if (step.direction === 'north') ctx.fillRect(px, py - line / 2, c, line);
      else if (step.direction === 'south') ctx.fillRect(px, py + c - line / 2, c, line);
      else if (step.direction === 'west') ctx.fillRect(px - line / 2, py, line, c);
      else ctx.fillRect(px + c - line / 2, py, line, c);
    }
  }

  /**
   * A gradient strip along one edge of the square at (px, py): `width` (a
   * part of the square) wide, `alpha` strong at the edge and clear at its
   * far side. `outside` puts it in the neighbouring square instead.
   */
  function edgeGradient(
    ctx: CanvasRenderingContext2D,
    edge: SquareDirection,
    px: number,
    py: number,
    c: number,
    width: number,
    rgb: string,
    alpha: number,
    outside: boolean,
  ): void {
    const w = c * width;
    // The gradient runs from the edge (`from`) to `w` away from it (`to`);
    // inside the square, or in the neighbour's when `outside`.
    const sign = outside ? -1 : 1;
    let from: { x: number; y: number };
    let to: { x: number; y: number };
    let rect: { x: number; y: number; w: number; h: number };
    if (edge === 'north') {
      from = { x: px, y: py };
      to = { x: px, y: py + sign * w };
      rect = { x: px, y: outside ? py - w : py, w: c, h: w };
    } else if (edge === 'south') {
      from = { x: px, y: py + c };
      to = { x: px, y: py + c - sign * w };
      rect = { x: px, y: outside ? py + c : py + c - w, w: c, h: w };
    } else if (edge === 'west') {
      from = { x: px, y: py };
      to = { x: px + sign * w, y: py };
      rect = { x: outside ? px - w : px, y: py, w, h: c };
    } else {
      from = { x: px + c, y: py };
      to = { x: px + c - sign * w, y: py };
      rect = { x: outside ? px + c : px + c - w, y: py, w, h: c };
    }
    const gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
    gradient.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }

  /**
   * A camp: its 3 x 3 base (a warm wash with a gold edge over the nine
   * squares), and on the middle square a dark disc with a gold ring, a tent,
   * and a tag with its level.
   */
  function drawCampMarker(
    ctx: CanvasRenderingContext2D,
    camp: Camp,
    c: number,
    selected: boolean,
  ): void {
    const { px, py } = toPx(camp.x, camp.y);
    const cx = px + c / 2;
    const cy = py + c / 2;
    // The base: the footprint, one square either side of the middle.
    const base = { x: px - c + c * 0.06, y: py - c + c * 0.06, size: c * 3 - c * 0.12 };
    ctx.fillStyle = CAMP_MARKS.baseWash;
    ctx.fillRect(base.x, base.y, base.size, base.size);
    ctx.lineWidth = Math.max(2, c * (selected ? 0.09 : 0.06));
    ctx.strokeStyle = CAMP_MARKS.markerRing;
    ctx.strokeRect(base.x, base.y, base.size, base.size);
    // Its defenses round the edge (hazards PR 5): stakes, a wall, a gatehouse.
    drawCampWall(ctx, base, c, camp.defense);
    const r = c * CAMP_LOOK.markerRadius;
    // The camp is the disc with a tent, as before the pictures, small enough
    // to sit in the centre square of its 3 x 3; what the camp has is set
    // round it, each thing in a square of its own, inside the wall (owner:
    // "Make the camp icon smaller and fit in the center square. Arrange the
    // other symbols and upgrades around each in a square if possible"):
    //   lantern or tower | pen      | defenses
    //                    | camp     |
    //   smelter          | barracks | level
    const my = cy;
    const tagOff = c * 0.95;
    // The disc's soft shadow, as a gradient ring: a blurred shadow
    // (`shadowBlur`) is slow on a phone, and each camp had one on every frame
    // drawn in full.
    ctx.save();
    const soft = c * 0.2;
    const shade = ctx.createRadialGradient(cx, my, Math.max(0, r - soft * 0.5), cx, my, r + soft);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, my, r + soft, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CAMP_MARKS.markerDisc;
    ctx.beginPath();
    ctx.arc(cx, my, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = Math.max(2, c * (selected ? 0.1 : 0.07));
    ctx.strokeStyle = CAMP_MARKS.markerRing;
    ctx.beginPath();
    ctx.arc(cx, my, r, 0, Math.PI * 2);
    ctx.stroke();

    // The tent: a triangle with a door.
    const t = r * 0.62;
    ctx.fillStyle = CAMP_MARKS.tent;
    ctx.beginPath();
    ctx.moveTo(cx, my - t);
    ctx.lineTo(cx + t, my + t * 0.7);
    ctx.lineTo(cx - t, my + t * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = CAMP_MARKS.tentDoor;
    ctx.beginPath();
    ctx.moveTo(cx, my - t * 0.05);
    ctx.lineTo(cx + t * 0.32, my + t * 0.7);
    ctx.lineTo(cx - t * 0.32, my + t * 0.7);
    ctx.closePath();
    ctx.fill();

    // The level, in a small tag at the bottom right.
    const tagR = Math.max(6, c * 0.24);
    const tx = cx + tagOff;
    const ty = my + tagOff;
    ctx.fillStyle = CAMP_MARKS.levelTag;
    ctx.beginPath();
    ctx.arc(tx, ty, tagR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CAMP_MARKS.levelText;
    ctx.font = `800 ${Math.round(tagR * 1.3)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A deep camp's tag says D: it has no level to grow (progression PR 6).
    ctx.fillText(camp.deep ? (camp.shaft ? 'D2' : 'D') : String(camp.level), tx, ty + tagR * 0.06);

    // The additions' pictures, each inside its own square.
    const addOn = c * 0.76;
    const rowY = cy - tagOff;
    if (camp.pen) drawIcon(ctx, 'pen', cx, rowY, addOn);
    // What waits for the player (campReady.ts): a badge at the corner of the
    // square (the pen's at the bottom middle). A full pen: its count on gold. A smelter with no ore left: a
    // tick on green; with ore but no coal: a ! on red.
    const badge = (bx: number, by: number, text: string, fill: string): void => {
      const br = Math.max(5, c * 0.2);
      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#18130f';
      ctx.lineWidth = Math.max(1, c * 0.04);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18130f';
      ctx.font = `800 ${Math.round(br * 1.4)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx, by + br * 0.08);
      ctx.restore();
    };
    // The pen's at the bottom middle of its square, clear of the wall above
    // (owner: "Put the sheep number at the bottom middle of the square").
    if (penFull(camp)) badge(cx, rowY + c * 0.22, String(camp.penned), '#ffd666');
    // Until its picture has loaded, a smelter is a small flame in a tag.
    if (camp.smelter && !drawIcon(ctx, 'smelter', cx - tagOff, ty, addOn)) {
      const fx = cx - tagOff;
      ctx.fillStyle = CAMP_MARKS.levelTag;
      ctx.beginPath();
      ctx.arc(fx, ty, tagR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8a2b';
      ctx.beginPath();
      ctx.moveTo(fx, ty - tagR * 0.7);
      ctx.quadraticCurveTo(fx + tagR * 0.65, ty, fx, ty + tagR * 0.6);
      ctx.quadraticCurveTo(fx - tagR * 0.65, ty, fx, ty - tagR * 0.7);
      ctx.fill();
    }

    const smelting = smelterState(camp);
    if (smelting === 'done') badge(cx - tagOff + c * 0.3, ty - c * 0.28, '✓', '#7fd66b');
    if (smelting === 'noCoal') badge(cx - tagOff + c * 0.3, ty - c * 0.28, '!', '#ff7a5c');

    // A lantern: a small warm light in a tag in the top left square. A watch
    // tower is its picture there instead.
    if (
      camp.lantern &&
      !(camp.tower && drawIcon(ctx, 'watchTower', cx - tagOff, rowY, addOn)) &&
      // A plain lantern's picture, small (owner, on build 299: "a smaller lantern").
      !(!camp.tower && drawIcon(ctx, 'lantern', cx - tagOff, rowY, addOn * 0.8))
    ) {
      const lx = cx - tagOff;
      const ly = my - tagOff;
      ctx.fillStyle = CAMP_MARKS.levelTag;
      ctx.beginPath();
      ctx.arc(lx, ly, tagR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd36b';
      ctx.fillRect(lx - tagR * 0.35, ly - tagR * 0.4, tagR * 0.7, tagR * 0.8);
      ctx.fillStyle = '#c27443';
      ctx.fillRect(lx - tagR * 0.5, ly - tagR * 0.62, tagR, tagR * 0.24);
      ctx.fillRect(lx - tagR * 0.5, ly + tagR * 0.4, tagR, tagR * 0.22);
      if (camp.tower) {
        // A watch tower over it: a stone ring round the lantern's tag and a
        // battlement on top, so it is told from a plain lantern.
        ctx.strokeStyle = '#d7dbe0';
        ctx.lineWidth = Math.max(1.5, tagR * 0.28);
        ctx.beginPath();
        ctx.arc(lx, ly, tagR * 1.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#d7dbe0';
        for (const k of [-0.6, 0, 0.6]) {
          ctx.fillRect(lx + k * tagR - tagR * 0.18, ly - tagR * 1.5, tagR * 0.36, tagR * 0.4);
        }
      }
    }

    // A barracks: its picture in the bottom middle square (owner, on build
    // 358: "We need a barracks icon for camps"). Until the picture has
    // loaded, crossed swords in a tag.
    if (camp.barracks && !drawIcon(ctx, 'barracks', cx, ty, addOn)) {
      ctx.fillStyle = CAMP_MARKS.levelTag;
      ctx.beginPath();
      ctx.arc(cx, ty, tagR, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(tagR * 1.2)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚔️', cx, ty + tagR * 0.06);
    }

    // Defenses: a shield with the level, at the top right (hazards PR 5).
    drawDefenseTag(ctx, cx + tagOff, my - tagOff, tagR * 1.9, camp.defense);
  }

  /** A circle round square (x, y) at `radius` squares, as the ring a camp lights. */
  function drawRing(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    c: number,
    alpha: number,
    dashed: boolean,
  ): void {
    const { px, py } = toPx(x, y);
    // `inCircle` covers squares to about radius + 0.5 (see campWorld.ts); the line goes just outside them.
    const r = (radius + 0.5) * c;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = CAMP_MARKS.ring;
    ctx.lineWidth = Math.max(2, c * 0.07);
    if (dashed) {
      ctx.setLineDash([c * 0.3, c * 0.18]);
    }
    ctx.beginPath();
    ctx.arc(px + c / 2, py + c / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** A held long press: the squares it would dig washed orange, and the 3 x 3 outlined. */
  function drawDigPreview(
    ctx: CanvasRenderingContext2D,
    at: NonNullable<typeof held>,
    c: number,
  ): void {
    ctx.save();
    ctx.fillStyle = CAMP_MARKS.digWash;
    for (const sq of at.dug) {
      const { px, py } = toPx(sq.x, sq.y);
      ctx.fillRect(px, py, c, c);
    }
    // What it would gather from the surface: washed green.
    ctx.fillStyle = CAMP_MARKS.gatherWash;
    for (const sq of at.taken) {
      const { px, py } = toPx(sq.x, sq.y);
      ctx.fillRect(px, py, c, c);
    }
    const { px, py } = toPx(at.x - 1, at.y - 1);
    ctx.strokeStyle = CAMP_MARKS.digOutline;
    ctx.lineWidth = Math.max(2, c * 0.08);
    ctx.setLineDash([c * 0.25, c * 0.15]);
    ctx.strokeRect(
      px + ctx.lineWidth / 2,
      py + ctx.lineWidth / 2,
      c * 3 - ctx.lineWidth,
      c * 3 - ctx.lineWidth,
    );
    // The cost on the map, above the 3 x 3 (below it at the top edge), where
    // the finger does not cover it: "⚡4", red if the shift has too few taps.
    if (at.dug.length + at.taken.length > 0) {
      const cost = digAreaPreview(world, at.x, at.y).cost;
      const label = `⚡${cost}`;
      ctx.setLineDash([]);
      ctx.font = `700 ${Math.max(11, Math.round(c * 0.42))}px system-ui, sans-serif`;
      const w = ctx.measureText(label).width + c * 0.4;
      const h = Math.max(16, c * 0.62);
      const above = py - h - c * 0.12;
      const top = above >= 0 ? above : py + c * 3 + c * 0.12;
      const left = px + (c * 3 - w) / 2;
      ctx.fillStyle = 'rgba(24, 19, 15, 0.92)';
      ctx.strokeStyle =
        cost > world.turn.tapsLeft ? CAMP_MARKS.notLevelWash : CAMP_MARKS.digOutline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      // roundRect is newer (Chrome 99): an older WebView gets square corners.
      if (typeof ctx.roundRect === 'function') ctx.roundRect(left, top, w, h, h / 2);
      else ctx.rect(left, top, w, h);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cost > world.turn.tapsLeft ? '#ff9a7f' : '#ffe2b0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, left + w / 2, top + h / 2);
    }
    ctx.restore();
  }

  /** Where the new camp would go: its ring, the squares it would light, and a pulsing square. */
  function drawPlacePreview(
    ctx: CanvasRenderingContext2D,
    target: { x: number; y: number },
    c: number,
    now: number,
  ): void {
    const width = world.lab.state.size.x;
    const height = world.lab.state.size.y;
    const refusal = placeRefusal(world, target.x, target.y);
    const blocked = refusal !== null && refusal !== 'cost';
    // The new ring and the squares it would light, only where a camp can
    // stand: on a refused target they would say the opposite of the red
    // footprint (review of PR #120).
    if (!blocked) {
      ctx.fillStyle = CAMP_MARKS.previewWash;
      for (const i of preview) {
        const { px, py } = toPx(i % width, Math.floor(i / width));
        ctx.fillRect(px, py, c, c);
      }
      const ring = placingDeep ? FRONTIER_DEEP_CAMP.radius : campRadius(1);
      drawRing(ctx, target.x, target.y, ring, c, 1, true);
    }
    const pulse =
      0.6 +
      0.4 * Math.cos(((now % CAMP_LOOK.targetPulseMs) / CAMP_LOOK.targetPulseMs) * Math.PI * 2);
    // The 3 x 3 footprint: gold if a camp can stand there, red if not. On
    // uneven ground, the squares not at the middle square's depth are washed red.
    const middleDepth = world.lab.depths.depths[target.x + width * target.y] ?? 0;
    for (const sq of footprintOf(target.x, target.y)) {
      if (sq.x < 0 || sq.y < 0 || sq.x >= width || sq.y >= height) {
        continue; // off the map: nothing to wash
      }
      const depth = world.lab.depths.depths[sq.x + width * sq.y];
      if (refusal === 'notLevel' && depth !== undefined && depth !== middleDepth) {
        const at = toPx(sq.x, sq.y);
        ctx.fillStyle = CAMP_MARKS.notLevelWash;
        ctx.fillRect(at.px, at.py, c, c);
      }
    }
    const { px, py } = toPx(target.x, target.y);
    ctx.save();
    if (blocked) {
      // A dark band under the red dashes, so the outline reads over clay's
      // reddish ground too (review of PR #122).
      ctx.strokeStyle = CAMP_MARKS.notLevelHalo;
      ctx.lineWidth = Math.max(4, c * 0.17);
      ctx.strokeRect(
        px - c + ctx.lineWidth / 2,
        py - c + ctx.lineWidth / 2,
        c * 3 - ctx.lineWidth,
        c * 3 - ctx.lineWidth,
      );
    }
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = blocked ? CAMP_MARKS.notLevel : CAMP_MARKS.target;
    ctx.lineWidth = Math.max(2, c * 0.09);
    ctx.setLineDash(blocked ? [c * 0.25, c * 0.15] : []);
    ctx.strokeRect(
      px - c + ctx.lineWidth / 2,
      py - c + ctx.lineWidth / 2,
      c * 3 - ctx.lineWidth,
      c * 3 - ctx.lineWidth,
    );
    ctx.restore();
    if (blocked) {
      return; // no tent where no camp can stand
    }
    // A faint tent where the camp would stand.
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawCampMarker(
      ctx,
      {
        id: 0,
        x: target.x,
        y: target.y,
        level: 1,
        smelter: false,
        lantern: false,
        tower: false,
        barracks: false,
        guards: 0,
        guardsHealing: [],
        archers: 0,
        archersHealing: [],
        knights: 0,
        knightsHealing: [],
        dogsHealing: [],
        shaft: false,
        pen: false,
        penned: 0,
        breedIn: 0,
        smelterLevel: 0,
        smeltIron: 0,
        smeltCopper: 0,
        smeltTin: 0,
        smeltSilver: 0,
        smeltGold: 0,
        smeltCoal: 0,
        deep: false,
        defense: 0,
      },
      c,
      false,
    );
    ctx.restore();
  }

  function drawEffects(ctx: CanvasRenderingContext2D, now: number, c: number): void {
    for (const effect of effects) {
      const { px, py } = toPx(effect.x, effect.y);
      const t = (now - effect.start) / effectMs(effect.kind);
      if (effect.kind === 'mined') {
        drawMinedCue(ctx, px, py, c, t, effect.label);
      } else if (effect.kind === 'refused') {
        drawRefusedCue(ctx, px, py, c, t, effect.higher, toPx);
      } else if (effect.kind === 'tooHard') {
        drawTooHardCue(ctx, px, py, c, t, effect.label);
      } else {
        // The ring spreading out from a camp as the fog lifts.
        const eased = 1 - (1 - Math.min(1, t)) ** 3;
        const radius = effect.fromRadius + (effect.toRadius - effect.fromRadius) * eased;
        drawRing(ctx, effect.x, effect.y, radius, c, Math.max(0, 1 - t * 0.9), false);
      }
    }
  }

  /** "Needs a level 2 camp": a blue wash with a padlock on the square, and the label floating up. */
  function drawTooHardCue(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    c: number,
    t: number,
    label: string,
  ): void {
    const fade = Math.max(0, 1 - t);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = CAMP_MARKS.tooHardWash;
    ctx.fillRect(px, py, c, c);
    ctx.strokeStyle = CAMP_MARKS.tooHard;
    ctx.lineWidth = Math.max(2, c * 0.08);
    ctx.strokeRect(
      px + ctx.lineWidth / 2,
      py + ctx.lineWidth / 2,
      c - ctx.lineWidth,
      c - ctx.lineWidth,
    );
    // The padlock: a body and a shackle, popping in a little at the start.
    const pop = 1 + 0.25 * Math.max(0, 1 - t * 5);
    const s = c * 0.22 * pop;
    const cx = px + c / 2;
    const cy = py + c / 2 + s * 0.3;
    ctx.fillStyle = CAMP_MARKS.tooHard;
    ctx.fillRect(cx - s, cy - s * 0.2, s * 2, s * 1.5);
    ctx.lineWidth = Math.max(2, s * 0.35);
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.2, s * 0.65, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
    drawFloatingLabel(ctx, px, py - c * 0.2, c, t, label, CAMP_MARKS.tooHard);
  }

  const cues = cueLoop((now) => {
    effects = effects.filter((e) => now - e.start < effectMs(e.kind));
    draw(now);
    // For the tests: how many cues are still playing (0 once the map is still).
    canvas.dataset['effects'] = String(effects.length);
    // While the camp tool has a target, keep drawing: its square pulses. So
    // too while an animal is still sliding to where End shift moved it.
    const sliding =
      [...lastStep.values()].some((step) => now - step.at < CAMP_LOOK.animalSlideMs) ||
      [...lastFlight.values()].some((f) => now - f.at < f.ms) ||
      [...lastMarch.values()].some((m) => now - m.at < CAMP_LOOK.marauderStepMs) ||
      [...breaths.values()].some((b) => now - b.at < CAMP_LOOK.breathMs) ||
      [...lastTroopStep.values()].some((t) => now - t.at < walkMs(t.path)) ||
      [...lastStrike.values()].some((t) => now - t.at < CAMP_LOOK.strikeMs) ||
      [...lastMarauderStrike.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      [...lastDragonHit.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      [...lastHit.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      [...lastTroopHurt.values()].some((at) => now - at < CAMP_LOOK.strikeMs) ||
      fallen.some((f) => now - f.at < CAMP_LOOK.defeatMs);
    return effects.length > 0 || sliding || (mode.kind === 'placing' && mode.target !== null);
  });

  // Draw again whenever the map's box changes size (owner, on the hazards
  // build: "I clicked on a block outside of the circle and the screen
  // stretched out"). The canvas takes its pixel size only when it is drawn;
  // if the tray or a panel grows or shrinks after the last draw, the browser
  // would stretch the old picture to the new box until something drew again.
  if (typeof ResizeObserver !== 'undefined') {
    let drawnBox = '';
    // Where the map's top edge was on the screen. When it moves (the bars of
    // the map-alone view sliding off or back), the camera moves by as much
    // the other way, so every square stays where it was on the screen and the
    // map only gains or loses rows at its edges (owner: "So the center of
    // the map does not move when it happens").
    new ResizeObserver(() => {
      const box = `${canvas.clientWidth}x${canvas.clientHeight}`;
      const topNow = canvas.getBoundingClientRect().top;
      const c = cellPixels();
      if (mapTop !== null && topNow !== mapTop && c > 0) {
        const dy = -(mapTop - topNow) / c;
        camera = { ...camera, y: camera.y + dy };
        gestures?.shiftCamera(dy); // a drag going on carries on from here
      } else if (box === drawnBox) {
        return;
      }
      mapTop = topNow;
      drawnBox = box;
      keepOpenCampInView();
      putBackAfterCard();
      draw();
    }).observe(canvas);
  }

  /**
   * While a camp's card is open, keep that camp on the map: the card is
   * bigger than the tray (owner, after the helmet-icon build: "Bigger
   * expanded card when you select a camp"), so the map loses rows at its
   * bottom as it opens, and a camp near the bottom would go under it. If the
   * camp's square is not wholly in view, or is within two squares of the
   * top or bottom edge, where buttons (End shift, Undo, the tools) ride on
   * the map, the map centres on it.
   */
  function keepOpenCampInView(): void {
    if (mode.kind !== 'camp') return;
    const id = mode.id;
    const open = world.camps.find((c) => c.id === id);
    const v = view();
    if (open === undefined || v.width === 0) return;
    const rows = rowsOf(camera, v);
    const edge = 2; // squares kept clear above and below the camp
    const inView =
      open.x >= camera.x &&
      open.x + 1 <= camera.x + camera.cells &&
      open.y >= camera.y + edge &&
      open.y + 1 <= camera.y + rows - edge;
    if (inView) return;
    const before = cardMoved?.before ?? camera;
    camera = clampLabCamera(
      { ...camera, x: open.x + 0.5 - camera.cells / 2, y: open.y + 0.5 - rows / 2 },
      world.lab.state.size,
      v,
    );
    cardMoved = { before, after: camera };
  }

  /**
   * Once the card is closed and the map is its full size again, the map goes
   * back to where it was before the card moved it, so the squares you were
   * looking at are where you left them. If you panned or zoomed meanwhile,
   * the map stays where you put it.
   */
  function putBackAfterCard(): void {
    if (mode.kind === 'camp' || cardMoved === null) return;
    const { before, after } = cardMoved;
    cardMoved = null;
    if (camera.x === after.x && camera.y === after.y && camera.cells === after.cells) {
      camera = before;
    }
  }

  function addEffect(effect: Omit<Effect, 'start'>): void {
    effects.push({ ...effect, start: performance.now() });
    cues.start();
  }

  // ----- The counter above the map -----

  /**
   * The counter: "Dug", then the lab's own items (wood, grass, apples,
   * animals, clay) with their icons, then the game's items (stone, coal, ...).
   * One row at a fixed height, as in Lab 1, so the map never moves.
   */
  function showCampCounter(): void {
    // Which chips there are, and their order, depend only on which items are
    // held and on the lowest camp's level (the next upgrade's cost comes
    // first). While those stay the same, only the numbers change: they are
    // written into the chips that stand, and nothing is built again (owner,
    // after the 0.28.0 build: "The game still slows down when the map is
    // full": building every chip and drawing every icon on each tap was a
    // large part of a tap's time).
    const counts = world.lab.counts;
    const held = [...counts.entries()]
      .filter(([, n]) => n > 0)
      .map(([item]) => item)
      .sort()
      .join(',');
    const shape = `${Math.min(...world.camps.map((c) => c.level))}|${held}`;
    if (shape !== counterShape || counter.children.length === 0) {
      counterShape = shape;
      counter.replaceChildren(...counterChips(''));
      return;
    }
    for (const chip of Array.from(counter.children) as HTMLElement[]) {
      const id = chip.dataset['testid'] ?? '';
      if (id === 'lab2-options') continue; // the options chip counts nothing
      const count =
        id === 'lab-dug'
          ? world.lab.mined
          : id === 'lab-coins'
            ? (counts.get(FRONTIER_MARKET.coin) ?? 0)
            : (counts.get(id.replace('lab-res-', '')) ?? 0);
      const text = String(count);
      if (chip.dataset['count'] === text) continue;
      chip.dataset['count'] = text;
      const label = chip.querySelector('.lab-chip-count');
      if (label !== null) label.textContent = text;
    }
  }
  /** What the counter's chips were last built for: see `showCampCounter`. */
  let counterShape = '';
  /** Which of the rotating tips the options card shows. */
  let optionsTip = 0;

  /**
   * The counter's chips: Dug, Coins, then every item held. `prefix` is put
   * before each chip's test id, so the recipe book's copy of them (owner, UI
   * rework: "When crafting, we need to show inventory") has its own ids.
   */
  function counterChips(prefix: string): HTMLElement[] {
    const counts = world.lab.counts;
    const dug = element('div', 'lab-chip lab-chip-dug');
    dug.dataset['testid'] = `${prefix}lab-dug`;
    dug.dataset['count'] = String(world.lab.mined);
    dug.append(
      element('span', 'lab-chip-glyph', '⛏'),
      element('span', 'lab-chip-count', String(world.lab.mined)),
      element('span', 'lab-chip-name', 'Dug'),
    );
    // Coins (progression PR 1): the run's score, so always shown, next to Dug.
    const coins = counts.get(FRONTIER_MARKET.coin) ?? 0;
    const coinChip = element('div', 'lab-chip lab-chip-dug');
    coinChip.dataset['testid'] = `${prefix}lab-coins`;
    coinChip.dataset['count'] = String(coins);
    coinChip.append(
      element('span', 'lab-chip-glyph', '🪙'),
      element('span', 'lab-chip-count', String(coins)),
      element('span', 'lab-chip-name', 'Coins'),
    );
    const chips: HTMLElement[] = [dug, coinChip];
    // The options chip, first in the row on the screen itself (not in the
    // recipe book's copy of the chips).
    if (prefix === '') {
      const options = button('lab-chip lab-chip-dug lab2-options-chip', '');
      options.dataset['testid'] = 'lab2-options';
      options.setAttribute('aria-label', 'Options: about, tutorial, what is new');
      options.append(
        element('span', 'lab-chip-glyph', '⚙'),
        element('span', 'lab-chip-name', 'Options'),
      );
      options.addEventListener('click', () => openOptions());
      chips.unshift(options);
    }
    const chip = (item: string, count: number, icon: HTMLCanvasElement): void => {
      const made = element('div', 'lab-chip');
      made.dataset['testid'] = `${prefix}lab-res-${item}`;
      made.dataset['count'] = String(count);
      made.title = itemName(item);
      made.append(
        icon,
        element('span', 'lab-chip-count', String(count)),
        element('span', 'lab-chip-name', itemName(item)),
      );
      chips.push(made);
    };
    // Every item collected: the lab's own (with their icons), then the game's.
    const all: { item: string; count: number; icon: () => HTMLCanvasElement | null }[] = [];
    for (const item of Object.keys(LAB_ITEMS)) {
      all.push({
        item,
        count: counts.get(item) ?? 0,
        icon: () => labItemIcon(item, 'lab-chip-icon'),
      });
    }
    for (const entry of resourceEntries(counts)) {
      if (entry.item in LAB_ITEMS) {
        continue; // clay is a game item now too (plan A1): shown once, with the lab's icon
      }
      all.push({
        item: entry.item,
        count: entry.count,
        icon: () => blockIcon(entry.iconBlock, 'lab-chip-icon'),
      });
    }
    // What a smelter makes, and what is made from ingots (no block yields
    // them, so each has its own icon).
    for (const item of [
      'ironIngot',
      'copperIngot',
      'bronzeIngot',
      'silverIngot',
      'goldIngot',
      FRONTIER_PICKAXE.item,
      FRONTIER_DRILL.item,
      FRONTIER_STEEL_DRILL.item,
      FRONTIER_AUGER.item,
      FRONTIER_LANTERN.item,
      FRONTIER_AXE.item,
      'sapling',
      'appleSapling',
      'mapleSapling',
      'hay',
      'ration',
      'sap',
      'syrup',
      'cider',
      FRONTIER_BLAST.item,
      'lumber',
      'mushroom',
      FRONTIER_MINERS.item,
      'wheatSeed',
      'cornSeed',
      'carrotSeed',
      'potatoSeed',
      'wheat',
      'corn',
      'carrot',
      'potato',
      FRONTIER_PUMP.item,
      FRONTIER_DRAGON.sword,
    ]) {
      const count = counts.get(item) ?? 0;
      if (count > 0) all.push({ item, count, icon: () => labItemIcon(item, 'lab-chip-icon') });
    }
    // What the next steps cost comes first, so it never hides off the right
    // edge (review of PR #122): the lowest camp's next upgrade, then a new
    // camp. (Wood and grass come early, when they are the only chips anyway.)
    // The rest keeps its order after them.
    const lowest = Math.min(...world.camps.map((c) => c.level));
    const wanted: string[] = [];
    for (const stack of [...(upgradeCostFrom(lowest) ?? []), ...LAB_NEW_CAMP_COST]) {
      if (!wanted.includes(stack.item)) wanted.push(stack.item);
    }
    const rank = (item: string): number => {
      const at = wanted.indexOf(item);
      return at === -1 ? wanted.length : at;
    };
    // `sort` keeps equal ranks in their order (it is stable), so the rest stays as it was.
    all.sort((a, b) => rank(a.item) - rank(b.item));
    for (const entry of all) {
      const icon = entry.count > 0 ? entry.icon() : null;
      if (icon !== null) {
        chip(entry.item, entry.count, icon);
      }
    }
    return chips;
  }

  // ----- The tray under the map -----

  /** A row of cost chips: each item's icon, what you have of it and what it costs. */
  /**
   * One chip for each item of `cost`: its icon and have/need, red while
   * short. Each chip's test id is `${testPrefix}-${item}`.
   */
  function costRow(cost: ItemStack[], testPrefix = 'lab2-cost'): HTMLElement {
    const row = element('div', 'lab2-cost');
    const icons = new Map(
      resourceEntries(new Map(cost.map((s) => [s.item, 1]))).map((e) => [e.item, e.iconBlock]),
    );
    for (const stack of cost) {
      const have = world.lab.counts.get(stack.item) ?? 0;
      const enough = have >= stack.count;
      const chip = element('span', enough ? 'lab2-cost-chip' : 'lab2-cost-chip lab2-cost-short');
      chip.dataset['testid'] = `${testPrefix}-${stack.item}`;
      const icon = icons.get(stack.item);
      const labIcon = labItemIcon(stack.item, 'lab2-cost-icon');
      if (labIcon !== null) {
        chip.append(labIcon);
      } else if (icon !== undefined) {
        chip.append(blockIcon(icon, 'lab2-cost-icon'));
      }
      chip.title = itemName(stack.item);
      chip.append(
        element('span', 'lab2-cost-count', `${Math.min(have, stack.count)}/${stack.count}`),
      );
      // With one item there is room for its name; with more, the icons say which is which.
      if (cost.length === 1) {
        chip.append(element('span', 'lab2-cost-name', itemName(stack.item)));
      }
      row.append(chip);
    }
    return row;
  }

  function showTray(): void {
    tray.dataset['mode'] = mode.kind;
    // The page says so too, for the map-alone view (the idle tray slides off).
    // It is said here and not only in setMode: several actions set the mode
    // back to idle themselves and then show the tray.
    page.dataset['mode'] = mode.kind;
    bookCard.hidden =
      mode.kind !== 'book' &&
      mode.kind !== 'market' &&
      mode.kind !== 'goals' &&
      mode.kind !== 'options';
    bookCard.setAttribute(
      'aria-label',
      mode.kind === 'market'
        ? 'Market'
        : mode.kind === 'goals'
          ? 'Goals'
          : mode.kind === 'options'
            ? 'Options'
            : 'Recipe book',
    );
    if (mode.kind === 'idle') {
      showIdleTray();
    } else if (mode.kind === 'book') {
      // The tray behind the card stays as it is when nothing is open.
      showIdleTray();
      showBookCard();
    } else if (mode.kind === 'market') {
      showIdleTray();
      showMarketCard();
    } else if (mode.kind === 'goals') {
      showIdleTray();
      showGoalsCard();
    } else if (mode.kind === 'options') {
      showIdleTray();
      showOptionsCard();
    } else if (mode.kind === 'planting') {
      showPlantingTray(mode.item);
    } else if (mode.kind === 'building') {
      showBuildingTray(mode.what);
    } else if (mode.kind === 'workCamp') {
      showWorkCampTray(mode.x, mode.y);
    } else if (mode.kind === 'placeMenu') {
      showPlaceTray();
    } else if (mode.kind === 'placing') {
      showPlacingTray(mode.target);
    } else {
      const id = mode.id;
      const camp = world.camps.find((c) => c.id === id);
      if (camp === undefined) {
        mode = { kind: 'idle' };
        tray.dataset['mode'] = mode.kind;
        page.dataset['mode'] = mode.kind;
        showIdleTray();
      } else {
        showCampTray(camp);
      }
    }
  }

  function showIdleTray(): void {
    // The pinned recipes, in a strip that scrolls sideways, above the legend
    // (owner, UI rework: "Square Legend at bottom", the pinned bar above it).
    // The contracts, the recipe book and placing are buttons over the map.
    // The row's height never changes.
    const head = element('div', 'lab2-tray-head');
    head.append(pinStrip());
    // The key lists the kinds you can see: lit and greyed squares, never what is under the fog.
    const seenTops = tops.filter((_, i) => (sights[i] ?? 'fog') !== 'fog');
    // The legend changes only when a kind comes into sight or leaves it:
    // until then the one built last is kept, icons and all (most taps).
    const kinds = [...new Set(seenTops)].sort((x, y) => x - y).join(',');
    const featuresSeen = [
      ...new Set(world.surface.features.filter((_, i) => (sights[i] ?? 'fog') !== 'fog')),
    ]
      .sort((x, y) => x - y)
      .join(',');
    const keyShape = kinds + '|' + featuresSeen;
    if (keyKept !== null && keyShape === keyKeptFor) {
      tray.replaceChildren(head, keyKept);
      return;
    }
    const key = labKey();
    // Clay is listed below with its texture as the swatch, not with the blocks' plain icon.
    showKey(
      key,
      seenTops.filter((code) => code !== BLOCKS.clay.code),
    );
    const clayInSight = seenTops.includes(BLOCKS.clay.code);
    // So is the surface: grass, trees and apple trees on lit or greyed ground.
    const seenFeatures = new Set(
      world.surface.features.filter((_, i) => (sights[i] ?? 'fog') !== 'fog'),
    );
    // Clay's swatch is its texture; the features' are drawn with the map's own art.
    const extras: { show: boolean; swatch: () => HTMLCanvasElement | null; name: string }[] = [
      { show: clayInSight, swatch: () => labItemIcon('clay', 'lab-key-icon'), name: 'Clay' },
      {
        show: seenFeatures.has(GRASS),
        swatch: () => featureSwatch('grass', 'lab-key-icon'),
        name: 'Grass',
      },
      {
        show: seenFeatures.has(TREE),
        swatch: () => featureSwatch('tree', 'lab-key-icon'),
        name: 'Tree',
      },
      {
        show: seenFeatures.has(APPLE_TREE),
        swatch: () => featureSwatch('appleTree', 'lab-key-icon'),
        name: 'Apple tree',
      },
      {
        show: seenFeatures.has(MAPLE_TREE),
        swatch: () => featureSwatch('mapleTree', 'lab-key-icon'),
        name: 'Maple tree',
      },
    ];
    for (const extra of extras) {
      const icon = extra.show ? extra.swatch() : null;
      if (icon !== null) {
        const entry = element('span', 'lab-key-entry');
        entry.append(icon, element('span', 'lab-key-name', extra.name));
        key.append(entry);
      }
    }
    keyKept = key;
    keyKeptFor = keyShape;
    tray.replaceChildren(head, key);
  }
  /** The legend as last built, and the kinds in sight it was built for: see `showIdleTray`. */
  let keyKept: HTMLElement | null = null;
  let keyKeptFor = '';

  /** A recipe's icon: a tent, with the camp level it makes for an upgrade. */
  function recipeIcon(recipe: Recipe): HTMLElement {
    // A camp or an upgrade: a tent; a pickaxe or a lantern: itself;
    // smelting: a flame.
    const item = recipe.makes?.item;
    const face = recipe.deep
      ? '⛏'
      : item === undefined
        ? '⛺'
        : item === FRONTIER_PICKAXE.item
          ? '⛏️'
          : item === FRONTIER_DRILL.item
            ? '🔩'
            : item === FRONTIER_LANTERN.item
              ? '🏮'
              : item === 'appleSapling'
                ? '🌱'
                : item === 'hay'
                  ? '🌾'
                  : '🔥';
    const icon = element('span', 'lab2-recipe-icon', face);
    if (recipe.level > 1) {
      icon.append(element('span', 'lab2-recipe-level', String(recipe.level)));
    }
    if (recipe.deep) {
      // As its tag on the map: D.
      icon.append(element('span', 'lab2-recipe-level', 'D'));
    }
    icon.title = recipe.name;
    return icon;
  }

  /**
   * The pinned recipes: for each, its icon and what it needs as have/need,
   * and an × to unpin it. A tap on a card goes to where it is built: the
   * camp tool for a new camp, the panel of a camp one level below for an
   * upgrade.
   */
  function pinStrip(): HTMLElement {
    const strip = element('div', 'lab2-pins');
    strip.dataset['testid'] = 'lab2-pins';
    const pinned = pins
      .map((id) => recipeById(id))
      .filter((r): r is Recipe => r !== null)
      // A second of this would add nothing: its pin waits until it would.
      .filter((r) => r.makes === null || !ownsUseful(toFrontier(world), r.makes.item));
    if (pinned.length === 0) {
      strip.append(element('span', 'lab2-pins-empty', 'Pin a recipe from the book 📖'));
      return strip;
    }
    for (const recipe of pinned) {
      const card = element('div', 'lab2-pin');
      card.dataset['testid'] = `lab2-pin-${recipe.id}`;
      const go = button('lab2-pin-go', '');
      go.setAttribute('aria-label', recipe.name);
      go.append(recipeIcon(recipe), costRow(recipe.cost, `lab2-pin-${recipe.id}`));
      go.addEventListener('click', () => buildFrom(recipe));
      const unpin = button('lab2-pin-remove', '×');
      unpin.dataset['testid'] = `lab2-unpin-${recipe.id}`;
      unpin.setAttribute('aria-label', `Unpin ${recipe.name}`);
      unpin.addEventListener('click', () => {
        setPins(pins.filter((id) => id !== recipe.id));
        showTray();
      });
      card.append(go, unpin);
      strip.append(card);
    }
    return strip;
  }

  /** Go to where `recipe` is built. */
  function buildFrom(recipe: Recipe): void {
    if (recipe.makes !== null) {
      openBook(); // made in the book, with its Make button
      return;
    }
    if (recipe.deep) {
      // The camp tool, switched to the deep camp.
      placingDeep = true;
      setMode({ kind: 'placing', target: null });
      return;
    }
    if (recipe.level === 1) {
      setMode({ kind: 'placing', target: null });
      return;
    }
    const camp = world.camps.find((c) => c.level === recipe.level - 1);
    if (camp === undefined) {
      setHint(`No level ${recipe.level - 1} camp to upgrade yet.`, true);
      return;
    }
    setMode({ kind: 'camp', id: camp.id });
  }

  /** Open the recipe book card, with a history entry for the back button to take away. */
  function openBook(): void {
    if (mode.kind === 'book') return;
    bookNote.textContent = '';
    madeLast = null;
    window.history.pushState({ lab2Book: true }, '');
    setMode({ kind: 'book' });
  }

  /**
   * Open the market's card, as the recipe book's: the same card. Only while
   * the market is open: after a market day's night, before the day.
   */
  function openMarket(): void {
    if (mode.kind === 'market' || !world.turn.marketOpen) return;
    bookNote.textContent = '';
    window.history.pushState({ lab2Book: true }, '');
    setMode({ kind: 'market' });
  }

  /** Open the goals card, as the recipe book's. */
  function openGoals(): void {
    if (mode.kind === 'goals') return;
    bookNote.textContent = '';
    window.history.pushState({ lab2Book: true }, '');
    setMode({ kind: 'goals' });
  }

  /** Open the options card (about, tutorial, what's new), as the recipe book's. */
  function openOptions(): void {
    if (mode.kind === 'options') return;
    bookNote.textContent = '';
    window.history.pushState({ lab2Book: true }, '');
    setMode({ kind: 'options' });
  }

  /**
   * Close the market: the day starts. Its trades can no longer be undone
   * (the Undo history starts again, as at End shift).
   */
  function leaveMarket(): void {
    const next = closeCampMarket(world);
    setMode({ kind: 'idle' });
    if (next === world) return;
    history = emptyHistory(next);
    showUndo();
    setWorld(next);
    if (asGame) saveRun(next);
    setHint('The market closes. The day begins.', false);
  }

  /**
   * Close the recipe book, market or goals card: going back takes away its
   * history entry, and `popstate` closes it (and the market with its card).
   */
  function closeBook(): void {
    if (
      mode.kind !== 'book' &&
      mode.kind !== 'market' &&
      mode.kind !== 'goals' &&
      mode.kind !== 'options'
    ) {
      return;
    }
    const state: unknown = window.history.state;
    const ours = typeof state === 'object' && state !== null && 'lab2Book' in state;
    if (ours) {
      window.history.back();
    } else if (mode.kind === 'market') {
      leaveMarket();
    } else {
      setMode({ kind: 'idle' });
    }
  }

  /** The recipe book card: every recipe, what it costs, and a pin to put it on the row. */
  function showBookCard(): void {
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', '📖 Recipe book'));
    const close = button('lab2-close', '×');
    close.setAttribute('aria-label', 'Close the recipe book');
    close.dataset['testid'] = 'lab2-book-close';
    close.addEventListener('click', closeBook);
    head.append(close);
    // What the store holds, while crafting (owner, UI rework).
    const inventory = element('div', 'lab2-book-inventory');
    inventory.dataset['testid'] = 'lab2-book-inventory';
    inventory.append(...counterChips('book-'));
    // The list scrolls inside the card.
    const list = element('div', 'lab2-book-list');
    list.dataset['testid'] = 'lab2-book-list';
    for (const recipe of labRecipes()) {
      // A second of this would add nothing (owner, after the 0.17.0 build).
      if (recipe.makes !== null && ownsUseful(toFrontier(world), recipe.makes.item)) continue;
      const row = element('div', 'lab2-recipe');
      row.dataset['testid'] = `lab2-recipe-${recipe.id}`;
      const pinned = pins.includes(recipe.id);
      const pin = button(
        pinned ? 'lab2-recipe-pin lab2-recipe-pinned' : 'lab2-recipe-pin',
        pinned ? 'Pinned ✓' : 'Pin',
      );
      pin.dataset['testid'] = `lab2-recipe-pin-${recipe.id}`;
      pin.setAttribute('aria-pressed', String(pinned));
      pin.addEventListener('click', () => {
        setPins(pinned ? pins.filter((id) => id !== recipe.id) : [...pins, recipe.id]);
        const scroll = list.scrollTop;
        showTray();
        // Keep the list where it was, so pinning does not jump it.
        const fresh = bookCard.querySelector('.lab2-book-list');
        if (fresh !== null) fresh.scrollTop = scroll;
      });
      const text = element('div', 'lab2-recipe-text');
      const makes = recipe.makes;
      // "Smelt iron → 2 iron ingots"; a pickaxe or a lantern is named once.
      const name =
        makes === null || makes.count === 1
          ? recipe.name
          : `${recipe.name} → ${makes.count} ${itemName(makes.item).toLowerCase()}s`;
      const nameLine = element('span', 'lab2-recipe-name', name);
      if (makes !== null) {
        // How many of it you hold, by its name; and, on the row made last,
        // how many that added (owner, after the 0.28.0 build: "it is not
        // obvious when it is made and it would be good to see how many you
        // have in the item make chip").
        const held = world.lab.counts.get(makes.item) ?? 0;
        const justMade = madeLast !== null && madeLast.recipe === recipe.id;
        const have = element(
          'span',
          justMade ? 'lab2-recipe-have lab2-recipe-have-up' : 'lab2-recipe-have',
          justMade ? `Have ${held} (+${madeLast?.count ?? 0})` : `Have ${held}`,
        );
        have.dataset['testid'] = `lab2-recipe-have-${recipe.id}`;
        have.dataset['count'] = String(held);
        nameLine.append(have);
        row.dataset['made'] = String(justMade);
        if (justMade) row.classList.add('lab2-recipe-made');
      }
      text.append(nameLine, costRow(recipe.cost, `lab2-recipe-${recipe.id}`));
      const does = recipe.deep
        ? `A camp of its own at depth ${FRONTIER_DEEP_CAMP.minDepth}+: ring ${FRONTIER_DEEP_CAMP.radius}, mines as level ${FRONTIER_DEEP_CAMP.level}. At level 2 its own ground can be dug. The kit comes from the market after a tier-1 contract.`
        : whatItDoes(makes);
      if (does !== null) {
        const line = element('span', 'lab2-recipe-does', does);
        line.dataset['testid'] = `lab2-recipe-does-${recipe.id}`;
        text.append(line);
      }
      const buttons = element('div', 'lab2-recipe-buttons');
      if (makes !== null) {
        // Made here, for 1 tap, while a smelter stands (smelting and crafting).
        const why = makeRefusal(world, recipe.id);
        const make = button('lab2-recipe-make', 'Make');
        make.dataset['testid'] = `lab2-recipe-make-${recipe.id}`;
        make.disabled = why !== null;
        make.addEventListener('click', () => makeInBook(recipe));
        buttons.append(make);
        if (why === 'noSugarShack') {
          const note = element('span', 'lab2-recipe-why', 'Needs a sugar shack: build one with ⊕.');
          note.dataset['testid'] = `lab2-recipe-why-${recipe.id}`;
          text.append(note);
        }
        if (why === 'noCiderHouse') {
          const note = element('span', 'lab2-recipe-why', 'Needs a cider house: build one with ⊕.');
          note.dataset['testid'] = `lab2-recipe-why-${recipe.id}`;
          text.append(note);
        }
        if (why === 'noSawHouse') {
          const note = element('span', 'lab2-recipe-why', 'Needs a saw house: build one with ⊕.');
          note.dataset['testid'] = `lab2-recipe-why-${recipe.id}`;
          text.append(note);
        }
        if (why === 'noSmelter') {
          const note = element(
            'span',
            'lab2-recipe-why',
            'Needs a smelter: build one at a level 2 camp.',
          );
          note.dataset['testid'] = `lab2-recipe-why-${recipe.id}`;
          text.append(note);
        }
      }
      buttons.append(pin);
      row.append(recipeIcon(recipe), text, buttons);
      list.append(row);
    }
    const inner = element('div', 'lab2-book-inner');
    inner.append(head, inventory, bookNote, list);
    bookCard.replaceChildren(inner);
  }

  /**
   * Which of the market card's three tabs is open (owner, after the
   * smaller-APK build: "Lets make the market three separate menus
   * (contacts, buy, sell) so they don't crowd the screen"). Kept while the
   * app is open, so the market opens where it was left.
   */
  let marketTab: 'contracts' | 'buy' | 'sell' = 'contracts';

  /**
   * The market's card (progression PR 1): three tabs. Contracts holds the
   * urgent orders, your contracts, the board and the word at the market;
   * Sell and Buy the lots, a lot at a time. Trading takes no taps.
   */
  function showMarketCard(): void {
    const head = element('div', 'lab2-panel-head');
    const coins = world.lab.counts.get(FRONTIER_MARKET.coin) ?? 0;
    head.append(element('span', 'lab2-panel-title', `🏪 Market · 🪙 ${coins}`));
    const close = button('lab2-close', '×');
    close.setAttribute('aria-label', 'Close the market and start the day');
    close.dataset['testid'] = 'lab2-market-close';
    close.addEventListener('click', closeBook);
    head.append(close);
    const when = element(
      'p',
      'lab2-market-when',
      'Market day: trade before the day starts (no taps). Close it (×) to begin the day.',
    );
    when.dataset['testid'] = 'lab2-market-when';
    const list = element('div', 'lab2-book-list');
    list.dataset['testid'] = 'lab2-market-list';
    list.dataset['tab'] = marketTab;
    const section = (title: string): void => {
      list.append(element('span', 'lab2-market-section', title));
    };
    const empty = (text: string): void => {
      list.append(element('p', 'lab2-market-when', text));
    };
    const state = toFrontier(world);
    // What each tab holds, worked out first so the tabs can show their counts.
    // The contract board (progression PR 5): taken only here, at the market.
    // Those held are not offered again; up to the best camp's level are held at once.
    const held = state.contracts.map((c) => c.id);
    const board = contractBoard(state).filter((c) => !held.includes(c.id));
    const heldDefs = heldContracts(state);
    // Sell: only what the store holds. Today's lot, with its price trend.
    const sells = FRONTIER_MARKET.sellPrices
      .map((base) => lotNow(state, 'sell', base.item) ?? base)
      .filter((lot) => (world.lab.counts.get(lot.item) ?? 0) > 0);
    // Buy: an item a second of which adds nothing is left out once one is
    // held (owner), and so is a lot not open yet (owner, after the
    // helmet-icon build: "If an item is not unlocked in the market for
    // whatever reason, just don't show it"). Today's lot, with its price trend.
    const buys = FRONTIER_MARKET.buyPrices
      .map((base) => lotNow(state, 'buy', base.item) ?? base)
      .filter((lot) => !ownsUseful(state, lot.item) && lotIsOpen(state, lot));
    const contractCount = state.emergencies.length + heldDefs.length + board.length;
    const tabs = element('div', 'lab2-market-tabs');
    tabs.setAttribute('role', 'tablist');
    const tabDefs: { id: typeof marketTab; label: string; count: number }[] = [
      { id: 'contracts', label: '📜 Contracts', count: contractCount },
      { id: 'sell', label: '📦 Sell', count: sells.length },
      { id: 'buy', label: '🛒 Buy', count: buys.length },
    ];
    for (const tab of tabDefs) {
      const b = button('lab2-market-tab', `${tab.label} ${tab.count}`);
      b.dataset['testid'] = `lab2-market-tab-${tab.id}`;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(tab.id === marketTab));
      if (tab.id === marketTab) b.classList.add('lab2-market-tab-on');
      b.addEventListener('click', () => {
        if (marketTab === tab.id) return;
        marketTab = tab.id;
        bookNote.textContent = '';
        showMarketCard();
      });
      tabs.append(b);
    }
    if (marketTab === 'contracts') {
      // The market's picture (art.ts), over the contracts; gone if it cannot load.
      const scene = element('img', 'lab2-market-art');
      scene.dataset['testid'] = 'lab2-market-art';
      scene.alt = '';
      scene.addEventListener('error', () => scene.remove());
      scene.src = artUrl('scenes/market.webp');
      list.append(scene);
      // The word at the market: what is in demand, and what is not (trends).
      const trends = trendsNow(state);
      if (trends.length > 0) {
        section('Word at the market');
        for (const trend of trends) {
          const line = element('p', 'lab2-market-when', trendLine(trend));
          line.dataset['testid'] = `lab2-trend-${trend.item}`;
          list.append(line);
        }
      }
      // Emergency needs can be delivered here too (emergencies.ts).
      if (state.emergencies.length > 0) {
        section('Urgent');
        for (const emergency of state.emergencies) list.append(emergencyRow(emergency));
      }
      // Contracts held can be delivered here too (owner, on the hazards build).
      if (heldDefs.length > 0) {
        section('Your contracts');
        for (const contract of heldDefs) list.append(contractRow(contract, 'marketHeld'));
      }
      section(`Contract board · you hold ${held.length} of ${contractLimit(state)}`);
      if (board.length === 0) empty('No contracts on the board today.');
      for (const offer of board) list.append(contractRow(offer, 'offer'));
    } else if (marketTab === 'sell') {
      if (sells.length === 0) empty('Nothing to sell yet: mine or gather goods first.');
      for (const lot of sells) list.append(marketRow('sell', lot));
    } else {
      if (buys.length === 0) empty('Nothing for sale today.');
      for (const lot of buys) list.append(marketRow('buy', lot));
    }
    const inner = element('div', 'lab2-book-inner');
    inner.append(head, when, tabs, bookNote, list);
    bookCard.replaceChildren(inner);
  }

  /**
   * The options card (owner, after the 335 build: "Let's add an options chip
   * with more info, tutorial, and change log summarized"): about the game
   * and this run, the tutorial again, and what is new (changeLog.ts).
   */
  function showOptionsCard(): void {
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', '⚙ Options'));
    const close = button('lab2-close', '×');
    close.setAttribute('aria-label', 'Close the options');
    close.dataset['testid'] = 'lab2-options-close';
    close.addEventListener('click', closeBook);
    head.append(close);
    const list = element('div', 'lab2-book-list');
    list.dataset['testid'] = 'lab2-options-list';
    const section = (title: string): void => {
      list.append(element('span', 'lab2-market-section', title));
    };
    const line = (text: string, testid?: string): void => {
      const made = element('p', 'lab2-market-when', text);
      if (testid !== undefined) made.dataset['testid'] = testid;
      list.append(made);
    };
    section('About');
    line(
      `${GAME_TITLE} ${GAME_VERSION} · Seed ${world.lab.seed} · Shift ${world.turn.shift} of ${FRONTIER_RUN.shifts}`,
      'lab2-options-about',
    );
    for (const text of HOW_TO_PLAY) line(`• ${text}`);
    section('Tutorial');
    if (asGame) {
      const replay = button('lab2-pack', 'Replay the tutorial');
      replay.dataset['testid'] = 'lab2-options-tutorial';
      replay.addEventListener('click', () => {
        startTutorial();
        closeBook();
      });
      list.append(replay);
    }
    const tip = element('p', 'lab2-market-when', `💡 ${ROTATING_TIPS[optionsTip] ?? ''}`);
    tip.dataset['testid'] = 'lab2-options-tip';
    const another = button('lab2-pack', 'Another tip');
    another.dataset['testid'] = 'lab2-options-next-tip';
    another.addEventListener('click', () => {
      optionsTip = (optionsTip + 1) % ROTATING_TIPS.length;
      tip.textContent = `💡 ${ROTATING_TIPS[optionsTip] ?? ''}`;
    });
    list.append(tip, another);
    section('Playtest');
    line(
      'Combat playtest: a level-3 camp with a barracks, a guard, an archer and a knight, a watch tower, a full pen, barricades, a pit 12 deep and a full store. Marauders, a dragon or a cave troll come every morning, never both.',
      'lab2-options-combat-about',
    );
    const combat = button('lab2-pack', '⚔️ Start the combat playtest');
    combat.dataset['testid'] = 'lab2-options-combat';
    let combatAskedAt = -Infinity;
    combat.addEventListener('click', () => {
      const now = performance.now();
      // It throws the run away, so it takes two taps, as New run does.
      if (now - combatAskedAt > CLOSE_CONFIRM_MS) {
        combatAskedAt = now;
        combat.textContent = 'Sure? This run is lost. Tap again to start.';
        window.setTimeout(() => {
          combat.textContent = '⚔️ Start the combat playtest';
        }, CLOSE_CONFIRM_MS);
        return;
      }
      startCombatPlaytest();
    });
    list.append(combat);
    // The performance log (perfLog.ts): on, play until it lags, then copy the report.
    section('Performance log');
    line(
      'If the game feels slow: turn this on, play until it lags, then come back here and copy the report. A small readout over the map shows screen refreshes a second while it is on.',
    );
    const perfToggle = button('lab2-pack', '');
    perfToggle.dataset['testid'] = 'lab2-options-perf';
    const perfCopy = button('lab2-pack', 'Copy the report');
    perfCopy.dataset['testid'] = 'lab2-options-perf-copy';
    const perfText = document.createElement('textarea');
    perfText.className = 'lab2-perf-report';
    perfText.dataset['testid'] = 'lab2-options-perf-report';
    perfText.readOnly = true;
    perfText.rows = 12;
    const showPerf = (): void => {
      perfToggle.textContent = perfOn ? 'Turn the log off' : 'Turn the log on';
      perfCopy.hidden = !perfOn;
      perfText.hidden = !perfOn;
      perfText.value = perfOn ? perfReport() : '';
    };
    perfToggle.addEventListener('click', () => {
      setPerfOn(!perfOn);
      showPerf();
    });
    perfCopy.addEventListener('click', () => {
      perfText.value = perfReport();
      // The report is also in the box below, to select by hand where the
      // phone does not let a page write to the clipboard.
      perfText.select();
      const said = (text: string): void => {
        perfCopy.textContent = text;
        window.setTimeout(() => {
          perfCopy.textContent = 'Copy the report';
        }, CLOSE_CONFIRM_MS);
      };
      if (navigator.clipboard === undefined) {
        said('Select the text below and copy it');
        return;
      }
      navigator.clipboard.writeText(perfText.value).then(
        () => said('Copied'),
        () => said('Select the text below and copy it'),
      );
    });
    showPerf();
    list.append(perfToggle, perfCopy, perfText);
    section("What's new");
    for (const entry of CHANGE_LOG) {
      const title = element('p', 'lab2-options-version', `v${entry.version} · ${entry.title}`);
      title.dataset['testid'] = `lab2-options-version-${entry.version}`;
      list.append(title);
      for (const point of entry.points) line(`• ${point}`);
    }
    const inner = element('div', 'lab2-book-inner');
    inner.append(head, list);
    bookCard.replaceChildren(inner);
  }

  /**
   * The goals card: the phase and what moves it on, the contract held (with
   * Deliver and Drop, on any shift), the contracts done, and when the market
   * opens next.
   */
  function showGoalsCard(): void {
    const head = element('div', 'lab2-panel-head');
    const coins = world.lab.counts.get(FRONTIER_MARKET.coin) ?? 0;
    head.append(element('span', 'lab2-panel-title', `🎯 Goals · 🪙 ${coins}`));
    const close = button('lab2-close', '×');
    close.setAttribute('aria-label', 'Close the goals');
    close.dataset['testid'] = 'lab2-goals-close';
    close.addEventListener('click', closeBook);
    head.append(close);
    const list = element('div', 'lab2-book-list');
    const section = (title: string): void => {
      list.append(element('span', 'lab2-market-section', title));
    };
    const state = toFrontier(world);
    const phase = runPhase(state);
    const goal = FRONTIER_PHASES[phase - 1];
    section(`Phase ${phase} of 5${goal === undefined ? '' : ` · ${goal.title}`}`);
    const next = element('p', 'lab2-market-when', goal?.next ?? '');
    next.dataset['testid'] = 'lab2-goal';
    list.append(next);
    // The contract stage (owner, after the 0.25.0 build): what the board
    // offers now, and what opens the next stage.
    const stage = contractStage(state);
    const STAGE_GOODS = [
      'clay, stone, wood, hay',
      'coal, raw ore, apples, lumber',
      'crops, animals, syrup, mushrooms',
      'ingots, bigger contracts',
      'crystal, platinum, silver, gold, gems',
    ];
    const coming = FRONTIER_STAGES.find((st) => st.stage === stage + 1);
    const stageLine = element(
      'p',
      'lab2-market-when',
      `Contract stage ${stage} of 5: ${STAGE_GOODS.slice(0, stage).join('; ')}.` +
        (coming === undefined
          ? ''
          : ` Stage ${coming.stage} (${STAGE_GOODS[coming.stage - 1] ?? ''}) opens with ${coming.milestone} and ${coming.delivered} contracts delivered (you have ${contractsDelivered(state)}).`),
    );
    stageLine.dataset['testid'] = 'lab2-contract-stage';
    list.append(stageLine);
    // Emergency needs first: they are due soon (emergencies.ts).
    if (state.emergencies.length > 0) {
      section('Urgent');
      for (const emergency of state.emergencies) list.append(emergencyRow(emergency));
    }
    // Up to the best camp's level of contracts at once (owner).
    const held = heldContracts(state);
    const limit = contractLimit(state);
    section(`Your contracts · ${held.length} of ${limit}`);
    if (held.length === 0) {
      list.append(
        element('p', 'lab2-market-when', 'None. Take them from the board at the market.'),
      );
    }
    for (const contract of held) list.append(contractRow(contract, 'held'));
    const done = world.turn.contractsDone;
    if (done.some((n) => n > 0)) {
      list.append(
        element(
          'p',
          'lab2-market-when',
          `Delivered: tier 1 ×${done[0] ?? 0}, tier 2 ×${done[1] ?? 0}, tier 3 ×${done[2] ?? 0}.`,
        ),
      );
    }
    // The buyers you have met, and how well they know you (plan step 3).
    section('Buyers');
    const met = FRONTIER_BUYERS.filter((b) => (world.turn.rapport[b.id] ?? 0) > 0);
    if (met.length === 0) {
      list.append(
        element(
          'p',
          'lab2-market-when',
          'Deliver a contract to get to know its buyer. The more you deliver, the warmer they get.',
        ),
      );
    }
    for (const buyer of met) list.append(buyerCard(buyer.id));
    // Accomplishments: this run's, with its glory and the family's standing.
    // Today's price trends (there are none but on a market day).
    const trends = trendsNow(state);
    if (trends.length > 0) {
      section('Prices');
      for (const trend of trends) {
        const line = element('p', 'lab2-market-when', trendLine(trend));
        line.dataset['testid'] = `lab2-goals-trend-${trend.item}`;
        list.append(line);
      }
    }
    const glory = gloryOf(state);
    const featsHead = element(
      'span',
      'lab2-market-section',
      `Accomplishments · ${state.feats.length} of ${FRONTIER_FEATS.length} · ✨ ${glory} glory · ${standingOf(glory)}`,
    );
    featsHead.dataset['testid'] = 'lab2-feats-head';
    list.append(featsHead);
    const best = loadBestGlory();
    if (asGame) {
      const replay = button('lab2-pack', 'Replay the tutorial');
      replay.dataset['testid'] = 'lab2-tutorial-replay';
      replay.addEventListener('click', () => {
        startTutorial();
        closeBook();
      });
      list.prepend(replay);
    }
    if (best > 0) {
      list.append(
        element('p', 'lab2-market-when', `Your best run: ✨ ${best} glory (${standingOf(best)}).`),
      );
    }
    const featList = element('div', 'lab2-feats');
    featList.dataset['testid'] = 'lab2-feats';
    for (const feat of FRONTIER_FEATS) {
      const has = state.feats.includes(feat.id);
      const row = element('p', has ? 'lab2-feat lab2-feat-earned' : 'lab2-feat');
      row.dataset['testid'] = `lab2-feat-${feat.id}`;
      row.dataset['earned'] = String(has);
      row.append(
        element('span', 'lab2-feat-mark', has ? '🏅' : '○'),
        element('span', 'lab2-feat-name', `${feat.name} · ${feat.how}`),
        element('span', 'lab2-feat-glory', `+${feat.glory}`),
      );
      featList.append(row);
    }
    list.append(featList);
    // The family's heirlooms and the hall's keystones (owner, after the
    // 0.28.0 build): the ones brought up are named, the rest are still down there.
    const heirlooms = state.inventory.get('relic') ?? 0;
    const keystones = state.inventory.get('keystone') ?? 0;
    const treasureHead = element(
      'span',
      'lab2-market-section',
      `Heirlooms · ${heirlooms} of ${FRONTIER_TREASURE.relics} · Keystones · ${keystones} of ${FRONTIER_TREASURE.keystones}`,
    );
    treasureHead.dataset['testid'] = 'lab2-heirlooms-head';
    treasureHead.dataset['heirlooms'] = String(heirlooms);
    treasureHead.dataset['keystones'] = String(keystones);
    list.append(treasureHead);
    const heirloomList = element('div', 'lab2-feats');
    heirloomList.dataset['testid'] = 'lab2-heirlooms';
    FRONTIER_HEIRLOOMS.forEach((name, i) => {
      const has = i < heirlooms;
      const row = element('p', has ? 'lab2-feat lab2-feat-earned' : 'lab2-feat');
      row.dataset['earned'] = String(has);
      row.append(
        element('span', 'lab2-feat-mark', has ? '🏺' : '○'),
        element('span', 'lab2-feat-name', has ? name : 'Still in the deep'),
      );
      heirloomList.append(row);
    });
    list.append(heirloomList);
    section('Market');
    const when = element(
      'p',
      'lab2-market-when',
      `It opens after the night before shift ${nextMarketShift(world)}: every ${FRONTIER_MARKET.everyShifts.join(', ')} shifts with your best camp at level 1, 2, 3.`,
    );
    when.dataset['testid'] = 'lab2-market-when';
    list.append(when);
    const inner = element('div', 'lab2-book-inner');
    inner.append(head, bookNote, list);
    bookCard.replaceChildren(inner);
  }

  /**
   * The price chosen for each contract (by id; an emergency's by
   * "urgent-ID"), when sold cheap (question 247). Forgotten on a new run.
   */
  const cheapOff = new Map<string, number>();

  /**
   * The price chip: tap it to go round full price and each cheap choice
   * (FRONTIER_RAPPORT.cheap). The row's pay, rapport and Deliver follow it.
   */
  function priceChip(key: string, off: number): HTMLElement {
    const chip = button('lab2-price-chip', cheapLabel(off));
    chip.dataset['testid'] = `lab2-price-${key}`;
    chip.dataset['off'] = String(off);
    if (off > 0) chip.classList.add('lab2-price-chip-cheap');
    chip.addEventListener('click', () => {
      const choices = cheapChoices();
      const next = choices[(choices.indexOf(off) + 1) % choices.length] ?? 0;
      cheapOff.set(key, next);
      redrawCards();
    });
    return chip;
  }

  /**
   * A buyer you have met, on the goals card: face, name, tier and hearts,
   * how far to the next tier, what they say, and their favourite.
   */
  function buyerCard(id: BuyerId): HTMLElement {
    const buyer = buyerOf(id);
    const points = world.turn.rapport[id] ?? 0;
    const row = element('div', 'lab2-recipe lab2-buyer-card');
    row.dataset['testid'] = `lab2-buyer-card-${id}`;
    row.dataset['rapport'] = String(points);
    if (buyer !== undefined) {
      const face = element('img', 'lab2-buyer-portrait');
      face.alt = '';
      face.addEventListener('error', () => face.remove());
      face.src = artUrl(buyer.portrait);
      row.append(face);
    }
    const text = element('div', 'lab2-recipe-text');
    text.append(
      element(
        'span',
        'lab2-recipe-name',
        `${buyer?.name ?? id} · ${tierName(points)} ${heartsText(points)}`,
      ),
      element('span', 'lab2-contract-due', nextTierText(points)),
      element(
        'span',
        'lab2-buyer-says',
        buyer === undefined ? '' : `“${buyerSays(buyer, points)}”`,
      ),
      element(
        'span',
        'lab2-contract-due',
        buyer === undefined
          ? ''
          : `Favourite: ${itemName(buyer.favourite)} (+${FRONTIER_RAPPORT.favouriteBonusPercent}% ♥)`,
      ),
    );
    row.append(text);
    return row;
  }

  /** Draw the open card again, keeping where its list was scrolled to. */
  function redrawCards(): void {
    const list = bookCard.querySelector('.lab2-book-list');
    const top = list?.scrollTop ?? 0;
    showTray();
    const again = bookCard.querySelector('.lab2-book-list');
    if (again !== null) again.scrollTop = top;
  }

  /**
   * A contract's buyer: their face, name and hearts, and the rapport this
   * delivery would earn (plan step 3).
   */
  function buyerLine(id: BuyerId, gain: number, key: string): HTMLElement {
    const buyer = buyerOf(id);
    const points = world.turn.rapport[id] ?? 0;
    const line = element('span', 'lab2-buyer-line');
    line.dataset['testid'] = `lab2-buyer-${key}`;
    line.dataset['buyer'] = id;
    if (buyer !== undefined) {
      const face = element('img', 'lab2-buyer-face');
      face.alt = '';
      face.addEventListener('error', () => face.remove());
      face.src = artUrl(buyer.portrait);
      line.append(face);
    }
    line.append(
      element('span', 'lab2-buyer-name', buyer?.name ?? id),
      element('span', 'lab2-buyer-hearts', heartsText(points)),
      element('span', 'lab2-buyer-gain', `+${gain} ♥`),
    );
    return line;
  }

  /**
   * A contract: its name, tier and pay, what it asks for (have/need), and
   * its buttons: for one on the board, Fill when the store holds everything
   * it asks for (owner, on the hazards build: "Should be able to immediately
   * fill contracts if you have the materials"), else Take; for one held,
   * Deliver and Drop, or at the market Deliver only.
   */
  function contractRow(
    contract: FrontierContractDef,
    as: 'held' | 'offer' | 'marketHeld',
  ): HTMLElement {
    const row = element('div', 'lab2-recipe');
    row.dataset['testid'] = `lab2-contract-${as}-${contract.id}`;
    const text = element('div', 'lab2-recipe-text');
    // What it pays if delivered now: a held contract's tip or cut is in it
    // (contract timing, note 0099); one on the board shows its plain pay.
    const state = toFrontier(world);
    const timing = contractTiming(state, contract);
    const due = element('span', `lab2-contract-due lab2-contract-due-${timing.kind}`, timing.text);
    due.dataset['testid'] = `lab2-contract-due-${contract.id}`;
    // Selling cheap (question 247): the price chosen for this contract, if any.
    const fill: ContractStep = { kind: 'fillContract', id: contract.id };
    const canFill = as === 'offer' && contractRefusal(world, fill) === null;
    const delivers = as !== 'offer' || canFill;
    const off = delivers ? (cheapOff.get(contract.id) ?? 0) : 0;
    const pay =
      as === 'offer' && !canFill
        ? contractPay(state, contract.id)
        : Math.round((contractPay(state, contract.id) * (100 - off)) / 100);
    text.append(
      element('span', 'lab2-recipe-name', `T${contract.tier} · ${contract.name} → ${pay} 🪙`),
      buyerLine(contract.buyer, contractRapport(state, contract.id, off), contract.id),
      due,
      costRow(contract.asks, `lab2-contract-${contract.id}`),
    );
    if (delivers) text.append(priceChip(contract.id, off));
    const buttons = element('div', 'lab2-recipe-buttons lab2-market-buttons');
    const offAt = off === 0 ? {} : { off };
    const actions: { label: string; action: ContractStep }[] =
      as === 'offer'
        ? canFill
          ? [{ label: 'Fill', action: { ...fill, ...offAt } }]
          : [{ label: 'Take', action: { kind: 'takeContract', id: contract.id } }]
        : as === 'marketHeld'
          ? [{ label: 'Deliver', action: { kind: 'deliver', id: contract.id, ...offAt } }]
          : [
              { label: 'Drop', action: { kind: 'dropContract', id: contract.id } },
              { label: 'Deliver', action: { kind: 'deliver', id: contract.id, ...offAt } },
            ];
    for (const { label, action } of actions) {
      const b = button(label === 'Drop' ? 'lab2-recipe-pin' : 'lab2-recipe-make', label);
      b.dataset['testid'] = `lab2-contract-${label.toLowerCase()}-${contract.id}`;
      b.disabled = contractRefusal(world, action) !== null;
      b.addEventListener('click', () => contractInMarket(action, contract));
      buttons.append(b);
    }
    row.append(text, buttons);
    return row;
  }

  /**
   * An emergency need (emergencies.ts; owner, question 247): who needs it,
   * what it asks for (have/need), what it pays, when it is due, and Deliver.
   */
  function emergencyRow(emergency: FrontierEmergency): HTMLElement {
    const def = FRONTIER_CONTRACTS.find((c) => c.id === emergency.contract);
    const key = `urgent-${emergency.contract}`;
    const off = cheapOff.get(key) ?? 0;
    const row = element('div', 'lab2-recipe lab2-emergency');
    row.dataset['testid'] = `lab2-emergency-${emergency.contract}`;
    const text = element('div', 'lab2-recipe-text');
    const buyer = FRONTIER_BUYERS.find((b) => b.id === emergency.buyer)?.name ?? 'A buyer';
    const left = emergency.due - world.turn.shift;
    text.append(
      element(
        'span',
        'lab2-recipe-name',
        `🚨 ${buyer}: ${def?.name ?? emergency.contract} → ${emergencyPay(emergency.contract, off)} 🪙`,
      ),
      element(
        'span',
        'lab2-contract-due lab2-contract-due-late',
        left <= 0
          ? 'Due today'
          : `Due in ${left} ${left === 1 ? 'shift' : 'shifts'} (shift ${emergency.due})`,
      ),
      buyerLine(
        emergency.buyer,
        emergencyRapport(emergency.contract, off),
        `urgent-${emergency.contract}`,
      ),
      costRow(def?.asks ?? [], `lab2-emergency-${emergency.contract}`),
      priceChip(key, off),
    );
    const buttons = element('div', 'lab2-recipe-buttons lab2-market-buttons');
    const action: ContractStep =
      off === 0
        ? { kind: 'deliverEmergency', id: emergency.contract }
        : { kind: 'deliverEmergency', id: emergency.contract, off };
    const b = button('lab2-recipe-make', 'Deliver');
    b.dataset['testid'] = `lab2-emergency-deliver-${emergency.contract}`;
    b.disabled = contractRefusal(world, action) !== null;
    b.addEventListener('click', () => {
      const paid = emergencyPay(emergency.contract, off);
      const gained = emergencyRapport(emergency.contract, off);
      const next = contractCamp(world, action);
      if (next === world) return;
      remember(action);
      bookNote.textContent = `Delivered to ${buyer}, just in time: ${paid} coins. +${gained} ♥.`;
      setWorld(next);
    });
    buttons.append(b);
    row.append(text, buttons);
    return row;
  }

  /** Take, deliver or drop a contract from the market's card, for 1 tap. */
  function contractInMarket(action: ContractStep, contract: FrontierContractDef): void {
    // With today's tip or cut, if it is held, and less if sold cheap.
    const off = 'off' in action ? (action.off ?? 0) : 0;
    const paid = Math.round((contractPay(toFrontier(world), contract.id) * (100 - off)) / 100);
    const gained = contractRapport(toFrontier(world), contract.id, off);
    const buyer = buyerOf(contract.buyer)?.name ?? 'the buyer';
    const next = contractCamp(world, action);
    if (next === world) return; // the button is off whenever this would happen
    remember(action);
    const notes = {
      takeContract: `Taken: ${contract.name}. Deliver it from 🎯 once you hold everything: early pays a tip, late pays less.`,
      fillContract: `Filled: ${contract.name}, for ${paid} coins. +${gained} ♥ with ${buyer}.`,
      deliver: `Delivered: ${contract.name}, for ${paid} coins. +${gained} ♥ with ${buyer}.`,
      deliverEmergency: `Delivered: ${contract.name}, for ${paid} coins.`,
      dropContract: `Dropped: ${contract.name}.`,
    };
    bookNote.textContent = notes[action.kind];
    setWorld(next);
  }

  /** One lot at the market: what it takes (have/need) and gives, and its buttons. */
  function marketRow(side: TradeSide, lot: FrontierLot): HTMLElement {
    const row = element('div', 'lab2-recipe');
    row.dataset['testid'] = `lab2-${side}-${lot.item}`;
    const text = element('div', 'lab2-recipe-text');
    const goods = countText(lot.count, lot.item);
    const coins = `${lot.coins} 🪙`;
    // What the trade gives up, with the item's icon: the goods to sell, or the coins to buy with.
    const gives = side === 'sell' ? lot.item : FRONTIER_MARKET.coin;
    const held = world.lab.counts.get(gives) ?? 0;
    // To buy: what you own of it already, and the coins you have.
    const owned = world.lab.counts.get(lot.item) ?? 0;
    const have = element(
      'span',
      'lab2-recipe-does',
      side === 'buy'
        ? `Own ${owned} · Have ${countText(held, gives)}`
        : `Have ${countText(held, gives)}`,
    );
    have.dataset['testid'] = `lab2-${side}-have-${lot.item}`;
    // A price trend marks the row.
    const trend = trendOf(toFrontier(world), lot.item);
    const mark = trend === 'up' ? ' 📈' : trend === 'down' ? ' 📉' : '';
    // The lab's own icon for the item, else the icon of the block that yields it.
    const block = resourceEntries(new Map([[lot.item, 1]]))[0]?.iconBlock;
    const icon =
      labItemIcon(lot.item, 'lab2-cost-icon') ??
      (block === undefined ? null : blockIcon(block, 'lab2-cost-icon'));
    const name = element(
      'span',
      'lab2-recipe-name',
      (side === 'sell' ? `${goods} → ${coins}` : `${coins} → ${goods}`) + mark,
    );
    // What it does, behind an info chip (owner: "Maybe do it in an info chip to save space").
    const info = itemInfo(lot.item);
    if (info !== null) {
      const key = `${side}:${lot.item}`;
      const chip = button('lab2-info-chip', 'ⓘ');
      chip.dataset['testid'] = `lab2-${side}-info-${lot.item}`;
      chip.setAttribute('aria-label', `What ${itemName(lot.item).toLowerCase()} does`);
      chip.setAttribute('aria-expanded', String(openInfo.has(key)));
      chip.addEventListener('click', () => {
        if (openInfo.has(key)) openInfo.delete(key);
        else openInfo.add(key);
        const list = bookCard.querySelector('.lab2-book-list');
        const scroll = list === null ? 0 : list.scrollTop;
        showMarketCard();
        const fresh = bookCard.querySelector('.lab2-book-list');
        if (fresh !== null) fresh.scrollTop = scroll;
      });
      name.append(chip);
    }
    text.append(name, have);
    if (info !== null && openInfo.has(`${side}:${lot.item}`)) {
      const line = element('span', 'lab2-item-info', info);
      line.dataset['testid'] = `lab2-${side}-info-text-${lot.item}`;
      text.append(line);
    }
    const buttons = element('div', 'lab2-recipe-buttons lab2-market-buttons');
    if (side === 'sell') {
      const most = mostLots(toFrontier(world), side, lot.item);
      const all = button('lab2-recipe-pin', `All ×${most}`);
      all.dataset['testid'] = `lab2-sell-all-${lot.item}`;
      all.disabled = most < 2 || tradeRefusal(world, side, lot.item, most) !== null;
      all.addEventListener('click', () => tradeInMarket(side, lot, most));
      buttons.append(all);
    }
    const one = button('lab2-recipe-make', side === 'sell' ? 'Sell' : 'Buy');
    one.dataset['testid'] = `lab2-${side}-one-${lot.item}`;
    one.disabled = tradeRefusal(world, side, lot.item, 1) !== null;
    one.addEventListener('click', () => tradeInMarket(side, lot, 1));
    buttons.append(one);
    if (icon !== null) row.append(icon);
    row.append(text, buttons);
    return row;
  }

  /** "1 animal", "5 grass", "40 coins": a count and an item's name, singular for 1. */
  function countText(count: number, item: string): string {
    const name = itemName(item).toLowerCase();
    // The data's names are plural where it reads better ("Animals", "Apples", "Coins").
    return `${count} ${count === 1 && name.endsWith('s') ? name.slice(0, -1) : name}`;
  }

  /** Trade `lots` lots at the market, for 1 tap, keeping the card's scroll where it was. */
  function tradeInMarket(side: TradeSide, lot: FrontierLot, lots: number): void {
    const next = tradeCamp(world, side, lot.item, lots);
    if (next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: side, item: lot.item, lots });
    const list = bookCard.querySelector('.lab2-book-list');
    const scroll = list === null ? 0 : list.scrollTop;
    const goods = countText(lot.count * lots, lot.item);
    const coins = countText(lot.coins * lots, FRONTIER_MARKET.coin);
    bookNote.textContent =
      side === 'sell' ? `Sold ${goods} for ${coins}.` : `Bought ${goods} for ${coins}.`;
    if (side === 'buy' && lot.item === FRONTIER_MINERS.item) {
      // What the bigger crew gives, said at once (owner, after the 0.30.0
      // build: "Buying a miner did not increase my turns or make long tap
      // mining less expensive").
      const more = next.turn.tapsLeft - world.turn.tapsLeft;
      const cap = areaCost(next.lab.counts);
      bookNote.textContent = `Hired ${goods} for ${coins}: +${more} taps a shift, from today (${next.turn.tapsLeft} now). A long-press dig of a 3 × 3 costs at most ${cap ?? 9} taps.`;
    }
    setWorld(next);
    const fresh = bookCard.querySelector('.lab2-book-list');
    if (fresh !== null) fresh.scrollTop = scroll;
  }

  /** What a made thing does, for the book; `null` for ingots, which only go into other recipes. */
  function whatItDoes(makes: { item: string } | null): string | null {
    if (makes?.item === FRONTIER_PICKAXE.item) {
      return `Every mining tap gives ${FRONTIER_PICKAXE.yieldTimes}×, while you have one.`;
    }
    if (makes?.item === FRONTIER_DRILL.item) {
      return 'Mines iron and copper ore on any camp’s ground, while you have one.';
    }
    if (makes?.item === FRONTIER_AXE.item) {
      return `A felled tree gives ${FRONTIER_AXE.woodPerTree} wood, not ${FRONTIER_SURFACE.woodPerTree}, while you have one.`;
    }
    if (makes?.item === 'syrup') {
      return 'Sells well at the market. Needs a sugar shack.';
    }
    if (makes?.item === FRONTIER_BLAST.item) {
      const side = FRONTIER_BLAST.radius * 2 + 1;
      return `Clears a ${side} × ${side} for 1 tap: set it off with ⊕, 💣 Blast. Needs a smelter.`;
    }
    if (makes?.item === 'cider') {
      return 'Sells for more than its apples, and cider contracts ask for it. Needs a cider house.';
    }
    if (makes?.item === 'lumber') {
      return 'For lumber contracts, or sell it at the market. Needs a saw house.';
    }
    if (makes?.item === 'hay') {
      return `Food for the crew, and ${FRONTIER_PEN.hayPerBirth} feeds a pen's new animal. No smelter needed.`;
    }
    if (makes?.item === 'appleSapling') {
      return `Plant it with 🌱: an apple tree in ${FRONTIER_SAPLINGS.appleSaplingGrowShifts} shifts. No smelter needed.`;
    }
    if (makes?.item === FRONTIER_LANTERN.item) {
      return `Hang it at a camp from its panel: ring +${FRONTIER_LANTERN.ringBonus}.`;
    }
    return null;
  }

  /** The recipe made last while the book has been open, and how many it made: its row is marked. */
  let madeLast: { recipe: string; count: number } | null = null;

  /** Make `recipe` once, from the book: its inputs and 1 tap. */
  function makeInBook(recipe: Recipe): void {
    const next = makeCampRecipe(world, recipe.id);
    if (next === world || recipe.makes === null) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: 'make', recipe: recipe.id });
    const list = bookCard.querySelector('.lab2-book-list');
    const scroll = list === null ? 0 : list.scrollTop;
    const made = itemName(recipe.makes.item).toLowerCase();
    const now = next.lab.counts.get(recipe.makes.item) ?? 0;
    bookNote.textContent = `✓ Made ${recipe.makes.count} ${made}${recipe.makes.count > 1 ? 's' : ''}. You have ${now}.`;
    // The note flashes each time, also when the same thing is made twice.
    bookNote.classList.remove('lab2-book-note-flash');
    void bookNote.offsetWidth; // reading the layout restarts the CSS animation
    bookNote.classList.add('lab2-book-note-flash');
    madeLast = { recipe: recipe.id, count: recipe.makes.count };
    setWorld(next);
    const fresh = bookCard.querySelector('.lab2-book-list');
    if (fresh !== null) fresh.scrollTop = scroll;
  }

  /**
   * The planting tray (progression PR 3): which sapling to plant, how many
   * are held, and ×. Each tap on lit dirt plants one, for 1 tap, until ×.
   */
  function showPlantingTray(item: string): void {
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', '🌱 Plant'));
    const cancel = button('lab2-close', '×');
    cancel.setAttribute('aria-label', 'Stop planting');
    cancel.dataset['testid'] = 'lab2-plant-cancel';
    cancel.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(cancel);
    const body = element('p', 'lab2-panel-line', plantHint(item));
    body.dataset['testid'] = 'lab2-plant-line';
    // Only what is held (and the one chosen), in a row that scrolls sideways
    // when there are more than fit: seven kinds never fit a phone.
    const actions = element('div', 'lab2-actions lab2-actions-scroll');
    for (const { item: kind, label } of PLANTABLES) {
      const count = world.lab.counts.get(kind) ?? 0;
      if (count === 0 && kind !== item) continue;
      const choose = button(
        kind === item ? 'lab2-button lab2-button-main' : 'lab2-button',
        `${label} ×${count}`,
      );
      choose.dataset['testid'] = `lab2-plant-${kind}`;
      choose.setAttribute('aria-pressed', String(kind === item));
      choose.disabled = count === 0;
      choose.addEventListener('click', () => setMode({ kind: 'planting', item: kind }));
      actions.append(choose);
    }
    tray.replaceChildren(head, body, actions);
  }

  /** A tap on the map while planting: plant one there, or say why not. */
  function tapWhilePlanting(x: number, y: number, item: string): void {
    canvas.dataset['lastTap'] = `plant ${x},${y}`;
    const why = plantRefusal(world, x, y, item);
    if (why !== null) {
      setHint(PLANT_REFUSALS[why] ?? 'A sapling cannot go there.', true);
      return;
    }
    remember({ kind: 'plant', x, y, item });
    setWorld(plantCamp(world, x, y, item));
    const left = world.lab.counts.get(item) ?? 0;
    setHint(
      `Planted. ${left === 0 ? 'None left.' : `${left} left.`} It grows unless its ground is dug.`,
      false,
    );
    if (left === 0) {
      const other = PLANTABLES.map((p) => p.item).find((k) => (world.lab.counts.get(k) ?? 0) > 0);
      setMode(other !== undefined ? { kind: 'planting', item: other } : { kind: 'idle' });
    }
  }

  /**
   * The building tray (owner, after the 0.17.0 build): which building, what
   * it does and costs, and ×. Each tap on bare, undug, lit ground builds the
   * one chosen, for 1 tap.
   */
  function showBuildingTray(what: BuildingKind | 'dirt' | 'blast'): void {
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', '🔨 Build'));
    const body = element('p', 'lab2-panel-line');
    body.dataset['testid'] = 'lab2-build-line';
    if (what === 'dirt') {
      // Filling with dirt costs nothing but the tap (owner: "No resource restrictions").
      body.textContent = FILL_HINT;
    } else if (what === 'blast') {
      // A blasting charge (owner, at shift 79 of a run: "a slog of mining stone").
      const n = world.lab.counts.get(FRONTIER_BLAST.item) ?? 0;
      const side = FRONTIER_BLAST.radius * 2 + 1;
      body.textContent =
        n > 0
          ? `Tap a square: a charge clears the ${side} × ${side} round it for 1 tap. ${n} left.`
          : `No charges: make one in the recipe book 📖 (it clears a ${side} × ${side} for 1 tap).`;
      if (n === 0) body.classList.add('lab2-panel-warn');
      body.dataset['charges'] = String(n);
    } else {
      const info = buildingInfo(what);
      const cost = BUILDING_COSTS[what];
      // The cost goes in the head: beside the choices it would not fit a
      // phone, and a row of its own would grow the tray and move the map.
      const costs = costRow(cost);
      costs.dataset['testid'] = 'lab2-build-cost';
      head.append(costs);
      body.textContent = `Tap bare ground. ${info.does}`;
      if (!canAfford(world.lab.counts, cost)) {
        body.textContent = `${missingText(cost)} · ${info.does}`;
        body.classList.add('lab2-panel-warn');
      }
    }
    const cancel = button('lab2-close', '×');
    cancel.setAttribute('aria-label', 'Stop building');
    cancel.dataset['testid'] = 'lab2-build-cancel';
    cancel.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(cancel);
    // The choices, short so three fit a 320 px phone: the line above says what each does.
    const choices: { kind: BuildingKind | 'dirt' | 'blast'; label: string; name: string }[] = [
      ...BUILDINGS.map((b) => ({ kind: b.kind, label: `${b.icon} ${b.short}`, name: b.name })),
      { kind: 'dirt', label: '🟫 Dirt', name: 'Fill with dirt' },
      { kind: 'blast', label: '💣 Blast', name: 'Set off a blasting charge' },
    ];
    // Six choices never fit a phone: the row scrolls sideways.
    const actions = element('div', 'lab2-actions lab2-actions-scroll');
    for (const c of choices) {
      const choose = button(
        c.kind === what ? 'lab2-button lab2-button-main' : 'lab2-button',
        c.label,
      );
      choose.dataset['testid'] = `lab2-build-${c.kind}`;
      choose.setAttribute('aria-label', c.name);
      choose.setAttribute('aria-pressed', String(c.kind === what));
      choose.addEventListener('click', () => setMode({ kind: 'building', what: c.kind }));
      actions.append(choose);
    }
    tray.replaceChildren(head, body, actions);
  }

  /** "7 wood and 5 stone": what a demolish would give back, or 'nothing'. */
  function refundText(back: ItemStack[]): string {
    if (back.length === 0) return 'nothing';
    const parts = back.map((s) => `${s.count} ${itemName(s.item).toLowerCase()}`);
    const last = parts.pop() ?? '';
    return parts.length > 0 ? `${parts.join(', ')} and ${last}` : last;
  }

  /**
   * The Demolish button of a building's panel (owner, after the 0.31.0 build:
   * "Need to make sure you can demolish all buildings and get some resources
   * back"): 1 tap, and half of what was spent on it comes back.
   */
  function removeButton(b: FrontierBuilding): HTMLButtonElement {
    const remove = button('lab2-pack', 'Demolish');
    remove.dataset['testid'] = 'lab2-remove-building';
    const back = refundOf(buildingWorth(b));
    remove.title = `Gives back ${refundText(back)}`;
    const why = removeBuildingRefusal(world, b.x, b.y);
    if (why !== null) remove.classList.add('lab2-pack-short');
    remove.addEventListener('click', () => {
      if (why !== null) {
        setHint(
          why === 'lumberCamp'
            ? 'A lumberjack camp leans on this saw house: demolish that camp first.'
            : why === 'noTaps'
              ? NO_TAPS_HINT
              : OVER_HINT,
          true,
        );
        return;
      }
      const name = buildingInfo(b.kind).name;
      remember({ kind: 'removeBuilding', x: b.x, y: b.y });
      mode = { kind: 'idle' };
      setWorld(removeCampBuilding(world, b.x, b.y));
      setHint(`${name} demolished: you got back ${refundText(back)}.`, false);
    });
    return remove;
  }

  /** The panel of a one-square building: what it does, what demolishing gives back, and Demolish. */
  function showBuildingPanel(b: FrontierBuilding): void {
    const info = buildingInfo(b.kind);
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', `${info.icon} ${info.name}`));
    head.append(removeButton(b));
    const cancel = button('lab2-close', '×');
    cancel.setAttribute('aria-label', 'Close');
    cancel.dataset['testid'] = 'lab2-building-close';
    cancel.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(cancel);
    const body = element('p', 'lab2-panel-line lab2-place-line', info.does);
    body.dataset['testid'] = 'lab2-building-line';
    if (b.kind === 'prospector') {
      // The panel has room for one sentence: the old hold, for the hut that
      // points at it (the first), or else the hut's find. A tap on the hut
      // says both in the hint.
      const all = campProspects(world).filter((p) => p.hut.x === b.x && p.hut.y === b.y);
      const found = all.find((p) => p.block === 'holdStone') ?? all[0];
      body.textContent =
        found === undefined
          ? 'The prospector 🧭 finds nothing more out of sight.'
          : prospectText(found);
    }
    const back = element(
      'p',
      'lab2-panel-line',
      `Demolish gives back ${refundText(refundOf(buildingWorth(b)))}.`,
    );
    back.dataset['testid'] = 'lab2-building-refund';
    tray.replaceChildren(head, body, back);
  }

  /**
   * A work camp's panel (owner, after the 0.20.0 build): who works there, how
   * far they reach, what they eat, and Hire. Hiring costs coins and 1 tap.
   */
  function showWorkCampTray(x: number, y: number): void {
    const camp = buildingOn(x, y);
    if (camp === null) {
      setMode({ kind: 'idle' });
      return;
    }
    if (!isWorkCamp(camp.kind)) {
      showBuildingPanel(camp);
      return;
    }
    const def = FRONTIER_WORK_CAMPS[camp.kind];
    const info = buildingInfo(camp.kind);
    const who =
      camp.kind === 'lumberCamp' ? 'lumberjack' : camp.kind === 'farmCamp' ? 'farmer' : 'gatherer';
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', `${info.icon} ${info.name}`));
    head.append(removeButton(camp));
    const cancel = button('lab2-close', '×');
    cancel.setAttribute('aria-label', 'Close');
    cancel.dataset['testid'] = 'lab2-work-close';
    cancel.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(cancel);
    const upkeep = campUpkeep(camp);
    const eats =
      upkeep.food === 0
        ? 'nothing yet'
        : `${upkeep.food} food${upkeep.syrup > 0 ? `, ${upkeep.syrup} syrup` : ''} when the crew eats`;
    const horses = def.horse === null ? '' : ` · ${camp.horses} horses`;
    const body = element(
      'p',
      'lab2-panel-line',
      `${camp.workers}/${def.most} ${who}s${horses} · reach ${campReach(camp)} · eats ${eats}`,
    );
    body.dataset['testid'] = 'lab2-work-line';
    const actions = element('div', 'lab2-actions');
    const hires: { who: 'worker' | 'horse'; label: string; coins: number }[] = [
      { who: 'worker', label: `Hire ${who}`, coins: def.hire },
    ];
    if (def.horse !== null)
      hires.push({ who: 'horse', label: 'Hire horse', coins: def.horse.hire });
    for (const h of hires) {
      const why = hireCampRefusal(world, camp.x, camp.y, h.who);
      const b = button(
        why === null ? 'lab2-button lab2-button-main' : 'lab2-button',
        `${h.label} · ${h.coins} 🪙`,
      );
      b.dataset['testid'] = `lab2-hire-${h.who}`;
      b.disabled = why !== null;
      b.title = why === null ? '' : (HIRE_REFUSALS[why] ?? '');
      b.addEventListener('click', () => {
        remember({ kind: 'hire', x: camp.x, y: camp.y, who: h.who });
        setWorld(hireAtCamp(world, camp.x, camp.y, h.who));
        setHint(`Hired: a ${h.who === 'worker' ? who : 'horse'}.`, false);
        setMode({ kind: 'workCamp', x: camp.x, y: camp.y });
      });
      actions.append(b);
    }
    tray.replaceChildren(head, body, actions);
  }

  /**
   * The Place tray (owner, UI rework: "Place button"; asked, everything that
   * can be placed): a camp, each building, dirt, and a plant while a sapling
   * or a seed is held, in a row that scrolls sideways. Each opens its own
   * tray, as the old buttons did.
   */
  function showPlaceTray(): void {
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', '⊕ Place'));
    const cancel = button('lab2-close', '×');
    cancel.setAttribute('aria-label', 'Close');
    cancel.dataset['testid'] = 'lab2-place-menu-close';
    cancel.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(cancel);
    const body = element('p', 'lab2-panel-line', 'What to place: then tap the map.');
    body.dataset['testid'] = 'lab2-place-menu-line';
    const actions = element('div', 'lab2-actions lab2-actions-scroll');
    const camp = button('lab2-button lab2-button-main', '⛺ Camp');
    camp.dataset['testid'] = 'lab2-camp-tool';
    camp.setAttribute('aria-label', 'New camp: choose where');
    if (!canAfford(world.lab.counts, LAB_NEW_CAMP_COST)) camp.classList.add('lab2-tool-short');
    camp.addEventListener('click', () => setMode({ kind: 'placing', target: null }));
    actions.append(camp);
    const held = (item: string): number => world.lab.counts.get(item) ?? 0;
    const firstHeld = PLANTABLES.map((p) => p.item).find((k) => held(k) > 0);
    if (firstHeld !== undefined) {
      const sow = button('lab2-button', '🌱 Plant');
      sow.dataset['testid'] = 'lab2-plant-tool';
      sow.setAttribute('aria-label', 'Plant a sapling or a seed');
      sow.addEventListener('click', () => setMode({ kind: 'planting', item: firstHeld }));
      actions.append(sow);
    }
    for (const b of BUILDINGS) {
      const choose = button('lab2-button', `${b.icon} ${b.short}`);
      choose.dataset['testid'] = `lab2-place-${b.kind}`;
      choose.setAttribute('aria-label', b.name);
      if (!canAfford(world.lab.counts, BUILDING_COSTS[b.kind]))
        choose.classList.add('lab2-tool-short');
      choose.addEventListener('click', () => setMode({ kind: 'building', what: b.kind }));
      actions.append(choose);
    }
    const dirt = button('lab2-button', '🟫 Dirt');
    dirt.dataset['testid'] = 'lab2-place-dirt';
    dirt.setAttribute('aria-label', 'Fill with dirt');
    dirt.addEventListener('click', () => setMode({ kind: 'building', what: 'dirt' }));
    actions.append(dirt);
    // Blasting charges, once one is held (owner, at shift 79 of a run).
    if (held(FRONTIER_BLAST.item) > 0) {
      const charge = button('lab2-button', '💣 Blast');
      charge.dataset['testid'] = 'lab2-place-blast';
      charge.setAttribute('aria-label', 'Set off a blasting charge');
      charge.addEventListener('click', () => setMode({ kind: 'building', what: 'blast' }));
      // Early in the row: late in a run it is what the tool is opened for.
      camp.after(charge);
    }
    tray.replaceChildren(head, body, actions);
  }

  /** A tap on the map while filling: fill it, or say why not. */
  function tapWhileFilling(x: number, y: number): void {
    canvas.dataset['lastTap'] = `fill ${x},${y}`;
    const why = fillSquareRefusal(world, x, y);
    if (why !== null) {
      setHint(FILL_REFUSALS[why] ?? 'That square cannot be filled.', true);
      return;
    }
    remember({ kind: 'fillSquare', x, y });
    setWorld(fillCampSquare(world, x, y));
    setHint('Filled with dirt: 1 level higher.', false);
  }

  /** A tap on the map with the blasting tool: set a charge off there, or say why not. */
  function tapWhileBlasting(x: number, y: number): void {
    canvas.dataset['lastTap'] = `blast ${x},${y}`;
    const why = blastRefusal(world, x, y);
    if (why !== null) {
      const side = FRONTIER_BLAST.radius * 2 + 1;
      setHint(
        why === 'noCharge'
          ? 'No charges left: make one in the recipe book 📖.'
          : why === 'nothing'
            ? `Nothing in that ${side} × ${side} can be dug now.`
            : why === 'noTaps'
              ? NO_TAPS_HINT
              : OVER_HINT,
        true,
      );
      return;
    }
    const before = world.lab.mined;
    const met = blastPreview(world, x, y).hazards;
    remember({ kind: 'blast', x, y });
    setWorld(blastCampSquare(world, x, y));
    const dug = world.lab.mined - before;
    const news: string[] = [];
    if (met.exploded > 0) news.push('It set off a gas pocket too 💥.');
    if (met.flooded.length > 0) {
      const n = met.flooded.length;
      news.push(`Water 💧: ${n} ${n === 1 ? 'square is' : 'squares are'} flooded.`);
    }
    const left = world.lab.counts.get(FRONTIER_BLAST.item) ?? 0;
    setHint(
      `💣 The charge cleared ${many(dug, 'square')} for 1 tap. ${left} left.${news.length > 0 ? ` ${news.join(' ')}` : ''}`,
      news.length > 0,
    );
    addEffect({ kind: 'mined', x, y, label: `💣 ${dug}`, higher: [], fromRadius: 0, toRadius: 0 });
    // Out of charges: back to the map.
    if (left === 0) setMode({ kind: 'idle' });
  }

  /** A tap on the map while building: build the chosen one there, or say why not. */
  function tapWhileBuilding(x: number, y: number, what: BuildingKind): void {
    canvas.dataset['lastTap'] = `build ${x},${y}`;
    const info = buildingInfo(what);
    const why = buildRefusal(world, what, x, y);
    if (why !== null) {
      setHint(BUILD_REFUSALS[why] ?? `A ${info.name.toLowerCase()} cannot go there.`, true);
      return;
    }
    remember({ kind: 'build', building: what, x, y });
    setWorld(buildCampBuilding(world, what, x, y));
    setHint(`${info.name} built. ${info.does}`, false);
    setMode({ kind: 'idle' });
  }

  function showPlacingTray(target: { x: number; y: number } | null): void {
    // Cancel is the × in the head, as in a camp's panel, so the row below has
    // room for the cost and "Place camp" even on a narrow phone (owner's bug
    // report: "Place camp doesn't show").
    const head = element('div', 'lab2-panel-head');
    head.append(element('span', 'lab2-panel-title', placingDeep ? '⛏ Deep camp' : '⛺ New camp'));
    // Holding a camp kit (progression PR 6): switch between a camp and a deep camp.
    if ((world.lab.counts.get('campKit') ?? 0) > 0 || placingDeep) {
      const swap = button('lab2-button', placingDeep ? '⛺ Camp' : '⛏ Deep');
      swap.dataset['testid'] = 'lab2-place-deep';
      swap.setAttribute('aria-pressed', String(placingDeep));
      swap.addEventListener('click', () => {
        placingDeep = !placingDeep;
        setMode(mode);
      });
      head.append(swap);
    }
    const cancel = button('lab2-close', '×');
    cancel.setAttribute('aria-label', 'Cancel');
    cancel.dataset['testid'] = 'lab2-place-cancel';
    cancel.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(cancel);

    // The line says why "Place camp" is off, whenever it is.
    // Two lines' room, wrapped: one line cut the deep camp's words off
    // (owner, after the 0.29.0 build: "Can't place the deep camp").
    const body = element('p', 'lab2-panel-line lab2-place-line');
    body.dataset['testid'] = 'lab2-place-line';
    const refusal = target === null ? null : placeRefusal(world, target.x, target.y, placingDeep);
    const placeCost = placingDeep ? FRONTIER_DEEP_CAMP.cost : LAB_NEW_CAMP_COST;
    const missing = missingText(placeCost);
    if (target === null) {
      body.textContent = placingDeep
        ? `Tap a lit square at depth ${FRONTIER_DEEP_CAMP.minDepth} or more. The foundation digs its 3 × 3 level. Mines as level ${FRONTIER_DEEP_CAMP.level}.`
        : PLACE_HINT;
    } else if (refusal === 'tooShallow') {
      // How deep the spot is, and what is needed: short enough to read whole.
      body.textContent = `Too shallow: this 3 × 3 goes down to depth ${foundationDepthOf(world, target.x, target.y)}. A deep camp needs depth ${FRONTIER_DEEP_CAMP.minDepth}.`;
      body.classList.add('lab2-panel-warn');
    } else if (refusal !== null && refusal !== 'cost') {
      body.textContent = placeRefusalText(refusal);
      body.classList.add('lab2-panel-warn');
    } else {
      const fresh = preview.size;
      const lights = `lights ${fresh} new ${fresh === 1 ? 'square' : 'squares'}`;
      if (refusal === 'cost') {
        body.textContent = `${missing} · ${lights}`;
        body.classList.add('lab2-panel-warn');
      } else {
        body.textContent = placingDeep
          ? `At ${target.x}, ${target.y} · foundation at depth ${foundationDepthOf(world, target.x, target.y)} · ${lights}`
          : `At ${target.x}, ${target.y} · level ground · ${lights}`;
      }
    }

    const actions = element('div', 'lab2-actions');
    const confirm = button(
      'lab2-button lab2-button-main',
      placingDeep ? 'Place deep' : 'Place camp',
    );
    confirm.dataset['testid'] = 'lab2-place-confirm';
    confirm.disabled = target === null || refusal !== null;
    // A disabled button keeps its outline and text, and says why in its tooltip too.
    confirm.title =
      target === null
        ? 'Choose a spot first'
        : refusal === 'cost'
          ? missing
          : confirm.disabled
            ? body.textContent
            : '';
    confirm.addEventListener('click', () => {
      if (target !== null) {
        confirmPlace(target.x, target.y);
      }
    });
    actions.append(costRow(placeCost), confirm);
    tray.replaceChildren(head, body, actions);
  }

  /** "Need 2 more wood and 5 more grass", for what the counts lack of `cost`; '' if nothing. */
  function missingText(cost: ItemStack[]): string {
    const short = cost
      .map((stack) => ({ stack, lack: stack.count - (world.lab.counts.get(stack.item) ?? 0) }))
      .filter((s) => s.lack > 0)
      .map((s) => `${s.lack} more ${itemName(s.stack.item).toLowerCase()}`);
    if (short.length === 0) {
      return '';
    }
    const last = short.pop() ?? '';
    return `Need ${short.length > 0 ? `${short.join(', ')} and ${last}` : last}`;
  }

  /**
   * Where each of a camp's troops goes when it is demolished (owner, after
   * the 0.58.0 build: "Let's let players decide which barracks each troop
   * goes to. If there is not enough room, warn the player before demolishing
   * the camp. Allow half refund for troops with no new home."). The room
   * each barracks has left, then a row for each troop: its kind (and rest,
   * if wounded), a button for each other camp with a barracks, and Let go. A
   * full barracks is off, unless this troop already chose it. A line warns
   * of those let go and what they give back. Cancel, or Demolish.
   */
  function troopHomesView(camp: Camp, homes: (number | null)[]): HTMLElement {
    const view = element('div', 'lab2-troop-homes');
    view.dataset['testid'] = 'lab2-troop-homes';
    const troops = campTroops(camp);
    const open = barracksFor(world.camps, camp.id);
    view.append(element('p', 'lab2-panel-line', 'Where do its troops go?'));
    // The room each barracks has left, with the choices made so far.
    if (open.length > 0) {
      const room = element(
        'p',
        'lab2-panel-line',
        `Room left: ${open
          .map((home) => {
            const coming = homes.filter((h) => h === home.id).length;
            return `camp ${home.id} · ${FRONTIER_BARRACKS.capacity - troopsAt(home) - coming}`;
          })
          .join(', ')}`,
      );
      room.dataset['testid'] = 'lab2-troops-room';
      view.append(room);
    }
    const choose = (i: number, to: number | null): void => {
      if (demolishPlan === null) return;
      demolishPlan = { ...demolishPlan, homes: homes.map((h, j) => (j === i ? to : h)) };
      showCampTray(camp);
    };
    troops.forEach((troop, i) => {
      const row = element('div', 'lab2-troop-row');
      row.dataset['testid'] = `lab2-troop-${i}`;
      const rest = troop.rest > 0 ? ` · resting ${troop.rest}` : '';
      row.append(element('span', 'lab2-troop-name', `${FRONTIER_TROOPS[troop.kind].name}${rest}`));
      const choices = element('div', 'lab2-troop-choices');
      for (const home of open) {
        const coming = homes.filter((h) => h === home.id).length;
        const left = FRONTIER_BARRACKS.capacity - troopsAt(home) - coming;
        const chosen = homes[i] === home.id;
        const b = button('lab2-camp-tab', `Camp ${home.id}`);
        b.dataset['testid'] = `lab2-troop-${i}-camp-${home.id}`;
        b.setAttribute('aria-pressed', String(chosen));
        b.disabled = !chosen && left <= 0;
        b.addEventListener('click', () => choose(i, home.id));
        choices.append(b);
      }
      const go = button('lab2-camp-tab', 'Let go');
      go.dataset['testid'] = `lab2-troop-${i}-letgo`;
      go.setAttribute('aria-pressed', String(homes[i] === null));
      go.addEventListener('click', () => choose(i, null));
      choices.append(go);
      row.append(choices);
      view.append(row);
    });
    const letGo = troops.filter((_, i) => homes[i] === null);
    if (letGo.length > 0) {
      const many = letGo.length === 1;
      const warn = element(
        'p',
        'lab2-panel-line lab2-panel-warn',
        `${open.length === 0 ? 'No other camp has a barracks. ' : ''}${troopsText(letGo)} ${many ? 'has' : 'have'} no new home and will be let go, for half ${many ? 'its' : 'their'} cost: ${refundText(letGoRefund(letGo))}.`,
      );
      warn.dataset['testid'] = 'lab2-troops-warn';
      view.append(warn);
    }
    const acts = element('div', 'lab2-camp-acts');
    const cancel = button('lab2-button', 'Cancel');
    cancel.dataset['testid'] = 'lab2-troops-cancel';
    cancel.addEventListener('click', () => {
      demolishPlan = null;
      showCampTray(camp);
    });
    const go = button('lab2-button lab2-button-main', 'Demolish');
    go.dataset['testid'] = 'lab2-troops-demolish';
    go.addEventListener('click', () => demolishWith(camp.id, homes));
    acts.append(cancel, go);
    view.append(acts);
    return view;
  }

  /** The parts of a camp's panel: the camp itself, and what can be built at it. */
  type CampTab = 'camp' | 'smelter' | 'pen' | 'defense' | 'guards' | 'lantern';
  /** The part of the camp's panel that is open; kept while the panel is drawn again and from camp to camp. */
  let campTab: CampTab = 'camp';
  /**
   * While Demolish asks where a camp's troops go: the camp, and the home
   * chosen so far for each of its troops (engine `campTroops` order; null:
   * let go). Null the rest of the time.
   */
  let demolishPlan: { id: number; homes: (number | null)[] } | null = null;

  /**
   * A camp's panel (owner, on build 294, question 180: "One row of buttons").
   * Four rows, whatever the camp has, so the tray keeps its height and the
   * map never shrinks: the title; one row of buttons, one for each part
   * (the camp, its smelter, pen, defenses and lantern); the camp's ring and
   * what it mines; and the open part's own row: two short lines of words
   * (or one, over what it costs) beside its buttons.
   */
  function showCampTray(camp: Camp): void {
    const head = element('div', 'lab2-panel-head');
    const title = element(
      'span',
      'lab2-panel-title',
      camp.deep
        ? `⛏ Deep camp ${camp.id}${camp.shaft ? ' · Level 2' : ''}`
        : `⛺ Camp ${camp.id} · Level ${camp.level}`,
    );
    title.dataset['testid'] = 'lab2-camp-title';
    head.append(title);
    // Demolish: only once other camps cover all of this one's base. Otherwise
    // the button stays, quieter, and a tap on it says what to do first.
    const demolish = button('lab2-pack', 'Demolish');
    demolish.dataset['testid'] = 'lab2-demolish';
    if (demolishRefusal(world, camp.id) !== null) {
      demolish.classList.add('lab2-pack-short');
    }
    // Half of what was spent on it comes back (owner, after the 0.31.0 build).
    demolish.title = `Gives back ${refundText(campRefund(camp))}`;
    demolish.addEventListener('click', () => confirmDemolish(camp.id));
    head.append(demolish);
    const close = button('lab2-close', '×');
    close.setAttribute('aria-label', 'Close');
    close.dataset['testid'] = 'lab2-camp-close';
    close.addEventListener('click', () => setMode({ kind: 'idle' }));
    head.append(close);

    // Demolish asked where its troops go: that, in place of its parts.
    if (demolishPlan !== null && demolishPlan.id === camp.id) {
      demolish.hidden = true;
      const panel = element('div', 'lab2-camp-panel');
      panel.append(head, troopHomesView(camp, demolishPlan.homes));
      tray.replaceChildren(panel);
      return;
    }

    // Its ring and what it mines: always shown.
    const line = element('p', 'lab2-panel-line');
    line.dataset['testid'] = 'lab2-camp-line';
    // With a lantern, the ring is its level's plus the lantern's (said on the lantern's part).
    // A drill in the store adds ore (🔩) and a steel drill crystal and relics too (⚙️), on any camp's ground.
    const held = (item: string): boolean => (world.lab.counts.get(item) ?? 0) > 0;
    const tools = held(FRONTIER_STEEL_DRILL.item)
      ? ' · ⚙️ + ore, crystal, gems, heirlooms'
      : held(FRONTIER_DRILL.item)
        ? ' · 🔩 + ore'
        : '';
    line.textContent = `Ring ${campRing(camp)} · mines ${minesText(camp.level)}${tools}`;

    // The parts this camp has, or could have now. `built` marks the ones standing.
    // Words only: five of them fit a 360 px phone, and the open part's line has its picture.
    const tabs: { tab: CampTab; label: string; built: boolean }[] = [
      { tab: 'camp', label: 'Camp', built: true },
    ];
    if (camp.smelter || camp.level >= FRONTIER_SMELTER.minLevel) {
      tabs.push({ tab: 'smelter', label: 'Smelter', built: camp.smelter });
    }
    if (camp.pen || camp.level >= FRONTIER_PEN.minLevel) {
      tabs.push({ tab: 'pen', label: 'Pen', built: camp.pen });
    }
    if (camp.level >= FRONTIER_DEFENSE_MIN_LEVEL) {
      tabs.push({ tab: 'defense', label: 'Defense', built: camp.defense > 0 });
    }
    // The barracks and its guards (encounters PR 2).
    if (camp.barracks || camp.level >= FRONTIER_BARRACKS.minLevel) {
      tabs.push({ tab: 'guards', label: 'Guards', built: camp.barracks });
    }
    if (camp.tower || camp.lantern || held(FRONTIER_LANTERN.item)) {
      tabs.push({
        tab: 'lantern',
        label: camp.tower ? 'Tower' : 'Lantern',
        built: camp.tower || camp.lantern,
      });
    }
    // A part this camp does not have: back to the camp itself.
    const open: CampTab = tabs.some((t) => t.tab === campTab) ? campTab : 'camp';
    const tabRow = element('div', 'lab2-camp-tabs');
    tabRow.dataset['testid'] = 'lab2-camp-tabs';
    tabRow.dataset['open'] = open;
    for (const t of tabs) {
      const chip = button('lab2-camp-tab', t.label);
      chip.dataset['testid'] = `lab2-camp-tab-${t.tab}`;
      chip.setAttribute('aria-pressed', String(t.tab === open));
      if (!t.built) chip.classList.add('lab2-camp-tab-none');
      chip.addEventListener('click', () => {
        campTab = t.tab;
        showCampTray(camp);
      });
      tabRow.append(chip);
    }
    // With the camp alone (a level-1 camp), there is nothing to choose.
    tabRow.hidden = tabs.length < 2;

    // The open part's row: words on the left (two short lines, or one over
    // a cost), buttons on the right. `words` and `acts` are filled below.
    const words = element('div', 'lab2-camp-words');
    const acts = element('div', 'lab2-camp-acts');
    const part = element('div', 'lab2-camp-part');
    part.dataset['testid'] = 'lab2-camp-part';
    part.append(words, acts);
    /** A line of words for the open part. */
    const say = (text: string, testid = ''): HTMLElement => {
      const p = element('p', 'lab2-panel-line', text);
      if (testid !== '') p.dataset['testid'] = testid;
      words.append(p);
      return p;
    };

    if (open === 'camp') {
      // Next: what the upgrade gives, and what it costs.
      const next = say('', 'lab2-camp-next');
      next.classList.add('lab2-panel-next');
      const cost = camp.deep ? null : upgradeCostFrom(camp.level);
      if (camp.deep && camp.shaft) {
        // Level 2 (owner, after the 0.31.0 build: "a second level deep camp
        // that you can mine in"): its own ground is dug from here, all nine
        // squares at once, and the camp goes down with it.
        const why = sinkRefusal(world, camp.id);
        const taps = sinkCost(world, camp.id);
        next.textContent =
          why === null
            ? `Dig the camp's own ground down a level: 9 squares for ${taps ?? 9} ${taps === 1 ? 'tap' : 'taps'}.`
            : why === 'steep'
              ? 'Dig the ground round the camp first: it can go only 1 level below it.'
              : why === 'tooHard'
                ? 'The rock under the camp is too hard for it: a drill is needed.'
                : why === 'noTaps'
                  ? 'Too few taps left this shift to dig its ground.'
                  : why === 'bottom'
                    ? 'The camp stands on the bottom of the world.'
                    : 'Its ground cannot be dug now.';
        // Two lines, wrapped: there is no cost under it.
        next.classList.add('lab2-camp-two-lines');
        if (why !== null) next.classList.add('lab2-panel-warn');
        const sink = button('lab2-button lab2-button-main', '⛏ Dig down');
        sink.dataset['testid'] = 'lab2-sink-camp';
        sink.disabled = why !== null;
        sink.addEventListener('click', () => confirmSink(camp.id));
        acts.append(sink);
      } else if (camp.deep) {
        const l2 = FRONTIER_DEEP_CAMP.level2;
        next.textContent = `Level 2: ring ${l2.radius}, and its own ground can be dug.`;
        words.append(costRow(l2.cost));
        const upgrade = button('lab2-button lab2-button-main', 'Upgrade');
        upgrade.dataset['testid'] = 'lab2-upgrade-deep';
        upgrade.disabled = deepUpgradeRefusal(world, camp.id) !== null;
        upgrade.addEventListener('click', () => confirmDeepUpgrade(camp.id));
        acts.append(upgrade);
      } else if (cost === null) {
        next.textContent = `Top level: the widest ring, and every block the lab has.`;
      } else {
        const up = camp.level + 1;
        const ring = campRing({ ...camp, level: up });
        const adds = addedNamesAt(up);
        next.textContent =
          adds.length === 0
            ? `Level ${up}: ring ${ring}, nothing new to mine`
            : `Level ${up}: ring ${ring}, adds ${adds.join(', ')}`;
        words.append(costRow(cost));
        const upgrade = button('lab2-button lab2-button-main', 'Upgrade');
        upgrade.dataset['testid'] = 'lab2-upgrade';
        upgrade.disabled = !canAfford(world.lab.counts, cost) || turnRefusal(world) !== null;
        upgrade.addEventListener('click', () => confirmUpgrade(camp.id));
        acts.append(upgrade);
      }
    }

    // The smelter (smelting and crafting): built here from level 2, or here already.
    if (open === 'smelter' && camp.smelter) {
      // Loaded here, it smelts overnight (owner, after the 0.27.0 build).
      const data = FRONTIER_SMELTER.levels[Math.max(1, camp.smelterLevel) - 1];
      // Every ore shares the smelter's room; only the kinds loaded are named.
      const ORE_WORDS: [number, string][] = [
        [camp.smeltIron, 'iron'],
        [camp.smeltCopper, 'copper'],
        [camp.smeltTin, 'tin'],
        [camp.smeltSilver, 'silver'],
        [camp.smeltGold, 'gold'],
      ];
      const ore = ORE_WORDS.reduce((sum, [n]) => sum + n, 0);
      const loaded = ORE_WORDS.filter(([n]) => n > 0)
        .map(([n, word]) => `${n} ${word}`)
        .join(', ');
      // Short, to leave room for the load buttons beside it.
      const has = say(
        `🔥 Ore ${ore}/${data?.ore ?? 0} · coal ${camp.smeltCoal}/${data?.coal ?? 0}`,
        'lab2-camp-smelter',
      );
      has.title = `Smelter level ${camp.smelterLevel}: ore ${ore} of ${data?.ore ?? 0}${loaded === '' ? '' : ` (${loaded})`}, coal ${camp.smeltCoal} of ${data?.coal ?? 0}; it makes ${data?.perNight ?? 0} ingots a night`;
      has.dataset['level'] = String(camp.smelterLevel);
      has.dataset['iron'] = String(camp.smeltIron);
      has.dataset['copper'] = String(camp.smeltCopper);
      has.dataset['tin'] = String(camp.smeltTin);
      has.dataset['silver'] = String(camp.smeltSilver);
      has.dataset['gold'] = String(camp.smeltGold);
      has.dataset['coal'] = String(camp.smeltCoal);
      say(
        loaded === ''
          ? `L${camp.smelterLevel} · ${data?.perNight ?? 0} ingots a night`
          : `${loaded} loaded`,
        'lab2-camp-smelter-makes',
      );
      // The buttons scroll sideways: with tin, silver and gold there can be five loads.
      for (const [oreItem, label] of [
        ['rawIronOre', 'Load iron'],
        ['rawCopperOre', 'Load copper'],
        ['rawTinOre', 'Load tin'],
        ['rawSilverOre', 'Load silver'],
        ['rawGoldOre', 'Load gold'],
      ] as const) {
        // Iron and copper always; the others once you hold some (owner, after
        // the 0.28.0 build: tin, silver and gold).
        const early = oreItem === 'rawIronOre' || oreItem === 'rawCopperOre';
        if (!early && (world.lab.counts.get(oreItem) ?? 0) === 0) continue;
        const load = button('lab2-button', label);
        load.dataset['testid'] = `lab2-smelter-load-${oreItem}`;
        const plan = loadSmelterPlan(world, camp.id, oreItem);
        // Off when no ore of this kind would go in (coal alone goes with either).
        load.disabled =
          loadSmelterRefusal(world, camp.id, oreItem) !== null ||
          (plan.ore === 0 && plan.coal === 0);
        load.title = `Loads ${plan.ore} ore and ${plan.coal} coal from your store, for 1 tap`;
        load.addEventListener('click', () => confirmLoad(camp.id, oreItem));
        acts.append(load);
      }
      const kit = FRONTIER_SMELTER.kits[camp.smelterLevel - 1];
      if (kit !== undefined && camp.smelterLevel < FRONTIER_SMELTER.levels.length) {
        const up = button('lab2-button', `⬆ Level ${camp.smelterLevel + 1} kit`);
        up.dataset['testid'] = 'lab2-smelter-upgrade';
        up.disabled = smelterKitRefusal(world, camp.id) !== null;
        up.title =
          (world.lab.counts.get(kit) ?? 0) > 0
            ? `Use your ${itemName(kit)}, for 1 tap`
            : `Needs a ${itemName(kit)} from the market 🏪`;
        up.addEventListener('click', () => confirmSmelterKit(camp.id));
        acts.append(up);
      }
    } else if (open === 'smelter') {
      say('Smelts ore into ingots overnight');
      words.append(costRow(FRONTIER_SMELTER.cost, 'lab2-smelter-cost'));
      const build = button('lab2-button', '🔥 Build smelter');
      build.dataset['testid'] = 'lab2-build-smelter';
      build.disabled = smelterRefusal(world, camp.id) !== null;
      build.addEventListener('click', () => confirmSmelter(camp.id));
      acts.append(build);
    }

    // The animal pen (progression PR 4): build one, or move animals in and out.
    if (open === 'pen' && camp.pen) {
      const breeding =
        camp.breedIn > 0
          ? ` · lamb in ${camp.breedIn}`
          : camp.penned < 2
            ? ' · 2 breed'
            : penFull(camp)
              ? ' · full: take some out'
              : '';
      const has = say(`🐑 ${camp.penned}/${FRONTIER_PEN.capacity}${breeding}`, 'lab2-camp-pen');
      has.title = `Pen: ${camp.penned} of ${FRONTIER_PEN.capacity}. Two or more breed every ${FRONTIER_PEN.breedEveryShifts} shifts, eating ${FRONTIER_PEN.hayPerBirth} hay.`;
      say(
        `A lamb every ${FRONTIER_PEN.breedEveryShifts} shifts, for ${FRONTIER_PEN.hayPerBirth} hay`,
      );
      const putIn = button('lab2-button', 'In');
      putIn.dataset['testid'] = 'lab2-pen-in';
      putIn.setAttribute('aria-label', 'Put an animal in the pen');
      putIn.disabled = penRefusal(world, 'penIn', camp.id) !== null;
      putIn.addEventListener('click', () => confirmPen('penIn', camp.id));
      const takeOut = button('lab2-button', 'Out');
      takeOut.dataset['testid'] = 'lab2-pen-out';
      takeOut.setAttribute('aria-label', 'Take an animal out of the pen');
      takeOut.disabled = penRefusal(world, 'penOut', camp.id) !== null;
      takeOut.addEventListener('click', () => confirmPen('penOut', camp.id));
      acts.append(putIn, takeOut);
    } else if (open === 'pen') {
      say(`Holds ${FRONTIER_PEN.capacity} animals: two or more breed`);
      words.append(costRow(FRONTIER_PEN.cost, 'lab2-pen-cost'));
      const build = button('lab2-button', '🐑 Build pen');
      build.dataset['testid'] = 'lab2-build-pen';
      build.disabled = penRefusal(world, 'buildPen', camp.id) !== null;
      build.addEventListener('click', () => confirmPen('buildPen', camp.id));
      acts.append(build);
    }

    // Defenses (hazards PR 5): built a level at a time, against marauders,
    // from level 2 as the smelter and pen.
    if (open === 'defense') {
      const next = FRONTIER_DEFENSE[camp.defense];
      const have =
        camp.defense === 0 ? 'No defenses' : (FRONTIER_DEFENSE[camp.defense - 1]?.name ?? '');
      const has = say(
        `🛡 ${have} · ${camp.defense}/${FRONTIER_DEFENSE.length}`,
        'lab2-camp-defense',
      );
      has.title = `Marauders come 1 to ${FRONTIER_RAID.strengthChances.length} strong, the stronger the rarer: a camp with that many levels of defenses turns them away, and each level short lets them take less.`;
      if (next !== undefined) {
        words.append(costRow(next.cost, 'lab2-defense-cost'));
        const build = button('lab2-button', `🛡 ${next.name}`);
        build.dataset['testid'] = 'lab2-build-defense';
        build.disabled = defenseRefusal(world, camp.id) !== null;
        build.addEventListener('click', () => confirmDefense(camp.id));
        acts.append(build);
      } else {
        say('Every level built: it turns any raid away');
      }
      // Guard dogs come with one of the levels: say so before it is built,
      // and say who is here (and who is resting) after.
      const dogLevel = FRONTIER_DEFENSE[FRONTIER_DOGS.defenseLevel - 1];
      if (camp.defense < FRONTIER_DOGS.defenseLevel) {
        say(
          `🐕 ${dogLevel?.name ?? 'A later level'} comes with ${FRONTIER_DOGS.count} guard dogs`,
          'lab2-camp-dogs',
        );
      } else {
        const restingDogs = healingOf(camp, 'dog');
        const dogs = say(
          `🐕 ${troopsOf(camp, 'dog')} guard dogs${restingDogs.length > 0 ? ` · ${restingDogs.length} 🩹` : ''}`,
          'lab2-camp-dogs',
        );
        dogs.dataset['dogs'] = String(troopsOf(camp, 'dog'));
        dogs.title = `Guard dogs fight raids and dragons as troops: deploy them like guards. They cost nothing and eat nothing. A beaten one rests ${FRONTIER_DOG.woundedShifts} shifts.`;
        for (const shifts of restingDogs) {
          dogs.append(restingPicture('dog', shifts));
        }
      }
    }

    // The barracks (encounters PR 2): built here, then guards hired at it.
    if (open === 'guards' && !camp.barracks) {
      say('⚔️ A barracks holds guards to fight raids', 'lab2-camp-barracks');
      words.append(costRow(FRONTIER_BARRACKS.cost, 'lab2-barracks-cost'));
      const build = button('lab2-button', '⚔️ Barracks');
      build.dataset['testid'] = 'lab2-build-barracks';
      build.disabled = barracksRefusal(world, camp.id) !== null;
      build.addEventListener('click', () => confirmBarracks(camp.id));
      acts.append(build);
    } else if (open === 'guards') {
      // Who is here: "⚔️ 1 · 🏹 1 · 🛡️ 0 of 3", and the wounded.
      const held = troopsAt(camp);
      const wounded = HIRED_KINDS.reduce((n, k) => n + healingOf(camp, k).length, 0);
      const has = say(
        `${HIRED_KINDS.map((k) => `${TROOP_FACES[k]} ${troopsOf(camp, k)}`).join(' · ')} of ${FRONTIER_BARRACKS.capacity}${wounded > 0 ? ` · ${wounded} 🩹` : ''}`,
        'lab2-camp-guards',
      );
      // The wounded, drawn resting: the "wounded" frame of each one's sheet.
      if (wounded > 0) {
        const resting = element('p', 'lab2-panel-line lab2-resting');
        resting.dataset['testid'] = 'lab2-camp-resting';
        for (const k of HIRED_KINDS) {
          for (const shifts of healingOf(camp, k)) {
            resting.append(restingPicture(k, shifts));
          }
        }
        words.append(resting);
      }
      has.dataset['troops'] = String(held);
      has.title = `In a raid, tap a square near the camp to deploy a troop. A wounded one rests ${FRONTIER_GUARD.woundedShifts} shifts. Each eats ${FRONTIER_GUARD.foodEach} food when the crew eats.`;
      if (held < FRONTIER_BARRACKS.capacity) {
        // One kind is picked (the button on the left goes round the kinds);
        // its cost shows, and Hire hires it.
        const def = FRONTIER_TROOPS[hireKind];
        words.append(costRow([{ item: 'coin', count: def.coins }, ...def.cost], 'lab2-guard-cost'));
        const kind = button('lab2-button', `${TROOP_FACES[hireKind]} ${def.name} ▸`);
        kind.dataset['testid'] = 'lab2-hire-kind';
        kind.dataset['kind'] = hireKind;
        kind.title = `${def.name}: takes ${def.hits} ${def.hits === 1 ? 'hit' : 'hits'}, moves ${def.steps}, strikes for ${def.strike}${def.range > 1 ? ` up to ${def.range} squares away` : ''}. Tap for the next kind.`;
        kind.addEventListener('click', () => {
          hireKind =
            HIRED_KINDS[(HIRED_KINDS.indexOf(hireKind) + 1) % HIRED_KINDS.length] ?? 'guard';
          const next = FRONTIER_TROOPS[hireKind];
          setHint(
            `${TROOP_FACES[hireKind]} ${next.name}: takes ${next.hits} ${next.hits === 1 ? 'hit' : 'hits'}, moves ${next.steps}, strikes for ${next.strike}${next.range > 1 ? ` from ${next.range} squares` : ''}`,
            false,
          );
          showCampTray(camp);
        });
        acts.append(kind);
        const hire = button('lab2-button', 'Hire');
        hire.dataset['testid'] = 'lab2-hire-guard';
        hire.disabled = guardRefusal(world, camp.id, hireKind) !== null;
        hire.addEventListener('click', () => confirmGuard(camp.id, hireKind));
        acts.append(hire);
      } else {
        say('The barracks is full');
      }
    }

    // The lantern (PR 3): hung here from the store, or here already.
    if (open === 'lantern' && camp.tower) {
      // The watch tower (owner, after the 0.31.0 build): the lantern's second level.
      say(`🗼 Watch tower here · ring +${FRONTIER_WATCH_TOWER.ringBonus}`, 'lab2-camp-tower');
      say('The widest ring a camp can have');
    } else if (open === 'lantern' && camp.lantern) {
      say(`🏮 Lantern here · ring +${FRONTIER_LANTERN.ringBonus}`, 'lab2-camp-lantern');
      // Its second level: a watch tower, from a level-3 camp, for a lot.
      words.append(costRow(FRONTIER_WATCH_TOWER.cost, 'lab2-tower-cost'));
      const build = button('lab2-button', '🗼 Watch tower');
      build.dataset['testid'] = 'lab2-build-tower';
      const why = towerRefusal(world, camp.id);
      build.disabled = why !== null;
      build.title =
        why === 'campLevel'
          ? `Needs a camp of level ${FRONTIER_WATCH_TOWER.minLevel}`
          : `The ring is ${FRONTIER_WATCH_TOWER.ringBonus} wider than the camp's own, in place of the lantern's ${FRONTIER_LANTERN.ringBonus}`;
      if (why === 'campLevel')
        build.textContent = `🗼 Tower · level ${FRONTIER_WATCH_TOWER.minLevel}`;
      build.addEventListener('click', () => confirmTower(camp.id));
      acts.append(build);
    } else if (open === 'lantern') {
      say(`Ring +${FRONTIER_LANTERN.ringBonus} for 1 lantern`);
      say('It stays with the camp');
      const hang = button('lab2-button', '🏮 Hang lantern');
      hang.dataset['testid'] = 'lab2-hang-lantern';
      hang.disabled = lanternRefusal(world, camp.id) !== null;
      hang.addEventListener('click', () => confirmLantern(camp.id));
      acts.append(hang);
    }

    const panel = element('div', 'lab2-camp-panel');
    panel.append(head, tabRow, line, part);
    tray.replaceChildren(panel);
  }

  // ----- Accomplishments (owner, after the 0.26.0 build) -----

  let featTimer = 0;
  /** Say the accomplishments just earned, in the toast, and keep the best glory of any run. */
  function showFeats(ids: string[]): void {
    const feats = FRONTIER_FEATS.filter((f) => ids.includes(f.id));
    if (feats.length === 0) return;
    featToast.replaceChildren(
      ...feats.map((f) => element('p', 'lab2-feat-line', `🏅 ${f.name} · +${f.glory} glory`)),
    );
    featToast.dataset['feats'] = feats.map((f) => f.id).join(' ');
    featToast.hidden = false;
    window.clearTimeout(featTimer);
    featTimer = window.setTimeout(() => {
      featToast.hidden = true;
    }, FEAT_TOAST_MS);
    if (asGame) saveBestGlory(gloryOf(toFrontier(world)));
  }

  // ----- Changing the world -----

  /** Take a new world: work out what is shown again, and refresh the counter and tray. */
  function setWorld(next: CampWorld): void {
    const earned = next.turn.feats.filter((id) => !world.turn.feats.includes(id));
    world = next;
    if (earned.length > 0) showFeats(earned);
    // Say a dragon's attack even if the action says nothing more.
    const news = dragonNewsNow();
    if (news.length > 0) {
      dragonLine = news.map(dragonText).join(' ');
      hint.textContent = dragonLine;
      hint.classList.toggle('lab-hint-warn', true);
      // A hint set straight after (the action's own) carries it; later ones do not.
      queueMicrotask(() => {
        dragonLine = '';
      });
    }
    tops = topBlocksOf(world.lab.state);
    sights = sightMap(world);
    showHud();
    showCampCounter();
    showTray();
    draw();
    showTutorial();
    showDiggableData();
    saveSoon();
  }

  // ----- What the prospectors point at -----

  let prospectsFor: CampWorld | null = null;
  let prospectsKept: ReturnType<typeof campProspects> = [];
  /** What each prospector's hut points at, worked out once for each world (it reads the whole cube). */
  function prospectsNow(): ReturnType<typeof campProspects> {
    if (prospectsFor !== world) {
      prospectsFor = world;
      prospectsKept = world.buildings.some((b) => b.kind === 'prospector')
        ? campProspects(world)
        : [];
      canvas.dataset['prospects'] = prospectsKept
        .map((p) => `${p.block}@${p.x},${p.y},${p.z}`)
        .join(' ');
    }
    return prospectsKept;
  }

  // ----- Showing what can be dug -----

  /** True while every diggable square is highlighted (the ⛏ button above Undo). */
  let showDiggable = false;
  /** Which squares a tap would mine now, for the world and sights they were worked out for. */
  let diggable: boolean[] = [];
  let diggableFor: { world: CampWorld; sights: Sight[] } | null = null;

  /**
   * For each square, whether a tap on it would mine its top block now: lit,
   * within what a camp or a tool can mine, and not too steep. A square with
   * something on it (a plant, an animal, a fire, water) is not one: a tap
   * there does that first. Worked out once for each world.
   */
  function diggableSquares(): boolean[] {
    if (diggableFor !== null && diggableFor.world === world && diggableFor.sights === sights) {
      return diggable;
    }
    const state = toFrontier(world);
    const across = state.cube.size.x;
    diggable = sights.map(
      (sight, i) =>
        sight === 'shown' && previewTap(state, i % across, Math.floor(i / across)).kind === 'mined',
    );
    diggableFor = { world, sights };
    return diggable;
  }

  /** For the tests: how many squares are highlighted, or '' while the mode is off. */
  function showDiggableData(): void {
    canvas.dataset['diggable'] = showDiggable
      ? String(diggableSquares().filter((yes) => yes).length)
      : '';
  }

  showDiggableData();

  /** True while each lit square's depth is printed on it (the # button above ⛏). */
  let showDepths = false;
  showDepthButton.addEventListener('click', (event) => {
    event.stopPropagation();
    showDepths = !showDepths;
    showDepthButton.setAttribute('aria-pressed', String(showDepths));
    showDepthButton.classList.toggle('lab2-show-dig-on', showDepths);
    canvas.dataset['depthsShown'] = String(showDepths);
    const deepest = Math.max(0, ...world.lab.depths.depths);
    setHint(
      showDepths
        ? `Each dug square shows how many levels down it is. The deepest is ${deepest}.`
        : HINT,
      false,
    );
    draw();
  });

  showDigButton.addEventListener('click', (event) => {
    event.stopPropagation();
    showDiggable = !showDiggable;
    showDigButton.setAttribute('aria-pressed', String(showDiggable));
    showDigButton.classList.toggle('lab2-show-dig-on', showDiggable);
    showDiggableData();
    if (showDiggable) {
      const n = diggableSquares().filter((yes) => yes).length;
      setHint(
        n === 0
          ? 'Nothing can be dug now: upgrade a camp or dig wider.'
          : `${n} gold ${n === 1 ? 'square' : 'squares'} can be dug now.`,
        false,
      );
    } else {
      setHint(HINT, false);
    }
    draw();
  });

  // ----- Saving during a shift -----
  //
  // The run was saved only at End shift (question 152). What was done in a
  // shift was lost if the app closed before it: killed in the background, or
  // updated. It opened again at the start of that shift, and said nothing
  // (owner, after the 0.31.0 build: "The defense math isn't correct. This
  // camp was a fortress": the levels built that shift were gone). Now the
  // run is also saved a moment after each action, and at once when the app
  // is hidden or left. (Writing the whole world on every tap would slow the
  // taps: see decision notes 0078 and 0079.)

  /** How long after the last action the run is saved, in ms. */
  const SAVE_IDLE_MS = 1500;
  let saveTimer: number | undefined;
  let unsaved = false;

  /** Save the run now, if anything was done since it was last saved. */
  function saveNow(): void {
    window.clearTimeout(saveTimer);
    if (!unsaved || !asGame) return;
    unsaved = false;
    // In the night the run saved is the morning's (see `dawn`).
    saveRun(dawn ?? world);
  }

  /** Something was done: save the run once the player pauses. */
  function saveSoon(): void {
    if (!asGame) return;
    unsaved = true;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, SAVE_IDLE_MS);
  }

  if (asGame) {
    // Hidden (another app, the home screen, the screen off) is the last
    // moment a phone is sure to give; `pagehide` covers a reload or leaving.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveNow();
    });
    window.addEventListener('pagehide', saveNow);
  }

  // ----- The tutorial and its tips (tutorial.ts; owner, after the 0.26.0 build) -----

  /** Where the tutorial stands, or `null` if it has not started (it starts with a brand-new run). */
  let tutorial: TutorialState | null = asGame ? loadTutorial() : null;
  /** True after a night marauders came in: for the raid tip. */
  let raidedLastNight = false;
  /** What the card's button does now. */
  let tutorialPress: () => void = () => undefined;
  tutorialButton.addEventListener('click', (event) => {
    event.stopPropagation();
    tutorialPress();
  });

  function setTutorial(next: TutorialState): void {
    tutorial = next;
    saveJson(TUTORIAL_KEY, next);
  }

  /** Start the tutorial from its first step (a brand-new run, or Replay). */
  function startTutorial(): void {
    if (!asGame) return;
    setTutorial({ step: 0, dugArea: false });
    showTutorial();
  }

  /** What the tutorial needs to know of the run now. */
  function tutorialFacts(): TutorialFacts {
    const counts = world.lab.counts;
    const has = (item: string): boolean => (counts.get(item) ?? 0) > 0;
    const width = world.lab.state.size.x;
    return {
      gathered: has('wood') || has('grass') || has('apple'),
      mined: world.lab.mined,
      dugArea: tutorial?.dugArea ?? false,
      shift: world.turn.shift,
      canPayCamp: canAfford(counts, LAB_NEW_CAMP_COST),
      camps: world.camps.length,
      bestLevel: Math.max(0, ...world.camps.map((c) => c.level)),
      contracts:
        world.turn.contracts.length + world.turn.contractsDone.reduce((sum, n) => sum + n, 0),
      dragon: world.hazards.dragons.length > 0,
      fire: world.hazards.fires.some(
        (burning, i) => burning && sightOf(i % width, Math.floor(i / width)) === 'shown',
      ),
      flood: world.hazards.flooded.some((f) => f),
      raided: raidedLastNight,
      smelter: world.camps.some((c) => c.smelter),
    };
  }

  /** True while the ? has the tips open, once the tutorial is over (not kept: it opens shut). */
  let helpOpen = false;
  helpButton.addEventListener('click', () => {
    // The ? brings the card back: the tutorial's step, or the tips after it.
    if (tutorialGoing() && tutorial !== null) setTutorial({ ...tutorial, min: false });
    else helpOpen = true;
    showTutorial();
  });
  tutorialMin.addEventListener('click', (event) => {
    event.stopPropagation();
    if (tutorialGoing() && tutorial !== null) setTutorial({ ...tutorial, min: true });
    else helpOpen = false;
    showTutorial();
  });

  /** True while the tutorial's steps are still going (started, and not finished or skipped). */
  function tutorialGoing(): boolean {
    return tutorial !== null && tutorial.step <= TUTORIAL_STEPS.length;
  }

  /**
   * The card and the ? (owner, after the 0.27.0 build: "Need to be able to
   * minimize the tutorial card into a ? above the end shift button. It
   * becomes just a tip rotation after the tutorial"):
   * - a one-time tip due (a dragon, a fire ...) opens the card until "Got it";
   * - else, while the tutorial goes on, its step, or the ? if it is minimized;
   * - else the ?, which opens the tips: one at a time, round and round.
   * The button a step points at pulses while its step shows.
   */
  function showTutorial(): void {
    if (!asGame) return;
    const facts = tutorialFacts();
    const targets: Record<TutorialTarget, HTMLElement> = {
      endShift: endShiftButton,
      place: placeButton,
      goals: goalsButton,
    };
    for (const el of Object.values(targets)) el.classList.remove('lab2-tutorial-target');
    /** Show the card (and not the ?), or the ? (and not the card). */
    const open = (isOpen: boolean): void => {
      tutorialCard.hidden = !isOpen;
      helpButton.hidden = isOpen;
      // The card covers the ⛏ button's place: it comes back with the ?.
      showDigButton.hidden = isOpen;
      showDepthButton.hidden = isOpen;
      wideButton.hidden = isOpen;
    };
    tutorialMin.hidden = false;
    // A tip first: one sentence, once ever, until "Got it".
    const tipId = world.turn.status === 'active' ? tipsDue(facts, loadTips())[0] : undefined;
    const tip = TUTORIAL_TIPS.find((t) => t.id === tipId);
    if (tip !== undefined) {
      open(true);
      tutorialCard.dataset['kind'] = 'tip';
      tutorialCard.dataset['step'] = tip.id;
      tutorialText.textContent = tip.text;
      tutorialCount.textContent = 'Tip';
      tutorialButton.textContent = 'Got it';
      tutorialMin.hidden = true;
      tutorialPress = () => {
        saveJson(TIPS_KEY, [...loadTips(), tip.id]);
        if (tip.id === 'raid') raidedLastNight = false;
        showTutorial();
      };
      return;
    }
    if (tutorial !== null && tutorialGoing()) {
      const at = tutorialStep(tutorial.step, facts);
      if (at !== tutorial.step) setTutorial({ ...tutorial, step: at });
      const step = TUTORIAL_STEPS[at];
      helpButton.dataset['kind'] = 'step';
      if (tutorial.min === true) {
        open(false);
        return;
      }
      open(true);
      tutorialCard.dataset['kind'] = 'step';
      if (step === undefined) {
        // Every step done: one last card, then it is over for good.
        tutorialCard.dataset['step'] = 'done';
        tutorialText.textContent =
          'That’s the basics. The rest is yours to find: reclaim your family’s heritage! The ? has more tips.';
        tutorialCount.textContent = '';
        tutorialButton.textContent = 'Done';
      } else {
        tutorialCard.dataset['step'] = step.id;
        tutorialText.textContent = step.text;
        tutorialCount.textContent = `Tutorial ${at + 1} / ${TUTORIAL_STEPS.length}`;
        tutorialButton.textContent = 'Skip';
        if (step.target !== undefined) targets[step.target].classList.add('lab2-tutorial-target');
      }
      tutorialPress = () => {
        // Skip, or Done: the tutorial is over (Replay in the contracts card brings it back).
        setTutorial({ step: TUTORIAL_STEPS.length + 1, dugArea: true });
        helpOpen = false;
        showTutorial();
      };
      return;
    }
    // After the tutorial (or without one): the ? turns through the tips.
    helpButton.dataset['kind'] = 'tips';
    if (!helpOpen) {
      open(false);
      return;
    }
    open(true);
    const kept = loadJson(TIP_AT_KEY);
    const at = typeof kept === 'number' && ROTATING_TIPS[kept] !== undefined ? kept : 0;
    tutorialCard.dataset['kind'] = 'rotate';
    tutorialCard.dataset['step'] = String(at);
    tutorialText.textContent = ROTATING_TIPS[at] ?? '';
    tutorialCount.textContent = `Tip ${at + 1} / ${ROTATING_TIPS.length}`;
    tutorialButton.textContent = 'Next tip';
    tutorialPress = () => {
      saveJson(TIP_AT_KEY, nextTip(at));
      showTutorial();
    };
  }

  function setMode(next: Mode): void {
    mode = next;
    // Leaving a camp's panel drops a demolish half chosen.
    if (mode.kind !== 'camp' || mode.id !== demolishPlan?.id) demolishPlan = null;
    page.dataset['mode'] = mode.kind; // for the map-alone view: the idle tray is hidden
    if (mode.kind !== 'placing') placingDeep = false;
    preview =
      mode.kind === 'placing' && mode.target !== null
        ? new Set(newlyCovered(world, mode.target.x, mode.target.y, placingDeep))
        : new Set();
    if (mode.kind === 'placing') {
      // While placing, the hint says what to do next: choose a spot, then
      // tap Place camp (the panel says why a spot is refused, if it is).
      setHint(
        mode.target === null
          ? placingDeep
            ? PLACE_DEEP_HINT
            : PLACE_HINT
          : placingDeep
            ? PLACE_DEEP_CHOSEN_HINT
            : PLACE_CHOSEN_HINT,
        false,
      );
    }
    showTray();
    draw();
    cues.start();
  }

  /** The dragons' news from the last action, said with the next hint (cleared once said). */
  let dragonLine = '';

  function setHint(text: string, warn: boolean | 'hard'): void {
    // A dragon attacked with the taps just spent (owner, after the 0.25.0
    // build): its news leads whatever the action itself says.
    const news = dragonNewsNow();
    if (news.length > 0) dragonLine = news.map(dragonText).join(' ');
    hint.textContent = dragonLine === '' ? text : `${dragonLine} ${text}`.trim();
    if (dragonLine !== '') warn = true;
    dragonLine = '';
    hint.classList.toggle('lab-hint-warn', warn === true);
    hint.classList.toggle('lab2-hint-hard', warn === 'hard');
  }

  function confirmPlace(x: number, y: number): void {
    const deep = placingDeep;
    const next = placeCamp(world, x, y, deep);
    if (next === world) {
      return;
    }
    remember({ kind: deep ? 'placeDeep' : 'place', x, y });
    mode = { kind: 'idle' };
    placingDeep = false;
    preview = new Set();
    setWorld(next);
    setHint(
      deep
        ? 'Deep camp placed: it mines as a level-3 camp, deep down.'
        : 'Camp placed: the fog lifts around it.',
      false,
    );
    addEffect({
      kind: 'ring',
      x,
      y,
      label: '',
      higher: [],
      fromRadius: 0,
      toRadius: deep ? FRONTIER_DEEP_CAMP.radius : campRadius(1),
    });
  }

  function confirmUpgrade(id: number): void {
    const before = world.camps.find((c) => c.id === id);
    const next = upgradeCamp(world, id);
    if (before === undefined || next === world) {
      return;
    }
    remember({ kind: 'upgrade', id });
    setWorld(next);
    const harder = addedNamesAt(before.level + 1).length > 0 ? ', harder blocks' : '';
    setHint(`Camp ${id} is level ${before.level + 1}: a wider ring${harder}.`, false);
    addEffect({
      kind: 'ring',
      x: before.x,
      y: before.y,
      label: '',
      higher: [],
      fromRadius: campRing(before),
      toRadius: campRing({ ...before, level: before.level + 1 }),
    });
  }

  function confirmDefense(id: number): void {
    const next = buildCampDefense(world, id);
    if (next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: 'buildDefense', id });
    setWorld(next);
    const level = next.camps.find((c) => c.id === id)?.defense ?? 0;
    const dogs =
      level === FRONTIER_DOGS.defenseLevel
        ? ` ${FRONTIER_DOGS.count} guard dogs 🐕 came with it: deploy them in a raid.`
        : '';
    setHint(
      `Camp ${id} has a ${FRONTIER_DEFENSE[level - 1]?.name.toLowerCase() ?? 'defense'} 🛡: it turns away marauders up to ${level} strong.${dogs}`,
      false,
    );
  }

  /**
   * A small picture of a troop resting: the first "wounded" frame of its
   * sheet, cut out with CSS (the sheet is 4 frames wide and 9 rows tall, so
   * it is drawn at 400% by 900% and shifted to the row). Falls back to
   * nothing drawn but the title when the sheet is missing.
   */
  function restingPicture(kind: TroopKind, shifts: number): HTMLElement {
    const picture = element('span', 'lab2-resting-troop');
    const rows = 9;
    picture.style.backgroundImage = `url("${artUrl(`sprites/${kind}.webp`)}")`;
    picture.style.backgroundSize = `400% ${rows * 100}%`;
    picture.style.backgroundPosition = `0% ${(SPRITE_ROWS.defender.wounded / (rows - 1)) * 100}%`;
    picture.title = `${FRONTIER_TROOPS[kind].name}: resting ${shifts} more shift${shifts === 1 ? '' : 's'}`;
    picture.dataset['kind'] = kind;
    return picture;
  }

  /** Build a barracks at camp `id` (encounters PR 2). */
  function confirmBarracks(id: number): void {
    const next = buildCampBarracks(world, id);
    if (next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: 'buildBarracks', id });
    setWorld(next);
    setHint(`Camp ${id} has a barracks ⚔️: hire guards there to fight raids.`, false);
  }

  /** Hire a troop of `kind` at camp `id`'s barracks (encounters PR 2 and 3). */
  function confirmGuard(id: number, kind: TroopKind): void {
    const next = hireCampGuard(world, id, kind);
    if (next === world) {
      return; // the button is off whenever this would happen
    }
    remember(kind === 'guard' ? { kind: 'hireGuard', id } : { kind: 'hireGuard', id, troop: kind });
    setWorld(next);
    const camp = next.camps.find((c) => c.id === id);
    const held = camp === undefined ? 0 : troopsAt(camp);
    const def = FRONTIER_TROOPS[kind];
    setHint(
      `${TROOP_FACES[kind]} ${def.name} at camp ${id} (${held}/${FRONTIER_BARRACKS.capacity}): in a raid, tap near the camp to deploy. Eats ${def.foodEach} food when the crew eats.`,
      false,
    );
  }

  function confirmLantern(id: number): void {
    const before = world.camps.find((c) => c.id === id);
    const next = hangCampLantern(world, id);
    if (before === undefined || next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: 'hangLantern', id });
    setWorld(next);
    setHint(`A lantern at camp ${id}: its ring is ${FRONTIER_LANTERN.ringBonus} wider.`, false);
    addEffect({
      kind: 'ring',
      x: before.x,
      y: before.y,
      label: '',
      higher: [],
      fromRadius: campRing(before),
      toRadius: campRing({ ...before, lantern: true }),
    });
  }

  /** Upgrade deep camp `id` to its second level (owner, after the 0.31.0 build). */
  function confirmDeepUpgrade(id: number): void {
    const next = upgradeCampDeep(world, id);
    if (next === world) return; // the button is off whenever this would happen
    remember({ kind: 'upgradeDeep', id });
    setWorld(next);
    setHint(
      `Deep camp ${id} is level 2: ring ${FRONTIER_DEEP_CAMP.level2.radius}, and ⛏ Dig down digs its own ground.`,
      false,
    );
  }

  /** Dig deep camp `id`'s own ground down a level. */
  function confirmSink(id: number): void {
    const taps = world.turn.tapsLeft;
    const next = sinkCampGround(world, id);
    if (next === world) return;
    remember({ kind: 'sinkCamp', id });
    setWorld(next);
    const spent = taps - world.turn.tapsLeft;
    setHint(
      `The camp's ground is dug: it stands a level deeper, for ${spent} ${spent === 1 ? 'tap' : 'taps'}.`,
      false,
    );
  }

  /** Build a watch tower over camp `id`'s lantern (owner, after the 0.31.0 build). */
  function confirmTower(id: number): void {
    const before = world.camps.find((c) => c.id === id);
    const next = buildCampTower(world, id);
    if (before === undefined || next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: 'buildTower', id });
    setWorld(next);
    setHint(
      `A watch tower 🗼 at camp ${id}: its ring is ${FRONTIER_WATCH_TOWER.ringBonus - FRONTIER_LANTERN.ringBonus} wider again.`,
      false,
    );
  }

  function confirmSmelter(id: number): void {
    const next = buildCampSmelter(world, id);
    if (next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind: 'buildSmelter', id });
    setWorld(next);
    setHint(
      `A smelter at camp ${id}: load it with raw ore and coal here, and it smelts overnight.`,
      false,
    );
  }

  /** Load camp `id`'s smelter with `ore` and coal from the store (owner, after the 0.27.0 build). */
  function confirmLoad(id: number, ore: string): void {
    const plan = loadSmelterPlan(world, id, ore);
    const next = loadCampSmelter(world, id, ore);
    if (next === world) return; // the button is off whenever this would happen
    remember({ kind: 'loadSmelter', id, ore });
    setWorld(next);
    setHint(
      `Loaded ${plan.ore} ${itemName(ore).toLowerCase()} and ${plan.coal} coal: the smelter works tonight.`,
      false,
    );
  }

  /** Upgrade camp `id`'s smelter with its kit. */
  function confirmSmelterKit(id: number): void {
    const next = upgradeCampSmelter(world, id);
    if (next === world) return;
    remember({ kind: 'upgradeSmelter', id });
    setWorld(next);
    const level = next.camps.find((c) => c.id === id)?.smelterLevel ?? 0;
    const data = FRONTIER_SMELTER.levels[level - 1];
    setHint(
      `Smelter level ${level}: it holds ${data?.ore ?? 0} ore and ${data?.coal ?? 0} coal, and makes ${data?.perNight ?? 0} ingots a night.`,
      false,
    );
  }

  /** Build a pen at camp `id`, or move an animal into or out of it (progression PR 4). */
  function confirmPen(kind: 'buildPen' | 'penIn' | 'penOut', id: number): void {
    const next = penCamp(world, kind, id);
    if (next === world) {
      return; // the button is off whenever this would happen
    }
    remember({ kind, id });
    setWorld(next);
    const hints = {
      buildPen: `A pen at camp ${id}: put animals in; two or more breed, eating hay.`,
      penIn: 'An animal in the pen: safe from upkeep.',
      penOut: 'An animal out of the pen, in the store.',
    };
    setHint(hints[kind], false);
  }

  /** "1 guard", "2 knights": `n` troops of `kind`, in lower case. */
  function troopCount(kind: TroopKind, n: number): string {
    const name = FRONTIER_TROOPS[kind].name.toLowerCase();
    return `${n} ${name}${n === 1 ? '' : 's'}`;
  }

  /** "a, b and c". */
  function joinAnd(parts: string[]): string {
    return parts.length <= 1
      ? (parts[0] ?? '')
      : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1] ?? ''}`;
  }

  /** `troops`, counted by kind: "1 knight and 2 guards". */
  function troopsText(troops: CampTroop[]): string {
    const kinds = [...new Set(troops.map((t) => t.kind))];
    return joinAnd(kinds.map((k) => troopCount(k, troops.filter((t) => t.kind === k).length)));
  }

  /**
   * Where a demolished camp's troops went, as sentences to follow the hint
   * (owner, after the 0.58.0 build): " 1 knight and 1 guard moved to camp
   * 1's barracks. 1 guard was let go: you got back 15 coins." Empty with no troops.
   */
  function troopsMovedText(troops: CampTroop[], homes: (number | null)[]): string {
    const sentences: string[] = [];
    // The moves first, then those let go.
    const order = [...new Set(homes)].sort((a, b) => (a === null ? 1 : 0) - (b === null ? 1 : 0));
    for (const to of order) {
      const here = troops.filter((_, i) => (homes[i] ?? null) === to);
      if (here.length === 0) continue;
      sentences.push(
        to === null
          ? `${troopsText(here)} ${here.length === 1 ? 'was' : 'were'} let go: you got back ${refundText(letGoRefund(here))}.`
          : `${troopsText(here)} moved to camp ${to}'s barracks.`,
      );
    }
    return sentences.map((t) => ` ${t.charAt(0).toUpperCase()}${t.slice(1)}`).join('');
  }

  /**
   * Demolish, from the camp's panel. A camp with troops first asks where each
   * goes (owner, after the 0.58.0 build: "Let's let players decide which
   * barracks each troop goes to. If there is not enough room, warn the
   * player before demolishing the camp"): the panel shows `showTroopHomes`,
   * starting from the nearest barracks with room. Without troops it goes at once.
   */
  function confirmDemolish(id: number): void {
    const camp = world.camps.find((c) => c.id === id);
    if (camp === undefined) return;
    if (demolishCamp(world, id) === world) {
      const why = turnRefusal(world);
      setHint(why === 'noTaps' ? NO_TAPS_HINT : why === 'over' ? OVER_HINT : DEMOLISH_FIRST, true);
      return;
    }
    if (campTroops(camp).length === 0) {
      demolishWith(id, []);
      return;
    }
    demolishPlan = { id, homes: suggestedHomes(world.camps, id) };
    showCampTray(camp);
  }

  /** Demolish camp `id`, its troops going to `homes` (null: let go for half their cost). */
  function demolishWith(id: number, homes: (number | null)[]): void {
    const gone = world.camps.find((c) => c.id === id);
    const next = demolishCamp(world, id, homes);
    if (gone === undefined || next === world) {
      setHint(DEMOLISH_FIRST, true);
      return;
    }
    const back = campRefund(gone);
    const troops = troopsMovedText(campTroops(gone), homes);
    remember({ kind: 'demolish', id, homes });
    demolishPlan = null;
    mode = { kind: 'idle' };
    setWorld(next);
    setHint(
      `Camp demolished: its ground can be mined now. You got back ${refundText(back)}.${troops}`,
      false,
    );
  }

  // ----- Shifts (plan A4) -----

  /** The HUD, the shift buttons and the end-of-run banner, from the world's turn. */
  function showHud(): void {
    const turn = world.turn;
    // A run that is over has no next shift to count (it said "Shift 101 ⚡ 165").
    hudShift.textContent = turn.status === 'active' ? `Shift ${turn.shift}` : 'Run over';
    // Taps left only: with 100 a shift, "100/100" crowds the map's buttons on a 320 px phone.
    hudTaps.textContent = turn.status === 'active' ? `⚡ ${turn.tapsLeft}` : '';
    hudTaps.setAttribute(
      'aria-label',
      `${turn.tapsLeft} of ${tapsPerShift(world.lab.counts)} taps left`,
    );
    hud.dataset['shift'] = String(turn.shift);
    hud.dataset['taps'] = String(turn.tapsLeft);
    hud.dataset['status'] = turn.status;
    hudTaps.classList.toggle('lab2-hud-empty', turn.tapsLeft === 0);
    const active = turn.status === 'active';
    endShiftButton.disabled = !active;
    placeButton.disabled = !active;
    // The contracts button glows when a contract held can be delivered.
    const deliverable = anyDeliverable(toFrontier(world));
    goalsButton.classList.toggle('lab2-market-open', deliverable);
    goalsButton.dataset['deliverable'] = String(deliverable);
    const goalsLabel = deliverable ? 'Contracts: one can be delivered' : 'Contracts and goals';
    goalsButton.setAttribute('aria-label', goalsLabel);
    goalsButton.title = goalsLabel;
    // Out of taps: End shift is what to press next, so it stands out.
    const encounter = world.hazards.encounter;
    endShiftButton.textContent = active && encounter !== null ? 'Next round' : 'End shift';
    endShiftButton.dataset['encounter'] = encounter === null ? '' : String(encounter.round);
    showDeploy();
    endShiftButton.classList.toggle(
      'lab2-end-shift-now',
      active && (turn.tapsLeft === 0 || encounter !== null),
    );
    overBanner.hidden = active;
    const score = world.lab.counts.get(FRONTIER_MARKET.coin) ?? 0;
    // The run's glory and the family's standing (accomplishments), with the coins.
    const glory = gloryOf(toFrontier(world));
    const standing = `✨ ${glory} glory: the family is ${standingOf(glory).toLowerCase()}.`;
    overBanner.textContent =
      turn.status === 'finished'
        ? `The pass is closing after ${FRONTIER_RUN.shifts} shifts: 🪙 ${score} coins. ${standing} Tap ${asGame ? 'here for the summary, or New run' : 'New world'} to start again.`
        : `Mine closed after ${turn.shift} shifts. ${standing} Tap ${asGame ? 'here for the summary, or New run' : 'New world'} to start again.`;
  }

  /**
   * End the shift. The animals slide to where they stepped, the Undo history is
   * emptied (it never crosses a shift, question 151), and the hint says what
   * upkeep was paid and what going short cost.
   */
  function finishShift(): void {
    closeBattleCard();
    const before = world.surface.animals;
    const dragonsBefore = world.hazards.dragons;
    const campsBefore = world.camps;
    const result = endShift(world);
    if (result.report === null) {
      return;
    }
    const report = result.report;
    // Nothing on the screen changes until the night is over (owner, on build
    // 373: "Let's have the night screen come first so there are no changes to
    // the map or view before the night scene"): the morning's world is kept
    // in `dawn` and shown only when the night ends. Until then the map, the
    // HUD, the counts, the hint and the fight's cards are the evening's.
    dawn = result.world;
    holdMap(true);
    if (asGame) {
      saveRun(result.world); // saved every shift (question 152)
    }
    // The prospectors' word comes with the night's news (prospectText.ts).
    const text =
      shiftText(report, result.world.turn) +
      readyText(campsBefore, result.world.camps) +
      prospectsText(campProspects(result.world));
    // Night (owner, after the playtest of PR #146): the state has moved on
    // already; the night only shows it. The animals slide to where they
    // stepped once it is morning.
    night?.skip();
    night = showNight(root, {
      shift: report.shift,
      lines: nightLines(report, result.world.turn, campsBefore, result.world.camps),
      rain: report.rained,
      dragon: report.dragonCame,
      raid: report.raidComing !== null || report.trollCame !== null,
      page,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onDone: () => {
        night = null;
        dawn = null;
        // The morning: the Undo history is emptied, and the world is the new one.
        history = emptyHistory(result.world);
        showUndo();
        effects = [];
        mode = { kind: 'idle' };
        preview = new Set();
        holdMap(false);
        setWorld(result.world);
        setHint(text, report.unpaid.length > 0);
        noteSteps(before);
        noteFlights(dragonsBefore);
        draw(); // the morning: the map as the night left it
        cues.start();
        // Marauders came: the raid is played first, in rounds (encounters).
        // A market day's market opens once they are gone (`nextRound`).
        if (world.hazards.encounter !== null) {
          setHint(encounterText(), true);
          return;
        }
        // A market day: the market opens now, after the night, before the day.
        openMarket();
        // The last night: the run's end, on the whole screen (runEnd.ts).
        showEnd();
      },
    });
  }

  /** What is going on in the encounter, for the hint. */
  function encounterText(): string {
    const e = world.hazards.encounter;
    if (e !== null && e.dragon !== null) {
      // A phone's hint holds about 50 letters.
      const ready = guardsReady();
      const t = e.dragon.target;
      if (t === null) return '🐉 Nothing here for it: it circles, and will fly off';
      if (e.dragon.bored && e.dragon.phase === 'circling') {
        return '🐉 It has lost interest: one last fire on the ring, then it goes';
      }
      if (t.pen && e.dragon.phase === 'circling') {
        return ready > 0
          ? `🐉 It is after your pen! ⚔️ ${ready} ready to deploy`
          : '🐉 It is after the animals in your pen!';
      }
      if (e.dragon.phase === 'circling') {
        return ready > 0
          ? `🐉 It will land on the ring: ⚔️ ${ready} ready to deploy`
          : e.troops.length > 0
            ? '🐉 It will land on the ring. Next round when ready'
            : `🐉 A dragon will land at ${t.x}, ${t.y}. No troops: Next round`;
      }
      return e.troops.length > 0 || ready > 0
        ? '🐉 It has landed: tap it to strike! It breathes next'
        : '🐉 It has landed, and breathes when the round ends';
    }
    if (e === null) return '';
    const coming = e.marauders.filter((m) => !m.leaving).length;
    const leaving = e.marauders.length - coming;
    // Who is coming, by kind: "Thief, Brute making for camp 1".
    const names = e.marauders
      .filter((m) => !m.leaving)
      .map((m) => marauderDef(m.kind).name)
      .join(', ');
    const parts = [
      coming > 0 ? `${names} making for camp ${e.campId}` : '',
      leaving > 0 ? `${leaving} making off with loot` : '',
      e.turnedAway > 0 ? `${e.turnedAway} turned away` : '',
      e.beaten > 0 ? `${e.beaten} beaten` : '',
    ].filter((part) => part !== '');
    // With guards, the line is the orders: a phone's hint holds about 50 letters.
    const ready = guardsReady();
    // A cave troll's fight has its own flag (trolls.ts).
    const flag = e.hole === null ? '🏴' : '🧌';
    const round = `${flag} Round ${e.round} of ${FRONTIER_ENCOUNTER.rounds}`;
    if (ready > 0) {
      return `${round}: ⚔️ ${ready} ready to deploy`;
    }
    if (e.troops.length > 0) return `${round}: ⚔️ tap a troop, then a square or a foe`;
    if (e.hole !== null) {
      const back = leaving > 0 ? 'going back to its hole' : `making for camp ${e.campId}`;
      return `🧌 Cave troll! Round ${e.round} of ${FRONTIER_ENCOUNTER.rounds}: ${back}.`;
    }
    return `🏴 Marauders! Round ${e.round} of ${FRONTIER_ENCOUNTER.rounds}: ${parts.join(', ')}.`;
  }

  /** How many guards can still be deployed in the encounter, over all the camps. */
  function guardsReady(): number {
    const e = world.hazards.encounter;
    return world.camps.reduce(
      (n, camp) => n + TROOP_KINDS.reduce((k, kind) => k + readyTroops(camp, e, kind), 0),
      0,
    );
  }

  /** How many troops of `kind` are ready to deploy, over every camp. */
  function kindReady(kind: TroopKind): number {
    const e = world.hazards.encounter;
    return world.camps.reduce((n, camp) => n + readyTroops(camp, e, kind), 0);
  }

  /**
   * The kind a tap deploys: the one picked with the deploy button while any
   * of it is ready, else the first kind that has one ready; `null` if none.
   */
  function kindToDeploy(): TroopKind | null {
    if (kindReady(deployKind) > 0) return deployKind;
    return TROOP_KINDS.find((k) => kindReady(k) > 0) ?? null;
  }

  /**
   * The deploy card and its button. The card opens when a fight starts with
   * troops ready: a row for each kind that has one, the picked kind marked,
   * and Fight to close it. It closes by itself once every troop is out.
   * Closed with troops still ready, a button in Undo's place opens it again
   * (orders cannot be undone, so Undo is not needed in a fight).
   */
  function showDeploy(): void {
    const e = world.hazards.encounter;
    const fight = e === null ? '' : `${world.turn.shift}:${e.kind}`;
    const ready = e === null ? 0 : guardsReady();
    if (fight !== deployFight) {
      deployFight = fight;
      deployOpen = ready > 0;
      deployPlacing = false;
      if (deployOpen) pickedTroop = null;
    }
    if (ready === 0) deployOpen = false;
    if (!deployOpen) deployPlacing = false;
    const kind = e === null ? null : kindToDeploy();
    // While a picked kind waits for its square the card is out of the way.
    const cardWas = deployCard.hidden;
    deployCard.hidden = !deployOpen || deployPlacing || kind === null;
    // With the card gone, the map comes back inside its usual limits.
    if (deployCard.hidden && !cardWas) gestures?.clamp();
    deployCard.dataset['kind'] = deployOpen && deployPlacing && kind !== null ? kind : '';
    deployButton.hidden = kind === null || deployOpen;
    undoButton.hidden = kind !== null;
    showFight();
    if (kind === null) return;
    deployButton.textContent = `⚔️ Deploy ×${ready}`;
    // A row for each kind ready. Built again only when what it says changes.
    const kinds = TROOP_KINDS.filter((k) => kindReady(k) > 0);
    const key = kinds.map((k) => `${k}:${kindReady(k)}`).join(' ');
    if (deployRows.dataset['key'] === key) return;
    deployRows.dataset['key'] = key;
    deployRows.replaceChildren(
      ...kinds.map((k) => {
        const def = FRONTIER_TROOPS[k];
        const row = button(
          'lab2-fight-button lab2-deploy-row',
          `${TROOP_FACES[k]} ${def.name} ×${kindReady(k)}`,
        );
        row.dataset['testid'] = `lab2-deploy-pick-${k}`;
        row.dataset['ready'] = String(kindReady(k));
        row.addEventListener('click', () => pickDeployKind(k));
        return row;
      }),
    );
  }

  /** A tap on a row of the deploy card: the card goes, and that kind's squares are outlined for a tap. */
  function pickDeployKind(kind: TroopKind): void {
    deployKind = kind;
    deployPlacing = true;
    const def = FRONTIER_TROOPS[kind];
    showDeploy();
    setHint(
      `${TROOP_FACES[kind]} ${def.name}: takes ${def.hits} ${def.hits === 1 ? 'hit' : 'hits'}, moves ${def.steps}, strikes for ${def.strike}${def.range > 1 ? ` from ${def.range} squares` : ''}. Tap an outlined square.`,
      false,
    );
    draw();
  }

  /** The squares the deploy card's picked kind can be deployed on; none while the card is closed. */
  function deployable(): { x: number; y: number }[] {
    const kind = deployOpen && deployPlacing ? kindToDeploy() : null;
    if (kind === null) return [];
    if (deployCache === null || deployCache.world !== world || deployCache.kind !== kind) {
      deployCache = { world, kind, squares: deploySquares(world, kind) };
    }
    return deployCache.squares;
  }

  /** The world after an order to a troop: orders cannot be undone, and are saved at once. */
  function afterOrder(next: CampWorld): void {
    // A troop struck back at by the foe it hit shows it.
    noteTroopHurt(world.hazards.encounter?.troops ?? [], next.hazards.encounter?.troops ?? []);
    history = emptyHistory(next);
    showUndo();
    setWorld(next);
    cues.start();
    if (asGame) saveRun(next);
  }

  /** The lower-case name of a troop's or a marauder's kind, for a sentence. */
  function troopName(troop: FrontierTroop): string {
    return FRONTIER_TROOPS[troop.kind].name;
  }

  /**
   * The fight bar: what the strike on show would do, with Strike and Cancel;
   * the Undo chip is shown for a picked troop that has moved and not yet struck.
   */
  function showFight(): void {
    const e = world.hazards.encounter;
    if (e === null) {
      pendingStrike = null;
      plannedMarauder = null;
    }
    const striker = e?.troops.find((t) => t.id === pendingStrike?.troop);
    let text = '';
    if (e !== null && pendingStrike !== null && striker !== undefined) {
      if (pendingStrike.marauder === null) {
        const beast = world.hazards.dragons.find((d) => d.id === e.dragon?.dragonId);
        const damage = FRONTIER_TROOPS[striker.kind].strike;
        const left = Math.max(0, (beast?.hits ?? 0) - damage);
        text = `${troopName(striker)} → Dragon: ${damage} damage, ${left === 0 ? 'beaten' : `${left} left`}`;
      } else {
        const foe = e.marauders.find((m) => m.id === pendingStrike?.marauder);
        const result = strikePreview(world, striker.id, pendingStrike.marauder);
        if (foe !== undefined && result !== null) {
          const answer =
            result.counter === 0
              ? result.beaten
                ? ''
                : ' · out of its reach'
              : result.wounded
                ? ` · it hits back ${result.counter}: ${troopName(striker).toLowerCase()} wounded!`
                : ` · it hits back ${result.counter} (${result.troopLeft} left)`;
          text = `${troopName(striker)} → ${marauderDef(foe.kind).name}: ${result.damage} damage, ${result.beaten ? 'beaten' : `${result.foeLeft} left`}${answer}`;
        }
      }
    }
    if (text === '') pendingStrike = null;
    const picked = e?.troops.find((t) => t.id === pickedTroop);
    const canTakeBack =
      text === '' && picked !== undefined && unmoveRefusal(world, picked.id) === null;
    fightBar.hidden = text === '';
    fightText.textContent = text;
    fightText.hidden = text === '';
    strikeButton.hidden = text === '';
    cancelButton.hidden = text === '';
    takeBackButton.hidden = !canTakeBack;
    // The chip takes Undo's place; with troops still to deploy, Deploy has
    // that place, and the chip stands above it.
    const deploying = e !== null && kindToDeploy() !== null;
    takeBackButton.classList.toggle('lab2-take-back-raised', deploying);
    undoButton.hidden = deploying || canTakeBack;
  }

  /** Take back: the picked troop goes back to where it stood before its move. */
  function takeBack(): void {
    const picked = world.hazards.encounter?.troops.find((t) => t.id === pickedTroop);
    if (picked === undefined || unmoveRefusal(world, picked.id) !== null) return;
    // It walks back the way it came, if that way is still known.
    const came = lastTroopStep.get(picked.id)?.path ?? [];
    const end = came[came.length - 1];
    const back =
      end !== undefined && end.x === picked.x && end.y === picked.y && picked.from !== null
        ? [...came].reverse()
        : [{ x: picked.x, y: picked.y }, picked.from ?? { x: picked.x, y: picked.y }];
    lastTroopStep.set(picked.id, { path: back, at: performance.now() });
    afterOrder(takeBackMove(world, picked.id));
    setHint(`${troopName(picked)} is back where it stood: it can move again`, false);
    draw();
  }

  /** Order the strike on show (the fight bar's Strike, or a second tap on the foe). */
  function confirmStrike(): void {
    const e = world.hazards.encounter;
    const order = pendingStrike;
    pendingStrike = null;
    if (e === null || order === null) return;
    const striker = e.troops.find((t) => t.id === order.troop);
    if (striker === undefined) return;
    const at = performance.now();
    if (order.marauder === null) {
      const beast = world.hazards.dragons.find((d) => d.id === e.dragon?.dragonId);
      if (beast === undefined || dragonStrikeRefusal(world, striker.id) !== null) return;
      const { x, y } = beast;
      const struck = strikeDragonWith(world, striker.id);
      afterOrder(struck.world);
      lastStrike.set(striker.id, { x, y, at });
      if (struck.dragon !== null) {
        // Beaten: it falls where it was (its defeat frames), and the day starts.
        fallen.push({
          sheet: 'dragons',
          row: SPRITE_ROWS.dragon.defeat + (beast.id % DRAGON_LOOKS),
          x,
          y,
          size: 2.2,
          mirror: false,
          at,
        });
        pickedTroop = null;
        // What it dropped is in the store already (FRONTIER_DRAGON.loot): say so.
        const loot = struck.dragon.loot
          .map((stack) => `${stack.count} ${itemName(stack.item).toLowerCase()}`)
          .join(', ');
        setHint(
          `🐉 The dragon is beaten ⚔️. It will not be back.${loot === '' ? '' : ` It dropped ${loot}.`}`,
          false,
        );
        showBattleCard(dragonCard(struck.dragon, FRONTIER_DRAGON.passes), afterFight);
        return;
      }
      lastDragonHit.set(beast.id, at);
      const left = world.hazards.dragons.find((d) => d.id === beast.id)?.hits ?? 0;
      setHint(`A hit ⚔️ on the dragon! ${left} more will beat it.`, false);
      return;
    }
    const marauder = e.marauders.find((m) => m.id === order.marauder);
    const result = strikePreview(world, striker.id, order.marauder);
    if (marauder === undefined || result === null) return;
    const { x, y } = marauder;
    const struck = strikeWith(world, striker.id, marauder.id);
    afterOrder(struck.world);
    lastStrike.set(striker.id, { x, y, at });
    const name = marauderDef(marauder.kind).name;
    if (result.beaten) {
      fallen.push({
        sheet: MARAUDER_LOOKS[marauder.kind],
        row: SPRITE_ROWS.marauder.defeat,
        x,
        y,
        size: 1,
        mirror: false,
        at,
      });
      if (struck.raid !== null) {
        // That was the last of them: the raid is over at once, with no
        // round to end (owner, on build 371: "Marauders are finished but it
        // still says next round and waits"), and the day starts.
        pickedTroop = null;
        raidedLastNight = true;
        setHint(
          // A troll's own line says it is beaten, and what it dropped.
          `${struck.raid.troll ? '' : `${name} beaten ⚔️. `}${raidText(struck.raid).trim()} ⚔️ Troops are back at camp.`,
          !struck.raid.turnedAway,
        );
        showBattleCard(raidCard(struck.raid), afterFight);
        return;
      }
      setHint(
        marauder.loot.length > 0
          ? `${name} beaten ⚔️: its loot is back in your store`
          : `${name} beaten ⚔️.`,
        false,
      );
      return;
    }
    lastHit.set(marauder.id, at);
    // It hits back, after taking the blow: its attack frames.
    if (result.counter > 0) lastMarauderStrike.set(marauder.id, at + CAMP_LOOK.strikeMs);
    if (result.wounded) {
      // The answer wounded the troop: it falls where it stood.
      fallen.push({
        sheet: striker.kind,
        row: SPRITE_ROWS.defender.defeat,
        x: striker.x,
        y: striker.y,
        size: 1,
        mirror: false,
        at,
      });
      if (pickedTroop === striker.id) pickedTroop = null;
      setHint(
        `A hit ⚔️, but it hit back: your ${troopName(striker).toLowerCase()} is wounded`,
        false,
      );
      return;
    }
    setHint(
      result.counter > 0
        ? `A hit ⚔️: ${result.foeLeft} more beat it. It hit back: ${result.troopLeft} left`
        : `A hit ⚔️ on the ${name.toLowerCase()}! ${result.foeLeft} more will beat it.`,
      false,
    );
  }

  /**
   * A tap on (x, y) in an encounter, as a tactical game takes it (owner:
   * "Let's do it like a tactical RPG"). The first of these that fits:
   * - a foe a troop can strike (the picked troop, else the first that can
   *   when none is picked): the fight bar shows what the strike would do; a
   *   second tap on the foe, or Strike, orders it;
   * - any other marauder: its plan for the round is shown (or put away);
   * - a troop: it is picked (or put down again);
   * - a blue square of the picked troop: it moves there;
   * - a square near a camp with a troop ready: the troop is deployed there.
   */
  function tapInEncounter(x: number, y: number): void {
    tapFight(x, y);
    showFight();
    draw();
  }

  function tapFight(x: number, y: number): void {
    const e = world.hazards.encounter;
    if (e === null) return;
    const at = performance.now();
    if (deployOpen) {
      tapDeploy(x, y);
      return;
    }
    const pending = pendingStrike;
    pendingStrike = null;
    const picked = e.troops.find((t) => t.id === pickedTroop);
    // With a troop picked, it is the one that strikes; with none, the first that can.
    const strikers: FrontierTroop[] = picked === undefined ? e.troops : [picked];
    const beast =
      e.dragon === null
        ? undefined
        : world.hazards.dragons.find((d) => d.id === e.dragon?.dragonId && d.x === x && d.y === y);
    if (beast !== undefined) {
      const striker = strikers.find((t) => dragonStrikeRefusal(world, t.id) === null);
      if (striker === undefined) {
        setHint(
          e.troops.length === 0
            ? 'Deploy a troop and walk it beside where it lands'
            : picked !== undefined
              ? `This ${troopName(picked).toLowerCase()} cannot strike it from there`
              : 'No troop in reach of it can still strike',
          true,
        );
        return;
      }
      pendingStrike = { troop: striker.id, marauder: null };
      if (pending !== null && pending.troop === striker.id && pending.marauder === null) {
        confirmStrike();
        return;
      }
      pickedTroop = striker.id;
      plannedMarauder = null;
      setHint('Tap Strike, or the dragon again, to strike', false);
      return;
    }
    const marauder = e.marauders.find((m) => m.x === x && m.y === y);
    if (marauder !== undefined) {
      const striker = strikers.find((t) => strikeRefusal(world, t.id, marauder.id) === null);
      if (striker !== undefined) {
        pendingStrike = { troop: striker.id, marauder: marauder.id };
        if (pending !== null && pending.troop === striker.id && pending.marauder === marauder.id) {
          confirmStrike();
          return;
        }
        pickedTroop = striker.id;
        plannedMarauder = null;
        setHint(
          `Tap Strike, or the ${marauderDef(marauder.kind).name.toLowerCase()} again, to strike`,
          false,
        );
        return;
      }
      // No strike to show: its plan for the round instead.
      plannedMarauder = plannedMarauder === marauder.id ? null : marauder.id;
      if (plannedMarauder === null) {
        setHint(encounterText(), true);
        return;
      }
      const def = marauderDef(marauder.kind);
      const plan = marauderPlan(world, marauder.id);
      const why =
        picked === undefined
          ? ''
          : strikeRefusal(world, picked.id, marauder.id) === 'noSight'
            ? ' A tree blocks the shot.'
            : picked.acted
              ? ''
              : ' Out of reach.';
      setHint(
        `${def.name}: ${marauder.hits} hits, strikes ${def.strike}, moves ${def.steps}.${why} ${
          plan !== null && plan.strikes !== null
            ? 'It strikes next'
            : marauder.leaving
              ? 'Orange: its way out'
              : 'Orange: its way'
        }`,
        false,
      );
      return;
    }
    plannedMarauder = null;
    const troop = e.troops.find((t) => t.x === x && t.y === y);
    if (troop !== undefined) {
      pickedTroop = troop.id === pickedTroop ? null : troop.id;
      if (pickedTroop !== null) {
        const name = troopName(troop);
        setHint(
          troop.acted
            ? `${name} · done for this round`
            : troop.moved
              ? `${name} · has moved: tap a foe on red to strike`
              : `${name} · blue: move there. Red: tap a foe to strike`,
          false,
        );
      } else {
        setHint(encounterText(), true);
      }
      return;
    }
    if (picked !== undefined) {
      const why = moveRefusal(world, picked.id, x, y);
      if (why === null) {
        // Its way there, square by square (the engine's shortest route).
        const way = troopPath(world, picked.id, x, y) ?? [{ x, y }];
        lastTroopStep.set(picked.id, { path: [{ x: picked.x, y: picked.y }, ...way], at });
        canvas.dataset['troopWay'] = way.map((sq) => `${sq.x},${sq.y}`).join(' ');
        afterOrder(stepTroop(world, picked.id, x, y));
        setHint(`${troopName(picked)} moved: tap a foe on red to strike, or ↶ Undo`, false);
        return;
      }
      if (why === 'acted' || why === 'moved' || why === 'far') {
        setHint(
          why === 'acted'
            ? 'It has struck: it is done for this round'
            : why === 'moved'
              ? 'It has moved this round: strike, or ↶ Undo the move'
              : `Too far: a ${troopName(picked).toLowerCase()} moves up to ${FRONTIER_TROOPS[picked.kind].steps} squares a round`,
          true,
        );
        return;
      }
    }
    setHint(guardsReady() > 0 ? 'Tap ⚔️ Deploy to bring out more troops' : encounterText(), true);
  }

  /**
   * A tap on (x, y) while troops are being deployed. With a kind picked: on
   * an outlined square a troop of that kind is deployed there, from the
   * nearest camp that can; anywhere else the kind is put down. Either way
   * the card comes back. Nothing else is ordered until the card is closed.
   */
  function tapDeploy(x: number, y: number): void {
    const e = world.hazards.encounter;
    const kind = kindToDeploy();
    if (e === null || kind === null) return;
    if (!deployPlacing) {
      setHint('Pick a troop on the card, or Fight ▸', true);
      return;
    }
    deployPlacing = false;
    const camp = world.camps
      .filter((k) => deployRefusal(world, k.id, x, y, kind) === null)
      .sort(
        (a, b) =>
          Math.abs(a.x - x) + Math.abs(a.y - y) - (Math.abs(b.x - x) + Math.abs(b.y - y)) ||
          a.id - b.id,
      )[0];
    if (camp === undefined) {
      showDeploy();
      setHint(
        `Not there: troops deploy within ${FRONTIER_ENCOUNTER.deployReach - 1} squares of their camp`,
        true,
      );
      return;
    }
    afterOrder(deployGuard(world, camp.id, x, y, kind));
    const more = guardsReady();
    setHint(
      more > 0
        ? `${FRONTIER_TROOPS[kind].name} deployed ${TROOP_FACES[kind]} (${more} more): pick the next, or Fight ▸`
        : `${FRONTIER_TROOPS[kind].name} deployed ${TROOP_FACES[kind]}: your turn. Tap a troop`,
      false,
    );
  }

  /**
   * End a round of the encounter (encounters): the marauders walk. Once the
   * raid is over the hint says what it came to, and the day starts (or the
   * market opens, on a market day).
   */
  function nextRound(): void {
    const before = world.hazards.encounter?.marauders ?? [];
    const troopsBefore = world.hazards.encounter?.troops ?? [];
    const roundBefore = world.hazards.encounter?.round ?? 0;
    // For the hint: what the marauders had bridged, and the barricades standing, before the round.
    const was = {
      bridged: world.hazards.encounter?.bridged.length ?? 0,
      barricades: world.buildings.filter((b) => b.kind === 'barricade').length,
    };
    const dragonsBefore = world.hazards.dragons;
    const fightBefore = world.hazards.encounter?.dragon ?? null;
    const result = endRound(world);
    if (result.world === world) return;
    history = emptyHistory(result.world);
    showUndo();
    setWorld(result.world);
    const at = performance.now();
    lastMarch.clear();
    for (const marauder of world.hazards.encounter?.marauders ?? []) {
      const was = before.find((m) => m.id === marauder.id);
      if (was !== undefined) lastMarch.set(marauder.id, { x: was.x, y: was.y, at });
    }
    // Those the camp's defenses turned away this round fall where they
    // stood: a marauder still coming that is gone, unless the raid ran out
    // of rounds (then those left simply go).
    const stillHere = new Set((world.hazards.encounter?.marauders ?? []).map((m) => m.id));
    const gone = before.filter((m) => !m.leaving && !stillHere.has(m.id));
    if (roundBefore < FRONTIER_ENCOUNTER.rounds) {
      for (const m of gone) {
        fallen.push({
          sheet: MARAUDER_LOOKS[m.kind],
          row: SPRITE_ROWS.marauder.defeat,
          x: m.x,
          y: m.y,
          size: 1,
          mirror: false,
          at,
        });
      }
    }
    // A guard wounded this round falls where it stood (those left when the
    // raid ends simply go home).
    const troopsNow = world.hazards.encounter?.troops ?? [];
    if (world.hazards.encounter !== null) {
      for (const t of troopsBefore) {
        if (troopsNow.some((n) => n.id === t.id)) continue;
        fallen.push({
          sheet: t.kind,
          row: SPRITE_ROWS.defender.defeat,
          x: t.x,
          y: t.y,
          size: 1,
          mirror: false,
          at,
        });
      }
    }
    if (!troopsNow.some((t) => t.id === pickedTroop)) pickedTroop = null;
    // Those hurt this round and still standing show it.
    noteTroopHurt(troopsBefore, troopsNow);
    // A marauder that stood its ground beside a troop struck it, and one
    // with a barricade to break struck that: its attack frames. A troop it
    // struck that is still standing answers with its second attack.
    const breakingNow = (world.hazards.encounter?.breaking.length ?? 0) > 0;
    for (const m of world.hazards.encounter?.marauders ?? []) {
      const was = before.find((b) => b.id === m.id);
      if (was === undefined || was.leaving || was.x !== m.x || was.y !== m.y) continue;
      const foe = troopsBefore.find(
        (t) => Math.max(Math.abs(t.x - was.x), Math.abs(t.y - was.y)) === 1,
      );
      if (foe === undefined && !breakingNow) continue;
      lastMarauderStrike.set(m.id, at);
      const standing = foe === undefined ? undefined : troopsNow.find((t) => t.id === foe.id);
      if (standing !== undefined && standing.hits < (foe?.hits ?? 0)) {
        lastStrike.set(standing.id, {
          x: m.x,
          y: m.y,
          at: at + CAMP_LOOK.strikeMs,
          second: true,
        });
      }
    }
    cues.start();
    if (asGame) saveRun(result.world);
    if (fightBefore !== null) {
      // The dragon flew: in to land, or (after its breath, which plays first
      // where it stood) back to the edge.
      const breathed = fightBefore.phase === 'landed';
      noteFlights(dragonsBefore, CAMP_LOOK.dragonFlightMs, breathed ? CAMP_LOOK.breathMs : 0);
      if (result.dragon === null) {
        setHint(encounterText(), true);
        return;
      }
      const m = result.dragon;
      // The fight is over and the troops left on the map are back in their
      // barracks: say so, or they seem to vanish (owner, on build 358: "My
      // troops disappeared").
      const back = troopsBefore.length > 0 ? ' ⚔️ Troops are back at camp.' : '';
      if (m.left) {
        // After its last attack it goes too (engine 0.51.0): it never waits on the map.
        const full = m.attacks.length >= FRONTIER_DRAGON.passes;
        const why = full ? 'It has had its fill' : 'It has lost interest';
        const hurt = m.wounded > 0 ? ` ${m.wounded} wounded.` : '';
        setHint(`🐉 ${why} and flown off.${hurt}${back}`, true);
        showBattleCard(dragonCard(m, FRONTIER_DRAGON.passes), afterFight);
        return;
      }
      setHint(
        `🐉 Done for today${m.wounded > 0 ? `; ${m.wounded} wounded` : ''}.${back} ${m.hitsLeft} more ${m.hitsLeft === 1 ? 'hit beats' : 'hits beat'} it.`,
        true,
      );
      showBattleCard(dragonCard(m, FRONTIER_DRAGON.passes), afterFight);
      return;
    }
    if (result.raid === null) {
      // What they did to get in this round, if anything, comes first.
      const now = world.hazards.encounter;
      const bridged = (now?.bridged.length ?? 0) - was.bridged;
      const broke = was.barricades - world.buildings.filter((b) => b.kind === 'barricade').length;
      const work =
        broke > 0
          ? '🚧 A barricade is broken! '
          : bridged > 0
            ? '🪵 They bridged a gap! '
            : (now?.breaking.length ?? 0) > 0
              ? '🚧 They are breaking a barricade. '
              : '';
      setHint(`${work}${encounterText()}`, true);
      return;
    }
    raidedLastNight = true;
    // As after a dragon: the troops still on the map have gone home.
    setHint(
      `${raidText(result.raid).trim()}${troopsBefore.length > 0 ? ' ⚔️ Troops are back at camp.' : ''}`,
      !result.raid.turnedAway,
    );
    showBattleCard(raidCard(result.raid), afterFight);
  }

  /** What follows a fight, once its card is closed: the tutorial's tip, and the market on its day. */
  function afterFight(): void {
    showTutorial();
    openMarket();
  }

  /** The night being shown between two shifts, or `null`. */
  let night: Night | null = null;

  // ----- Undo -----

  /**
   * Note an action that did something, for Undo (undoHistory.ts). A catch
   * or an apple pick is noted as not undoable (question 141).
   */
  function remember(step: CampStep, undoable = true): void {
    history = noteAction(history, step, undoable);
    showUndo();
  }

  /** The Undo button is off when there is nothing to undo. */
  function showUndo(): void {
    const count = undoCount(history);
    undoButton.disabled = count === 0;
    undoButton.dataset['count'] = String(count);
    showDeploy();
  }

  /** What an action was, for the hint after it is undone. */
  function describeStep(step: CampStep): string {
    if (step.kind === 'tap') return `the tap at ${step.x}, ${step.y}`;
    if (step.kind === 'place') return 'placing the camp';
    if (step.kind === 'placeDeep') return 'placing the deep camp';
    if (step.kind === 'upgrade') return `the upgrade of camp ${step.id}`;
    if (step.kind === 'demolish') return `demolishing camp ${step.id}`;
    if (step.kind === 'sell' || step.kind === 'buy') return `the ${step.kind} of ${step.item}`;
    if (step.kind === 'plant') return `planting at ${step.x}, ${step.y}`;
    if (step.kind === 'fillSquare') return `filling ${step.x}, ${step.y}`;
    if (step.kind === 'blast') return `the blast at ${step.x}, ${step.y}`;
    if (step.kind === 'hire') return `hiring at ${step.x}, ${step.y}`;
    if (step.kind === 'digArea') return `the miners' dig at ${step.x}, ${step.y}`;
    if (step.kind === 'build') {
      return isBuildingKind(step.building)
        ? `the ${buildingInfo(step.building).name.toLowerCase()} at ${step.x}, ${step.y}`
        : `building at ${step.x}, ${step.y}`;
    }
    if (step.kind === 'buildPen') return `the pen at camp ${step.id}`;
    if (step.kind === 'buildDefense') return `the defenses at camp ${step.id}`;
    if (step.kind === 'buildTower') return `the watch tower at camp ${step.id}`;
    if (step.kind === 'buildBarracks') return `the barracks at camp ${step.id}`;
    if (step.kind === 'hireGuard') return `the ${step.troop ?? 'guard'} hired at camp ${step.id}`;
    if (step.kind === 'removeBuilding') return `demolishing the building at ${step.x}, ${step.y}`;
    if (step.kind === 'upgradeDeep') return `the upgrade of deep camp ${step.id}`;
    if (step.kind === 'sinkCamp') return `digging camp ${step.id}'s ground`;
    if (step.kind === 'takeContract') return 'taking the contract';
    if (step.kind === 'fillContract') return 'filling the contract';
    if (step.kind === 'deliver') return 'the delivery';
    if (step.kind === 'dropContract') return 'dropping the contract';
    if (step.kind === 'penIn' || step.kind === 'penOut')
      return `moving an animal at camp ${step.id}`;
    return 'the end of the shift'; // never in the history: it is emptied when a shift ends
  }

  /**
   * Undo the last undoable action of the shift: the engine plays the shift
   * again without it (plan A5), so the player's own change is taken back
   * exactly and its tap comes back. Caught animals and picked apples stay
   * so (owner, question 141). The camera stays put.
   */
  function undo(): void {
    const result = undoLast(history, world);
    if (result === null) {
      return;
    }
    if ('refused' in result) {
      setHint(result.refused, true);
      return;
    }
    history = result.history;
    effects = [];
    mode = { kind: 'idle' };
    preview = new Set();
    setWorld(result.world);
    const left = undoCount(history);
    setHint(
      `Undone: ${describeStep(result.undone)}.${left === 0 ? ' Nothing more to undo.' : ''}`,
      false,
    );
    showUndo();
  }

  // ----- A tap -----
  function tap(x: number, y: number): void {
    // A tap on the map puts the battle's card away, as Continue does.
    closeBattleCard();
    // An encounter pauses the day (encounters): a tap is an order to a troop.
    if (world.hazards.encounter !== null) {
      tapInEncounter(x, y);
      return;
    }
    if (mode.kind === 'placing') {
      tapWhilePlacing(x, y);
      return;
    }
    if (mode.kind === 'planting') {
      tapWhilePlanting(x, y, mode.item);
      return;
    }
    if (mode.kind === 'building') {
      if (mode.what === 'dirt') tapWhileFilling(x, y);
      else if (mode.what === 'blast') tapWhileBlasting(x, y);
      else tapWhileBuilding(x, y, mode.what);
      return;
    }

    const result = campTap(world, x, y);
    canvas.dataset['lastTap'] = `${result.kind} ${x},${y}`;
    if (result.kind === 'fog') {
      return; // Fog: nothing at all happens.
    }
    if (result.kind === 'noTaps' || result.kind === 'over') {
      // A camp can still be opened to look at it; nothing else happens.
      const camp = campAt(world, x, y);
      if (camp !== null) {
        setMode({ kind: 'camp', id: camp.id });
      }
      setHint(result.kind === 'noTaps' ? NO_TAPS_HINT : OVER_HINT, true);
      return;
    }
    if (result.kind === 'uprooted') {
      remember({ kind: 'tap', x, y });
      setWorld(result.world);
      setHint('Sapling pulled up: it is back in your store, and the ground is not dug.', false);
      return;
    }
    if (result.kind === 'growing') {
      const i = x + world.lab.state.size.x * y;
      const left = world.cropIn[i] ?? 0;
      setHint(`Still growing: ripe in ${left} ${left === 1 ? 'shift' : 'shifts'}.`, false);
      return;
    }
    if (result.kind === 'building') {
      const here = buildingOn(x, y);
      // A work camp opens its panel (owner, after the 0.20.0 build); so does
      // every other building now, with Demolish in it (after the 0.31.0 build).
      if (here !== null) {
        setMode({ kind: 'workCamp', x: here.x, y: here.y });
        if (!isWorkCamp(here.kind)) {
          if (here.kind === 'prospector') {
            const found = campProspects(world).filter(
              (p) => p.hut.x === here.x && p.hut.y === here.y,
            );
            setHint(
              found.length === 0
                ? 'The prospector 🧭 finds nothing more out of sight.'
                : found.map(prospectText).join(' '),
              false,
            );
          } else {
            const info = buildingInfo(here.kind);
            setHint(`A ${info.name.toLowerCase()}. ${info.does}`, false);
          }
        }
        return;
      }
      return;
    }
    if (result.kind === 'camp') {
      const camp = campAt(world, x, y);
      if (camp !== null) {
        setMode({ kind: 'camp', id: camp.id });
        setHint(HINT, false);
      }
      return;
    }
    if (mode.kind === 'camp' || mode.kind === 'book') {
      // A tap elsewhere closes the camp's panel (or the book), and then acts as a tap.
      mode = { kind: 'idle' };
      showTray();
    }
    if (result.kind === 'greyed') {
      setHint(GREYED_HINT, true);
      draw();
      return;
    }
    if (result.kind === 'tooHard') {
      const name = blockDefByCode(tops[x + world.lab.state.size.x * y] ?? 0).name;
      // One reason: a camp level, or a tool (progression plan section 4).
      const text =
        result.needs !== null
          ? `${name} needs a level ${result.needs} camp over it.`
          : result.needsTool === FRONTIER_DRILL.item
            ? `${name} needs an iron drill: buy one at the market 🏪, or make one at a smelter.`
            : result.needsTool !== null
              ? `${name} needs a steel drill: buy one at the market 🏪.`
              : `${name} cannot be mined.`;
      setHint(text, 'hard');
      effects = effects.filter((e) => e.kind !== 'tooHard');
      addEffect({
        kind: 'tooHard',
        x,
        y,
        label:
          result.needs !== null
            ? `Needs Lv ${result.needs}`
            : result.needsTool !== null
              ? `Needs ${result.needsTool === FRONTIER_DRILL.item ? 'drill' : 'steel drill'}`
              : 'Too hard',
        higher: [],
        fromRadius: 0,
        toRadius: 0,
      });
      return;
    }
    // Water (hazards PR 2): a flooded square, and the pump.
    if (result.kind === 'flooded') {
      setHint(
        `Flooded 💧: buy a pump at the market 🏪 (${pumpCoins()} coins), then tap the water to set it.`,
        true,
      );
      return;
    }
    if (result.kind === 'dragon') {
      setHint(
        'A dragon 🐉! A tap does nothing to it. It attacks in the morning: only troops from a barracks can beat it.',
        true,
      );
      return;
    }
    if (result.kind === 'fire') {
      remember({ kind: 'tap', x, y });
      setWorld(result.world);
      const left = result.world.hazards.fires.filter((f) => f).length;
      setHint(
        left === 0
          ? 'Fire put out 🔥. That was the last one.'
          : `Fire put out 🔥. ${left} still ${left === 1 ? 'burns' : 'burn'}: tap each one, or it spreads tonight.`,
        left > 0,
      );
      return;
    }
    if (result.kind === 'pump') {
      remember({ kind: 'tap', x, y });
      setWorld(result.world);
      setHint(
        result.pump === 'set'
          ? `Pump set: it drains ${FRONTIER_PUMP.drainPerShift} flooded squares a night, then comes back to your store.`
          : 'Pump picked up: the water stays until a pump drains it.',
        false,
      );
      return;
    }
    if (result.kind === 'refused') {
      const refusal = result.tap?.result.refusal;
      setHint(refusal === 'bottom' ? BOTTOM_HINT : STEEP_HINT, true);
      effects = effects.filter((e) => e.kind !== 'refused');
      addEffect({
        kind: 'refused',
        x,
        y,
        label: '',
        higher: result.tap?.result.higherNeighbours ?? [],
        fromRadius: 0,
        toRadius: 0,
      });
      frame.classList.remove('lab-shake');
      void frame.offsetWidth; // forces a layout, so the shake starts again
      frame.classList.add('lab-shake');
      return;
    }
    if (result.kind === 'harvested' && result.harvest !== null) {
      effects = effects.filter((e) => !(e.x === x && e.y === y));
      // Cut grass and felled trees can be undone; a caught animal or a picked
      // apple cannot (owner, question 141): it is noted, so Undo plays it
      // again, but never takes it back.
      const undoable = result.harvest.kind === 'grass' || result.harvest.kind === 'felled';
      if (result.harvest.kind === 'caught') {
        // A catch starts a new history (the engine's undo.ts): the animals
        // wander with every tap, so nothing before a catch can be played again.
        setWorld(result.world);
        history = emptyHistory(result.world);
        showUndo();
      } else {
        remember({ kind: 'tap', x, y }, undoable);
        setWorld(result.world);
      }
      const extra = result.harvest.extra;
      setHint(
        extra === null
          ? HARVEST_HINTS[result.harvest.kind]
          : 'Tree felled, and a sapling 🌱 with it: plant it on bare dirt to grow a new tree.',
        false,
      );
      addEffect({
        kind: 'mined',
        x,
        y,
        label: gainText(extra === null ? [result.harvest.gain] : [result.harvest.gain, extra]),
        higher: [],
        fromRadius: 0,
        toRadius: 0,
      });
      return;
    }
    // Mined.
    effects = effects.filter((e) => !(e.x === x && e.y === y));
    remember({ kind: 'tap', x, y });
    const animalsBeforeTap = world.surface.animals;
    const hadHoard = world.turn.feats.includes('hoard');
    const keystonesBefore = world.lab.counts.get('keystone') ?? 0;
    setWorld(result.world);
    // The first hoard opened and the first keystone found have their pictures (story.ts).
    if (!hadHoard && world.turn.feats.includes('hoard')) showMoment(root, 'holdFound', page);
    else if (keystonesBefore === 0 && (world.lab.counts.get('keystone') ?? 0) > 0) {
      showMoment(root, 'keystoneFound', page);
    }
    // The animals wander with every tap (the engine's animals.ts): they slide to where they stepped.
    noteSteps(animalsBeforeTap);
    // An heirloom or a keystone brought up is named (owner, after the 0.28.0
    // build: they are the family's, and the run's goals).
    const dug = result.tap?.result.yields ?? [];
    let treasureFound: string | null = null;
    if (dug.some((g) => g.item === 'relic')) {
      const n = world.lab.counts.get('relic') ?? 0;
      treasureFound = `You found ${FRONTIER_HEIRLOOMS[n - 1] ?? 'an heirloom'} 🏺: heirloom ${n} of ${FRONTIER_TREASURE.relics}.`;
    } else if (dug.some((g) => g.item === 'keystone')) {
      const n = world.lab.counts.get('keystone') ?? 0;
      treasureFound = `A keystone of the old hall 🗝: ${n} of ${FRONTIER_TREASURE.keystones}.`;
    }
    if (result.gas === 'exploded') {
      const n = result.fires.length;
      setHint(
        `Gas 💥! The blast blew away ${result.blown.length} ${result.blown.length === 1 ? 'block' : 'blocks'}${n > 0 ? ` and set ${n} ${n === 1 ? 'fire' : 'fires'} 🔥: tap each fire to put it out before night, or it spreads` : ''}.`,
        true,
      );
    } else if (result.gas === 'vented') {
      // A single tap is careful (owner, after the 0.31.0 build): gas only vents.
      setHint(
        'A gas pocket: tapping one square at a time, you let it vent. A long-press dig might have set it off 💥.',
        false,
      );
    } else if (result.seeped) {
      setHint(
        'A water pocket 💧: tapping one square at a time, you let it seep away. A long-press dig would have flooded.',
        false,
      );
    } else if (result.flooded.length > 0) {
      const n = result.flooded.length;
      setHint(
        `You hit water 💧: ${n} ${n === 1 ? 'square is' : 'squares are'} flooded. A pump from the market 🏪 drains it.`,
        true,
      );
    } else if (treasureFound !== null) {
      setHint(treasureFound, false);
    } else {
      setHint(HINT, false);
    }
    addEffect({
      kind: 'mined',
      x,
      y,
      label: gainText(result.tap?.result.yields ?? []),
      higher: [],
      fromRadius: 0,
      toRadius: 0,
    });
  }

  function tapWhilePlacing(x: number, y: number): void {
    canvas.dataset['lastTap'] = `place ${x},${y}`;
    if (sightOf(x, y) !== 'shown') {
      setHint(placeRefusalText('notShown'), true);
      return;
    }
    if (campAt(world, x, y) !== null) {
      setHint('A camp already stands there.', true);
      return;
    }
    // Any other target is chosen, so the preview can show why it fails, if it
    // does. The reason is said once, in the panel (review of PR #120).
    setMode({ kind: 'placing', target: { x, y } });
  }

  /**
   * Placing a camp (owner, UI rework: "When placing a camp, you should be able
   * to drag the square around the map"): a press that starts on the chosen
   * 3 x 3 grabs it, and the drag moves it, keeping the same square of it under
   * the finger. Where the new middle cannot be chosen, it stays where it was.
   */
  let grabOffset = { x: 0, y: 0 };
  function grabTarget(x: number, y: number): boolean {
    if (mode.kind !== 'placing' || mode.target === null) return false;
    const { target } = mode;
    if (Math.abs(x - target.x) > 1 || Math.abs(y - target.y) > 1) return false;
    grabOffset = { x: x - target.x, y: y - target.y };
    return true;
  }
  function dragTarget(x: number, y: number): void {
    if (mode.kind !== 'placing' || mode.target === null) return;
    const next = { x: x - grabOffset.x, y: y - grabOffset.y };
    if (next.x === mode.target.x && next.y === mode.target.y) return;
    if (sightOf(next.x, next.y) !== 'shown' || campAt(world, next.x, next.y) !== null) return;
    setMode({ kind: 'placing', target: next });
  }

  /** Mark the 3 x 3 a held press would dig (or none), for the drawing and the tests. */
  function setHeld(next: typeof held): void {
    held = next;
    canvas.dataset['digPreview'] =
      next === null ? '' : next.dug.map((d) => `${d.x},${d.y}`).join(' ');
    canvas.dataset['gatherPreview'] =
      next === null ? '' : next.taken.map((d) => `${d.x},${d.y}`).join(' ');
    draw();
  }

  /** "4 squares": a count and its noun. */
  function many(n: number, noun: string): string {
    return `${n} ${noun}${n === 1 ? '' : 's'}`;
  }

  /**
   * A long press on a lit square (owner, after the 0.21.0 build: "Long press
   * should always be mine everything possible in 3 by 3 at the expense of one
   * move for each square dug unless you have hired miners"). Held, it marks
   * the squares a dig would dig and the hint says the cost; the 3 x 3 follows
   * the finger; letting go digs, and letting go off the map does not (owner,
   * after the 0.22.0 build: "Long press, it highlights squares that will get
   * dug and tells you cost. Release and it digs."). A camp is placed from ⊕ Place.
   */
  function hold(x: number, y: number): void {
    holdOver({ x, y });
  }

  /**
   * True while a held finger chooses instead of digging: with a tool open
   * (placing a camp, planting, building), a press held long is that tool's
   * tap, not a dig (owner, after the 0.29.0 build: "Can't place the deep
   * camp": a careful, slow press on the spot started a dig preview instead).
   */
  function holdChooses(): boolean {
    return mode.kind === 'placing' || mode.kind === 'planting' || mode.kind === 'building';
  }

  /** The held finger is over `square` (or off the map): show what a dig there would do. */
  function holdOver(square: { x: number; y: number } | null): void {
    if (holdChooses()) {
      // Placing a camp: the spot follows the held finger. The other tools act when it lifts.
      if (square !== null && mode.kind === 'placing') tapWhilePlacing(square.x, square.y);
      return;
    }
    if (square === null) {
      setHeld(null);
      setHint('Let go here to dig nothing.', false);
      return;
    }
    const { x, y } = square;
    if (sightOf(x, y) !== 'shown' || campAt(world, x, y) !== null) {
      setHeld({ x, y, dug: [], taken: [] });
      setHint('Nothing round there can be dug now.', true);
      return;
    }
    const plan = digAreaPreview(world, x, y);
    setHeld({ x, y, dug: plan.dug, taken: plan.taken });
    const dig = digAreaRefusal(world, x, y);
    // "dig 6 squares and gather from 3": what the press would do.
    const what = [
      plan.dug.length > 0 ? `dig ${many(plan.dug.length, 'square')}` : '',
      plan.taken.length > 0 ? `gather from ${many(plan.taken.length, 'square')}` : '',
    ]
      .filter((part) => part !== '')
      .join(' and ');
    if (dig === null) {
      setHint(`Release to ${what} for ${many(plan.cost, 'tap')}.`, false);
    } else if (dig === 'noTaps') {
      setHint(
        `To ${what} would take ${many(plan.cost, 'tap')}: only ${world.turn.tapsLeft} left.`,
        true,
      );
    } else if (dig === 'over') {
      setHint(OVER_HINT, true);
    } else {
      setHint('Nothing round there can be dug now.', true);
    }
  }

  /** The held finger lifted over `square` (or off the map): dig there, if it can. */
  function holdEnd(square: { x: number; y: number } | null, cancelled: boolean): void {
    if (holdChooses()) {
      // The camp's spot is chosen already; planting and building act now, as a tap.
      if (square !== null && !cancelled && mode.kind !== 'placing') tap(square.x, square.y);
      return;
    }
    setHeld(null);
    if (square === null || cancelled) {
      setHint('Nothing dug.', false);
      return;
    }
    const { x, y } = square;
    if (sightOf(x, y) !== 'shown' || campAt(world, x, y) !== null) return;
    if (digAreaRefusal(world, x, y) !== null) return; // the hint already says why
    const before = world.lab.mined;
    const taps = world.turn.tapsLeft;
    // What the dig sets off: worked out on the world as it is, as the dig itself will.
    const planned = digAreaPreview(world, x, y);
    const met = planned.hazards;
    // A picked apple is never undone (question 141), so nor is the press that picked it.
    remember({ kind: 'digArea', x, y }, !planned.pickedApple);
    if (tutorial !== null && !tutorial.dugArea) setTutorial({ ...tutorial, dugArea: true });
    setWorld(digCampArea(world, x, y));
    const dug = world.lab.mined - before;
    const spent = taps - world.turn.tapsLeft;
    const who = areaCost(world.lab.counts) === null ? 'You' : 'Your miners';
    // A long press is the risky way to dig (owner, after the 0.31.0 build):
    // it says what it set off.
    const news: string[] = [];
    if (met.exploded > 0) {
      const n = met.fires.length;
      news.push(
        `Gas 💥! The blast blew away ${many(met.blown.length, 'block')}${n > 0 ? ` and set ${many(n, 'fire')} 🔥: tap each fire to put it out before night` : ''}.`,
      );
    }
    if (met.flooded.length > 0) {
      const n = met.flooded.length;
      news.push(
        `You hit water 💧: ${n} ${n === 1 ? 'square is' : 'squares are'} flooded. A pump from the market 🏪 drains it.`,
      );
    }
    if (met.exploded === 0 && met.vented > 0) {
      news.push('A gas pocket vented without exploding.');
    }
    const did = [
      dug > 0 ? `dug ${many(dug, 'square')}` : '',
      planned.taken.length > 0 ? `gathered from ${many(planned.taken.length, 'square')}` : '',
    ]
      .filter((part) => part !== '')
      .join(' and ');
    setHint(
      `${who} ${did} for ${many(spent, 'tap')}.${news.length > 0 ? ` ${news.join(' ')}` : ''}`,
      news.length > 0 && (met.exploded > 0 || met.flooded.length > 0),
    );
  }

  /** As the game, New run takes two taps: it throws the saved run away. */
  let newAskedAt = -Infinity;
  top.newWorld.addEventListener('click', () => {
    if (asGame && world.turn.status === 'active') {
      const now = performance.now();
      if (now - newAskedAt > CLOSE_CONFIRM_MS) {
        newAskedAt = now;
        top.newWorld.textContent = 'Sure?';
        setHint('Start a new run? This one is lost. Tap New run again to confirm.', true);
        window.setTimeout(() => {
          top.newWorld.textContent = 'New run';
        }, CLOSE_CONFIRM_MS);
        return;
      }
    }
    newAskedAt = -Infinity;
    if (asGame) {
      top.newWorld.textContent = 'New run';
    }
    startWorld(newCampWorld(randomSeed(Math.random)));
    setHint(HINT, false);
    tellStory();
  });

  /** Throw the run away and start on `next`: a new run, or a playtest world. */
  function startWorld(next: CampWorld): void {
    // A battle's card belongs to the run that is going: it goes, with what waited behind it.
    battleCardBox.hidden = true;
    afterBattle = null;
    clearPrepared();
    isPrepared = false;
    world = next;
    if (asGame) {
      saveRun(world);
    }
    history = emptyHistory(world);
    showUndo();
    lastStep.clear();
    lastFlight.clear();
    effects = [];
    mode = { kind: 'idle' };
    preview = new Set();
    showWorld();
  }

  /**
   * The combat playtest (owner, on build 341: "We need a combat playtest
   * APK"; asked: a button in Options): a prepared camp with an army, and a
   * fight every morning. It replaces the run, so the button asks twice.
   */
  function startCombatPlaytest(): void {
    closeBook();
    startWorld(newCombatPlaytest(randomSeed(Math.random)));
    setHint(COMBAT_PLAYTEST_HINT, false);
  }

  /**
   * The back story (story.ts), as the game only: told when a new run starts,
   * on the first launch and after New run. Not when a saved run is carried
   * on, nor when the address names a seed (a run opened for a look or a test).
   */
  function tellStory(): void {
    if (!asGame) return;
    showStory(root, {
      page,
      // The tutorial starts with the first run ever (not again on later runs).
      onDone: () => {
        if (tutorial === null) startTutorial();
      },
    });
  }

  // ----- Pictures (art.ts) -----

  /** How many times the map has been drawn again for a picture that loaded: part of what the kept picture depends on. */
  let artDraws = 0;
  loadSprites(() => draw());
  /** The redraw for loaded pictures that waits for the next screen refresh, or 0. */
  let artDrawWaiting = 0;
  const drawForArt = (): void => {
    artDrawWaiting = 0;
    artDraws += 1;
    // The buildings are in the ground's picture: draw it all again.
    drawnView = '';
    draw(performance.now(), true);
    canvas.dataset['art'] = iconsSettled() ? 'ready' : 'loading';
  };
  loadIcons(() => {
    // The pictures arrive one by one, some forty of them, close together.
    // Each used to draw the whole ground again at once: forty whole grounds
    // in the first seconds (seen in the performance log's first report). Now
    // those that arrive before the next screen refresh share one drawing.
    // The last one draws at once, so the map is right as soon as it says
    // its art is ready.
    if (iconsSettled()) {
      cancelAnimationFrame(artDrawWaiting);
      drawForArt();
    } else if (artDrawWaiting === 0) {
      artDrawWaiting = requestAnimationFrame(drawForArt);
    }
  });

  // ----- The end of a run (runEnd.ts) -----

  /** The run's last screen while it shows, or `null`. */
  let runEnd: RunEnd | null = null;
  /**
   * Show how the run went, over the whole screen, if it is over (owner, on
   * the banner that ended a 100-shift run: "Fuller end please"). As the game
   * only. "Look at the map" closes it; the banner over the map opens it again.
   */
  function showEnd(): void {
    if (!asGame || world.turn.status === 'active' || runEnd !== null) return;
    runEnd = showRunEnd(root, runSummary(toFrontier(world), loadBestGlory()), {
      page,
      newRunLabel: 'New run',
      onNewRun: () => top.newWorld.click(),
      onClose: () => {
        runEnd = null;
      },
    });
  }
  overBanner.addEventListener('click', showEnd);

  function centreOnFirstCamp(): void {
    const first = world.camps[0];
    const v = view();
    const centred = centredLabCamera(CAMP_LOOK.startCells, world.lab.state.size, v);
    if (first === undefined || v.width === 0) {
      camera = centred;
      return;
    }
    const rows = rowsOf(centred, v);
    camera = clampLabCamera(
      { x: first.x + 0.5 - centred.cells / 2, y: first.y + 0.5 - rows / 2, cells: centred.cells },
      world.lab.state.size,
      v,
    );
  }

  function showWorld(): void {
    top.seedText.textContent = isPrepared
      ? `Seed ${world.lab.seed} · prepared`
      : `Seed ${world.lab.seed}`;
    tops = topBlocksOf(world.lab.state);
    sights = sightMap(world);
    centreOnFirstCamp();
    showHud();
    showCampCounter();
    showTray();
    draw();
    showTutorial();
  }

  gestures = attachLabGestures(canvas, {
    camera: () => camera,
    setCamera: (next) => {
      camera = next;
      draw();
    },
    ground: () => world.lab.state.size,
    // The deploy card stands over the map's left columns: while it is up the
    // map drags that much further right (owner, on build 354).
    leftCover: () => (deployCard.hidden ? 0 : deployCard.offsetLeft + deployCard.offsetWidth),
    onTap: (x, y) => {
      if (!perfOn) {
        tap(x, y);
        return;
      }
      // For the log: the tap's own code, and the time until the screen has
      // shown it (the second refresh after it: the first draws, the second
      // comes once that drawing is on the screen).
      const startedAt = performance.now();
      const context = perfContext();
      tap(x, y);
      const handled = performance.now() - startedAt;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => perf.tap(handled, performance.now() - startedAt, context));
      });
    },
    onHold: hold,
    onHoldMove: holdOver,
    onHoldEnd: holdEnd,
    grab: grabTarget,
    onGrabMove: dragTarget,
  });

  showUndo();
  showWorld();
  // A run saved in the middle of a raid goes on with it (encounters); one
  // saved while its market was open opens it again (a run is saved at End shift).
  if (world.hazards.encounter !== null) setHint(encounterText(), true);
  else openMarket();
  // A brand-new run opens with the story.
  if (saved === null && seed === null) tellStory();
  // A saved run that is over opens on its last screen.
  showEnd();
}
