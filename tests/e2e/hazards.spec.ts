// Hazards (docs/plans/hazards.md): what the screen shows of them. A run is
// saved with the hazard in it and opened as the game opens any run.
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import {
  FRONTIER_ARCHER,
  FRONTIER_BARRACKS,
  FRONTIER_BARRICADE,
  FRONTIER_DRAGON,
  FRONTIER_ENCOUNTER,
  FRONTIER_GUARD,
  FRONTIER_MARAUDER_KINDS,
  FRONTIER_SHIFT,
} from '../../src/data/frontier';
import {
  buildRefusal,
  createFrontier,
  deployRefusal,
  deploySquares,
  frontierAct,
  saveFrontier,
  startDragonFight,
  createCombatPlaytest,
  startRaid,
  startTrollRaid,
  trollHoles,
  troopPath,
  troopReach,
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

/** Strikes a plain raider takes (FRONTIER_MARAUDER_KINDS). */
const RAIDER_HITS = FRONTIER_MARAUDER_KINDS.find((d) => d.kind === 'raider')?.hits ?? 2;

test('a fire on the map is put out with a tap (hazards PR 3)', async ({ page }) => {
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const at = { x: camp.x + 3, y: camp.y };
  const width = start.cube.size.x;
  const fires = start.hazards.fires.map((_, i) => i === at.x + width * at.y);
  const state: FrontierState = { ...start, hazards: { ...start.hazards, fires } };
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute('data-fires', `${at.x},${at.y}`);
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-fires', '');
  await expect(page.getByTestId('lab-hint')).toContainText('Fire put out');
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute(
    'data-taps',
    String(FRONTIER_SHIFT.taps - 1),
  );
});

test('a tap does nothing to a dragon: only troops beat one (encounters PR 4)', async ({ page }) => {
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const at = { x: camp.x + 3, y: camp.y };
  const dragons = [{ id: 1, x: at.x, y: at.y, hits: FRONTIER_DRAGON.hits }];
  const state: FrontierState = {
    ...start,
    hazards: { ...start.hazards, dragons, nextDragonId: 2 },
    inventory: new Map([['sword', 1]]),
  };
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute('data-dragons', `${at.x},${at.y}`);
  await tapSquare(page, canvas, at.x, at.y);
  await expect(page.getByTestId('lab-hint')).toContainText('only troops');
  await expect(canvas).toHaveAttribute('data-dragons', `${at.x},${at.y}`);
});

test("a dragon's morning: it marks a square, lands, is struck by a guard, and breathes (encounters PR 4)", async ({
  page,
}) => {
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { id: 1, x: 0, y: 0 };
  const guarded: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, barracks: true, guards: 1 })),
    // One sheep in the open, near the camp: what it comes for.
    animals: [{ id: 1, x: camp.x + 3, y: camp.y, restTaps: 3 }],
    nextAnimalId: 2,
    hazards: {
      ...start.hazards,
      dragons: [{ id: 1, x: camp.x + 6, y: camp.y, hits: FRONTIER_DRAGON.hits }],
      nextDragonId: 2,
    },
  };
  // A morning whose first mark is not the camp, with a square by the camp to
  // deploy on (`from`) and a square beside the mark the guard can walk to
  // from there in one move (`spot`).
  let state: FrontierState | null = null;
  let spot = { x: 0, y: 0 };
  let from = { x: 0, y: 0 };
  for (let seed = 1; seed < 60 && state === null; seed += 1) {
    const begun = startDragonFight(guarded, { s: seed });
    const mark = begun.hazards.encounter?.dragon?.target;
    if (mark === undefined || mark === null || mark.campId !== 0) continue;
    // Near the camp, so the square is on the screen.
    if (Math.abs(mark.x - camp.x) > 4 || Math.abs(mark.y - camp.y) > 4) continue;
    for (const at of deploySquares(begun, 'guard')) {
      if (state !== null) break;
      const out = frontierAct(begun, { kind: 'deployTroop', id: camp.id, x: at.x, y: at.y }).state;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const beside = { x: mark.x + dx, y: mark.y + dy };
        if (beside.x === at.x && beside.y === at.y) continue;
        if (!troopReach(out, 1).some((sq) => sq.x === beside.x && sq.y === beside.y)) continue;
        state = begun;
        from = at;
        spot = beside;
        break;
      }
    }
  }
  if (state === null) throw new Error('no morning to play');
  const mark = state.hazards.encounter?.dragon?.target ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute(
    'data-dragon-fight',
    `circling ${mark.x},${mark.y} ${FRONTIER_DRAGON.passes}`,
  );
  await expect(page.getByTestId('lab-hint')).toContainText('It will land on the ring');
  // The one-time tip about dragons covers part of the map: put it away.
  const tip = page.getByTestId('lab2-tutorial-button');
  if (await tip.isVisible()) await tip.click();
  // A guard is deployed by its camp (owner, on build 356: "any square withing
  // two of their camp. Then they move on their turn"), and walks beside the ring.
  await page.getByTestId('lab2-deploy-pick-guard').click();
  await expect(canvas).toHaveAttribute(
    'data-deploy-squares',
    String(deploySquares(state, 'guard').length),
  );
  await tapSquare(page, canvas, from.x, from.y);
  await expect(canvas).toHaveAttribute('data-troops', `${from.x},${from.y}`);
  await tapSquare(page, canvas, from.x, from.y);
  await tapSquare(page, canvas, spot.x, spot.y);
  await expect(canvas).toHaveAttribute('data-troops', `${spot.x},${spot.y}`);
  // It lands.
  await page.getByTestId('lab2-end-shift').click();
  await expect(canvas).toHaveAttribute('data-dragons', `${mark.x},${mark.y}`);
  await expect(page.getByTestId('lab-hint')).toContainText('It has landed');
  // The guard strikes it.
  await tapSquare(page, canvas, mark.x, mark.y);
  await expect(page.getByTestId('lab2-fight-text')).toContainText('Guard → Dragon');
  await page.getByTestId('lab2-strike-confirm').click();
  await expect(page.getByTestId('lab-hint')).toContainText(
    `${FRONTIER_DRAGON.hits - FRONTIER_GUARD.strike} more will beat it`,
  );
  // It breathes (its breath is a sprite of its own) and eats the sheep. With
  // no animal left in the open to stay for, it then flies off the map (owner, on the build of pull
  // request 205).
  await page.getByTestId('lab2-end-shift').click();
  await expect(canvas).toHaveAttribute('data-breaths', '1');
  await expect(page.getByTestId('lab-hint')).toContainText('flown off');
  // The morning is over and the guard has gone home: the hint says so (owner, on
  // build 358: "My troops disappeared").
  await expect(page.getByTestId('lab-hint')).toContainText('Troops are back at camp');
  await expect(canvas).toHaveAttribute('data-troops', '');
  await expect(canvas).toHaveAttribute('data-dragons', '');
});

