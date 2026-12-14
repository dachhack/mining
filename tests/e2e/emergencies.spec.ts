// Emergency needs (emergencies.ts; owner, question 247): a buyer's urgent
// order shows in an "Urgent" section of the goals card (🎯), and Deliver pays
// double, for no taps, on any shift.
import { expect, test } from '@playwright/test';
import { FRONTIER_SHIFT } from '../../src/data/frontier';
import { createFrontier, emergencyPay, emergencyRapport, saveFrontier } from '../../src/engine';
import type { FrontierState } from '../../src/engine';

test.use({ viewport: { width: 390, height: 844 } });

test('deliver an urgent order from the goals card, for double pay', async ({ page }) => {
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    shift: 12,
    camps: start.camps.map((c) => ({ ...c, level: 3 })),
    emergencies: [{ contract: 't1-stone', buyer: 'builder', cause: 'fire', cameOn: 11, due: 14 }],
    inventory: new Map([['stone', 100]]),
  };
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    'mining-game.run',
    saveFrontier(state),
  ] as const);
  await page.reload();
  await expect(page.getByTestId('lab-map')).toHaveAttribute('data-camps', '1');
  await page.getByTestId('lab2-goals').click();
  const row = page.getByTestId('lab2-emergency-t1-stone');
  await expect(row).toContainText('The Builder');
  await expect(row).toContainText('Due in 2 shifts (shift 14)');
  const paid = emergencyPay('t1-stone');
  await page.getByTestId('lab2-emergency-deliver-t1-stone').click();
  await expect(page.getByTestId('lab2-book-note')).toHaveText(
    `Delivered to The Builder, just in time: ${paid} coins. +${emergencyRapport('t1-stone')} ♥.`,
  );
  await expect(page.getByTestId('lab-coins')).toHaveAttribute('data-count', String(paid));
  await expect(page.getByTestId('lab2-emergency-t1-stone')).toHaveCount(0);
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute(
    'data-taps',
    String(FRONTIER_SHIFT.taps),
  );
});
