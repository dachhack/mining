// A fully revealed map stays quick (owner, after the playtest of 8842e83:
// "The game starts to slow down when the full map is revealed").
//
// Every square lit, zoomed out to the whole map. The ground (blocks,
// plants, fog, the lit edge) is drawn into an offscreen canvas and copied
// each frame; a tap draws it again only around the square that changed, and
// the frames of the tap's cue draw none of it. These tests count those
// draws (the canvas's data-ground-draws and data-ground-drawn), so the
// slowdown cannot come back unnoticed, and check that drawing a part gives
// exactly what drawing it all does.
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { createFrontier, frontierAct, previewTap, saveFrontier } from '../../src/engine';
import { seenWith } from '../../src/engine/frontier/camps';
import type { FrontierState } from '../../src/engine';

test.use({ viewport: { width: 390, height: 844 } });

/** Where the game keeps its run (`RUN_KEY` in src/app/lab/campScreen.ts). */
const RUN_KEY = 'mining-game.run';

/** Seed 110 with five level-3 camps that light the whole 32 x 32 map. */
function revealedWorld(): FrontierState {
  const start = createFrontier(110);
  const size = start.cube.size;
  const first = start.camps[0] ?? {
    id: 1,
    x: 16,
    y: 16,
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
  };
  const camps = [
    { ...first, level: 3 },
    {
      id: 2,
      x: 6,
      y: 6,
      level: 3,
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
    {
      id: 3,
      x: 25,
      y: 6,
      level: 3,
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
    {
      id: 4,
      x: 6,
      y: 25,
      level: 3,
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
    {
      id: 5,
      x: 25,
      y: 25,
      level: 3,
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
  ];
  const seen = seenWith(new Array<boolean>(size.x * size.y).fill(true), camps, size.x, size.y);
  return { ...start, camps, nextCampId: 6, seen };
}

/** Open the game on `state`, zoomed out to the whole map. */
async function openRevealed(page: Page, state: FrontierState): Promise<Locator> {
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-shown', String(32 * 32));
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 20; i += 1) await page.mouse.wheel(0, 400);
  await expect(canvas).toHaveAttribute('data-cells', '32');
  // The ground is drawn whole once the zoom has stopped: wait for that.
  await page.waitForTimeout(400);
  return canvas;
}

/** A square where a tap takes or mines something, as near the middle of the map as can be. */
function usefulSquare(state: FrontierState): { x: number; y: number } {
  for (let d = 0; d < 16; d += 1) {
    for (let dy = -d; dy <= d; dy += 1) {
      for (let dx = -d; dx <= d; dx += 1) {
        const x = 16 + dx;
        const y = 16 + dy;
        const kind = previewTap(state, x, y).kind;
        if (kind === 'mined' || kind === 'harvested') return { x, y };
      }
    }
  }
  throw new Error('no useful square');
}

/** Tap square (x, y) of the map as it is on screen now. */
async function tapSquare(page: Page, canvas: Locator, x: number, y: number): Promise<void> {
  const data = await canvas.evaluate((el) => ({ ...(el as HTMLElement).dataset }));
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  const c = Number(data['cellPx']);
  await page.touchscreen.tap(
    box.x + (x - Number(data['camX']) + 0.5) * c,
    box.y + (y - Number(data['camY']) + 0.5) * c,
  );
}

const groundDraws = async (canvas: Locator): Promise<number> =>
  Number(await canvas.getAttribute('data-ground-draws'));

test('a fully revealed map: a tap draws the ground once, around the square only, and its cue frames none', async ({
  page,
}) => {
  const state = revealedWorld();
  const canvas = await openRevealed(page, state);
  const square = usefulSquare(state);
  const before = await groundDraws(canvas);
  await tapSquare(page, canvas, square.x, square.y);
  await expect(canvas).toHaveAttribute('data-last-tap', new RegExp(`${square.x},${square.y}$`));
  await expect.poll(() => groundDraws(canvas)).toBe(before + 1);
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'part');
  // The cue after the tap runs for a while: its frames copy the ground and draw nothing else of it.
  await page.waitForTimeout(1500);
  expect(await groundDraws(canvas)).toBe(before + 1);
});

test('a fully revealed map: drawing the ground around a tap gives the same picture as drawing it all', async ({
  page,
}) => {
  const state = revealedWorld();
  const canvas = await openRevealed(page, state);
  // The whole ground drawn again after a size change and back, as it will
  // be below, so both pictures have been through the same resizes (the
  // canvas's last pixel column can round differently after one).
  await page.setViewportSize({ width: 391, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  // Eight taps, each drawing a part of the ground (the part is 7 x 7
  // squares since the still-picture change; it was 13 x 13).
  let world = state;
  for (let k = 0; k < 8; k += 1) {
    const square = usefulSquare(world);
    const before = await groundDraws(canvas);
    await tapSquare(page, canvas, square.x, square.y);
    // (More than one draw for a tap happens when its outcome also changes
    // the map a frame later; the test above counts the usual single draw.)
    await expect.poll(() => groundDraws(canvas)).toBeGreaterThan(before);
    await expect(canvas).toHaveAttribute('data-ground-drawn', 'part');
    // The same tap in the model, so the next one is chosen from the world as it is now.
    world = frontierAct(world, { kind: 'tap', x: square.x, y: square.y }).state;
  }
  // The cues end: wait for the map to say so (a fixed wait was too short on
  // a busy machine, and the two pictures then differed by a fading cue).
  await expect(canvas).toHaveAttribute('data-effects', '0');
  await page.waitForTimeout(300);
  // The cues' frames copied the kept picture of what stands still (the
  // ground, animals, camps) instead of drawing it again: the picture
  // compared below came through that copy.
  expect(Number(await canvas.getAttribute('data-still-copies'))).toBeGreaterThan(8);
  // Keep the canvas's pixels in the page, to compare them there.
  const keep = (): Promise<void> =>
    canvas.evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const ctx = c.getContext('2d');
      if (ctx === null) throw new Error('no 2D context');
      const store = window as unknown as { kept?: ImageData[] };
      store.kept = [...(store.kept ?? []), ctx.getImageData(0, 0, c.width, c.height)];
    });
  await keep(); // the ground drawn in parts
  // A new canvas size draws the whole ground again; back to the old size, again.
  await page.setViewportSize({ width: 391, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.waitForTimeout(300);
  await keep(); // the ground drawn all at once
  // The same picture. Chromium's rasteriser rounds some pixels of a clipped
  // draw a little differently (at most 4 levels in 255 when this was
  // written): allowed. A square drawn wrong or missed would change a
  // thousand pixels or more, by far more.
  const diff = await page.evaluate(() => {
    const kept = (window as unknown as { kept: ImageData[] }).kept;
    const a = kept[0]?.data ?? new Uint8ClampedArray();
    const b = kept[1]?.data ?? new Uint8ClampedArray();
    let off = 0; // pixels more than 2 levels off
    let most = 0;
    for (let i = 0; i < a.length; i += 4) {
      let worst = 0;
      for (let k = 0; k < 3; k += 1)
        worst = Math.max(worst, Math.abs((a[i + k] ?? 0) - (b[i + k] ?? 0)));
      if (worst > 2) off += 1;
      most = Math.max(most, worst);
    }
    return { off, most, total: a.length / 4, same: a.length === b.length };
  });
  expect(diff.same).toBe(true);
  // With eight taps, about ten pixels on the clips' edges are off by up to
  // 10 to 20 levels (measured the same with the old, wider part): a few
  // pixels, never a square's worth.
  expect(diff.most).toBeLessThanOrEqual(32);
  expect(diff.off).toBeLessThan(200);
});

test('a fully revealed map: a short pan draws no ground until it stops, then draws it once', async ({
  page,
}) => {
  const state = revealedWorld();
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-shown', String(32 * 32));
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  const before = await groundDraws(canvas);
  const camX = await canvas.getAttribute('data-cam-x');
  // A drag of 100 px, in steps: the ground is shifted, not drawn again.
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) await page.mouse.move(x - i * 10, y);
  expect(await canvas.getAttribute('data-cam-x')).not.toBe(camX);
  expect(await groundDraws(canvas)).toBe(before);
  await page.mouse.up();
  // Once it has stopped, the ground is brought to where it stopped, once:
  // shifted, with only the strip the shift bared drawn (owner, on build 377:
  // "Game is slowing down again on the full map").
  await expect.poll(() => groundDraws(canvas)).toBe(before + 1);
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'strip');
  await page.waitForTimeout(500);
  expect(await groundDraws(canvas)).toBe(before + 1);
});

test('a fully revealed map: a long pan draws strips, and gives the same picture as drawing it all', async ({
  page,
}) => {
  const state = revealedWorld();
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-shown', String(32 * 32));
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  // The same resizes before both pictures (see the test of taps above).
  await page.setViewportSize({ width: 391, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  // A drag up and to the left, then partly back: further than the ground's
  // spare margin both ways, so strips are drawn down a side and along an
  // edge, several times, and never the whole ground.
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const before = await groundDraws(canvas);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 40; i += 1) {
    await page.mouse.move(x - i * 7, y - i * 9);
    // Once the ground has been drawn again, it was never all of it.
    if ((await groundDraws(canvas)) > before) {
      expect(await canvas.getAttribute('data-ground-drawn')).toBe('strip');
    }
  }
  for (let i = 1; i <= 20; i += 1) await page.mouse.move(x - 280 + i * 5, y - 360 + i * 11);
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(await groundDraws(canvas)).toBeGreaterThan(before + 1);
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'strip');
  const keep = (): Promise<void> =>
    canvas.evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const ctx = c.getContext('2d');
      if (ctx === null) throw new Error('no 2D context');
      const store = window as unknown as { kept?: ImageData[] };
      store.kept = [...(store.kept ?? []), ctx.getImageData(0, 0, c.width, c.height)];
    });
  await keep(); // the ground shifted, with strips drawn
  await page.setViewportSize({ width: 391, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.waitForTimeout(300);
  await keep(); // the ground drawn all at once
  // The shifted ground rests up to half a device pixel from where a whole
  // drawing puts it, so edges are smoothed a little differently: the two
  // pictures are compared as the mean colour of each 8 x 8 block of pixels.
  const diff = await page.evaluate(() => {
    const kept = (window as unknown as { kept: ImageData[] }).kept;
    const first = kept[0];
    const second = kept[1];
    if (first === undefined || second === undefined) return { off: -1, blocks: 0, same: false };
    const same = first.width === second.width && first.height === second.height;
    const block = 8;
    let off = 0; // blocks whose mean colour differs by more than 40 levels in 255
    let blocks = 0;
    for (let by = 0; by + block <= first.height; by += block) {
      for (let bx = 0; bx + block <= first.width; bx += block) {
        const sums = [0, 0, 0];
        for (let y = by; y < by + block; y += 1) {
          for (let x = bx; x < bx + block; x += 1) {
            const i = 4 * (x + first.width * y);
            for (let k = 0; k < 3; k += 1) {
              sums[k] = (sums[k] ?? 0) + (first.data[i + k] ?? 0) - (second.data[i + k] ?? 0);
            }
          }
        }
        blocks += 1;
        if (sums.some((sum) => Math.abs(sum) / (block * block) > 40)) off += 1;
      }
    }
    return { off, blocks, same };
  });
  expect(diff.same).toBe(true);
  expect(diff.blocks).toBeGreaterThan(1000);
  // Measured: no block more than 25 levels off. A strip missed, or drawn in
  // the wrong place, would put hundreds of blocks far off.
  expect(diff.off).toBeLessThan(5);
});

test('a fully revealed map: a zoom draws no ground until it stops, then draws it all once', async ({
  page,
}) => {
  // Owner's performance log of build 381: every stall was at a change of
  // zoom, where each frame of a pinch drew the whole ground. Now the kept
  // ground is copied stretched while the zoom goes on.
  const state = revealedWorld();
  const canvas = await openRevealed(page, state);
  // A size change and back first, as below, so both pictures compared at
  // the end have been through the same resizes.
  await page.setViewportSize({ width: 391, height: 844 });
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400); // the ground has settled
  // Eight small steps of the wheel, one after another with no pause: in all
  // the map goes from 32 squares across to about 24.
  const during = await canvas.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const before = Number((el as HTMLElement).dataset['groundDraws']);
    for (let i = 0; i < 8; i += 1) {
      el.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: -24,
          clientX: box.left + box.width / 2,
          clientY: box.top + box.height / 2,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
    return {
      before,
      after: Number((el as HTMLElement).dataset['groundDraws']),
      cells: Number((el as HTMLElement).dataset['cells']),
    };
  });
  expect(during.cells).toBeLessThan(30);
  expect(during.cells).toBeGreaterThan(20);
  // Eight frames at eight zooms, and no ground drawn.
  expect(during.after).toBe(during.before);
  // Once it has stopped, the ground is drawn whole for the new zoom, once.
  await expect.poll(() => groundDraws(canvas)).toBe(during.before + 1);
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  await page.waitForTimeout(500);
  expect(await groundDraws(canvas)).toBe(during.before + 1);
  // And it is the picture a whole drawing gives: the same after a size
  // change and back, which draws it all again.
  const keep = (): Promise<void> =>
    canvas.evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const ctx = c.getContext('2d');
      if (ctx === null) throw new Error('no 2D context');
      const store = window as unknown as { kept?: ImageData[] };
      store.kept = [...(store.kept ?? []), ctx.getImageData(0, 0, c.width, c.height)];
    });
  await keep(); // after the zoom
  await page.setViewportSize({ width: 391, height: 844 });
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await keep(); // drawn all again
  const off = await page.evaluate(() => {
    const kept = (window as unknown as { kept: ImageData[] }).kept;
    const a = kept[0]?.data ?? new Uint8ClampedArray();
    const b = kept[1]?.data ?? new Uint8ClampedArray();
    let count = 0; // pixels more than 2 levels off
    for (let i = 0; i < a.length; i += 4) {
      let worst = 0;
      for (let k = 0; k < 3; k += 1)
        worst = Math.max(worst, Math.abs((a[i + k] ?? 0) - (b[i + k] ?? 0)));
      if (worst > 2) count += 1;
    }
    return a.length === b.length && a.length > 0 ? count : -1;
  });
  expect(off).toBeGreaterThanOrEqual(0);
  expect(off).toBeLessThan(200);
});

