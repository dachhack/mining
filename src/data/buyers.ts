// The buyers who offer contracts, and how rapport with them grows.
//
// Plan: docs/plans/contracts-and-rapport.md. This is step 1 of that plan:
// the data only. Nothing in the engine reads this file yet, so no rule
// changes. Every number here is a [Default], to be tuned in playtesting.
//
// For a Python reader: `export type BuyerId = 'builder' | ...` says a
// BuyerId is one of those four strings and nothing else, like a Literal
// type in Python. `as const` is not used, so the tables stay plain objects.

/** Which buyer: the four at launch, and the four the owner added ("Let's add more buyers"). */
export type BuyerId =
  'builder' | 'smith' | 'jeweler' | 'cook' | 'potter' | 'brewer' | 'mint' | 'quartermaster';

/** One buyer: who they are, what they like, and what they say. */
export interface BuyerDef {
  id: BuyerId;
  /** The buyer's name on the board. A placeholder role for now. */
  name: string;
  /** One line on what they buy, for the buyer's card. */
  buys: string;
  /** Delivering this item earns `favouriteBonusPercent` more rapport. */
  favourite: string;
  /** An item this buyer never asks for and pays less for (what "less" means is settled in a later step). */
  dislike: string;
  /** The headshot, under public/art/ (drawn with Gemini, 2026-12-13). */
  portrait: string;
  /** What the buyer says at each rapport tier, Stranger first: one line each. */
  lines: string[];
}

export const FRONTIER_BUYERS: BuyerDef[] = [
  {
    id: 'builder',
    name: 'The Builder',
    buys: 'Clay, stone, wood and lumber, by the cartload.',
    favourite: 'lumber',
    dislike: 'coal',
    portrait: 'portraits/builder.webp',
    lines: [
      'Got stone? I can always use stone.',
      'You haul a fair load. Keep it coming.',
      "I'd build a whole town with what you bring me.",
      'Half this valley stands on your stone now.',
      "When the hall goes back up, I'm laying the first course.",
    ],
  },
  {
    id: 'smith',
    name: 'The Smith',
    buys: 'Coal, raw ore and ingots for the forge.',
    favourite: 'bronzeIngot',
    dislike: 'clay',
    portrait: 'portraits/smith.webp',
    lines: [
      "Coal and ore. That's all I need from you.",
      'Good clean ore, this. Not much slag.',
      'The forge has not been this busy in years.',
      'Your ingots ring true. I trust them.',
      'I knew your grandfather. He brought me iron like this.',
    ],
  },
  {
    id: 'jeweler',
    name: 'The Jeweler',
    buys: 'Crystal, gems, silver and gold, a few at a time.',
    favourite: 'emerald',
    dislike: 'stone',
    portrait: 'portraits/jeweler.webp',
    lines: [
      'Hmm. Bring me something that sparkles.',
      'A fine stone. You have a careful hand.',
      'Few miners go as deep as you do.',
      'The finest pieces I sell now start in your mine.',
      'Your family found treasures once. You are finding them again.',
    ],
  },
  {
    id: 'cook',
    name: 'The Cook',
    buys: 'Hay, apples, crops, syrup, cider, mushrooms and animals.',
    favourite: 'syrup',
    dislike: 'rawTinOre',
    portrait: 'portraits/cook.webp',
    lines: [
      "Hungry folk in town. What've you grown?",
      'Your apples went in the pies. Gone by noon!',
      "There's always a bowl of stew here for you.",
      "The inn's full every night, and half of it is your harvest.",
      'Come by for supper. The whole town wants to thank you.',
    ],
  },
  {
    id: 'potter',
    name: 'The Potter',
    buys: 'Clay in every amount, and coal for the kiln.',
    favourite: 'coal',
    dislike: 'rawIronOre',
    portrait: 'portraits/potter.webp',
    lines: [
      'Clay, please. Good wet clay.',
      'Your clay throws well. Barely a crack in the firing.',
      'Half the jugs in town were your clay once.',
      "I've saved you a shelf in the kiln. Bring what you like.",
      "I'm making something for your family's hall. Come and see.",
    ],
  },
  {
    id: 'brewer',
    name: 'The Brewer',
    buys: 'Cider, apples, wheat and corn for the brewhouse.',
    favourite: 'cider',
    dislike: 'coal',
    portrait: 'portraits/brewer.webp',
    lines: [
      "Apples or grain? I'll take either.",
      'That last batch? Best the brewhouse has turned out.',
      "There's a cask with your name chalked on it.",
      "The fair wouldn't be the fair without your cider.",
      'A toast to you, every night, in every tavern in the valley.',
    ],
  },
  {
    id: 'mint',
    name: 'The Mint',
    buys: 'Copper, bronze, silver and gold, to strike into coin.',
    favourite: 'goldIngot',
    dislike: 'hay',
    portrait: 'portraits/mint.webp',
    lines: [
      'Metal, weighed and assayed. No promises.',
      'Your bars weigh true. That is rarer than you think.',
      'Every coin in the valley rings a little brighter now.',
      'I would trust your metal without the scales.',
      'We struck a coin with your family crest. The first is yours.',
    ],
  },
  {
    id: 'quartermaster',
    name: 'The Quartermaster',
    buys: 'Food and iron for the garrison that guards the valley.',
    favourite: 'potato',
    dislike: 'crystal',
    portrait: 'portraits/quartermaster.webp',
    lines: [
      'The garrison eats. What can you spare?',
      'Fed soldiers watch better. Good work.',
      'The watch knows your camps by name now.',
      'When the raiders come, my soldiers will come for you.',
      'The garrison would march for your family. Just ask.',
    ],
  },
];

