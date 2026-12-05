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
  sheep1: 'sheep-1',
  sheep2: 'sheep-2',
  sheep3: 'sheep-3',
  sheep4: 'sheep-4',
  sheep5: 'sheep-5',
  sheep6: 'sheep-6',
  sheep7: 'sheep-7',
  sheep8: 'sheep-8',
  lantern: 'lantern',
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

/** Where a file of public/art is served from (Vite's base path, then art/). */
export function artUrl(path: string): string {
  return `${import.meta.env.BASE_URL}art/${path}`;
}

/** The icons that have loaded, ready to draw. */
const loaded = new Map<IconName, HTMLImageElement>();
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