test('a fully revealed map: zooming out leaves no part of the view without ground', async ({
  page,
}) => {
  // Owner, on build 383: "It jumps when zooming out now." The ground kept
  // from before the zoom, copied smaller, no longer reached the edges of the
  // view: a blank band showed there until the zoom stopped, then the ground
  // jumped in.
  const state = revealedWorld();
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-shown', String(32 * 32));
  await page.waitForTimeout(500);
  // Six steps out with the pointer up and to the left, with no pause, and the
  // picture read at once: the frame as it is in the middle of the zoom.
  const grab = (steps: number): Promise<void> =>
    canvas.evaluate((el, count) => {
      const c = el as HTMLCanvasElement;
      const box = c.getBoundingClientRect();
      for (let i = 0; i < count; i += 1) {
        c.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY: 60,
            clientX: box.left + box.width * 0.3,
            clientY: box.top + box.height * 0.3,
            bubbles: true,
            cancelable: true,
          }),
        );
      }
      const ctx = c.getContext('2d');
      if (ctx === null) throw new Error('no 2D context');
      const store = window as unknown as { kept?: ImageData[] };
      store.kept = [...(store.kept ?? []), ctx.getImageData(0, 0, c.width, c.height)];
    }, steps);
  const cellsBefore = Number(await canvas.getAttribute('data-cells'));
  await grab(6); // in the middle of the zoom
  expect(Number(await canvas.getAttribute('data-cells'))).toBeGreaterThan(cellsBefore * 1.3);
  await page.waitForTimeout(500);
  await grab(0); // once it has stopped: the ground drawn whole
  await expect(canvas).toHaveAttribute('data-ground-drawn', 'all');
  // The two as the mean colour of 8 x 8 blocks: in the middle of the zoom
  // the ground is a little soft, so edges differ some, but no block is
  // blank where the finished picture has ground.
  const diff = await page.evaluate(() => {
    const kept = (window as unknown as { kept: ImageData[] }).kept;
    const first = kept[0];
    const second = kept[1];
    if (first === undefined || second === undefined) return { off: -1, blocks: 0 };
    if (first.width !== second.width || first.height !== second.height)
      return { off: -1, blocks: 0 };
    const block = 8;
    let off = 0; // blocks whose mean colour differs by more than 60 levels in 255
    let blocks = 0;
    for (let by = 0; by + block <= first.height; by += block) {
      for (let bx = 0; bx + block <= first.width; bx += block) {
        const sums = [0, 0, 0];
        for (let y = by; y < by + block; y += 1) {
          for (let x = bx; x < bx + block; x += 1) {
            const i = 4 * (x + first.width * y);
            for (let k = 0; k < 3; k += 1) {
              sums[k] = (sums[k] ?? 0) + (first.data[i + k] ?? 0) - (second.data[i + k] ?? 0);
            }
          }
        }
        blocks += 1;
        if (sums.some((sum) => Math.abs(sum) / (block * block) > 60)) off += 1;
      }
    }
    return { off, blocks };
  });
  expect(diff.blocks).toBeGreaterThan(1000);
  expect(diff.off).toBeGreaterThanOrEqual(0);
  // Under 1 block in 100 (a blank band was about 1 in 10).
  expect(diff.off).toBeLessThan(diff.blocks / 100);
});