/** One rapport tier: its name, and the rapport it needs. */
export interface RapportTierDef {
  name: string;
  needs: number;
}

/**
 * How rapport grows and what it opens (plan: "Rapport tiers and unlocks" and
 * "Tuning knobs"). Every number is a [Default]. The plan's per-run numbers
 * are counted in market days here, since a run now holds 10 to 33 of them.
 */
export const FRONTIER_RAPPORT = {
  /** Stranger first. A tier once reached is never lost (its `needs` is a floor). */
  tiers: [
    { name: 'Stranger', needs: 0 },
    // Set for one 100-shift run (plan step 3): the careful simulated player,
    // which spreads its deliveries over every buyer and never sells cheap,
    // reached 30 to 50 with its best buyer by shift 20, 40 to 110 by shift 45,
    // and 125 to 250 by shift 100 (seeds 1 to 6). A player who favours one
    // buyer and sells cheap goes about twice as fast.
    { name: 'Regular', needs: 30 },
    { name: 'Trusted', needs: 80 },
    { name: 'Partner', needs: 150 },
    { name: 'Confidant', needs: 250 },
  ] as RapportTierDef[],
  /** Rapport for delivering a contract, by its tier (size): [tier 1, tier 2, tier 3]. */
  perContract: [10, 25, 40],
  /** Delivering a buyer's favourite item adds this percent. */
  favouriteBonusPercent: 50,
  /** A late contract's rapport is cut by the same percent as its pay (recommended answer to open question 3). */
  lateFollowsPay: true,
  /**
   * Selling cheap for rapport (owner, question 247: "under cutting other
   * buyers for repore"; asked: take less coin on a delivery for more
   * rapport). Each choice takes `offPercent` off the pay and adds
   * `rapportPercent` to the rapport. Delivering at full price is always there too.
   */
  cheap: [
    { offPercent: 25, rapportPercent: 50 },
    { offPercent: 50, rapportPercent: 100 },
  ],
  /** Dropping a contract costs no rapport (recommended answer to conflict question 10). */
  dropCost: 0,
  /** A gift of a liked item outside a contract: this much rapport, once a market day per buyer. */
  giftRapport: 5,
  /** Saturation: past `cap` units of one item to one buyer, pay falls by `k` per cap over, to `floor`. */
  saturation: { cap: 20, k: 0.5, floor: 0.4, fadePerMarketDay: 1 / 3 },
  /** An exclusive deal pauses the rival's rare orders for this many market days. */
  exclusivePauseMarketDays: 3,
  /** The Patron arrives once the player is a Partner (tier 4) with this many buyers. */
  patronPartners: 2,
};

/** What sets an emergency off (emergencies.ts). */
export type EmergencyCause = 'raid' | 'troll' | 'dragon' | 'fire' | 'flood' | 'night' | 'market';

/**
 * Emergency needs (owner, question 247: "emergency needs"; asked, all three
 * kinds): a buyer urgently needs one of their tier-1 orders, due in a few
 * shifts, paying more coin and more rapport. It can be delivered on any
 * shift; one not delivered in time simply goes, at no cost. Every number is
 * a [Default].
 * - set off by the night's events: raiders or a cave troll coming send the
 *   Quartermaster, a dragon the Smith, a fire or spreading water the Builder;
 * - now and then on any other night (`nightPercent`), from any buyer;
 * - now and then on a market day (`marketPercent`), beside the board.
 */
export const FRONTIER_EMERGENCIES = {
  /** Which buyer each event sends. */
  eventBuyer: {
    raid: 'quartermaster',
    troll: 'quartermaster',
    dragon: 'smith',
    fire: 'builder',
    flood: 'builder',
  } as Record<'raid' | 'troll' | 'dragon' | 'fire' | 'flood', BuyerId>,
  /** The chance, in percent, of one on a night that is not a market day and had no event. */
  nightPercent: 8,
  /** The chance, in percent, of one on the night that starts a market day. */
  marketPercent: 35,
  /** Due this many shifts after it comes (it can be delivered on its due shift). */
  dueShifts: 3,
  /** It pays this percent of its order's plain pay. */
  payPercent: 200,
  /** It earns this percent of its order's rapport. */
  rapportPercent: 200,
  /** At most this many open at once. */
  mostOpen: 2,
};
