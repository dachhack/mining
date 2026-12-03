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
  camp: 'camp',
  deepCamp: 'deep-camp',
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
  sheep: 'sheep',
} as const;

export type IconName = keyof typeof ICONS;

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
