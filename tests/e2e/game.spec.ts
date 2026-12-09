// The game (Lab 2 becomes the game, plan B1): the app opens on it, it is
// saved every shift, and it carries on when the app opens again (question
// 152). The old game and the labs are under Other versions until removed.
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { FRONTIER_PLAYTEST, FRONTIER_SHIFT } from '../../src/data/frontier';
import { STORY_ART, STORY_PAGES } from '../../src/app/lab/story';
import { CHANGE_LOG } from '../../src/app/lab/changeLog';
import { ROTATING_TIPS } from '../../src/app/lab/tutorial';
import { campTap, newCampWorld, sightMap } from '../../src/app/lab/campWorld';
import { ENGINE_VERSION, createFrontier, saveFrontier } from '../../src/engine';

/** Skip the night that follows End shift or Rest (a tap on it), and see it go. */
async function skipNight(page: Page): Promise<void> {
  const night = page.getByTestId('lab2-night');
  await expect(night).toBeVisible();
  await night.click();
  await expect(night).toHaveCount(0);
}

test.use({ viewport: { width: 390, height: 844 } });

const SEED = 110;

/** Tap square (x, y) of the map (on screen at the opening zoom). */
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

/** A lit square near the first camp where a tap takes or mines something. */
function usefulSquare(): { x: number; y: number } {
  const world = newCampWorld(SEED);
  const camp = world.camps[0] ?? { x: 0, y: 0 };
  const width = world.lab.state.size.x;
  const sights = sightMap(world);
  for (let d = 2; d < 6; d += 1) {
    for (const [x, y] of [
      [camp.x - d, camp.y],
      [camp.x + d, camp.y],
      [camp.x, camp.y + d],
    ] as const) {
      const kind = campTap(world, x, y).kind;
      if (sights[x + width * y] === 'shown' && (kind === 'mined' || kind === 'harvested')) {
        return { x, y };
      }
    }
  }
  throw new Error('nothing useful near the camp');
}

test('the app opens on the game; the old game and the labs are under Other versions', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('lab2')).toBeVisible();
  // The game's name, and its version on the line under it.
  await expect(page.getByRole('heading', { name: 'Cosy Miner' })).toBeVisible();
  await expect(page.getByTestId('lab-subtitle')).toHaveText(`v${ENGINE_VERSION}`);
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-shift', '1');
  // A brand-new run opens with the story (below): skip it.
  await page.getByTestId('lab2-story-skip').click();
  await page.getByRole('button', { name: 'Other versions' }).click();
  await expect(page.getByTestId('launcher')).toBeVisible();
  await expect(page.getByTestId('launch-game')).toBeVisible();
  await expect(page.getByTestId('launch-lab1')).toBeVisible();
  await page.getByTestId('launch-play').click();
  await expect(page.getByRole('heading', { name: 'Cosy Miner' })).toBeVisible();
});

