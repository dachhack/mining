// Miners (owner, after the 0.20.0 build): with 2 or more, a long press digs
// every diggable square of the 3 x 3 round it; and a tap on a planted
// sapling pulls it up without digging.
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { FRONTIER_BLAST, FRONTIER_MINERS, FRONTIER_PEN } from '../../src/data/frontier';
import {
  blastPlan,
  createFrontier,
  digAreaPlan,
  plant,
  previewTap,
  prospects,
  saveFrontier,
} from '../../src/engine';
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

async function pointOf(canvas: Locator, x: number, y: number): Promise<{ x: number; y: number }> {
  const data = await canvas.evaluate((el) => ({ ...(el as HTMLElement).dataset }));
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  const c = Number(data['cellPx']);
  return {
    x: box.x + (x - Number(data['camX']) + 0.5) * c,
    y: box.y + (y - Number(data['camY']) + 0.5) * c,
  };
}

test('with 2 miners, a long press digs the 3 x 3 round the square, for at most 7 taps', async ({
  page,
}) => {
  const start: FrontierState = {
    ...createFrontier(110),
    inventory: new Map([[FRONTIER_MINERS.item, 2]]),
  };
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  // The lit square near the camp whose 3 x 3 has the most to dig.
  let best: { x: number; y: number; n: number } | null = null;
  for (let dy = -6; dy <= 6; dy += 1) {
    for (let dx = -6; dx <= 6; dx += 1) {
      const x = camp.x + dx;
      const y = camp.y + dy;
      if (previewTap(start, x, y).kind !== 'mined') continue;
      const n = digAreaPlan(start, x, y).dug.length;
      if (best === null || n > best.n) best = { x, y, n };
    }
  }
  if (best === null || best.n < 4) throw new Error('a 3 x 3 with 4 or more squares to dig');
  // The miners' cap with 2 is 7 taps (engine 0.60.0; it was 4): the press costs the lesser.
  const cost = digAreaPlan(start, best.x, best.y).cost;
  expect(cost).toBeLessThanOrEqual(7);
  const canvas = await openGame(page, start);
  const taps = Number(await page.getByTestId('lab2-hud').getAttribute('data-taps'));
  const at = await pointOf(canvas, best.x, best.y);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', String(best.n));
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-taps', String(taps - cost));
  // (The press gathers what is on the surface round it too, since engine
  // 0.32.0; the miners' cap covers the whole press.)
  await expect(page.getByTestId('lab-hint')).toContainText(`dug ${best.n} squares`);
  await expect(page.getByTestId('lab-hint')).toContainText(`for ${cost} taps`);
  // Not the camp tool.
  await expect(page.getByTestId('lab2-tray')).not.toHaveAttribute('data-mode', 'placing');
});

test('a long press dragged sizes the dig: the rectangle from the held square to the finger', async ({
  page,
}) => {
  // Owner, after the 0.59.0 build: "Let's let the user select the size mined
  // with long press"; asked, "Drag to size".
  const start: FrontierState = {
    ...createFrontier(110),
    inventory: new Map([[FRONTIER_MINERS.item, 2]]),
  };
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  // A held square near the camp whose 4 x 2 to the south-east has the most to dig.
  let best: { x: number; y: number; n: number } | null = null;
  for (let dy = -6; dy <= 5; dy += 1) {
    for (let dx = -6; dx <= 3; dx += 1) {
      const x = camp.x + dx;
      const y = camp.y + dy;
      const n = digAreaPlan(start, x, y, { x: x + 3, y: y + 1 }).dug.length;
      if (best === null || n > best.n) best = { x, y, n };
    }
  }
  if (best === null || best.n < 4) throw new Error('a 4 x 2 with 4 or more squares to dig');
  const to = { x: best.x + 3, y: best.y + 1 };
  const plan = digAreaPlan(start, best.x, best.y, to);
  const canvas = await openGame(page, start);
  const taps = Number(await page.getByTestId('lab2-hud').getAttribute('data-taps'));
  const at = await pointOf(canvas, best.x, best.y);
  const end = await pointOf(canvas, to.x, to.y);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(900);
  // Held still: the 3 x 3 round it, and how to size it.
  await expect(page.getByTestId('lab-hint')).toContainText('Drag to size it');
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await expect(canvas).toHaveAttribute(
    'data-dig-preview',
    plan.dug.map((d) => `${d.x},${d.y}`).join(' '),
  );
  await expect(page.getByTestId('lab-hint')).toContainText('(4 × 2)');
  await page.mouse.up();
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', String(best.n));
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-taps', String(taps - plan.cost));
});

