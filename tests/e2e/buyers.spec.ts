// Buyers on the contract rows and the goals card (plan
// docs/plans/contracts-and-rapport.md, step 3): each contract names its
// buyer, with their face and hearts and the rapport it earns; a price chip
// sells it cheap for more rapport (question 247); the goals card lists the
// buyers you have met.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { FRONTIER_BUYERS } from '../../src/data/buyers';
import {
  contractBoard,
  contractPay,
  contractRapport,
  createFrontier,
  noRapport,
  saveFrontier,
} from '../../src/engine';
import type { FrontierState } from '../../src/engine';

test.use({ viewport: { width: 360, height: 780 } });

async function openGame(page: Page, state: FrontierState): Promise<void> {
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    'mining-game.run',
    saveFrontier(state),
  ] as const);
  await page.reload();
  await expect(page.getByTestId('lab-map')).toHaveAttribute('data-camps', '1');
}

/** Seed 110 on shift 30, a camp at level 3, one contract held and everything it asks for in store. */
function holding(): { state: FrontierState; id: string } {
  const start = createFrontier(110);
  const base: FrontierState = {
    ...start,
    shift: 30,
    marketOpen: true,
    camps: start.camps.map((c) => ({ ...c, level: 3 })),
  };
  const offer = contractBoard(base)[0];
  if (offer === undefined) throw new Error('no contract on the board');
  const state: FrontierState = {
    ...base,
    marketOpen: false,
    contracts: [{ id: offer.id, takenOn: 30 }],
    inventory: new Map(offer.asks.map((a) => [a.item, a.count] as [string, number])),
    rapport: { ...noRapport(), [offer.buyer]: 40 },
  };
  return { state, id: offer.id };
}

test('a held contract names its buyer, and selling it cheap pays less for more rapport', async ({
  page,
}) => {
  const { state, id } = holding();
  const contract = contractBoard({ ...state, marketOpen: true, contracts: [] }).find(
    (c) => c.id === id,
  );
  if (contract === undefined) throw new Error('lost the contract');
  const buyer = FRONTIER_BUYERS.find((b) => b.id === contract.buyer);
  if (buyer === undefined) throw new Error('no buyer');
  await openGame(page, state);
  await page.getByTestId('lab2-goals').click();
  const line = page.getByTestId(`lab2-buyer-${id}`);
  await expect(line).toContainText(buyer.name);
  await expect(line).toContainText('♥♡♡♡'); // 40 rapport: Regular
  await expect(line).toContainText(`+${contractRapport(state, id)} ♥`);
  // The goals card lists the buyer met.
  await expect(page.getByTestId(`lab2-buyer-card-${contract.buyer}`)).toContainText(
    '40 of 80 to Trusted',
  );
  // Tap the price chip once: 25% off, for more rapport.
  await page.getByTestId(`lab2-price-${id}`).click();
  await expect(page.getByTestId(`lab2-price-${id}`)).toHaveText('25% off · +50% ♥');
  await expect(line).toContainText(`+${contractRapport(state, id, 25)} ♥`);
  await page.screenshot({ path: 'test-results/buyers-goals.png' });
  const paid = Math.round((contractPay(state, id) * 75) / 100);
  await page.getByTestId(`lab2-contract-deliver-${id}`).click();
  await expect(page.getByTestId('lab-coins')).toHaveAttribute('data-count', String(paid));
  const gained = contractRapport(state, id, 25);
  await expect(page.getByTestId('lab2-book-note')).toContainText(`+${gained} ♥ with ${buyer.name}`);
  await expect(page.getByTestId(`lab2-buyer-card-${contract.buyer}`)).toHaveAttribute(
    'data-rapport',
    String(40 + gained),
  );
});

test("the market board shows each offer's buyer", async ({ page }) => {
  const start = createFrontier(110);
  const state: FrontierState = {
    ...start,
    shift: 30,
    marketOpen: true,
    camps: start.camps.map((c) => ({ ...c, level: 3 })),
  };
  const board = contractBoard(state);
  await openGame(page, state);
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  for (const offer of board) {
    const name = FRONTIER_BUYERS.find((b) => b.id === offer.buyer)?.name ?? '';
    await expect(page.getByTestId(`lab2-buyer-${offer.id}`)).toContainText(name);
  }
  await page.screenshot({ path: 'test-results/buyers-market.png' });
});