test('a run is saved every shift and carries on when the app opens again', async ({ page }) => {
  await page.goto(`/#play/${SEED}`);
  await expect(page.getByTestId('lab-seed')).toHaveText(`Seed ${SEED}`);
  const canvas = page.getByTestId('lab-map');
  const hud = page.getByTestId('lab2-hud');
  const square = usefulSquare();
  await tapSquare(page, canvas, square.x, square.y);
  await expect(hud).toHaveAttribute('data-taps', String(FRONTIER_SHIFT.taps - 1));
  await page.getByTestId('lab2-end-shift').click();
  await skipNight(page);
  await expect(hud).toHaveAttribute('data-shift', '2');
  const animals = await canvas.getAttribute('data-animals');
  const dug = await page.getByTestId('lab-dug').getAttribute('data-count');
  // The new shift's taps: all of them, less any lost to upkeep the one tap did not pay for.
  const taps = await hud.getAttribute('data-taps');

  // Open the app again (no seed in the address): the same run, at shift 2.
  await page.goto('/');
  await page.reload();
  await expect(page.getByTestId('lab-seed')).toHaveText(`Seed ${SEED}`);
  await expect(hud).toHaveAttribute('data-shift', '2');
  await expect(hud).toHaveAttribute('data-taps', taps ?? '');
  await expect(canvas).toHaveAttribute('data-animals', animals ?? '');
  await expect(page.getByTestId('lab-dug')).toHaveAttribute('data-count', dug ?? '');

  // A tap in this shift is saved too (it was not, until the 0.31.0 build:
  // what was done in a shift was lost if the app closed before End shift).
  const again = usefulSquare();
  await tapSquare(page, canvas, again.x, again.y);
  await expect(hud).toHaveAttribute('data-taps', String(Number(taps) - 1));
  await page.reload();
  await expect(hud).toHaveAttribute('data-shift', '2');
  await expect(hud).toHaveAttribute('data-taps', String(Number(taps) - 1));

  // New run takes two taps, and starts again at shift 1.
  await page.getByTestId('new-run').click();
  await expect(page.getByTestId('new-run')).toHaveText('Sure?');
  await expect(hud).toHaveAttribute('data-shift', '2');
  await page.getByTestId('new-run').click();
  await expect(hud).toHaveAttribute('data-shift', '1');
  await page.reload();
  await expect(hud).toHaveAttribute('data-shift', '1');
});

test('a closed mine stays closed when the app opens again', async ({ page }) => {
  // The map has no Close mine button now (owner, UI rework); a run saved
  // closed (by an older build) still opens closed.
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    'mining-game.run',
    saveFrontier({ ...createFrontier(SEED), status: 'closed' }),
  ] as const);
  await page.reload();
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-status', 'closed');
  await expect(page.getByTestId('lab2-over')).toContainText('Mine closed');
  // A run that is over opens on its last screen (runEnd.ts), which says so.
  const end = page.getByTestId('lab2-end');
  await expect(end).toBeVisible();
  await expect(end).toContainText('The mine is closed');
  // New run, from there, needs one tap once the run is over.
  await page.getByTestId('lab2-end-new').click();
  await expect(end).toHaveCount(0);
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-status', 'active');
});