test('a tap on a planted sapling pulls it up, back into the store, and digs nothing', async ({
  page,
}) => {
  const fresh = createFrontier(110);
  const camp = fresh.camps[0] ?? { x: 0, y: 0 };
  const width = fresh.cube.size.x;
  let at: { x: number; y: number } | null = null;
  const withSapling = { ...fresh, inventory: new Map([['mapleSapling', 1]]) };
  for (let d = 2; d <= 6 && at === null; d += 1) {
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ] as const) {
      const x = camp.x + dx;
      const y = camp.y + dy;
      if (at === null && plant(withSapling, x, y, 'mapleSapling') !== withSapling) at = { x, y };
    }
  }
  if (at === null) throw new Error('a square to plant near the camp');
  const state = plant(withSapling, at.x, at.y, 'mapleSapling');
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute('data-stumps', `${at.x},${at.y}`);
  const p = await pointOf(canvas, at.x, at.y);
  await page.touchscreen.tap(p.x, p.y);
  await expect(page.getByTestId('lab-hint')).toContainText('Sapling pulled up');
  await expect(canvas).toHaveAttribute('data-stumps', '');
  await expect(page.getByTestId('lab-res-mapleSapling')).toHaveAttribute('data-count', '1');
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', '0');
  expect(width).toBeGreaterThan(0);
});

test('the ⛏ button shows every square that can be dug now, and hides them again', async ({
  page,
}) => {
  // Owner, after the 0.31.0 build: "Let's have a mode that highlights all dig able squares."
  const start = createFrontier(110);
  const canvas = await openGame(page, start);
  const show = page.getByTestId('lab2-show-dig');
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  await expect(canvas).toHaveAttribute('data-diggable', '');
  // What the engine says a tap would mine, on lit squares.
  const width = start.cube.size.x;
  let can = 0;
  for (let i = 0; i < start.seen.length; i += 1) {
    if (previewTap(start, i % width, Math.floor(i / width)).kind === 'mined') can += 1;
  }
  expect(can).toBeGreaterThan(0);
  await show.click();
  await expect(show).toHaveAttribute('aria-pressed', 'true');
  await expect(canvas).toHaveAttribute('data-diggable', String(can));
  await expect(page.getByTestId('lab-hint')).toContainText(`${can} gold squares can be dug now`);
  // The map is still played as usual, and the count follows it.
  await show.click();
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  await expect(canvas).toHaveAttribute('data-diggable', '');
});

test('a long press gathers what is on the surface as well as digging', async ({ page }) => {
  // Owner, after the 0.31.0 build: "long tap to dig should harvest surface resources."
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  // The 3 x 3 near the camp that gathers the most.
  let best: { x: number; y: number } | null = null;
  let most = 0;
  for (let dy = -5; dy <= 5; dy += 1) {
    for (let dx = -5; dx <= 5; dx += 1) {
      const plan = digAreaPlan(start, camp.x + dx, camp.y + dy);
      if (plan.pickedApple) continue;
      if (plan.taken.length > most) {
        most = plan.taken.length;
        best = { x: camp.x + dx, y: camp.y + dy };
      }
    }
  }
  if (best === null) throw new Error('a 3 x 3 with something to gather');
  const plan = digAreaPlan(start, best.x, best.y);
  const canvas = await openGame(page, start);
  const at = await pointOf(canvas, best.x, best.y);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await expect(canvas).toHaveAttribute(
    'data-gather-preview',
    plan.taken.map((d) => `${d.x},${d.y}`).join(' '),
  );
  await expect(page.getByTestId('lab-hint')).toContainText(
    `gather from ${plan.taken.length} square`,
  );
  await page.mouse.up();
  await expect(page.getByTestId('lab-hint')).toContainText(
    `gathered from ${plan.taken.length} square`,
  );
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute(
    'data-taps',
    String(start.tapsLeft - plan.cost),
  );
});