test('with no animals it wants a dragon loses interest: one last fire, then it flies off (owner, on the build of pull request 205)', async ({
  page,
}) => {
  // "it should still cause other mischief, it just loses interest after a
  // bit if there are no animals wandering or the animals in camps are
  // heavily protected."
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { id: 1, x: 0, y: 0 };
  const quiet: FrontierState = {
    ...start,
    animals: [],
    hazards: {
      ...start.hazards,
      dragons: [{ id: 1, x: camp.x + 5, y: camp.y, hits: FRONTIER_DRAGON.hits }],
      nextDragonId: 2,
    },
  };
  const canvas = await openGame(page, startDragonFight(quiet, { s: 1 }));
  await expect(canvas).toHaveAttribute('data-dragon-fight', /^circling /);
  await expect(page.getByTestId('lab-hint')).toContainText('It has lost interest');
  const tip = page.getByTestId('lab2-tutorial-button');
  if (await tip.isVisible()) await tip.click();
  // It lands, then breathes: a fire, and it is gone.
  await page.getByTestId('lab2-end-shift').click();
  await expect(canvas).toHaveAttribute('data-dragon-fight', /^landed /);
  await page.getByTestId('lab2-end-shift').click();
  await expect(page.getByTestId('lab-hint')).toContainText('flown off');
  await expect(canvas).toHaveAttribute('data-dragons', '');
  await expect(canvas).toHaveAttribute('data-fires', /\d+,\d+/);
});

test('making in the recipe book: the row says how many you have, and shows what was just made', async ({
  page,
}) => {
  // Owner, after the 0.28.0 build: "it is not obvious when it is made and it
  // would be good to see how many you have in the item make chip".
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    inventory: new Map([
      ['grass', 9],
      ['hay', 4],
    ]),
  };
  await openGame(page, state);
  await page.getByTestId('lab2-book').click();
  const have = page.getByTestId('lab2-recipe-have-hay');
  await expect(have).toHaveText('Have 4');
  await expect(have).toHaveAttribute('data-count', '4');
  await page.getByTestId('lab2-recipe-make-hay').click();
  // The row's count goes up, says by how much, and the row is marked as just made.
  await expect(have).toHaveText('Have 5 (+1)');
  await expect(have).toHaveAttribute('data-count', '5');
  await expect(page.getByTestId('lab2-recipe-hay')).toHaveAttribute('data-made', 'true');
  await expect(page.getByTestId('lab2-book-note')).toHaveText('✓ Made 1 hay. You have 5.');
  // Again: the mark is on the row made last, the count is right.
  await page.getByTestId('lab2-recipe-make-hay').click();
  await expect(have).toHaveText('Have 6 (+1)');
  // A row not just made says only what is held.
  await page.getByTestId('lab2-book-close').click();
  await page.getByTestId('lab2-book').click();
  await expect(page.getByTestId('lab2-recipe-have-hay')).toHaveText('Have 6');
  await expect(page.getByTestId('lab2-recipe-hay')).toHaveAttribute('data-made', 'false');
});

test('a dragon off the screen is pointed at from the map edge (owner, after the 0.26.0 build)', async ({
  page,
}) => {
  // "The dragon showed up but I couldn't see it."
  const start = createFrontier(110);
  const dragons = [{ id: 1, x: 0, y: 0, hits: FRONTIER_DRAGON.hits }];
  const state: FrontierState = {
    ...start,
    hazards: { ...start.hazards, dragons, nextDragonId: 2 },
  };
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute('data-dragons', '0,0');
  await expect(canvas).toHaveAttribute('data-dragon-pointers', '1');
  // On the screen, it is drawn where it is, fog or not: no pointer.
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const near = [{ id: 1, x: camp.x + 5, y: camp.y + 5, hits: FRONTIER_DRAGON.hits }];
  const shown = await openGame(page, {
    ...start,
    hazards: { ...start.hazards, dragons: near, nextDragonId: 2 },
  });
  await expect(shown).toHaveAttribute('data-dragon-pointers', '0');
});

test('a level-2 camp builds its defenses from its panel (hazards PR 5)', async ({ page }) => {
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2 })),
    inventory: new Map([['wood', 30]]),
  };
  const camp = state.camps[0] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state);
  await expect(canvas).toHaveAttribute('data-defenses', '1:0');
  await tapSquare(page, canvas, camp.x, camp.y);
  await expect(page.getByTestId('lab2-tray')).toHaveAttribute('data-mode', 'camp');
  await page.getByTestId('lab2-camp-tab-defense').click();
  await expect(page.getByTestId('lab2-camp-defense')).toContainText('No defenses · 0/4');
  await page.getByTestId('lab2-build-defense').click();
  await expect(page.getByTestId('lab2-camp-defense')).toContainText('Palisade · 1/4');
  // The camp's marker shows it: a palisade round it and a shield with 1.
  await expect(canvas).toHaveAttribute('data-defenses', '1:1');
  await expect(page.getByTestId('lab-res-wood')).toHaveAttribute('data-count', '15');
  // The next level needs stone, which the store does not hold.
  await expect(page.getByTestId('lab2-build-defense')).toBeDisabled();
});

