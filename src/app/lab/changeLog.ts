// What's new, in the player's words: the Options card's "What's new" list
// (owner, after the 335 build: "Let's add an options chip with more info,
// tutorial, and change log summarized").
//
// One entry for each engine version, newest first, a line or two each. Add an
// entry at the top when `ENGINE_VERSION` is bumped: a test
// (tests/app/changeLog.test.ts) fails until the newest entry names it.
// Screen-only changes between two versions go in the newest entry.

/** One version's changes, summarized for the player. */
export interface ChangeLogEntry {
  /** The engine version, as in `ENGINE_VERSION`: "0.43.0". */
  version: string;
  /** A few words: what the version was about. */
  title: string;
  /** What changed, a short sentence each. */
  points: string[];
}

export const CHANGE_LOG: ChangeLogEntry[] = [
  {
    version: '0.60.0',
    title: 'The buyers start to remember you',
    points: [
      'Contracts come from eight buyers: Builder, Smith, Jeweler, Cook, Potter, Brewer, Mint, Quartermaster.',
      'Delivering their contracts earns rapport: more for big ones and favourite goods, less when late.',
      'Deliver cheap to win a buyer over: 25% off for half as much rapport again, 50% off for double.',
      'Urgent orders: after a raid, a fire or a dragon, or now and then, a buyer pays double within 3 shifts.',
      'Each contract shows its buyer, their hearts, and the rapport it earns. 🎯 lists the buyers you know.',
      "Tap a contract's price chip to sell it 25% or 50% cheaper for more rapport.",
      'The market is three tabs, Contracts, Sell and Buy, so it no longer crowds the screen.',
      'Rapport lasts for the run: Regular at 30, Trusted 80, Partner 150, Confidant 250.',
    ],
  },
  {
    version: '0.59.0',
    title: 'Troops find a new barracks, and the auger',
    points: [
      'Demolish a camp with troops and it asks first which barracks each guard, archer and knight goes to.',
      'The nearest barracks with room is chosen for you; tap another camp, or Let go.',
      'If some have no room it warns you first. One let go gives back half what it was hired for.',
      'A wounded one keeps resting where it goes.',
      'New tool, the auger: dig a square 2 levels below its neighbours, not 1, for narrower pits.',
      'Make it at a smelter from ingots and wood, or buy it at the market once a camp is level 3.',
      'A 2-level drop has a deeper shadow on the map.',
      'The night card is short: a line of what the night brought, the market day, and what needs doing.',
      'An unfed work camp is named on the night card, with what ran short and what it needs.',
    ],
  },
  {
    version: '0.58.0',
    title: 'Market news on market days',
    points: [
      'Price news comes only on market days, for that day: "Coal is in demand today and fetching higher prices."',
      'Only things you hold, or the market sells now, are in the news.',
      'Something in demand sells for more, costs more to buy, and contracts for it pay more.',
      'The market no longer lists what is not on sale yet.',
      'Lumberjack, farm and hermit camps take one square, like every other building.',
      'New pictures for the saw house, sugar shack, cider house and lumberjack camp, and for the pump.',
      'A bigger card when you tap a camp: larger text and buttons, and the map makes room for it while it is open.',
    ],
  },
  {
    version: '0.57.0',
    title: 'Coal in the deep',
    points: [
      'New worlds hold about three times the coal: most of it lies below the ores, at depth 12 to 24.',
      'A little crystal and silver now show from depth 9, beside the iron, copper and tin.',
      'About twice the crystal, silver and platinum at depth 12 to 19.',
      'A run already saved keeps the world it has.',
    ],
  },
  {
    version: '0.56.0',
    title: 'Victory, loot, and walls that wear',
    points: [
      'A card after every battle says how it went: Victory, who was beaten, and the loot.',
      'Each marauder your troops beat drops coins: 10 for a thief, 15 a raider, 30 a brute, 40 a captain.',
      'A marauder the walls turn away drops nothing and costs the camp a level of its defenses.',
      'So walls are the last line: beat marauders on the way in and the walls stay whole.',
      'Smoother zooming and panning, and a performance log in Options.',
    ],
  },
  {
    version: '0.55.0',
    title: 'Cave trolls, and dragon loot',
    points: [
      'Dig 12 deep and a cave troll may smash its way out at night: the block it breaks is lost.',
      'It walks to your camp through any defenses and tears down 2 upgrades. Beat it for loot.',
      'A beaten dragon drops its hoard into your store: 100 coins, 2 gold ingots and a ruby.',
      'The night comes first: nothing on the screen changes until the night is over.',
    ],
  },
  {
    version: '0.54.0',
    title: 'A raid ends with its last marauder',
    points: [
      'Beating the last marauder ends the raid at once: no more waiting on Next round.',
      'The pointer at a marauder or dragon off the screen is never under a button.',
    ],
  },
  {
    version: '0.53.0',
    title: 'Guard dogs',
    points: [
      'A camp with a stone wall (defense level 2) has 2 guard dogs: free troops, with no barracks.',
      'Dogs run far, hit lightly and take 2 hits. A beaten dog rests 2 shifts.',
      'Troops walk their route square by square, and flinch when they are hurt.',
      'Marauders swing when they strike, and a struck dragon recoils.',
    ],
  },
  {
    version: '0.52.0',
    title: 'The dragon is never out of reach',
    points: [
      'A troop beside the dragon can strike it at the edge of the map too, not only once it lands.',
      "A troop's move and strike ranges are square outlines now: blue to move, red to strike.",
    ],
  },
  {
    version: '0.51.0',
    title: 'A raid or a dragon, never both',
    points: [
      'Marauders no longer raid on a morning a dragon is on the map: that morning is its fight.',
      'A dragon flies off after its 3 attacks. It no longer waits at the edge of the map.',
      'The combat playtest picks one at random each night: marauders or a dragon.',
      'A camp with a barracks shows it on the map, below the tent.',
      "Taking back a troop's move is a small Undo chip in the corner.",
    ],
  },
  {
    version: '0.50.0',
    title: 'Troops deploy by their camp',
    points: [
      'Against a dragon, troops now deploy within 2 squares of their camp, as in a raid.',
      'They walk to the dragon on their turn: deploy, then move, then strike.',
      'While the deploy card is up, the map drags past it so the whole map can be seen.',
    ],
  },
  {
    version: '0.49.0',
    title: 'Deploy troops, then fight',
    points: [
      'A fight opens with a Deploy troops card that lists the troops you have ready.',
      'Pick a troop on the card: light blue outlines show where it can be deployed. Tap one.',
      'With everyone out, or after Fight ▸, your combat turn begins.',
      'A troop just deployed has its whole turn: it can move and strike that round.',
      'Troops held back can be brought out later with the ⚔️ Deploy button.',
    ],
  },
  {
    version: '0.48.0',
    title: 'Fights like a tactical RPG',
    points: [
      'Each round a troop moves once, then strikes once. Then the marauders take their turn.',
      'Pick a troop: blue squares are where it can move, red where it can strike.',
      'Tap a foe to see what a strike would do before you order it. Tap Strike to go.',
      'A move can be taken back until the troop strikes. A troop that is done is faded.',
      'A fighter struck from beside it hits back at once. Arrows from afar are not answered.',
      'Tap a marauder out of reach to see its way this round and the squares it threatens.',
      'Climbing in or out of a dig costs 2 squares. Striking from higher ground does 1 more.',
      'Trees block an archer. A guard now takes 3 hits and a knight 5.',
    ],
  },
  {
    version: '0.47.0',
    title: 'Troops move further and act twice',
    points: [
      'Each troop has 2 actions a round: move, strike, or two of either.',
      'A move goes anywhere in its shaded reach: 5 squares for a guard or archer, 7 for a knight.',
      'Pips over a troop show its actions left. Deploying uses the first one.',
    ],
  },
  {
    version: '0.46.0',
    title: 'Combat playtest',
    points: [
      '⚙ Options starts a combat playtest: a level-3 camp with an army, barricades and a full store.',
      'In it, marauders or a dragon come every morning. It replaces your run.',
    ],
  },
  {
    version: '0.45.0',
    title: 'Wood at the start',
    points: ['A new map always has at least 25 wood standing within reach of your first camp.'],
  },
  {
    version: '0.44.0',
    title: 'Prices rise and fall',
    points: [
      'Some mornings you hear that demand for a resource is up or down, for 1 to 7 days.',
      'Up: it sells for double, the market has none to sell, and contracts for it pay more.',
      'Down: it sells for half, and contracts for it pay less.',
      'The market and 🎯 Goals list the trends running.',
    ],
  },
  {
    version: '0.43.0',
    title: 'Dragons fight in the morning',
    points: [
      'A dragon attacks each morning, in rounds: it marks a square, lands, then breathes.',
      'Only troops from a barracks beat it. A sword no longer drives it off.',
      'It comes for animals in the open, and sometimes for a poorly protected pen.',
      'With no animal it wants, it loses interest: one last fire, and it flies off.',
      'An ⚙ Options chip: about the game, the tutorial, and what is new.',
    ],
  },
  {
    version: '0.42.0',
    title: 'Fieldworks and spreading water',
    points: [
      'Barricades block marauders; trenches stop them for a round.',
      'Marauders and troops walk over mined ground.',
      'Water left alone spreads a ring each night: set a pump.',
      'A rain scene that matches the night scene.',
    ],
  },
  {
    version: '0.41.0',
    title: 'Archers and knights',
    points: ['Archers strike from 3 squares away.', 'Knights hit harder and take more hits.'],
  },
  {
    version: '0.40.0',
    title: 'Hungry guards, new marauders',
    points: [
      'Each guard eats when the crew eats; rations can be bought.',
      'Four kinds of marauder: thief, raider, brute and captain.',
    ],
  },
  {
    version: '0.39.0',
    title: 'The barracks',
    points: [
      'A level-2 camp builds a barracks and hires guards.',
      'In a raid, deploy guards with a tap, move them, and strike.',
      'Beaten guards are wounded for a few shifts; loot is won back.',
    ],
  },
  {
    version: '0.38.0',
    title: 'Raids on the map',
    points: ['Marauders walk the map in rounds while the day waits: "Next round" moves them on.'],
  },
];

/** How to play, in a few lines: the Options card's "About" section. */
export const HOW_TO_PLAY: string[] = [
  'Tap a lit square to gather or dig it. Each tap costs ⚡; End shift brings them back.',
  'Dig evenly: a square can only be 1 deeper than its neighbours.',
  'Place and upgrade camps to light more ground. A level-2 camp can build a smelter.',
  'Take contracts at the market for coins. The run lasts a season of shifts.',
  'Rain, water, gas, dragons and marauders are the dangers: 🎯 Goals says what to do next.',
];
