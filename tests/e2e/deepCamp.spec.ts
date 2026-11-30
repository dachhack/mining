// Progression PR 6 (docs/plans/progression-phases.md, section 2.4): holding a
// camp kit, the camp tool switches to a deep camp, which is placed on deep
// ground for the kit, wood and stone, and whose panel says it is never
// upgraded.
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { BLOCKS } from '../../src/data';
import { FRONTIER_DEEP_CAMP } from '../../src/data/frontier';
import { createFrontier, footprintOf, placeRefusal, saveFrontier } from '../../src/engine';
import { NO_FEATURE } from '../../src/engine/frontier/state';
import { cellIndex } from '../../src/engine/state';
import type { FrontierState } from '../../src/engine';

test.use({ viewport: { width: 390, height: 844 } });

const RUN_KEY = 'mining-game.run';

async function openGame(page: Page, state: FrontierState): Promise<Locator> {
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-camps', '1');
  return canvas;
}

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

test('switch the camp tool to a deep camp, place it, and open its panel', async ({ page }) => {
  // Seed 110, with a 3 x 3 patch east of the first camp dug to the deep
  // camp's least depth (FRONTIER_DEEP_CAMP.minDepth): digging it there on the
  // page would take hundreds of taps.
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const kit = new Map([
    ['campKit', 1],
    ['wood', 20],
    ['stone', 20],
  ]);
  let state: FrontierState | null = null;
  let spot: { x: number; y: number } | null = null;
  for (let d = 4; d < 8 && spot === null; d += 1) {
    const at = { x: camp.x + d, y: camp.y };
    const blocks = start.cube.blocks.slice();
    for (const sq of footprintOf(at.x, at.y)) {
      for (let z = 0; z < FRONTIER_DEEP_CAMP.minDepth; z += 1) {
        blocks[cellIndex(start.cube.size, { ...sq, z })] = BLOCKS.air.code;
      }
    }
    const dug: FrontierState = { ...start, cube: { ...start.cube, blocks }, inventory: kit };
    if (placeRefusal(dug, at.x, at.y, true) === null) {
      state = dug;
      spot = at;
    }
  }
  if (state === null || spot === null)
    throw new Error('no place for a deep camp near the first camp');
  const canvas = await openGame(page, state);

  await page.getByTestId('lab2-place-tool').click();

  await page.getByTestId('lab2-camp-tool').click();
  await page.getByTestId('lab2-place-deep').click();
  await expect(page.getByTestId('lab2-place-deep')).toHaveAttribute('aria-pressed', 'true');
  await tapSquare(page, canvas, spot.x, spot.y);
  await expect(page.getByTestId('lab2-place-confirm')).toHaveText('Place deep');
  await page.getByTestId('lab2-place-confirm').click();
  await expect(canvas).toHaveAttribute('data-camps', '2');
  await expect(page.getByTestId('lab-hint')).toContainText('Deep camp placed');
  await tapSquare(page, canvas, spot.x, spot.y);
  await expect(page.getByTestId('lab2-camp-title')).toContainText('Deep camp 2');
  await expect(page.getByTestId('lab2-camp-next')).toHaveText('A deep camp is never upgraded.');
});

test('the recipe book lists the deep camp as a camp of its own; its pin opens the camp tool switched to it', async ({
  page,
}) => {
  await openGame(page, { ...createFrontier(110), inventory: new Map([['campKit', 1]]) });
  await page.getByTestId('lab2-book').click();
  await expect(page.getByTestId('lab2-recipe-deep-camp')).toContainText('Deep camp');
  await expect(page.getByTestId('lab2-recipe-deep-camp-campKit')).toContainText('1/1');
  await expect(page.getByTestId('lab2-recipe-does-deep-camp')).toContainText('never upgraded');
  await page.getByTestId('lab2-recipe-pin-deep-camp').click();
  await page.getByTestId('lab2-book-close').click();
  await page.getByTestId('lab2-pin-deep-camp').getByRole('button').first().click();
  await expect(page.getByTestId('lab2-tray')).toHaveAttribute('data-mode', 'placing');
  await expect(page.getByTestId('lab2-place-deep')).toHaveAttribute('aria-pressed', 'true');
});

test('choosing a deep camp’s spot: a long press chooses it too, and the panel’s words are not cut off', async ({
  page,
}) => {
  // Owner, after the 0.29.0 build: "Can't place the deep camp". A press held
  // a little long started a dig preview, not the choice; and the panel's one
  // line cut its explanation off ("... its concrete foundation d…").
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const blocks = start.cube.blocks.slice();
  // A 3 x 3 east of the camp dug to the deep camp's least depth; nothing grows nearby.
  const deep = { x: camp.x + 5, y: camp.y };
  for (const sq of footprintOf(deep.x, deep.y)) {
    for (let z = 0; z < FRONTIER_DEEP_CAMP.minDepth; z += 1) {
      blocks[cellIndex(start.cube.size, { ...sq, z })] = BLOCKS.air.code;
    }
  }
  const state: FrontierState = {
    ...start,
    features: start.features.map(() => NO_FEATURE),
    animals: [],
    cube: { ...start.cube, blocks },
    inventory: new Map([
      ['campKit', 1],
      ['wood', 20],
      ['stone', 20],
    ]),
  };
  expect(placeRefusal(state, deep.x, deep.y, true)).toBe(null);
  const canvas = await openGame(page, state);
  await page.getByTestId('lab2-place-tool').click();
  await page.getByTestId('lab2-camp-tool').click();
  await page.getByTestId('lab2-place-deep').click();
  const line = page.getByTestId('lab2-place-line');
  const hint = page.getByTestId('lab-hint');
  const fits = (): Promise<boolean> =>
    line.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight);
  // Before a spot is chosen: what to do, said for a deep camp, all of it readable.
  await expect(hint).toContainText(`depth ${FRONTIER_DEEP_CAMP.minDepth}`);
  expect(await fits()).toBe(true);

  // A spot on the surface: refused, and the line says how deep it is and what is needed.
  const shallow = { x: camp.x - 4, y: camp.y };
  await tapSquare(page, canvas, shallow.x, shallow.y);
  await expect(canvas).toHaveAttribute('data-target', `${shallow.x},${shallow.y}`);
  await expect(line).toContainText('Too shallow');
  await expect(line).toContainText(`depth ${FRONTIER_DEEP_CAMP.minDepth}`);
  expect(await fits()).toBe(true);
  await expect(page.getByTestId('lab2-place-confirm')).toBeDisabled();

  // A long press on the deep patch chooses it: no dig preview, nothing dug.
  const data = await canvas.evaluate((el) => ({ ...(el as HTMLElement).dataset }));
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  const c = Number(data['cellPx']);
  await page.mouse.move(
    box.x + (deep.x - Number(data['camX']) + 0.5) * c,
    box.y + (deep.y - Number(data['camY']) + 0.5) * c,
  );
  await page.mouse.down();
  await page.waitForTimeout(800);
  await expect(canvas).toHaveAttribute('data-target', `${deep.x},${deep.y}`);
  // No dig preview: the attribute is empty, or was never written.
  expect((await canvas.getAttribute('data-dig-preview')) ?? '').toBe('');
  await page.mouse.up();
  await expect(canvas).toHaveAttribute('data-target', `${deep.x},${deep.y}`);
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', '0');
  await expect(hint).toContainText('Tap Place deep');
  expect(await fits()).toBe(true);
  await page.getByTestId('lab2-place-confirm').click();
  await expect(canvas).toHaveAttribute('data-camps', '2');
});