test('what is done in a shift is kept when the app is closed and opened again', async ({
  page,
}) => {
  // Owner, after the 0.31.0 build: "The defense math isn't correct. This camp
  // was a fortress." The run was saved only at End shift: defenses built
  // during a shift were gone if the app closed (or was updated) before it,
  // and the game opened at the start of that shift with nothing said.
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2 })),
    inventory: new Map([['wood', 30]]),
  };
  const camp = state.camps[0] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state);
  await tapSquare(page, canvas, camp.x, camp.y);
  await page.getByTestId('lab2-camp-tab-defense').click();
  await page.getByTestId('lab2-build-defense').click();
  await expect(canvas).toHaveAttribute('data-defenses', '1:1');
  const taps = await page.getByTestId('lab2-hud').getAttribute('data-taps');
  // Close and open again, mid-shift.
  await page.reload();
  const again = page.getByTestId('lab-map');
  await expect(again).toHaveAttribute('data-defenses', '1:1');
  await expect(page.getByTestId('lab-res-wood')).toHaveAttribute('data-count', '15');
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-taps', taps ?? '');
  // The same when the app only goes to the background and is killed there:
  // it is saved the moment it is hidden.
  await tapSquare(page, again, camp.x, camp.y);
  await page.getByTestId('lab2-camp-tab-defense').click();
  await expect(page.getByTestId('lab2-camp-defense')).toContainText('Palisade · 1/4');
});

test('a rainy night shows rain falling, and its news one line at a time (hazards PR 1)', async ({
  page,
}) => {
  // Owner, on the hazards build: "We need a rain scene for when it rains."
  // Find a seed and shift whose night rains: End shift from shift 1 until one does.
  const state: FrontierState = {
    ...createFrontier(110),
    inventory: new Map([
      ['wood', 50],
      ['apple', 50],
    ]),
  };
  await openGame(page, state);
  const night = page.getByTestId('lab2-night');
  let rained = false;
  for (let k = 0; k < 30 && !rained; k += 1) {
    await page.getByTestId('lab2-end-shift').click();
    await expect(night).toBeVisible();
    rained = (await night.getAttribute('data-rain')) === 'true';
    if (rained) {
      await expect(page.getByTestId('lab2-night-rain')).toBeVisible();
      await expect(night).toContainText('Rain 🌧');
    } else {
      await expect(page.getByTestId('lab2-night-rain')).toHaveCount(0);
    }
    // Each sentence of the news is a line of its own.
    expect(await page.getByTestId('lab2-night-summary').locator('p').count()).toBeGreaterThan(0);
    await night.click();
    await expect(night).toHaveCount(0);
    // A market day's market opens after the night: close it to go on.
    const close = page.getByTestId('lab2-market-close');
    if ((await close.count()) > 0 && (await close.isVisible())) await close.click();
  }
  expect(rained).toBe(true);
});

test('setting a pump and putting a fire out redraw the ground, so the map shows them', async ({
  page,
}) => {
  // Owner, on the hazards build: "Can't see pump when you set it down." The
  // ground is drawn once and kept; a change to the hazards alone must draw
  // it again.
  const start = createFrontier(110);
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  const width = start.cube.size.x;
  // Two bare squares in the camp's ring: nothing growing and no animal, so
  // a tap meets the water or the fire first.
  const bare: { x: number; y: number }[] = [];
  for (let dy = -5; dy <= 5 && bare.length < 2; dy += 1) {
    for (let dx = -5; dx <= 5; dx += 1) {
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) continue; // the camp itself
      const x = camp.x + dx;
      const y = camp.y + dy;
      const i = x + width * y;
      const animal = start.animals.some((a) => a.x === x && a.y === y);
      if ((start.features[i] ?? 0) === 0 && !animal && bare.length < 2) bare.push({ x, y });
    }
  }
  const [wet, hot] = bare;
  if (wet === undefined || hot === undefined) throw new Error('two bare squares near the camp');
  const state: FrontierState = {
    ...start,
    inventory: new Map([['pump', 1]]),
    hazards: {
      ...start.hazards,
      flooded: start.hazards.flooded.map((_, i) => i === wet.x + width * wet.y),
      fires: start.hazards.fires.map((_, i) => i === hot.x + width * hot.y),
    },
  };
  const canvas = await openGame(page, state);
  const draws = async (): Promise<number> => Number(await canvas.getAttribute('data-ground-draws'));
  const before = await draws();
  await tapSquare(page, canvas, wet.x, wet.y);
  await expect(canvas).toHaveAttribute('data-pumps', `${wet.x},${wet.y}`);
  await expect.poll(draws).toBeGreaterThan(before);
  const afterPump = await draws();
  await tapSquare(page, canvas, hot.x, hot.y);
  await expect(canvas).toHaveAttribute('data-fires', '');
  await expect.poll(draws).toBeGreaterThan(afterPump);
});

test('marauders walk the map in rounds while the day waits (encounters PR 1)', async ({ page }) => {
  const start = createFrontier(110);
  const stocked = { ...start, inventory: new Map([...start.inventory, ['wood', 100]]) };
  const raided = startRaid(stocked, start.camps[0]?.id ?? 1, 2, { s: 7 });
  expect(raided.hazards.encounter?.marauders).toHaveLength(2);
  const canvas = await openGame(page, raided);
  const button = page.getByTestId('lab2-end-shift');
  await expect(button).toHaveText('Next round');
  const first = (await canvas.getAttribute('data-marauders')) ?? '';
  expect(first.split(' ')).toHaveLength(2);
  // The day waits: a tap on the map does nothing but say so.
  const camp = start.camps[0] ?? { x: 0, y: 0 };
  await tapSquare(page, canvas, camp.x + 3, camp.y);
  await expect(page.getByTestId('lab-hint')).toContainText('Marauders! Round 1');
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute(
    'data-taps',
    String(FRONTIER_SHIFT.taps),
  );
  // A round: they have moved.
  await button.click();
  await expect(page.getByTestId('lab-hint')).toContainText('Round 2');
  await expect(canvas).not.toHaveAttribute('data-marauders', first);
  // Played out, the raid ends and the day can start.
  for (let round = 2; round <= FRONTIER_ENCOUNTER.rounds; round += 1) {
    if ((await button.textContent()) !== 'Next round') break;
    await button.click();
  }
  await expect(button).toHaveText('End shift');
  await expect(canvas).toHaveAttribute('data-marauders', '');
  await expect(page.getByTestId('lab-hint')).toContainText('stole 19 wood');
});

