// The end of a run (owner, on the banner that ended a 100-shift run: "Fuller
// end please"). When a run is over (its last shift has ended, or the mine was
// closed) the whole screen says how it went: the family's standing and
// glory, the coins, the heirlooms and keystones brought up, the
// accomplishments earned and missed, a few totals, and the best run before.
//
// `runSummary` is pure (no DOM), so it is tested in plain Node; `showRunEnd`
// draws it over the page, as the story is (story.ts).

import {
  FRONTIER_FEATS,
  FRONTIER_HEIRLOOMS,
  FRONTIER_MARKET,
  FRONTIER_RUN,
  FRONTIER_TREASURE,
} from '../../data/frontier';
import { contractsDelivered, deepestDug, gloryOf, standingOf } from '../../engine';
import type { FrontierState } from '../../engine';
import { artUrl } from './art';
import { button, element } from './labDom';

/** How a run went, for its last screen. */
export interface RunSummary {
  /** True if the run reached its last shift; false if the mine was closed early. */
  finished: boolean;
  /** The shifts played. */
  shifts: number;
  glory: number;
  standing: string;
  coins: number;
  /** The best glory of any run so far, this one included; and whether this run set it. */
  best: number;
  newBest: boolean;
  /** The heirlooms brought up, by name, and how many there are in all. */
  heirlooms: string[];
  heirloomsInAll: number;
  keystones: number;
  keystonesInAll: number;
  /** The accomplishments, earned and missed, in the list's order. */
  earned: { name: string; glory: number }[];
  missed: { name: string; how: string; glory: number }[];
  /** Totals of the run: a label and a number each. */
  totals: { label: string; value: number }[];
}

/** The summary of the run `state`, which is over; `best` is the best glory saved so far (this run's included or not). */
export function runSummary(state: FrontierState, best: number): RunSummary {
  const glory = gloryOf(state);
  const held = (item: string): number => state.inventory.get(item) ?? 0;
  const heirlooms = Math.min(held('relic'), FRONTIER_HEIRLOOMS.length);
  return {
    finished: state.status === 'finished',
    shifts: Math.min(state.shift, FRONTIER_RUN.shifts),
    glory,
    standing: standingOf(glory),
    coins: held(FRONTIER_MARKET.coin),
    best: Math.max(best, glory),
    newBest: glory > 0 && glory >= best,
    heirlooms: FRONTIER_HEIRLOOMS.slice(0, heirlooms),
    heirloomsInAll: FRONTIER_TREASURE.relics,
    keystones: Math.min(held('keystone'), FRONTIER_TREASURE.keystones),
    keystonesInAll: FRONTIER_TREASURE.keystones,
    earned: FRONTIER_FEATS.filter((f) => state.feats.includes(f.id)).map((f) => ({
      name: f.name,
      glory: f.glory,
    })),
    missed: FRONTIER_FEATS.filter((f) => !state.feats.includes(f.id)).map((f) => ({
      name: f.name,
      how: f.how,
      glory: f.glory,
    })),
    totals: [
      { label: 'Squares dug', value: state.mined },
      { label: 'Deepest dig', value: deepestDug(state) },
      { label: 'Contracts delivered', value: contractsDelivered(state) },
      { label: 'Camps standing', value: state.camps.length },
      { label: 'Trees felled', value: state.treesFelled },
    ],
  };
}

/** A run's end being shown: `close` takes it away. */
export interface RunEnd {
  close: () => void;
}

/**
 * Show `summary` over `host`. `page` (the screen behind) takes no input
 * while it shows. "New run" calls `onNewRun`; "Look at the map" only closes
 * it, so the map can be looked over (`onClose` is called either way).
 */
