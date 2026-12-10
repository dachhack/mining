// A camp's panel (owner, on build 294, question 180: "One row of buttons"):
// the camp, its smelter, pen, defenses and lantern each have a button in one
// row, and only the open part is shown. Until then a level-3 camp with
// everything built made the tray 400 px tall on a 360 x 740 phone, and the
// map 184 px. Since the helmet-icon build (owner: "Bigger expanded card when
// you select a camp") the card opens bigger, and the map gives up that room
// while it is open; it stays one size whichever part is open, and shows the
// whole of the open part (no cost chip cut off).
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { FRONTIER_KNIGHT } from '../../src/data/frontier';
import { createFrontier, frontierAct, saveFrontier } from '../../src/engine';
import type { FrontierState } from '../../src/engine';

test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });

/** Where the game keeps its run (`RUN_KEY` in src/app/lab/campScreen.ts). */
const RUN_KEY = 'mining-game.run';

async function openGame(page: Page, state: FrontierState, camps = 1): Promise<Locator> {
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  const canvas = page.getByTestId('lab-map');
  await expect(canvas).toHaveAttribute('data-camps', String(camps));
  return canvas;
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

const heightOf = async (locator: Locator): Promise<number> =>
  Math.round((await locator.boundingBox())?.height ?? 0);

test('a camp with everything built has one row of buttons, and its bigger card is one size for every part', async ({
  page,
}) => {
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    // Plenty to build with, and tin, so the smelter has three load buttons.
    inventory: new Map(
      Object.entries({
        stone: 500,
        clay: 500,
        wood: 500,
        lumber: 100,
        ironIngot: 50,
        rawTinOre: 4,
      }),
    ),
    camps: start.camps.map((c) => ({
      ...c,
      level: 3,
      smelter: true,
      smelterLevel: 1,
      pen: true,
      penned: 2,
      lantern: true,
      barracks: true,
    })),
  };
  const camp = state.camps[0] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state);
  const tray = page.locator('.lab2-tray');
  const trayBefore = await heightOf(tray);
  const mapBefore = await heightOf(canvas);

  await tapSquare(page, canvas, camp.x, camp.y);
  await expect(page.getByTestId('lab2-camp-title')).toHaveText('⛺ Camp 1 · Level 3');
  // The card is bigger than the tray was, and the map gave up the room.
  const trayOpen = await heightOf(tray);
  const mapOpen = await heightOf(canvas);
  expect(trayOpen).toBeGreaterThanOrEqual(trayBefore + 100);
  expect(mapOpen).toBe(mapBefore - (trayOpen - trayBefore));
  // It opens on the camp itself: its ring, and its upgrade.
  const tabs = page.getByTestId('lab2-camp-tabs');
  await expect(tabs).toHaveAttribute('data-open', 'camp');
  await expect(page.getByTestId('lab2-camp-line')).toContainText('Ring ');
  await expect(page.getByTestId('lab2-upgrade')).toBeVisible();
  await expect(page.getByTestId('lab2-camp-smelter')).toHaveCount(0);

  // Each part's button shows that part alone, in the same space; every
  // button is on screen at 360 px (none is scrolled out of the row).
  const parts: [string, string][] = [
    ['smelter', 'lab2-camp-smelter'],
    ['pen', 'lab2-camp-pen'],
    ['defense', 'lab2-camp-defense'],
    ['guards', 'lab2-camp-guards'],
    ['lantern', 'lab2-camp-lantern'],
    ['camp', 'lab2-camp-next'],
  ];
  for (const [part, testid] of parts) {
    const chip = page.getByTestId(`lab2-camp-tab-${part}`);
    await expect(chip).toBeInViewport({ ratio: 1 });
    await chip.click();
    await expect(tabs).toHaveAttribute('data-open', part);
    await expect(page.getByTestId(`lab2-camp-tab-${part}`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId(testid)).toBeVisible();
    await expect(page.getByTestId('lab2-camp-line')).toBeVisible();
    expect(await heightOf(tray), `${part}: the tray`).toBe(trayOpen);
    expect(await heightOf(canvas), `${part}: the map`).toBe(mapOpen);
    // Every cost chip and button of the open part is on screen whole.
    for (const chip of await page
      .locator('.lab2-camp-part .lab2-cost-chip, .lab2-camp-acts button')
      .all()) {
      await expect(chip, `${part}: a chip or button`).toBeInViewport({ ratio: 1 });
    }
  }

  // The open part is kept while the panel is drawn again: load the smelter, and it is still open.
  await page.getByTestId('lab2-camp-tab-smelter').click();
  await page.getByTestId('lab2-smelter-load-rawTinOre').click();
  await expect(tabs).toHaveAttribute('data-open', 'smelter');
  await expect(page.getByTestId('lab2-camp-smelter')).toHaveAttribute('data-tin', '4');
});

test('a level-1 camp, with nothing to build at it, has no row of buttons', async ({ page }) => {
  const state = createFrontier(110);
  const camp = state.camps[0] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state);
  const trayBefore = await heightOf(page.locator('.lab2-tray'));
  await tapSquare(page, canvas, camp.x, camp.y);
  await expect(page.getByTestId('lab2-camp-title')).toHaveText('⛺ Camp 1 · Level 1');
  await expect(page.getByTestId('lab2-camp-tabs')).toBeHidden();
  await expect(page.getByTestId('lab2-upgrade')).toBeVisible();
  expect(await heightOf(page.locator('.lab2-tray'))).toBeGreaterThanOrEqual(trayBefore + 100);
});

