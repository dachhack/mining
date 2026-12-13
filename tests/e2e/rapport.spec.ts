// Rapport with the buyers (contracts plan, step 2): what a run reaches is
// kept on the phone, and the next run starts with it. Nothing shows rapport
// on screen yet, so this reads the saves.
import { expect, test } from '@playwright/test';
import { createFrontier, noRapport, saveFrontier } from '../../src/engine';

test.use({ viewport: { width: 390, height: 844 } });

const RUN_KEY = 'mining-game.run';
const FAMILY_KEY = 'mining-game.family';

test('a run hands on the tier each buyer reached, and a new run starts from it', async ({
  page,
}) => {
  // A run with 250 rapport with the Builder (Regular, whose floor is 100)
  // and 40 with the Cook (still a Stranger).
  const state = { ...createFrontier(110), rapport: { ...noRapport(), builder: 250, cook: 40 } };
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  await expect(page.getByTestId('lab-map')).toHaveAttribute('data-camps', '1');

  // Opening the run saves it, and with it what it hands on.
  const family = await page.evaluate((key) => window.localStorage.getItem(key), FAMILY_KEY);
  expect(JSON.parse(family ?? 'null')).toEqual({
    rapport: { builder: 100, smith: 0, jeweler: 0, cook: 0 },
  });

  // With no run saved, the game starts a new one: it has the Builder's 100.
  await page.evaluate((key) => window.localStorage.removeItem(key), RUN_KEY);
  await page.reload();
  await expect(page.getByTestId('lab-map')).toHaveAttribute('data-camps', '1');
  const run = await page.evaluate((key) => window.localStorage.getItem(key), RUN_KEY);
  const saved = JSON.parse(run ?? 'null') as { seed: number; rapport: unknown } | null;
  expect(saved?.rapport).toEqual({ builder: 100, smith: 0, jeweler: 0, cook: 0 });
  expect(saved?.seed).not.toBe(110);
});