test('a stone wall comes with two guard dogs, deployed in a raid with no barracks (owner, on build 367)', async ({
  page,
}) => {
  const start = createFrontier(110);
  // Owner: "Let's have a level of camp defenses come with guard dogs".
  const state: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, defense: 1 })),
    inventory: new Map([
      ['wood', 30],
      ['stone', 30],
    ]),
  };
  const camp = state.camps[0] ?? { id: 1, x: 0, y: 0 };
  const canvas = await openGame(page, state);
  await tapSquare(page, canvas, camp.x, camp.y);
  await page.getByTestId('lab2-camp-tab-defense').click();
  // Before the wall: the panel says what it comes with.
  await expect(page.getByTestId('lab2-camp-dogs')).toContainText(
    'Stone wall comes with 2 guard dogs',
  );
  await page.getByTestId('lab2-build-defense').click();
  await expect(page.getByTestId('lab2-camp-defense')).toContainText('Stone wall · 2/4');
  await expect(page.getByTestId('lab2-camp-dogs')).toHaveAttribute('data-dogs', '2');
  await expect(page.getByTestId('lab2-camp-dogs')).toContainText('2 guard dogs');

  // In a raid they are on the deploy card, with no barracks and no hiring;
  // one that is resting is drawn in the panel and is not on the card.
  const walled: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, defense: 2, dogsHealing: [2] })),
  };
  const raid = startRaid(walled, camp.id, 3, { s: 7 });
  const fight = await openGame(page, raid);
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  await expect(page.getByTestId('lab2-deploy-pick-dog')).toHaveText('🐕 Guard dog ×1');
  await page.getByTestId('lab2-deploy-pick-dog').click();
  await expect(fight).toHaveAttribute(
    'data-deploy-squares',
    String(deploySquares(raid, 'dog').length),
  );
});

test('a pointer at a marauder off the screen is never under a button or the deploy card (owner, on build 371)', async ({
  page,
}) => {
  const start = createFrontier(110);
  const guarded: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, barracks: true, guards: 1 })),
  };
  const raid = startRaid(guarded, guarded.camps[0]?.id ?? 1, 1, { s: 7 });
  const one = raid.hazards.encounter?.marauders[0];
  if (raid.hazards.encounter === null || one === undefined) throw new Error('no raid');
  // Marauders all down the map's left and right edges and along its bottom,
  // so there is a pointer wherever a button could cover one.
  const size = raid.cube.size;
  const marauders = [];
  for (let y = 0; y < size.y; y += 2) {
    marauders.push({ ...one, x: 0, y }, { ...one, x: size.x - 1, y });
  }
  for (let x = 0; x < size.x; x += 2) {
    marauders.push({ ...one, x, y: size.y - 1 });
  }
  const state: FrontierState = {
    ...raid,
    hazards: { ...raid.hazards, encounter: { ...raid.hazards.encounter, marauders } },
  };
  const canvas = await openGame(page, state);
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  await expect(canvas).not.toHaveAttribute('data-marauder-pointers', '0');
  // Wait for the buttons to be measured (CAMP_LOOK.coverCheckMs), then read.
  await page.waitForTimeout(600);
  const under = await page.evaluate(() => {
    const map = document.querySelector('[data-testid="lab-map"]');
    if (!(map instanceof HTMLElement)) return ['no map'];
    const box = map.getBoundingClientRect();
    const spots = (map.dataset['marauderPointerAt'] ?? '').split(' ').filter((t) => t !== '');
    const found: string[] = spots.length === 0 ? ['no pointers'] : [];
    for (const spot of spots) {
      const [x, y] = spot.split(',').map(Number);
      // What is on top of the page at the pointer's middle: it must be the map.
      const top = document.elementFromPoint(box.left + (x ?? 0), box.top + (y ?? 0));
      if (top !== map)
        found.push(`${spot} is under ${top?.getAttribute('data-testid') ?? top?.className ?? '?'}`);
    }
    return found;
  });
  expect(under).toEqual([]);
});

test('a fight shows only after the night: nothing changes behind the night as it falls (owner, on build 373)', async ({
  page,
}) => {
  // Owner: "Right now the combat view and map is drawn before the night
  // screen. Let's have the night screen come first so there are no changes
  // to the map or view before the night scene."
  // The combat playtest: every night brings a fight.
  const canvas = await openGame(page, createCombatPlaytest(7));
  const hud = page.getByTestId('lab2-hud');
  const button = page.getByTestId('lab2-end-shift');
  const hintBefore = await page.getByTestId('lab-hint').textContent();
  await button.click();
  const night = page.getByTestId('lab2-night');
  await expect(night).toBeVisible();
  // Behind the night it is still the evening: no deploy card, no Next round,
  // the same shift, the same hint, no fight on the map.
  await expect(page.getByTestId('lab2-deploy')).toBeHidden();
  await expect(button).toHaveText('End shift');
  await expect(hud).toHaveAttribute('data-shift', '1');
  await expect(page.getByTestId('lab-hint')).toHaveText(hintBefore ?? '');
  await expect(canvas).toHaveAttribute('data-marauders', '');
  // The morning: the fight is there.
  await night.click();
  await expect(night).toHaveCount(0);
  await expect(hud).toHaveAttribute('data-shift', '2');
  await expect(button).toHaveText('Next round');
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
});