test('a new run opens with the story of the Old Hold: taps turn its pages, Skip ends it', async ({
  page,
}) => {
  // Owner, after the 0.26.0 build: "Let's go with old hold. On your grandpa's
  // death bed he relates the story of lost treasures and beseeches you to
  // reclaim the lost glory of the family."
  await page.goto('/');
  const story = page.getByTestId('lab2-story');
  await expect(story).toBeVisible();
  await expect(story).toHaveAttribute('data-page', '1');
  await expect(page.getByTestId('lab2-story-text')).toContainText('grandfather');
  // The first page has its picture (the owner's, public/art/scenes); a page
  // with none yet shows only its words.
  const art = page.getByTestId('lab2-story-art');
  await expect(art).toBeVisible();
  await expect
    .poll(() => art.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  // A tap turns the page; the last tap starts the run.
  for (let k = 2; k <= STORY_PAGES.length; k += 1) {
    await story.click({ position: { x: 20, y: 20 } });
    await expect(story).toHaveAttribute('data-page', String(k));
    if (STORY_ART[k - 1] === null) await expect(art).toBeHidden();
  }
  await expect(page.getByTestId('lab2-story-text')).toContainText('Reclaim your family’s heritage');
  await story.click({ position: { x: 20, y: 20 } });
  await expect(story).toHaveCount(0);
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-shift', '1');
  // Carrying a run on tells no story.
  await page.reload();
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-shift', '1');
  await expect(story).toHaveCount(0);
  // New run (two taps: it throws the run away) tells it again; Skip ends it.
  await page.getByTestId('new-run').click();
  await page.getByTestId('new-run').click();
  await expect(story).toBeVisible();
  await page.getByTestId('lab2-story-skip').click();
  await expect(story).toHaveCount(0);
});

test('the first run is guided: the tutorial card moves on as each step is done, and Skip ends it', async ({
  page,
}) => {
  // Owner, after the 0.26.0 build: "we need a short tutorial mode"; asked:
  // a guided first run.
  await page.goto('/');
  const card = page.getByTestId('lab2-tutorial');
  // It starts when the story ends.
  await expect(card).toBeHidden();
  await page.getByTestId('lab2-story-skip').click();
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-step', 'gather');
  await expect(page.getByTestId('lab2-tutorial-text')).toContainText('Tap grass or a tree');
  // Gather something: the card moves on to digging.
  const seed = Number((await page.getByTestId('lab-seed').innerText()).replace(/\D+/g, ''));
  const world = newCampWorld(seed);
  const camp = world.camps[0] ?? { x: 0, y: 0 };
  const sights = sightMap(world);
  const width = world.lab.state.size.x;
  // The nearest lit square (not under the HUD or the buttons: within 3 of the
  // camp) whose tap gathers wood or grass.
  let plant: { x: number; y: number } | null = null;
  for (let d = 2; d <= 3 && plant === null; d += 1) {
    for (let dy = -d; dy <= d && plant === null; dy += 1) {
      for (let dx = -d; dx <= d && plant === null; dx += 1) {
        const x = camp.x + dx;
        const y = camp.y + dy;
        if (sights[x + width * y] !== 'shown') continue;
        const tapped = campTap(world, x, y);
        const got = (item: string): number => tapped.world.lab.counts.get(item) ?? 0;
        if (tapped.kind === 'harvested' && got('wood') + got('grass') > 0) plant = { x, y };
      }
    }
  }
  if (plant === null) throw new Error('a plant near the camp');
  const canvas = page.getByTestId('lab-map');
  await tapSquare(page, canvas, plant.x, plant.y);
  await expect(card).toHaveAttribute('data-step', 'dig');
  // The step is kept: a reload carries on from it.
  await page.reload();
  await expect(card).toHaveAttribute('data-step', 'dig');
  // Skip ends it; Replay (in the contracts card) starts it again.
  await page.getByTestId('lab2-tutorial-button').click();
  await expect(card).toBeHidden();
  await page.getByTestId('lab2-goals').click();
  await page.getByTestId('lab2-tutorial-replay').click();
  await expect(card).toBeVisible();
  // What was gathered was kept over the reload (a run is saved during a
  // shift too), so the replay is already past gathering.
  await expect(card).toHaveAttribute('data-step', 'dig');
});

test('a later thing gets a one-time tip: a dragon', async ({ page }) => {
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const dragons = [{ id: 1, x: camp.x + 3, y: camp.y, hits: 6 }];
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    'mining-game.run',
    saveFrontier({ ...start, hazards: { ...start.hazards, dragons, nextDragonId: 2 } }),
  ] as const);
  await page.reload();
  const card = page.getByTestId('lab2-tutorial');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-kind', 'tip');
  await expect(page.getByTestId('lab2-tutorial-text')).toContainText('A dragon!');
  await page.getByTestId('lab2-tutorial-button').click();
  await expect(card).toBeHidden();
  // Once ever.
  await page.reload();
  await expect(page.getByTestId('lab-map')).toHaveAttribute('data-camps', '1');
  await expect(card).toBeHidden();
});

