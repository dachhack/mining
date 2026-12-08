// UI lab 2 (issue #118): how the fog, the camps and their cues look.
// Presentation only: nothing here is a rule, so it lives with the screen,
// not in src/data. The camps' radii and costs are in src/data/labCamps.ts.

export const CAMP_LOOK = {
  /**
   * Squares across the map when a world opens, centred on the first camp:
   * about 26 px a square on a 390 px phone, big enough to tap. A level-1 ring
   * (radius 9, 19 across) runs past the sides; the map drags and pinches to
   * show the rest (decision note 0046).
   */
  startCells: 14,
  /** How far an off-screen dragon's pointer keeps from the map's top and bottom edges, in CSS pixels: the HUD and buttons sit there. */
  pointerInsets: [56, 62] as [number, number],
  // How often the buttons over the map are measured, so a pointer can be
  // kept out from under them (milliseconds).
  coverCheckMs: 250,
  /** How far the soft edge of the lit ring reaches into a lit square, as a part of the square. */
  edgeWidth: 0.55,
  /** How dark the soft edge is, right at the border. */
  edgeAlpha: 0.55,
  /** How far the lantern light spills into the fog, as a part of the square. */
  spillWidth: 0.6,
  /** How bright the spill is, right at the border. */
  spillAlpha: 0.16,
  /** Greyed squares (seen once, out of range now): how much darker than lit ones. */
  greyedDim: 0.5,
  /** The camp marker's radius, as a part of the square. */
  markerRadius: 0.42,
  /** How long the "needs a level 2 camp" cue lasts, in milliseconds. */
  tooHardMs: 1100,
  /** How long the ring that spreads from a new or upgraded camp takes, in milliseconds. */
  ringMs: 900,
  /** How long an animal takes to slide to where End shift moved it, in milliseconds. */
  animalSlideMs: 400,
  /** How long a dragon takes to glide, in the morning, along its night's flight (hazards PR 4). */
  dragonFlightMs: 1400,
  /** The ring on the square a dragon will land on (encounters PR 4). */
  dragonMark: '#ff7a3d',
  /** How long a dragon takes to glide the square it flies on each mining tap. */
  dragonStepMs: 350,
  /** How long each frame of a dragon's wing beat shows. */
  dragonFrameMs: 120,
  /** How long a marauder takes to walk a round's steps (encounters). */
  marauderStepMs: 900,
  /** How long each frame of a marauder's walk shows. */
  marauderFrameMs: 110,
  /** A troop's step and its strike (encounters PR 2): how long each takes on the screen. */
  /** How long a troop takes to walk one square of its way. */
  troopSquareMs: 130,
  strikeMs: 440,
  /** The ring round the picked troop, and the pips of hits left under someone hurt. */
  troopRing: '#ffd65a',
  /**
   * The fight, as a tactical game shows it, in square outlines (owner, on
   * build 365; they were washes of colour): blue where the picked troop can
   * move, red where it could strike, a heavy red one on a foe it can strike
   * now; a foe's way this round in orange and the squares it threatens in
   * dashed red. Over a troop's head, a blue pip while it can still
   * move and a red one while it can still strike; one with neither is done.
   */
  /** The outline of each square the kind picked on the deploy card can be deployed on: light blue. */
  deploySquare: '#9ad8ff',
  troopReach: '#4f9bff',
  strikeRange: '#ff6b6f',
  strikeTarget: '#ff2d38',
  foeWay: '#ffa02e',
  foeThreat: '#ff6b6f',
  movePip: '#5aa0ff',
  strikePip: '#e5484d',
  pipFull: '#e5484d',
  pipEmpty: '#3a2a22',
  pipEdge: '#1b1410',
  /**
   * How a troop or a marauder shows the depth it stands at (owner, on the
   * build of pull request 204: "Maybe adjust the shadows to show depth on
   * the sprites"). On ground level it casts a small shadow at its feet. Down
   * a pit it has none; for each level down it is drawn this much smaller and
   * dimmer (to no less than the least), and it sits a little lower in its square.
   */
  footShadow: 'rgba(0, 0, 0, 0.32)',
  pitScalePerLevel: 0.07,
  pitScaleLeast: 0.72,
  pitDimPerLevel: 0.85,
  pitDimLeast: 0.5,
  pitDrop: 0.06,
  /**
   * A dragon's breath (art.ts, `breath`), drawn one square across: how long it shows, each frame, its fade at the
   * end, and where the mouth is from the dragon's middle, in squares.
   */
  breathMs: 1500,
  breathFrameMs: 110,
  breathFadeMs: 350,
  breathMouth: 0.8,
  /** A defeat (a marauder turned away, a dragon driven off): how long it shows, each frame, and its fade at the end. */
  defeatMs: 1800,
  defeatFrameMs: 220,
  defeatFadeMs: 500,
  /** How long the pulse on the square a new camp would go on takes, once round, in milliseconds. */
  targetPulseMs: 1200,
};

export const CAMP_MARKS = {
  /** Fog: never seen. */
  fog: '#0b0a09',
  /** The faint pattern in the fog. */
  fogMottle: 'rgba(255, 240, 220, 0.045)',
  /** The thin line along the border of the lit area. */
  border: 'rgba(255, 196, 112, 0.75)',
  /** The light that spills from the lit area into the fog. */
  spill: '255, 190, 110',
  /** The camp marker: its disc, its ring, the tent, and the level tag. */
  markerDisc: '#2b1d12',
  markerRing: '#f1b85a',
  tent: '#f7e4c2',
  tentDoor: '#2b1d12',
  levelTag: '#f1b85a',
  levelText: '#1b1209',
  /** A camp's 3 x 3 base. */
  baseWash: 'rgba(241, 184, 90, 0.16)',
  /** "Ground not level": the footprint's outline, and the wash on the squares at another depth. */
  notLevel: '#ff6b4a',
  /** A dark band under the refused outline, so it stands out on any ground, clay's red included. */
  notLevelHalo: 'rgba(20, 10, 6, 0.85)',
  notLevelWash: 'rgba(255, 107, 74, 0.35)',
  /** The ring drawn round a selected camp, or round where a new camp would go. */
  ring: 'rgba(255, 204, 120, 0.95)',
  /** The wash over squares a new camp would light up. */
  previewWash: 'rgba(255, 214, 150, 0.22)',
  /** A held long press: the squares it would dig, and the 3 x 3 round them. */
  digWash: 'rgba(255, 176, 74, 0.45)',
  /** What a held long press would gather from the surface (after the 0.31.0 build). */
  gatherWash: 'rgba(120, 220, 120, 0.45)',
  /** The "show what can be dug" mode: a gold edge and a light wash on each diggable square. */
  diggableWash: 'rgba(255, 214, 102, 0.22)',
  diggableEdge: 'rgba(255, 214, 102, 0.95)',
  digOutline: '#ffb04a',
  /** The square a new camp would go on. */
  target: '#ffd27a',
  /** "Needs a level 2 camp": the lock, its wash, and its label. */
  tooHard: '#86c8ff',
  tooHardWash: 'rgba(134, 200, 255, 0.28)',
};