test('the open camp stays on the map, clear of its edges, and the map goes back when the card closes', async ({
  page,
}) => {
  // The card takes rows off the bottom of the map as it opens. A camp low on
  // the map would go under it, or under End shift and Undo, which ride on the
  // map's bottom edge: the map centres on the camp instead, and goes back
  // once the card is closed.
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, start);
  const cameraOf = async (): Promise<{ x: number; y: number; cellPx: number }> => {
    const data = await canvas.evaluate((el) => ({ ...(el as HTMLElement).dataset }));
    return { x: Number(data['camX']), y: Number(data['camY']), cellPx: Number(data['cellPx']) };
  };
  // Pan the map up until the camp is on its lowest rows, as a finger would.
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the map is not on screen');
  const before = await cameraOf();
  const rows = box.height / before.cellPx;
  const lift = (camp.y - before.y - (rows - 1.5)) * before.cellPx; // camp 1.5 rows from the bottom
  const fromY = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, fromY);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, fromY - lift, { steps: 10 });
  await page.mouse.up();
  const panned = await cameraOf();
  expect(camp.y - panned.y).toBeGreaterThan(rows - 3);

  await tapSquare(page, canvas, camp.x, camp.y);
  await expect(page.getByTestId('lab2-tray')).toHaveAttribute('data-mode', 'camp');
  const open = await canvas.boundingBox();
  if (open === null) throw new Error('the map is not on screen');
  const shown = await cameraOf();
  const openRows = open.height / shown.cellPx;
  // At least two squares clear above and below the camp.
  expect(camp.y - shown.y).toBeGreaterThanOrEqual(2);
  expect(shown.y + openRows - (camp.y + 1)).toBeGreaterThanOrEqual(2);

  await page.getByTestId('lab2-camp-close').click();
  await expect(page.getByTestId('lab2-tray')).toHaveAttribute('data-mode', 'idle');
  await expect.poll(cameraOf).toEqual(panned);
});

test("Demolish asks where a camp's troops go, warns of those with no room, and lets them go for half", async ({
  page,
}) => {
  // Owner, after the 0.58.0 build: "I'd like to move the troops to a new barracks if there is one."
  const start = createFrontier(110);
  const first = start.camps[0] ?? { x: 0, y: 0 };
  const rich: FrontierState = {
    ...start,
    inventory: new Map(
      Object.entries({ wood: 100, stone: 100, clay: 100, grass: 100, animal: 10 }),
    ),
  };
  // A second camp near the first, inside its ring (so the first covers it).
  let placed: FrontierState | null = null;
  for (let d = 4; d <= 6 && placed === null; d += 1) {
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ] as const) {
      const out = frontierAct(rich, { kind: 'place', x: first.x + dx, y: first.y + dy });
      if (out.done && frontierAct(out.state, { kind: 'demolish', id: 2 }).done) {
        placed = out.state;
        break;
      }
    }
  }
  if (placed === null) throw new Error('no spot for a second camp the first covers');
  const state: FrontierState = {
    ...placed,
    camps: placed.camps.map((c) =>
      c.id === 1
        ? { ...c, level: 2, barracks: true, guards: 1 }
        : { ...c, level: 2, barracks: true, guards: 2, knights: 1 },
    ),
  };
  const second = state.camps[1] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state, 2);
  await tapSquare(page, canvas, second.x, second.y);
  await expect(page.getByTestId('lab2-camp-title')).toContainText('Camp 2');
  await page.getByTestId('lab2-demolish').click();
  // Owner: "Let's let players decide which barracks each troop goes to. If
  // there is not enough room, warn the player before demolishing the camp.
  // Allow half refund for troops with no new home."
  // It asks first: a row for each troop, the nearest barracks with room
  // chosen, and a warning for the one with no room.
  await expect(canvas).toHaveAttribute('data-camps', '2');
  const homes = page.getByTestId('lab2-troop-homes');
  await expect(homes).toBeVisible();
  await expect(page.getByTestId('lab2-troop-0')).toContainText('Knight');
  await expect(page.getByTestId('lab2-troop-0-camp-1')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lab2-troop-1-camp-1')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lab2-troop-2-letgo')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lab2-troops-room')).toHaveText('Room left: camp 1 · 0');
  // Camp 1 is full now: the third troop cannot go there.
  await expect(page.getByTestId('lab2-troop-2-camp-1')).toBeDisabled();
  await expect(page.getByTestId('lab2-troops-warn')).toContainText(
    '1 guard has no new home and will be let go, for half its cost',
  );
  // Cancel keeps the camp.
  await page.getByTestId('lab2-troops-cancel').click();
  await expect(homes).toHaveCount(0);
  await expect(page.getByTestId('lab2-camp-title')).toContainText('Camp 2');
  // Again, and this time the knight is let go and both guards move.
  await page.getByTestId('lab2-demolish').click();
  await page.getByTestId('lab2-troop-0-letgo').click();
  await page.getByTestId('lab2-troop-2-camp-1').click();
  await expect(page.getByTestId('lab2-troops-warn')).toContainText('1 knight has no new home');
  const coins = Number(await page.getByTestId('lab-coins').getAttribute('data-count'));
  await page.getByTestId('lab2-troops-demolish').click();
  await expect(canvas).toHaveAttribute('data-camps', '1');
  await expect(page.getByTestId('lab-hint')).toContainText(
    "2 guards moved to camp 1's barracks. 1 knight was let go: you got back",
  );
  await expect(page.getByTestId('lab-coins')).toHaveAttribute(
    'data-count',
    String(coins + Math.floor(FRONTIER_KNIGHT.coins / 2)),
  );
});