test('the tutorial card minimizes into a ? above End shift; after the tutorial the ? turns through tips', async ({
  page,
}) => {
  // Owner, after the 0.27.0 build: "Need to be able to minimize the tutorial
  // card into a ? above the end shift button. It becomes just a tip rotation
  // after the tutorial."
  await page.goto('/');
  await page.getByTestId('lab2-story-skip').click();
  const card = page.getByTestId('lab2-tutorial');
  const help = page.getByTestId('lab2-help');
  await expect(card).toBeVisible();
  await expect(help).toBeHidden();
  // Minimize: the card goes, the ? shows, just above End shift.
  await page.getByTestId('lab2-tutorial-min').click();
  await expect(card).toBeHidden();
  await expect(help).toBeVisible();
  const q = await help.boundingBox();
  const end = await page.getByTestId('lab2-end-shift').boundingBox();
  if (q === null || end === null) throw new Error('the ? and End shift are on screen');
  expect(q.y + q.height).toBeLessThanOrEqual(end.y);
  expect(end.y - (q.y + q.height)).toBeLessThan(24);
  expect(Math.abs(q.x - end.x)).toBeLessThan(12);
  // It stays minimized over a reload; the ? brings the step back.
  await page.reload();
  await expect(help).toBeVisible();
  await expect(card).toBeHidden();
  await help.click();
  await expect(card).toHaveAttribute('data-step', 'gather');
  await expect(help).toBeHidden();
  // Skip: the tutorial is over, and the ? is what is left.
  await page.getByTestId('lab2-tutorial-button').click();
  await expect(card).toBeHidden();
  await expect(help).toBeVisible();
  // Now the ? turns through the tips, round and round.
  await help.click();
  await expect(card).toHaveAttribute('data-kind', 'rotate');
  const text = page.getByTestId('lab2-tutorial-text');
  await expect(text).toHaveText(ROTATING_TIPS[0] ?? '');
  await page.getByTestId('lab2-tutorial-button').click();
  await expect(text).toHaveText(ROTATING_TIPS[1] ?? '');
  // Minimize closes it; the next time it opens on the tip it was on.
  await page.getByTestId('lab2-tutorial-min').click();
  await expect(card).toBeHidden();
  await help.click();
  await expect(text).toHaveText(ROTATING_TIPS[1] ?? '');
});

test('the performance log: turned on in Options, it shows a readout and gives a report to copy', async ({
  page,
}) => {
  // Owner, on build 377: "Would it help to put additional logging in the
  // APK? Seems like the display is laggy".
  await page.goto('/');
  await page.getByTestId('lab2-story-skip').click();
  await page.getByTestId('lab2-tutorial-button').click(); // Skip
  const readout = page.getByTestId('lab2-perf');
  await expect(readout).toBeHidden();
  await page.getByTestId('lab2-options').click();
  await expect(page.getByTestId('lab2-options-perf-report')).toBeHidden();
  await page.getByTestId('lab2-options-perf').click();
  await expect(page.getByTestId('lab2-options-perf')).toHaveText('Turn the log off');
  await page.getByTestId('lab2-options-close').click();
  // The readout stands over the map, inside its box, and counts refreshes.
  await expect(readout).toBeVisible();
  await expect(readout).toHaveText(/^\d+ fps · worst \d+ ms$/);
  const map = await page.getByTestId('lab-map').boundingBox();
  const at = await readout.boundingBox();
  if (map === null || at === null) throw new Error('the map is not on screen');
  expect(at.y).toBeGreaterThan(map.y);
  expect(at.y + at.height).toBeLessThanOrEqual(map.y + map.height);
  // A tap on the map is timed.
  await page.getByTestId('lab-map').click({ position: { x: map.width / 2, y: map.height / 3 } });
  await page.waitForTimeout(600);
  // It stays on over a reload.
  await page.reload();
  await expect(readout).toBeVisible();
  await page.getByTestId('lab-map').click({ position: { x: map.width / 2, y: map.height / 3 } });
  await page.waitForTimeout(600);
  await page.getByTestId('lab2-options').click();
  const report = page.getByTestId('lab2-options-perf-report');
  await page.getByTestId('lab2-options-perf-copy').click();
  const text = await report.inputValue();
  expect(text).toContain('Cosy Miner performance log');
  expect(text).toContain(`v${ENGINE_VERSION}`);
  expect(text).toMatch(/tap to screen: [1-9]\d* · median/);
  expect(text).toMatch(/while the map was being drawn: [1-9]\d* · median/);
  expect(text).toMatch(/Screen \d+ x \d+ css px/);
  // Off again: the readout and the report go.
  await page.getByTestId('lab2-options-perf').click();
  await expect(report).toBeHidden();
  await page.getByTestId('lab2-options-close').click();
  await expect(readout).toBeHidden();
});