test('a fully revealed map: sliding the bars off and back draws no ground', async ({ page }) => {
  // The ground is kept from the page's top down, so the map-alone view (and
  // the map alone while it is moved) only shifts the picture. Large text makes
  // the bars tall: the slide is then further than the ground's spare margin.
  const state = revealedWorld();
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  await page.addStyleTag({ content: 'html { font-size: 150%; }' });
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-shown', String(32 * 32));
  await page.waitForTimeout(500);
  const before = await groundDraws(canvas);
  const height = (await canvas.boundingBox())?.height ?? 0;
  // The ⛶ button's class, set by hand: the button itself is not shown in this world.
  const slide = (): Promise<boolean> =>
    page.getByTestId('lab2').evaluate((el) => el.classList.toggle('lab2-wide'));
  await slide();
  await expect.poll(async () => (await canvas.boundingBox())?.height ?? 0).toBeGreaterThan(height);
  await page.waitForTimeout(500);
  expect(await groundDraws(canvas)).toBe(before);
  await slide();
  await expect.poll(async () => (await canvas.boundingBox())?.height ?? 0).toBe(height);
  await page.waitForTimeout(500);
  expect(await groundDraws(canvas)).toBe(before);
});

test('a tap on a full map updates the counter in place: no chip is built again', async ({
  page,
}) => {
  // Owner, after the 0.28.0 build: "The game still slows down when the map is
  // full. There is a delay from when you tap to the message and the block
  // disappears." Building every chip and drawing every icon again on each tap
  // was a large part of a tap's time; now only the numbers change.
  const state: FrontierState = {
    ...revealedWorld(),
    inventory: new Map([
      ['wood', 5],
      ['grass', 5],
      ['apple', 5],
      ['stone', 5],
      ['clay', 5],
    ]),
  };
  const canvas = await openRevealed(page, state);
  // Mark every chip that stands.
  const counter = page.getByTestId('lab-counter');
  await counter.evaluate((el) => {
    for (const chip of Array.from(el.children)) (chip as HTMLElement).dataset['kept'] = 'yes';
  });
  const before = await counter.evaluate((el) => el.children.length);
  // A tap that gathers or digs: something the store already holds.
  let world = state;
  for (let k = 0; k < 3; k += 1) {
    const square = usefulSquare(world);
    const draws = await groundDraws(canvas);
    await tapSquare(page, canvas, square.x, square.y);
    await expect.poll(() => groundDraws(canvas)).toBe(draws + 1);
    world = frontierAct(world, { kind: 'tap', x: square.x, y: square.y }).state;
  }
  // The same chips, with the new numbers.
  const after = await counter.evaluate((el) => ({
    n: el.children.length,
    kept: Array.from(el.children).filter((c) => (c as HTMLElement).dataset['kept'] === 'yes')
      .length,
  }));
  expect(after.n).toBe(before);
  expect(after.kept).toBe(before);
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', String(world.mined));
  for (const item of ['wood', 'grass', 'apple', 'stone', 'clay']) {
    await expect(page.getByTestId(`lab-res-${item}`)).toHaveAttribute(
      'data-count',
      String(world.inventory.get(item) ?? 0),
    );
  }
});