test('a cave troll comes out of the mine and is fought like a raid (owner, on build 373)', async ({
  page,
}) => {
  // Owner: "Let's have cave trolls demolish a mine able block at level 12 or
  // lower and appear at night." The combat playtest has a pit 12 deep.
  const start = createCombatPlaytest(7);
  const hole = trollHoles(start)[0];
  const camp = start.camps[0];
  if (hole === undefined || camp === undefined) throw new Error('no hole');
  const state = startTrollRaid(start, { ...hole, campId: camp.id });
  const canvas = await openGame(page, state);
  // The fight is the raid's: the deploy card, Next round, one foe on the map.
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  const button = page.getByTestId('lab2-end-shift');
  await expect(button).toHaveText('Next round');
  await expect(canvas).toHaveAttribute('data-marauders', `${hole.x},${hole.y}`);
  await expect(page.getByTestId('lab-hint')).toContainText('🧌');
  // Fight with nobody deployed: the hint says whose fight it is, and the troll walks.
  await page.getByTestId('lab2-deploy-done').click();
  await button.click();
  await expect(canvas).not.toHaveAttribute('data-marauders', `${hole.x},${hole.y}`);
  // Played out with no troops, it reaches the camp, tears things down and goes home.
  for (let round = 2; round <= FRONTIER_ENCOUNTER.rounds; round += 1) {
    if ((await button.textContent()) !== 'Next round') break;
    await button.click();
  }
  await expect(button).toHaveText('End shift');
  await expect(page.getByTestId('lab-hint')).toContainText('cave troll');
  // A card says how the battle went (owner, on build 385: "We need a victory
  // card after battle"): this one was lost, so it says what the troll did.
  const card = page.getByTestId('lab2-battle');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-won', 'false');
  await expect(page.getByTestId('lab2-battle-title')).toHaveText('🧌 The troll got away');
  await expect(page.getByTestId('lab2-battle-lines')).toContainText('tore down');
  await page.getByTestId('lab2-battle-continue').click();
  await expect(card).toBeHidden();
});

test('a barracks is built and a guard hired from the camp panel (encounters PR 2)', async ({
  page,
}) => {
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: FRONTIER_BARRACKS.minLevel })),
    inventory: new Map([
      ['wood', 60],
      ['stone', 60],
      ['coin', 100],
      ['sword', 1],
      ['ironIngot', 2],
    ]),
  };
  const camp = state.camps[0] ?? { x: 0, y: 0 };
  const canvas = await openGame(page, state);
  await tapSquare(page, canvas, camp.x, camp.y);
  await page.getByTestId('lab2-camp-tab-guards').click();
  // Owner, on build 358: "We need a barracks icon for camps": the map draws
  // one on the camp once it is built.
  await expect(canvas).toHaveAttribute('data-barracks', '');
  await page.getByTestId('lab2-build-barracks').click();
  await expect(canvas).toHaveAttribute('data-barracks', String(state.camps[0]?.id ?? 1));
  const troops = page.getByTestId('lab2-camp-guards');
  await expect(troops).toHaveAttribute('data-troops', '0');
  await page.getByTestId('lab2-hire-guard').click();
  await expect(troops).toHaveAttribute('data-troops', '1');
  await expect(troops).toContainText(`⚔️ 1 · 🏹 0 · 🛡️ 0 of ${FRONTIER_BARRACKS.capacity}`);
  await expect(page.getByTestId('lab-res-coin')).toHaveAttribute(
    'data-count',
    String(100 - FRONTIER_GUARD.coins),
  );
  // The sword went with the guard: another cannot be hired.
  await expect(page.getByTestId('lab2-hire-guard')).toBeDisabled();
  // The kind button goes round the kinds (encounters PR 3): an archer needs no sword.
  const kind = page.getByTestId('lab2-hire-kind');
  await expect(kind).toHaveAttribute('data-kind', 'guard');
  await kind.click();
  await expect(page.getByTestId('lab2-hire-kind')).toHaveAttribute('data-kind', 'archer');
  await page.getByTestId('lab2-hire-guard').click();
  await expect(troops).toContainText(`⚔️ 1 · 🏹 1 · 🛡️ 0 of ${FRONTIER_BARRACKS.capacity}`);
  await expect(page.getByTestId('lab-res-coin')).toHaveAttribute(
    'data-count',
    String(100 - FRONTIER_GUARD.coins - FRONTIER_ARCHER.coins),
  );
  // A knight costs more than is left.
  await page.getByTestId('lab2-hire-kind').click();
  await expect(page.getByTestId('lab2-hire-kind')).toHaveAttribute('data-kind', 'knight');
  await expect(page.getByTestId('lab2-hire-guard')).toBeDisabled();
});

