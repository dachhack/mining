// The game's pictures (owner, after the 0.32.0 build: "I'd like to get some
// art in for some of the scenes"; the pictures are the owner's, made with an
// image tool from prompts and sent in). Until now everything on screen was
// drawn by code; where a picture is given here it is used instead, and the
// code's drawing stays as what shows until the picture has loaded (and for
// good if it cannot be loaded).
//
// The files are in public/art (copied into the build as they are):
// - icons/: buildings and camps for the map, square, on a clear background;
// - scenes/: wide pictures for the story and other whole-screen moments.

/** The pictures for the map, by name: the file in public/art/icons, without its ending. */
const ICONS = {
  sawHouse: 'saw-house',
  sugarShack: 'sugar-shack',
  ciderHouse: 'cider-house',
  prospector: 'prospector',
  lumberCamp: 'lumber-camp',
  farmCamp: 'farm-camp',
  hermitCamp: 'hermit-camp',
  smelter: 'smelter',
  watchTower: 'watch-tower',
  pen: 'pen',
  dragon: 'dragon',
  marauder: 'marauder',
  barracks: 'barracks',
  // For the troops and built defenses of the encounters plan (not on the map yet).
  barricade: 'barricade',
  trench: 'trench',
  arrow: 'arrow',
  bandage: 'bandage',
  troopBadge: 'troop-badge',
  sheep1: 'sheep-1',
  sheep2: 'sheep-2',
  sheep3: 'sheep-3',
  sheep4: 'sheep-4',
  sheep5: 'sheep-5',
  sheep6: 'sheep-6',
  sheep7: 'sheep-7',
  sheep8: 'sheep-8',
  lantern: 'lantern',
  // A pump set on flooded ground (hazards PR 2).
  pump: 'pump',
  mushroom1: 'mushroom-1',
  mushroom2: 'mushroom-2',
  mushroom3: 'mushroom-3',
  mushroom4: 'mushroom-4',
  mushroom5: 'mushroom-5',
  mushroom6: 'mushroom-6',
  mushroom7: 'mushroom-7',
  mushroom8: 'mushroom-8',
  mushroom9: 'mushroom-9',
  mushroom10: 'mushroom-10',
  mushroom11: 'mushroom-11',
} as const;

export type IconName = keyof typeof ICONS;

/**
 * The sheep's looks (owner: "The sheep look like weird bugs. Can we try a
 * couple other options?"): each animal keeps one, by its number. `side` ones
 * are drawn walking left, and are mirrored for an animal that last stepped right.
 */
export const SHEEP_LOOKS: { icon: IconName; side: boolean }[] = [
  { icon: 'sheep1', side: false },
  { icon: 'sheep2', side: false },
  { icon: 'sheep3', side: false },
  { icon: 'sheep4', side: false },
  { icon: 'sheep5', side: true },
  { icon: 'sheep6', side: true },
  { icon: 'sheep7', side: false },
  { icon: 'sheep8', side: false },
];

/**
 * The mushrooms' pictures (owner, on build 299: "a selection of small
 * mushrooms"): a mushroom keeps one, by its square (buildingArt.ts's mushroomLook).
 */
export const MUSHROOM_ICONS: IconName[] = [
  'mushroom1',
  'mushroom2',
  'mushroom3',
  'mushroom4',
  'mushroom5',
  'mushroom6',
  'mushroom7',
  'mushroom8',
  'mushroom9',
  'mushroom10',
  'mushroom11',
];

import type { MarauderKind } from '../../data/frontier';

/** Where a file of public/art is served from (Vite's base path, then art/). */
export function artUrl(path: string): string {
  return `${import.meta.env.BASE_URL}art/${path}`;
}

/** The icons that have loaded, ready to draw. */
const loaded = new Map<IconName, HTMLImageElement>();
/**
 * Walk-cycle sprite sheets (owner, on the encounters build: "If we could do
 * movement sprites that would be awesome"): the file in public/art/sprites,
 * a grid of square frames, 4 across. Each row is one way of walking; the
 * character faces right in the side rows and is mirrored to walk left.
 */
const SPRITES = {
  // Four marauders (owner: "a few versions of the marauders sprites so there
  // are different looking marauders"). Each sheet's rows (SPRITE_ROWS.marauder):
  // walking (side), walking away (back), walking with loot (side), walking
  // towards you (front),
  // then the battle rows (owner: "We need battle sprites for each sprite
  // sets. Including defeat sprites"): attacking, on guard, hit, defeated.
  marauder1: { file: 'marauder-1', frames: 4, rows: 8 },
  marauder2: { file: 'marauder-2', frames: 4, rows: 8 },
  marauder3: { file: 'marauder-3', frames: 4, rows: 8 },
  marauder4: { file: 'marauder-4', frames: 4, rows: 8 },
  // The cave troll (owner, on build 373: "Let's have cave trolls"): the
  // marauders' eight rows. Its "loot" row is its walk again: it carries
  // nothing off. Made with the owner's Gemini key, as the dragons' hit rows.
  troll: { file: 'troll', frames: 4, rows: 8 },
  // The defenders (owner: "The defenders need sprites too"), for the troops
  // of the encounters plan: a guard, an archer, a knight and a guard dog
  // (owner: "knights, dogs, guards, archers"). Rows (SPRITE_ROWS.defender):
  // on guard, walking (side), walking away, walking towards you, attacking,
  // a second attack (shield bash, kneeling shot, thrust; the dog's bark),
  // hit, defeated, and wounded (resting with a bandage).
  guard: { file: 'guard', frames: 4, rows: 9 },
  archer: { file: 'archer', frames: 4, rows: 9 },
  knight: { file: 'knight', frames: 4, rows: 9 },
  dog: { file: 'dog', frames: 4, rows: 9 },
  // Four dragons ("Same for dragons"), seen from above with the head down the
  // picture. Rows 0 to 3: each dragon's wing beat; 4 to 7: it opens its jaws
  // to breathe (no flame: that is `breath`); 8 to 11: its defeat; 12 to 15:
  // it takes a hit and shakes it off (owner, on build 367: "Let's build the
  // new sprites"; made here with the owner's Gemini key from the sheet's own
  // dragons)
  // (SPRITE_ROWS.dragon gives the first row of each set).
  dragons: { file: 'dragons', frames: 4, rows: 16 },
  // The dragons' breath, apart from the dragon (owner: "Maybe we make the
  // dragon fire a separate sprite so it can have its own movement"). It blows
  // down the picture from the top centre of its frame, where the mouth is.
  // Rows (SPRITE_ROWS.breath): fire catching, fire roaring (a loop), frost
  // catching, frost blowing (a loop).
  breath: { file: 'breath', frames: 4, rows: 4 },
} as const;