test('a blasting charge clears a 5 x 5 for one tap (owner, at shift 79: "a slog of mining stone")', async ({
  page,
}) => {
  // Nothing grows and nothing roams here: a charge clears ground, and grass
  // covers most of the dirt near the camp (engine 0.34.0).
  const fresh = createFrontier(110);
  const start: FrontierState = {
    ...fresh,
    features: fresh.features.map(() => 0 as const),
    animals: [],
    inventory: new Map([[FRONTIER_BLAST.item, 2]]),
  };
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  // The square near the camp (on the screen) whose 5 x 5 has the most to clear.
  let best: { x: number; y: number; n: number } | null = null;
  for (let dy = -4; dy <= 4; dy += 1) {
    for (let dx = -4; dx <= 4; dx += 1) {
      const n = blastPlan(start, camp.x + dx, camp.y + dy).dug.length;
      if (best === null || n > best.n) best = { x: camp.x + dx, y: camp.y + dy, n };
    }
  }
  if (best === null || best.n < 3) throw new Error('a 5 x 5 with something to clear');
  const canvas = await openGame(page, start);
  await page.getByTestId('lab2-place-tool').click();
  await page.getByTestId('lab2-place-blast').click();
  await expect(page.getByTestId('lab2-build-line')).toContainText('2 left');
  const at = await pointOf(canvas, best.x, best.y);
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', String(best.n));
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute(
    'data-taps',
    String(start.tapsLeft - 1),
  );
  await expect(page.getByTestId('lab-hint')).toContainText(`cleared ${best.n} squares for 1 tap`);
  await expect(page.getByTestId('lab-res-blastingCharge')).toHaveAttribute('data-count', '1');
});

test('a prospector’s hut points at the nearest find out of sight, on the map and when tapped', async ({
  page,
}) => {
  const fresh = createFrontier(110);
  const camp = fresh.camps[0] ?? { x: 0, y: 0 };
  const width = fresh.cube.size.x;
  // A bare square near the camp for the hut.
  let hut: { x: number; y: number } | null = null;
  for (let d = 2; d <= 6 && hut === null; d += 1) {
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ] as const) {
      const x = camp.x + dx;
      const y = camp.y + dy;
      const i = x + width * y;
      const animal = fresh.animals.some((a) => a.x === x && a.y === y);
      if (hut === null && (fresh.features[i] ?? 0) === 0 && (fresh.stumps[i] ?? 0) === 0 && !animal)
        hut = { x, y };
    }
  }
  if (hut === null) throw new Error('a bare square near the camp');
  const state: FrontierState = {
    ...fresh,
    buildings: [{ kind: 'prospector', ...hut, workers: 0, horses: 0 }],
  };
  // The hut's find, and then the buried old hold (owner, on build 297: found
  // with a prospector's hut only).
  const [found, hold] = prospects(state);
  if (found === undefined) throw new Error('something for the prospector to find');
  if (hold === undefined) throw new Error('the old hold to point at');
  expect(hold.block).toBe('holdStone');
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute(
    'data-prospects',
    `${found.block}@${found.x},${found.y},${found.z} holdStone@${hold.x},${hold.y},${hold.z}`,
  );
  const at = await pointOf(canvas, hut.x, hut.y);
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.getByTestId('lab-hint')).toContainText('The prospector 🧭 points at');
  await expect(page.getByTestId('lab-hint')).toContainText(`at depth ${found.z}`);
  // The hint says both; the hut's panel says the hold.
  await expect(page.getByTestId('lab-hint')).toContainText('senses old masonry, the old hold');
  await expect(page.getByTestId('lab2-building-line')).toContainText(`the old hold: `);
  await expect(page.getByTestId('lab2-building-line')).toContainText(`at depth ${hold.z}`);
});

test('the # button prints each dug square’s depth on it, and hides them again', async ({
  page,
}) => {
  // Owner, after the 0.31.0 build: "Need a mode that prints the level depth of each square."
  const start = createFrontier(110);
  const canvas = await openGame(page, start);
  const show = page.getByTestId('lab2-show-depth');
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  // The pictures (art.ts) load after the page: wait, so none arrives between two looks.
  await expect(canvas).toHaveAttribute('data-art', 'ready');
  const picture = (): Promise<string> =>
    canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  // Dig a square, so there is a depth to print.
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  let square: { x: number; y: number } | null = null;
  for (let d = 2; d <= 6 && square === null; d += 1) {
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ] as const) {
      if (square === null && previewTap(start, camp.x + dx, camp.y + dy).kind === 'mined')
        square = { x: camp.x + dx, y: camp.y + dy };
    }
  }
  if (square === null) throw new Error('a bare square to dig');
  const at = await pointOf(canvas, square.x, square.y);
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', '1');
  await expect(canvas).toHaveAttribute('data-effects', '0');
  const plain = await picture();
  await show.click();
  await expect(show).toHaveAttribute('aria-pressed', 'true');
  await expect(canvas).toHaveAttribute('data-depths-shown', 'true');
  await expect(page.getByTestId('lab-hint')).toContainText('The deepest is 1');
  // The number is drawn: the map's picture changed.
  expect(await picture()).not.toBe(plain);
  await show.click();
  await expect(canvas).toHaveAttribute('data-depths-shown', 'false');
  expect(await picture()).toBe(plain);
});