export function showRunEnd(
  host: HTMLElement,
  summary: RunSummary,
  options: { page: HTMLElement; newRunLabel: string; onNewRun: () => void; onClose: () => void },
): RunEnd {
  const overlay = element('div', 'lab2-end');
  overlay.dataset['testid'] = 'lab2-end';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'The end of the run');
  const card = element('div', 'lab2-end-card');
  // The end's picture (art.ts): the hold standing again if every heirloom
  // came up, else the pass closing in the snow. Gone if it cannot load.
  const art = element('img', 'lab2-end-art');
  art.dataset['testid'] = 'lab2-end-art';
  art.alt = '';
  const restored = summary.heirlooms.length >= summary.heirloomsInAll;
  art.dataset['scene'] = restored ? 'hold' : 'winter';
  art.addEventListener('error', () => art.remove());
  art.src = artUrl(restored ? 'scenes/end-hold.webp' : 'scenes/end-winter.webp');
  card.append(art);

  card.append(
    element(
      'p',
      'lab2-end-kicker',
      summary.finished ? 'Winter closes the pass' : 'The mine is closed',
    ),
  );
  const standing = element(
    'h2',
    'lab2-end-standing',
    `The family is ${summary.standing.toLowerCase()}`,
  );
  standing.dataset['testid'] = 'lab2-end-standing';
  card.append(standing);
  const score = element(
    'p',
    'lab2-end-score',
    `✨ ${summary.glory} glory · 🪙 ${summary.coins} coins · ${summary.shifts} shifts`,
  );
  score.dataset['testid'] = 'lab2-end-score';
  score.dataset['glory'] = String(summary.glory);
  score.dataset['coins'] = String(summary.coins);
  card.append(score);
  const best = element(
    'p',
    summary.newBest ? 'lab2-end-best lab2-end-best-new' : 'lab2-end-best',
    summary.newBest
      ? `Your best run yet: ✨ ${summary.best} glory.`
      : `Your best run: ✨ ${summary.best} glory.`,
  );
  best.dataset['testid'] = 'lab2-end-best';
  card.append(best);

  const section = (title: string): void => {
    card.append(element('p', 'lab2-end-section', title));
  };

  section(
    `Heirlooms ${summary.heirlooms.length} of ${summary.heirloomsInAll} · Keystones ${summary.keystones} of ${summary.keystonesInAll}`,
  );
  const treasure = element('div', 'lab2-end-list');
  treasure.dataset['testid'] = 'lab2-end-heirlooms';
  if (summary.heirlooms.length === 0) {
    treasure.append(
      element('p', 'lab2-end-missed', 'None brought up: they are still in the deep.'),
    );
  }
  for (const name of summary.heirlooms)
    treasure.append(element('p', 'lab2-end-earned', `🏺 ${name}`));
  card.append(treasure);

  const inAll = summary.earned.length + summary.missed.length;
  section(`Accomplishments ${summary.earned.length} of ${inAll}`);
  const feats = element('div', 'lab2-end-list');
  feats.dataset['testid'] = 'lab2-end-feats';
  feats.dataset['earned'] = String(summary.earned.length);
  for (const f of summary.earned) {
    feats.append(element('p', 'lab2-end-earned', `🏅 ${f.name} · +${f.glory}`));
  }
  for (const f of summary.missed) {
    feats.append(element('p', 'lab2-end-missed', `○ ${f.name} · ${f.how} (+${f.glory})`));
  }
  card.append(feats);

  section('The run');
  const totals = element('div', 'lab2-end-totals');
  totals.dataset['testid'] = 'lab2-end-totals';
  for (const t of summary.totals) {
    const row = element('p', 'lab2-end-total');
    row.append(
      element('span', 'lab2-end-total-label', t.label),
      element('span', 'lab2-end-total-value', String(t.value)),
    );
    totals.append(row);
  }
  card.append(totals);

  const actions = element('div', 'lab2-end-actions');
  const look = button('lab2-button', 'Look at the map');
  look.dataset['testid'] = 'lab2-end-look';
  const again = button('lab2-button lab2-button-main', options.newRunLabel);
  again.dataset['testid'] = 'lab2-end-new';
  actions.append(look, again);

  overlay.append(card, actions);
  host.append(overlay);
  options.page.inert = true;

  let closed = false;
  const close = (): void => {
    if (closed) return;
    closed = true;
    overlay.remove();
    options.page.inert = false;
    options.onClose();
  };
  look.addEventListener('click', close);
  again.addEventListener('click', () => {
    close();
    options.onNewRun();
  });
  return { close };
}