/** Which row of a sheet is which animation. */
export const SPRITE_ROWS = {
  marauder: { side: 0, back: 1, loot: 2, front: 3, attack: 4, guard: 5, hit: 6, defeat: 7 },
  defender: {
    guard: 0,
    side: 1,
    back: 2,
    front: 3,
    attack: 4,
    attack2: 5,
    hit: 6,
    defeat: 7,
    wounded: 8,
  },
  dragon: { fly: 0, breath: 4, defeat: 8, hit: 12 },
  breath: { fireStart: 0, fire: 1, frostStart: 2, frost: 3 },
} as const;

/**
 * The marauders' pictures, one for each kind (FRONTIER_MARAUDER_KINDS): the
 * hooded thief, the raider in the red scarf, the bearded brute, the captain
 * in the hat. (`Record<A, B>` is TypeScript for a dict with exactly the keys A.)
 */
export const MARAUDER_LOOKS: Record<MarauderKind, SpriteName> = {
  thief: 'marauder1',
  brute: 'marauder2',
  raider: 'marauder3',
  captain: 'marauder4',
  // The cave troll (owner, on build 373): its own sheet, with the marauders' rows.
  troll: 'troll',
};
/** How many dragon looks the `dragons` sheet has: each dragon keeps one, by its number. */
export const DRAGON_LOOKS = 4;
/** Which dragon look breathes frost (the blue one); the others breathe fire. */
export const FROST_DRAGON_LOOK = 3;

export type SpriteName = keyof typeof SPRITES;

const sprites = new Map<SpriteName, HTMLImageElement>();
let spritesStarted = false;

/** Start loading the sprite sheets (once); `onChange` is called as each loads. */
export function loadSprites(onChange: () => void): void {
  if (spritesStarted) return;
  spritesStarted = true;
  for (const name of Object.keys(SPRITES) as SpriteName[]) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = (): void => {
      sprites.set(name, img);
      onChange();
    };
    img.src = artUrl(`sprites/${SPRITES[name].file}.webp`);
  }
}

/**
 * Draw frame `frame` of row `row` of sprite sheet `name`, centred on
 * (cx, cy), `size` pixels across, mirrored left to right if `mirror`.
 * Returns whether it drew (false until the sheet has loaded).
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: SpriteName,
  row: number,
  frame: number,
  cx: number,
  cy: number,
  size: number,
  mirror: boolean,
): boolean {
  const img = sprites.get(name);
  if (img === undefined) return false;
  const sheet = SPRITES[name];
  const cell = img.width / sheet.frames;
  const col = ((frame % sheet.frames) + sheet.frames) % sheet.frames;
  ctx.save();
  ctx.translate(cx, cy);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(img, col * cell, row * cell, cell, cell, -size / 2, -size / 2, size, size);
  ctx.restore();
  return true;
}

/** True once every icon has loaded or failed: nothing more will change. */
let settled = false;

/**
 * Start loading the map's icons (once). `onChange` is called each time one
 * has loaded, so the map can be drawn again with it, and once more when all
 * are done. Safe to call again: a later call only adds its `onChange`.
 */
const listeners: (() => void)[] = [];
let started = false;
export function loadIcons(onChange: () => void): void {
  listeners.push(onChange);
  if (started) return;
  started = true;
  const names = Object.keys(ICONS) as IconName[];
  let pending = names.length;
  const done = (): void => {
    pending -= 1;
    if (pending === 0) settled = true;
    for (const tell of listeners) tell();
  };
  for (const name of names) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = (): void => {
      loaded.set(name, img);
      done();
    };
    img.onerror = done; // the code's own drawing stays
    img.src = artUrl(`icons/${ICONS[name]}.webp`);
  }
}

/** True once every icon has loaded or failed (for the tests: the map's picture will not change again for art). */
export function iconsSettled(): boolean {
  return settled;
}

/**
 * Draw icon `name` centred on (cx, cy), `size` pixels across, if it has
 * loaded. Returns whether it drew, so the caller can fall back to its own drawing.
 */
export function drawIcon(
  ctx: CanvasRenderingContext2D,
  name: IconName,
  cx: number,
  cy: number,
  size: number,
): boolean {
  const img = loaded.get(name);
  if (img === undefined) return false;
  ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
  return true;
}
