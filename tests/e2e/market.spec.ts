// The market (docs/plans/progression-phases.md, section 3, and the owner's
// market scene): it opens after the night before a market day, the player
// trades (no taps), and closing it starts the day; it cannot be opened
// otherwise. Also the end of a run after its last shift.
//
// The runs are saved and opened as the game opens any saved run.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import {
  FRONTIER_MARKET,
  FRONTIER_MINERS,
  FRONTIER_RUN,
  FRONTIER_SHIFT,
  FRONTIER_TRENDS,
} from '../../src/data/frontier';
import { createFrontier, saveFrontier } from '../../src/engine';
import type { FrontierState } from '../../src/engine';

test.use({ viewport: { width: 390, height: 844 } });

/** Where the game keeps its run (`RUN_KEY` in src/app/lab/campScreen.ts). */
const RUN_KEY = 'mining-game.run';

/** Seed 110 on shift `shift`, holding `inventory`, its market open or not. */
function worldOn(
  shift: number,
  inventory: Record<string, number>,
  marketOpen = false,
): FrontierState {
  return {
    ...createFrontier(110),
    shift,
    marketOpen,
    inventory: new Map(Object.entries(inventory)),
  };
}

async function openGame(page: Page, state: FrontierState): Promise<void> {
  await page.goto('/');
  await page.evaluate(([key, text]) => window.localStorage.setItem(key, text), [
    RUN_KEY,
    saveFrontier(state),
  ] as const);
  await page.reload();
  await expect(page.getByTestId('lab-map')).toHaveAttribute('data-camps', '1');
}

const wood = FRONTIER_MARKET.sellPrices.find((l) => l.item === 'wood') ?? { count: 2, coins: 1 };
const animal = FRONTIER_MARKET.buyPrices.find((l) => l.item === 'animal') ?? {
  count: 1,
  coins: 8,
};

test('the market opens after the night before a market day', async ({ page }) => {
  await openGame(page, worldOn(9, { wood: 10, grass: 30 }));
  await expect(page.getByTestId('lab2-book-card')).toBeHidden();
  await page.getByTestId('lab2-end-shift').click();
  // Skip the night: then the market's card is open, before the day.
  await page.getByTestId('lab2-night').click();
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  await expect(page.getByTestId('lab2-market-when')).toContainText('Market day');
});