test('the ⛶ button shows the map alone: no title, counts or idle tray, and a taller map; it is kept', async ({
  page,
}) => {
  // Owner, on the first build with pictures: "if we could quick snap to a
  // view without the info bars so the mining area is larger."
  const canvas = await openGame(page, createFrontier(110));
  const wide = page.getByTestId('lab2-wide');
  await expect(wide).toHaveAttribute('aria-pressed', 'false');
  const before = (await canvas.boundingBox())?.height ?? 0;
  // Where the camp is on the screen: it must not move (owner: "So the
  // center of the map does not move when it happens").
  const camp = createFrontier(110).camps[0] ?? { x: 0, y: 0 };
  const campBefore = await pointOf(canvas, camp.x, camp.y);
  await wide.click();
  await expect(wide).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lab-counter')).toBeHidden();
  await expect(page.getByTestId('lab2-tray')).toBeHidden();
  await expect(page.getByTestId('lab-hint')).toBeVisible();
  await expect
    .poll(async () => (await canvas.boundingBox())?.height ?? 0)
    .toBeGreaterThan(before + 150);
  await expect
    .poll(async () => Math.abs((await pointOf(canvas, camp.x, camp.y)).y - campBefore.y))
    .toBeLessThan(1.5);
  // The buttons that open things are on the map, and what they open shows.
  await page.getByTestId('lab2-place-tool').click();
  await expect(page.getByTestId('lab2-tray')).toBeVisible();
  // Kept over a reload; a second tap brings the bars back.
  await page.reload();
  await expect(wide).toHaveAttribute('aria-pressed', 'true');
  await wide.click();
  await expect(page.getByTestId('lab-counter')).toBeVisible();
  await expect(page.getByTestId('lab2-tray')).toBeVisible();
});

test('the map marks a smelter that has smelted all its ore and a pen that is full; the pen’s panel says so', async ({
  page,
}) => {
  // Owner: "We need to show when the smelter is done and when there are
  // sheep ready to be removed from pens."
  const start = createFrontier(110);
  const ready: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({
      ...c,
      level: 2,
      smelter: true,
      smelterLevel: 1,
      pen: true,
      penned: FRONTIER_PEN.capacity,
    })),
  };
  const canvas = await openGame(page, ready);
  await expect(canvas).toHaveAttribute('data-smelters-done', '1');
  await expect(canvas).toHaveAttribute('data-pens-full', '1');
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const at = await pointOf(canvas, camp.x, camp.y);
  await page.mouse.click(at.x, at.y);
  await page.getByTestId('lab2-camp-tab-pen').click();
  await expect(page.getByTestId('lab2-camp-pen')).toContainText('full: take some out');
  // Taking one out clears the pen's mark.
  await page.getByTestId('lab2-pen-out').click();
  await expect(canvas).toHaveAttribute('data-pens-full', '0');
});

test('moving the map leaves the bars where they are: only the ⛶ button shows the map alone', async ({
  page,
}) => {
  // Owner, after trying the map alone while it moves (note 0096): "actually
  // kind of distracting. Let's just have the expand button."
  const start = createFrontier(110);
  const canvas = await openGame(page, start);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const from = await pointOf(canvas, camp.x + 2, camp.y + 2);
  const height = (await canvas.boundingBox())?.height ?? 0;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 40, { steps: 4 });
  await expect(page.getByTestId('lab2')).not.toHaveClass(/lab2-wide/);
  await expect(page.getByTestId('lab-counter')).toBeVisible();
  await expect(page.getByTestId('lab2-tray')).toBeVisible();
  expect((await canvas.boundingBox())?.height ?? 0).toBe(height);
  await page.mouse.up();
});

test('after a camp’s panel is closed by a tap elsewhere, the ⛶ button still slides the tray off', async ({
  page,
}) => {
  // Owner, on build 289: "For some reason now just the top goes back." The
  // page still said a camp was selected, so the tray stayed.
  const start = createFrontier(110);
  const canvas = await openGame(page, start);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const game = page.getByTestId('lab2');
  const onCamp = await pointOf(canvas, camp.x, camp.y);
  await page.mouse.click(onCamp.x, onCamp.y);
  await expect(game).toHaveAttribute('data-mode', 'camp');
  const away = await pointOf(canvas, camp.x + 3, camp.y + 3);
  await page.mouse.click(away.x, away.y);
  await expect(game).toHaveAttribute('data-mode', 'idle');
  const wide = page.getByTestId('lab2-wide');
  await wide.click();
  await expect(page.getByTestId('lab-counter')).toBeHidden();
  await expect(page.getByTestId('lab2-tray')).toBeHidden();
  await wide.click();
  await expect(page.getByTestId('lab2-tray')).toBeVisible();
});