test('in a raid a guard is deployed with a tap, and strikes the marauder beside it (encounters PR 2)', async ({
  page,
}) => {
  const start = createFrontier(110);
  const guarded: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, barracks: true, guards: 1 })),
  };
  const raid = startRaid(guarded, guarded.camps[0]?.id ?? 1, 1, { s: 7 });
  const camp = raid.camps[0] ?? { id: 1, x: 0, y: 0 };
  // Two open squares side by side near the camp: the guard's, and the marauder's.
  let spot: { x: number; y: number } | null = null;
  for (let y = camp.y - 3; y <= camp.y + 3 && spot === null; y += 1) {
    for (let x = camp.x + 2; x <= camp.x + 2; x += 1) {
      if (
        deployRefusal(raid, camp.id, x, y) === null &&
        deployRefusal(raid, camp.id, x + 1, y) === null
      )
        spot = { x, y };
    }
  }
  if (spot === null || raid.hazards.encounter === null) throw new Error('no room near the camp');
  const at = spot;
  const state: FrontierState = {
    ...raid,
    hazards: {
      ...raid.hazards,
      encounter: {
        ...raid.hazards.encounter,
        // A plain raider, whatever kind was drawn.
        marauders: raid.hazards.encounter.marauders.map((m) => ({
          ...m,
          kind: 'raider' as const,
          hits: RAIDER_HITS,
          x: at.x + 1,
          y: at.y,
        })),
      },
    },
  };
  const canvas = await openGame(page, state);
  await expect(page.getByTestId('lab-hint')).toContainText('1 ready');
  // The fight starts with the deploy card (owner, on build 349: "a deploy
  // troops card that lists available troops. You select the troop and you can
  // see the squares where you can deploy them"): the guard, and its squares.
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  await expect(page.getByTestId('lab2-deploy-pick-guard')).toHaveText('⚔️ Guard ×1');
  await expect(page.getByTestId('lab2-undo')).toBeHidden();
  // Nothing is outlined, and a tap on the map deploys nothing, until a troop is picked.
  await expect(canvas).toHaveAttribute('data-deploy-squares', '0');
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-troops', '');
  // The card is a narrow column on the map's left (owner, on build 351: "more
  // compact and tall on the left hand side. We want to be able to see as much
  // of the map as possible").
  const cardBox = await page.getByTestId('lab2-deploy').boundingBox();
  const mapBox = await canvas.boundingBox();
  if (cardBox === null || mapBox === null) throw new Error('no card');
  expect(cardBox.x - mapBox.x).toBeLessThan(16);
  expect(cardBox.width).toBeLessThan(mapBox.width * 0.4);
  // Picking the guard puts the card away and outlines its squares ("Have the
  // card disappear when you select the troop to place. Outline the squares").
  await page.getByTestId('lab2-deploy-pick-guard').click();
  await expect(page.getByTestId('lab2-deploy')).toBeHidden();
  await expect(canvas).toHaveAttribute(
    'data-deploy-squares',
    String(deploySquares(state, 'guard').length),
  );
  // A tap off the outline deploys nothing: the guard is put down, and the card is back.
  await tapSquare(page, canvas, camp.x + 6, camp.y);
  await expect(canvas).toHaveAttribute('data-troops', '');
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  await expect(canvas).toHaveAttribute('data-deploy-squares', '0');
  await page.getByTestId('lab2-deploy-pick-guard').click();
  await tapSquare(page, canvas, at.x, at.y);
  // The last troop is out: the card closes, and the combat turn begins.
  await expect(page.getByTestId('lab2-deploy')).toBeHidden();
  await expect(canvas).toHaveAttribute('data-deploy-squares', '0');
  await expect(canvas).toHaveAttribute('data-troops', `${at.x},${at.y}`);
  await expect(page.getByTestId('lab-hint')).toContainText('Guard deployed');
  // Deployed, it has its whole turn: it can move and strike.
  await expect(canvas).toHaveAttribute('data-troop-turns', '--');
  // A tap on the marauder shows what the strike would do, and what comes back
  // (owner: "Preview and confirm", "Counterattacks"); nothing has happened yet.
  await tapSquare(page, canvas, at.x + 1, at.y);
  const preview = page.getByTestId('lab2-fight-text');
  await expect(preview).toContainText(
    `Guard → Raider: ${FRONTIER_GUARD.strike} damage, ${RAIDER_HITS - FRONTIER_GUARD.strike} left · it hits back 1 (${FRONTIER_GUARD.hits - 1} left)`,
  );
  await expect(canvas).toHaveAttribute('data-troop-turns', '--');
  // The guard is picked for the strike, and the marauder beside it is marked red.
  await expect(canvas).toHaveAttribute('data-strike-targets', '1');
  // Cancel puts it away; Strike orders it, and the guard is done for the round.
  await page.getByTestId('lab2-strike-cancel').click();
  await expect(page.getByTestId('lab2-fight')).toBeHidden();
  await tapSquare(page, canvas, at.x + 1, at.y);
  await page.getByTestId('lab2-strike-confirm').click();
  await expect(page.getByTestId('lab-hint')).toContainText('A hit');
  await expect(page.getByTestId('lab-hint')).toContainText('It hit back');
  await expect(canvas).toHaveAttribute('data-troop-turns', 'ma');
  await expect(page.getByTestId('lab2-fight')).toBeHidden();
  // With no strike to show, a tap on the marauder shows its plan: it strikes
  // the guard beside it, and threatens the 8 squares round it.
  await tapSquare(page, canvas, at.x + 1, at.y);
  await expect(page.getByTestId('lab-hint')).toContainText('It strikes next');
  await expect(canvas).toHaveAttribute('data-marauder-plan', /^\d+:0:8$/);
  // The round ends: the raider strikes the guard, and the guard's answer beats it.
  await page.getByTestId('lab2-end-shift').click();
  await expect(canvas).toHaveAttribute('data-marauders', '');
  // The battle is won, and a card says so with the loot the raider dropped
  // (owner, on build 385: "We need a victory card after battle and you should
  // earn loot for every battle won").
  const won = page.getByTestId('lab2-battle');
  await expect(won).toBeVisible();
  await expect(won).toHaveAttribute('data-won', 'true');
  await expect(page.getByTestId('lab2-battle-title')).toHaveText('⚔️ Victory!');
  await expect(page.getByTestId('lab2-battle-lines')).toContainText('Marauders beaten: 1 of 1');
  await expect(page.getByTestId('lab2-battle-lines')).toContainText('Loot: 15 coins');
  await page.getByTestId('lab2-battle-continue').click();
  await expect(won).toBeHidden();
});

test('with the deploy card up the map drags past it, so its left columns can be seen', async ({
  page,
}) => {
  // Owner, on build 354: "Need to be able to drag the map past the card so
  // you can see the whole map when it is up."
  const start = createFrontier(110);
  const guarded: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, barracks: true, guards: 1 })),
  };
  const raid = startRaid(guarded, guarded.camps[0]?.id ?? 1, 1, { s: 7 });
  const canvas = await openGame(page, raid);
  const card = page.getByTestId('lab2-deploy');
  await expect(card).toBeVisible();
  const box = await canvas.boundingBox();
  const cardBox = await card.boundingBox();
  if (box === null || cardBox === null) throw new Error('the map is not on screen');
  // Drag the map right, from clear of the card, until it goes no further.
  const y = box.y + box.height * 0.7;
  for (let drag = 0; drag < 12; drag += 1) {
    await page.mouse.move(box.x + box.width * 0.3, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.95, y, { steps: 6 });
    await page.mouse.up();
  }
  // Where the map's left edge is on the screen, in pixels from the map's box.
  const leftEdge = async (): Promise<number> => {
    const camX = Number(await canvas.getAttribute('data-cam-x'));
    const cells = Number(await canvas.getAttribute('data-cells'));
    return (-camX * box.width) / cells;
  };
  // The whole map is clear of the card.
  expect(await leftEdge()).toBeGreaterThanOrEqual(cardBox.x + cardBox.width - box.x);
  // A troop is picked: the card goes, and the map comes back to its usual limit.
  await page.getByTestId('lab2-deploy-pick-guard').click();
  await expect(card).toBeHidden();
  expect(await leftEdge()).toBeLessThan(cardBox.width);
});