test('the Options chip opens a card: about the run, the tutorial again, tips, and what is new', async ({
  page,
}) => {
  // Owner, after the 335 build: "Let's add an options chip with more info,
  // tutorial, and change log summarized".
  await page.goto('/');
  await page.getByTestId('lab2-story-skip').click();
  const card = page.getByTestId('lab2-tutorial');
  await page.getByTestId('lab2-tutorial-button').click(); // Skip
  await expect(card).toBeHidden();
  await page.getByTestId('lab2-options').click();
  // About: the version, the seed and the shift.
  const about = page.getByTestId('lab2-options-about');
  await expect(about).toContainText(`v${ENGINE_VERSION}`);
  await expect(about).toContainText('Shift 1 of');
  await expect(about).toContainText(await page.getByTestId('lab-seed').innerText());
  // Tips turn.
  const tip = page.getByTestId('lab2-options-tip');
  await expect(tip).toContainText(ROTATING_TIPS[0] ?? '');
  await page.getByTestId('lab2-options-next-tip').click();
  await expect(tip).toContainText(ROTATING_TIPS[1] ?? '');
  // What's new: the version being played is the first.
  await expect(
    page.getByTestId(`lab2-options-version-${CHANGE_LOG[0]?.version ?? ''}`),
  ).toContainText(CHANGE_LOG[0]?.title ?? '');
  expect(CHANGE_LOG[0]?.version).toBe(ENGINE_VERSION);
  // Close, and open again to replay the tutorial.
  await page.getByTestId('lab2-options-close').click();
  await expect(page.getByTestId('lab2-options-list')).toBeHidden();
  await page.getByTestId('lab2-options').click();
  await page.getByTestId('lab2-options-tutorial').click();
  await expect(card).toBeVisible();
  await expect(page.getByTestId('lab2-options-list')).toBeHidden();
});

test('Options starts the combat playtest: a camp with an army, and a fight on the first morning', async ({
  page,
}) => {
  // Owner, on build 341: "We need a combat playtest APK"; asked: a button in
  // Options, a ready army, a fight every morning.
  await page.goto('/');
  await page.getByTestId('lab2-story-skip').click();
  await page.getByTestId('lab2-tutorial-button').click(); // Skip
  await page.getByTestId('lab2-options').click();
  await expect(page.getByTestId('lab2-options-combat-about')).toContainText('every morning');
  const start = page.getByTestId('lab2-options-combat');
  // It throws the run away: the first tap only asks.
  await start.click();
  await expect(start).toContainText('Sure?');
  await expect(page.getByTestId('lab2-options-list')).toBeVisible();
  await start.click();
  await expect(page.getByTestId('lab2-options-list')).toBeHidden();
  await expect(page.getByTestId('lab-hint')).toContainText('Combat playtest');
  // The store is full.
  const coins = FRONTIER_PLAYTEST.inventory.find((s) => s.item === 'coin')?.count ?? 0;
  await expect(page.getByTestId('lab-coins')).toHaveAttribute('data-count', String(coins));
  // The first night brings a fight: the End shift button is the encounter's.
  const end = page.getByTestId('lab2-end-shift');
  await expect(end).toHaveAttribute('data-encounter', '');
  await end.click();
  await skipNight(page);
  await expect(end).not.toHaveAttribute('data-encounter', '');
  // It is saved as the run: a reload comes back to the fight.
  await page.reload();
  await expect(page.getByTestId('lab2-end-shift')).not.toHaveAttribute('data-encounter', '');
});