test('trade for no taps, then close the market to start the day; it does not open again', async ({
  page,
}) => {
  await openGame(page, worldOn(10, { wood: wood.count * 20 }, true));
  // A run saved with its market open opens it again.
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  // The market's picture (the owner's, public/art/scenes) heads its contracts
  // tab, which it opens on.
  const art = page.getByTestId('lab2-market-art');
  await expect(art).toBeVisible();
  await expect
    .poll(() => art.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-buy-one-animal')).toBeDisabled();
  await page.getByTestId('lab2-market-tab-sell').click();
  await page.getByTestId('lab2-sell-all-wood').click();
  await expect(page.getByTestId('lab2-book-note')).toHaveText(
    `Sold ${wood.count * 20} wood for ${wood.coins * 20} coins.`,
  );
  await page.getByTestId('lab2-market-tab-buy').click();
  await page.getByTestId('lab2-buy-one-animal').click();
  await expect(page.getByTestId('lab-coins')).toHaveAttribute(
    'data-count',
    String(wood.coins * 20 - animal.coins),
  );
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute(
    'data-taps',
    String(FRONTIER_SHIFT.taps),
  );
  await page.getByTestId('lab2-market-close').click();
  await expect(page.getByTestId('lab2-book-card')).toBeHidden();
  await expect(page.getByTestId('lab-hint')).toHaveText('The market closes. The day begins.');
  // The goals card says when it opens next: after the night before shift 20.
  await page.getByTestId('lab2-goals').click();
  await expect(page.getByTestId('lab2-market-when')).toContainText('before shift 20');
});

test('the run is over after its last shift, scored in coins', async ({ page }) => {
  await openGame(page, worldOn(FRONTIER_RUN.shifts, { wood: 10, grass: 30, coin: 42 }));
  await page.getByTestId('lab2-end-shift').click();
  const over = page.getByTestId('lab2-over');
  // Nothing changes behind the night as it falls (owner, on build 373).
  await expect(page.getByTestId('lab2-night')).toBeVisible();
  await expect(over).toBeHidden();
  // After the last night, the whole screen says how the run went (owner, on
  // that banner: "Fuller end please").
  await page.getByTestId('lab2-night').click();
  const end = page.getByTestId('lab2-end');
  await expect(end).toBeVisible();
  await expect(over).toContainText('🪙 42 coins');
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-status', 'finished');
  await expect(page.getByTestId('lab2-end-shift')).toBeDisabled();
  await expect(end).toContainText('Winter closes the pass');
  // No heirloom came up: the picture is the pass closing in the snow.
  await expect(page.getByTestId('lab2-end-art')).toHaveAttribute('data-scene', 'winter');
  await expect(page.getByTestId('lab2-end-score')).toHaveAttribute('data-coins', '42');
  await expect(page.getByTestId('lab2-end-score')).toContainText(`${FRONTIER_RUN.shifts} shifts`);
  await expect(page.getByTestId('lab2-end-feats')).toHaveAttribute('data-earned', '1');
  await expect(page.getByTestId('lab2-end-feats')).toContainText('Before the pass closed');
  await expect(page.getByTestId('lab2-end-heirlooms')).toContainText('still in the deep');
  await expect(page.getByTestId('lab2-end-totals')).toContainText('Squares dug');
  // "Look at the map" closes it; the HUD no longer counts a shift that will
  // not be played; the banner over the map opens the summary again.
  await page.getByTestId('lab2-end-look').click();
  await expect(end).toHaveCount(0);
  await expect(page.getByTestId('lab2-hud')).toContainText('Run over');
  await over.click();
  await expect(end).toBeVisible();
  // New run starts again at shift 1.
  await page.getByTestId('lab2-end-new').click();
  await expect(end).toHaveCount(0);
  await expect(page.getByTestId('lab2-hud')).toHaveAttribute('data-shift', '1');
});

test('the market shows what you own of each thing to buy, and an info chip says what it does', async ({
  page,
}) => {
  // Owner: "For the market you need to see what you already own and what it
  // does ... Maybe do it in an info chip to save space."
  await openGame(page, worldOn(10, { coin: 100, pump: 1 }, true));
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-buy-have-pump')).toContainText('Own 1');
  await expect(page.getByTestId('lab2-buy-have-pump')).toContainText('100 coins');
  // Closed until tapped; a tap opens one line on what it does, another closes it.
  await expect(page.getByTestId('lab2-buy-info-text-pump')).toHaveCount(0);
  await page.getByTestId('lab2-buy-info-pump').click();
  await expect(page.getByTestId('lab2-buy-info-text-pump')).toContainText('drains');
  await expect(page.getByTestId('lab2-buy-info-pump')).toHaveAttribute('aria-expanded', 'true');
  await page.getByTestId('lab2-buy-info-pump').click();
  await expect(page.getByTestId('lab2-buy-info-text-pump')).toHaveCount(0);
});

test('a lot not on sale yet is not shown', async ({ page }) => {
  // Owner, after the helmet-icon build: "If an item is not unlocked in the
  // market for whatever reason, just don't show it." The camp kit is sold
  // after the first tier-1 contract; the drill with a level-3 camp. Apples
  // and wood are on sale from the start (owner, after the 0.17.0 build).
  await openGame(page, worldOn(10, { coin: 100 }, true));
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-buy-one-apple')).toBeEnabled();
  await expect(page.getByTestId('lab2-buy-one-pump')).toBeVisible();
  await expect(page.getByTestId('lab2-buy-campKit')).toHaveCount(0);
  await expect(page.getByTestId('lab2-buy-drill')).toHaveCount(0);
});

test('an item you have and would gain nothing from buying again is not on sale', async ({
  page,
}) => {
  // Owner: "If you own an item and it doesn't help to buy another one,
  // remove that item from the market." A pump still helps (one a flood).
  await openGame(page, worldOn(10, { coin: 100, axe: 1, pump: 1 }, true));
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-buy-have-pump')).toContainText('Own 1');
  await expect(page.getByTestId('lab2-buy-have-axe')).toHaveCount(0);
  await expect(page.getByTestId('lab2-buy-one-axe')).toHaveCount(0);
  // Without one, the axe is on sale.
  await openGame(page, worldOn(10, { coin: 100 }, true));
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-buy-one-axe')).toBeVisible();
});

test('a miner hired at the market adds its taps to the day at once, and the note says what it gives', async ({
  page,
}) => {
  // Owner, after the 0.30.0 build: "Buying a miner did not increase my turns
  // or make long tap mining less expensive".
  await openGame(page, worldOn(10, { coin: 250 }, true));
  const hud = page.getByTestId('lab2-hud');
  await expect(hud).toHaveAttribute('data-taps', String(FRONTIER_SHIFT.taps));
  await page.getByTestId('lab2-market-tab-buy').click();
  await page.getByTestId('lab2-buy-one-miner').click();
  const first = FRONTIER_MINERS.levels[0];
  await expect(hud).toHaveAttribute('data-taps', String(first?.taps ?? 0));
  const note = page.getByTestId('lab2-book-note');
  await expect(note).toContainText(
    `+${(first?.taps ?? 0) - FRONTIER_SHIFT.taps} taps a shift, from today`,
  );
  await expect(note).toContainText(`at most ${first?.areaCost ?? 0} taps`);
});

test('price trends: on a market day the market says what is in demand, and it sells and costs more', async ({
  page,
}) => {
  // Owner, after the helmet-icon build: "Market trends only on market days.
  // [...] Tips on products you can buy at the market are okey, just price
  // those items higher. [...] just say x is in demand this day and fetching
  // higher prices. Contract values for that item go up."
  const coal = FRONTIER_MARKET.sellPrices.find((l) => l.item === 'coal') ?? { count: 1, coins: 1 };
  const wood = FRONTIER_MARKET.buyPrices.find((l) => l.item === 'wood') ?? { count: 1, coins: 1 };
  const state: FrontierState = {
    ...worldOn(10, { coal: 6, coin: 50 }, true),
    trends: [
      { item: 'coal', up: true, until: 10 },
      { item: 'wood', up: true, until: 10 },
      { item: 'clay', up: false, until: 10 },
    ],
  };
  await openGame(page, state);
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  // The word at the market.
  await expect(page.getByTestId('lab2-trend-coal')).toContainText(
    'Coal is in demand today and fetching higher prices',
  );
  await expect(page.getByTestId('lab2-trend-clay')).toContainText(
    'Clay is plentiful today and fetching lower prices',
  );
  // Coal sells for double.
  const doubled = coal.coins * FRONTIER_TRENDS.upSellTimes;
  await page.getByTestId('lab2-market-tab-sell').click();
  await expect(page.getByTestId('lab2-sell-coal')).toContainText(`→ ${doubled} 🪙 📈`);
  await page.getByTestId('lab2-sell-one-coal').click();
  await expect(page.getByTestId('lab-coins')).toHaveAttribute('data-count', String(50 + doubled));
  // Wood is in demand: it can be bought, at the higher price.
  const dearer = wood.coins * FRONTIER_TRENDS.upBuyTimes;
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-buy-wood')).toContainText(`${dearer} 🪙 →`);
  await page.getByTestId('lab2-buy-one-wood').click();
  await expect(page.getByTestId('lab-coins')).toHaveAttribute(
    'data-count',
    String(50 + doubled - dearer),
  );
});

test('the market is three tabs: contracts, sell and buy, each with its count', async ({ page }) => {
  // Owner, after the smaller-APK build: "Lets make the market three separate
  // menus (contacts, buy, sell) so they don't crowd the screen."
  await openGame(page, worldOn(10, { wood: 40, coal: 6, coin: 100 }, true));
  await expect(page.getByTestId('lab2-book-card')).toBeVisible();
  // It opens on the contracts: no lots to trade there.
  await expect(page.getByTestId('lab2-market-tab-contracts')).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByTestId('lab2-market-list')).toContainText('Contract board');
  await expect(page.getByTestId('lab2-sell-wood')).toHaveCount(0);
  await expect(page.getByTestId('lab2-buy-apple')).toHaveCount(0);
  // Sell: only the goods in the store, two here; no contracts.
  await expect(page.getByTestId('lab2-market-tab-sell')).toHaveText('📦 Sell 2');
  await page.getByTestId('lab2-market-tab-sell').click();
  await expect(page.getByTestId('lab2-sell-wood')).toBeVisible();
  await expect(page.getByTestId('lab2-sell-coal')).toBeVisible();
  await expect(page.getByTestId('lab2-market-list')).not.toContainText('Contract board');
  await expect(page.getByTestId('lab2-market-art')).toHaveCount(0);
  // Buy: the lots on sale.
  await page.getByTestId('lab2-market-tab-buy').click();
  await expect(page.getByTestId('lab2-market-tab-buy')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('lab2-buy-apple')).toBeVisible();
  await expect(page.getByTestId('lab2-sell-wood')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/market-tabs-buy.png' });
});