test('a troop moves once a round over its blue squares, and the move can be taken back', async ({
  page,
}) => {
  // Owner, on build 345: "Troops should have a radius of movement per turn.
  // 2-3 squares is way to small." Then: "Let's do it like a tactical RPG."
  const start = createFrontier(110);
  const guarded: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, barracks: true, guards: 1 })),
  };
  const raid = startRaid(guarded, guarded.camps[0]?.id ?? 1, 1, { s: 7 });
  const camp = raid.camps[0] ?? { id: 1, x: 0, y: 0 };
  const at = { x: camp.x + 2, y: camp.y };
  expect(deployRefusal(raid, camp.id, at.x, at.y)).toBeNull();
  // Where the engine says the guard can go from there, next round: the farthest square.
  const deployed = frontierAct(raid, { kind: 'deployTroop', id: camp.id, x: at.x, y: at.y }).state;
  const fresh = frontierAct(deployed, { kind: 'endRound' }).state;
  const far = (sq: { x: number; y: number }): number =>
    Math.abs(sq.x - at.x) + Math.abs(sq.y - at.y);
  const reach = troopReach(fresh, 1);
  const first = [...reach].sort((a, b) => far(b) - far(a))[0];
  if (first === undefined) throw new Error('nowhere to move');
  expect(far(first)).toBe(FRONTIER_GUARD.steps);
  const canvas = await openGame(page, raid);
  await page.getByTestId('lab2-deploy-pick-guard').click();
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-troops', `${at.x},${at.y}`);
  await page.getByTestId('lab2-end-shift').click();
  // A new round: it can move and strike, and its reach is shaded while it is picked.
  await expect(canvas).toHaveAttribute('data-troop-turns', '--');
  // A tap on it picks it; another lets go.
  await expect(canvas).toHaveAttribute('data-troop-reach', '0');
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-troop-reach', String(reach.length));
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-troop-reach', '0');
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-troop-reach', String(reach.length));
  await expect(page.getByTestId('lab-hint')).toContainText('blue: move there');
  // One tap, five squares off: that is its move for the round.
  await tapSquare(page, canvas, first.x, first.y);
  await expect(canvas).toHaveAttribute('data-troops', `${first.x},${first.y}`);
  await expect(canvas).toHaveAttribute('data-troop-turns', 'm-');
  // It walks there square by square, by the engine's shortest way (owner, on
  // build 367): five steps, each to a face neighbour.
  const way = troopPath(fresh, 1, first.x, first.y) ?? [];
  expect(way).toHaveLength(FRONTIER_GUARD.steps);
  await expect(canvas).toHaveAttribute(
    'data-troop-way',
    way.map((sq) => `${sq.x},${sq.y}`).join(' '),
  );
  await expect(canvas).toHaveAttribute('data-troop-reach', '0');
  await tapSquare(page, canvas, at.x + 1, at.y);
  await expect(page.getByTestId('lab-hint')).toContainText('It has moved this round');
  // Until it strikes the move can be taken back (owner: "Preview and confirm").
  // It is a small Undo chip in Undo's corner, not a bar over the map (owner, on build 358).
  const undoMove = page.getByTestId('lab2-take-back');
  await expect(undoMove).toHaveText('↶ Undo');
  await expect(page.getByTestId('lab2-fight')).toBeHidden();
  await expect(page.getByTestId('lab2-undo')).toBeHidden();
  const chip = await undoMove.boundingBox();
  const mapBox = await canvas.boundingBox();
  if (chip === null || mapBox === null) throw new Error('no chip');
  expect(chip.width).toBeLessThan(mapBox.width * 0.3);
  expect(chip.x).toBeGreaterThan(mapBox.x + mapBox.width / 2);
  await undoMove.click();
  await expect(canvas).toHaveAttribute('data-troops', `${at.x},${at.y}`);
  await expect(canvas).toHaveAttribute('data-troop-turns', '--');
  await expect(canvas).toHaveAttribute('data-troop-reach', String(reach.length));
  await expect(page.getByTestId('lab2-take-back')).toBeHidden();
});

test('an archer is picked with the deploy button, and strikes a marauder from afar (encounters PR 3)', async ({
  page,
}) => {
  const start = createFrontier(110);
  const held: FrontierState = {
    ...start,
    camps: start.camps.map((c) => ({ ...c, level: 2, barracks: true, guards: 1, archers: 1 })),
  };
  const raid = startRaid(held, held.camps[0]?.id ?? 1, 1, { s: 7 });
  const camp = raid.camps[0] ?? { id: 1, x: 0, y: 0 };
  if (raid.hazards.encounter === null) throw new Error('no raid');
  // A square for the archer near the camp, and the marauder 3 squares east of it.
  let spot: { x: number; y: number } | null = null;
  for (let y = camp.y - 3; y <= camp.y + 3 && spot === null; y += 1) {
    if (deployRefusal(raid, camp.id, camp.x + 2, y, 'archer') === null) spot = { x: camp.x + 2, y };
  }
  if (spot === null) throw new Error('no room near the camp');
  const at = spot;
  const state: FrontierState = {
    ...raid,
    hazards: {
      ...raid.hazards,
      encounter: {
        ...raid.hazards.encounter,
        marauders: raid.hazards.encounter.marauders.map((m) => ({
          ...m,
          kind: 'thief' as const,
          hits: 1,
          x: at.x + FRONTIER_ARCHER.range,
          y: at.y,
        })),
      },
    },
  };
  const canvas = await openGame(page, state);
  // Two kinds are ready: the deploy card lists both.
  const guardRow = page.getByTestId('lab2-deploy-pick-guard');
  const archerRow = page.getByTestId('lab2-deploy-pick-archer');
  await expect(guardRow).toHaveText('⚔️ Guard ×1');
  await expect(archerRow).toHaveText('🏹 Archer ×1');
  await archerRow.click();
  await expect(page.getByTestId('lab2-deploy')).toBeHidden();
  await expect(page.getByTestId('lab-hint')).toContainText('Archer: takes 1 hit');
  await tapSquare(page, canvas, at.x, at.y);
  await expect(canvas).toHaveAttribute('data-troop-kinds', 'archer');
  await expect(page.getByTestId('lab-hint')).toContainText('Archer deployed');
  // The card is back with only the guard on it. While it is open a tap on the thief orders nothing.
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  await expect(archerRow).toHaveCount(0);
  await expect(guardRow).toBeVisible();
  await tapSquare(page, canvas, at.x + FRONTIER_ARCHER.range, at.y);
  await expect(page.getByTestId('lab2-fight')).toBeHidden();
  // Fight closes the card with the guard held back: a button in Undo's place opens it again.
  await page.getByTestId('lab2-deploy-done').click();
  await expect(page.getByTestId('lab2-deploy')).toBeHidden();
  await expect(page.getByTestId('lab2-deploy-kind')).toHaveText('⚔️ Deploy ×1');
  // The guard held back is brought out later, from the card.
  await page.getByTestId('lab2-deploy-kind').click();
  await expect(page.getByTestId('lab2-deploy')).toBeVisible();
  await guardRow.click();
  await tapSquare(page, canvas, at.x, at.y + 1 <= camp.y + 3 ? at.y + 1 : at.y - 1);
  await expect(canvas).toHaveAttribute('data-troop-kinds', 'archer guard');
  // Back to the archer. The first tap on the thief shows the strike (out of
  // the thief's reach: no answer), the second orders it.
  await tapSquare(page, canvas, at.x, at.y);
  await tapSquare(page, canvas, at.x + FRONTIER_ARCHER.range, at.y);
  await expect(page.getByTestId('lab2-fight-text')).toContainText(
    'Archer → Thief: 1 damage, beaten',
  );
  await tapSquare(page, canvas, at.x + FRONTIER_ARCHER.range, at.y);
  await expect(page.getByTestId('lab-hint')).toContainText('Thief beaten');
  await expect(canvas).toHaveAttribute('data-marauders', '');
  // That was the last marauder: the raid is over at once, with no round to
  // end (owner, on build 371: "Marauders are finished but it still says next
  // round and waits"). The troops are home and the day's button is back.
  await expect(page.getByTestId('lab2-end-shift')).toHaveText('End shift');
  await expect(canvas).toHaveAttribute('data-troop-kinds', '');
  await expect(page.getByTestId('lab-hint')).toContainText('Troops are back at camp');
});

test('a barricade is built from the build tool; marauders with no way round break it (encounters PR 3)', async ({
  page,
}) => {
  const start = createFrontier(110);
  const stocked: FrontierState = {
    ...start,
    // Bare ground: a building goes only where nothing grows.
    features: start.features.map(() => 0),
    inventory: new Map([
      ['wood', 60],
      ['stone', 20],
    ]),
  };
  const camp = stocked.camps[0] ?? { id: 1, x: 0, y: 0 };
  // A square near the camp whose four neighbours can all take a barricade.
  let spot: { x: number; y: number } | null = null;
  const sides = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  for (let y = camp.y - 5; y <= camp.y + 5 && spot === null; y += 1) {
    for (let x = camp.x - 5; x <= camp.x + 5 && spot === null; x += 1) {
      const free = (sx: number, sy: number): boolean =>
        buildRefusal(stocked, 'barricade', sx, sy) === null;
      if (free(x, y) && sides.every(([dx, dy]) => free(x + dx, y + dy))) spot = { x, y };
    }
  }
  if (spot === null) throw new Error('no open ground near the camp');
  const at = spot;
  // Built from the build tool, for wood and a tap.
  let canvas = await openGame(page, stocked);
  await page.getByTestId('lab2-place-tool').click();
  await page.getByTestId('lab2-place-barricade').click();
  await expect(page.getByTestId('lab2-build-line')).toContainText('Marauders go round it');
  await tapSquare(page, canvas, at.x + 1, at.y);
  await expect(canvas).toHaveAttribute('data-buildings', `barricade@${at.x + 1},${at.y}`);
  await expect(page.getByTestId('lab-res-wood')).toHaveAttribute(
    'data-count',
    String(60 - (FRONTIER_BARRICADE.cost[0]?.count ?? 0)),
  );
  // A raid, with a raider boxed in by four barricades: no way, so it breaks one.
  const boxed: FrontierState = {
    ...stocked,
    buildings: sides.map(([dx, dy]) => ({
      kind: 'barricade' as const,
      x: at.x + dx,
      y: at.y + dy,
      workers: 0,
      horses: 0,
    })),
  };
  const raid = startRaid(boxed, camp.id, 1, { s: 7 });
  if (raid.hazards.encounter === null) throw new Error('no raid');
  canvas = await openGame(page, {
    ...raid,
    hazards: {
      ...raid.hazards,
      encounter: {
        ...raid.hazards.encounter,
        marauders: raid.hazards.encounter.marauders.map((m) => ({
          ...m,
          kind: 'raider' as const,
          hits: RAIDER_HITS,
          x: at.x,
          y: at.y,
        })),
      },
    },
  });
  await page.getByTestId('lab2-end-shift').click();
  await expect(page.getByTestId('lab-hint')).toContainText('breaking a barricade');
  await expect(canvas).toHaveAttribute('data-marauders', `${at.x},${at.y}`);
  await expect(canvas).toHaveAttribute(
    'data-siege',
    new RegExp(`:${FRONTIER_BARRICADE.hits - 1}$`),
  );
  // Two more rounds and it is through.
  await page.getByTestId('lab2-end-shift').click();
  await page.getByTestId('lab2-end-shift').click();
  await expect(page.getByTestId('lab-hint')).toContainText('A barricade is broken');
});
