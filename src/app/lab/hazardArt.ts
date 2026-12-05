// The hazards' drawings (docs/plans/hazards.md): water standing on a flooded
// square and the pump on it; flames on a burning square; a dragon. Drawn over
// a square's block, inside its box.
// This is the screen's own drawing: nothing here changes the game.

import type { SquareBox } from './labDraw';

/** The hazards' colours. */
export const HAZARD_PAINT = {
  water: 'rgba(48, 120, 214, 0.78)',
  waterRipple: 'rgba(190, 225, 255, 0.7)',
  pumpBody: '#d8a23a',
  pumpDark: '#5b4316',
  flameOuter: '#f0632a',
  flameInner: '#ffd34d',
  scorch: 'rgba(40, 20, 10, 0.35)',
  dragonBody: '#7a2fa0',
  dragonWing: '#b45bd6',
  marauder: '#3a2a2a',
  marauderEdge: '#e2574c',
  dragonEye: '#ffe066',
};

/**
 * Water standing on a flooded square: a blue wash over the block with two
 * ripples, placed by the square so neighbours do not ripple in step.
 */
export function drawWater(
  ctx: CanvasRenderingContext2D,
  box: SquareBox,
  x: number,
  y: number,
): void {
  ctx.save();
  ctx.fillStyle = HAZARD_PAINT.water;
  ctx.fillRect(box.left, box.top, box.inner, box.inner);
  ctx.strokeStyle = HAZARD_PAINT.waterRipple;
  ctx.lineWidth = Math.max(1, box.inner * 0.05);
  const shift = ((x * 7 + y * 13) % 5) / 10;
  for (const row of [0.3, 0.68]) {
    const yy = box.top + box.inner * row;
    const x0 = box.left + box.inner * (0.15 + shift * 0.3);
    const w = box.inner * 0.45;
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.quadraticCurveTo(x0 + w / 4, yy - box.inner * 0.06, x0 + w / 2, yy);
    ctx.quadraticCurveTo(x0 + (3 * w) / 4, yy + box.inner * 0.06, x0 + w, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** A pump set on a flooded square: a squat body with a handle and a spout. */
export function drawPump(ctx: CanvasRenderingContext2D, box: SquareBox): void {
  const s = box.inner;
  const cx = box.left + s / 2;
  const cy = box.top + s / 2;
  ctx.save();
  ctx.fillStyle = HAZARD_PAINT.pumpBody;
  ctx.strokeStyle = HAZARD_PAINT.pumpDark;
  ctx.lineWidth = Math.max(1, s * 0.05);
  // The body.
  ctx.beginPath();
  ctx.rect(cx - s * 0.16, cy - s * 0.14, s * 0.32, s * 0.36);
  ctx.fill();
  ctx.stroke();
  // The spout, to the right.
  ctx.beginPath();
  ctx.rect(cx + s * 0.16, cy - s * 0.06, s * 0.16, s * 0.08);
  ctx.fill();
  ctx.stroke();
  // The handle, up and to the left.
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.05, cy - s * 0.14);
  ctx.lineTo(cx - s * 0.28, cy - s * 0.32);
  ctx.stroke();
  ctx.restore();
}

/**
 * A fire on a square: a scorched wash and two tongues of flame, flickering
 * with `t` (milliseconds) so the map shows it is alive. `x` and `y` set each
 * square's own flicker.
 */
export function drawFire(
  ctx: CanvasRenderingContext2D,
  box: SquareBox,
  x: number,
  y: number,
  t: number,
): void {
  const s = box.inner;
  ctx.save();
  ctx.fillStyle = HAZARD_PAINT.scorch;
  ctx.fillRect(box.left, box.top, s, s);
  const flick = Math.sin(t / 120 + x * 1.7 + y * 2.3) * 0.06;
  const tongue = (cx: number, h: number, w: number, colour: string): void => {
    const base = box.top + s * 0.86;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(cx - w, base);
    ctx.quadraticCurveTo(cx - w, base - h * 0.6, cx, base - h);
    ctx.quadraticCurveTo(cx + w, base - h * 0.6, cx + w, base);
    ctx.closePath();
    ctx.fill();
  };
  const left = box.left;
  tongue(left + s * 0.38, s * (0.62 + flick), s * 0.2, HAZARD_PAINT.flameOuter);
  tongue(left + s * 0.64, s * (0.5 - flick), s * 0.16, HAZARD_PAINT.flameOuter);
  tongue(left + s * 0.4, s * (0.36 + flick), s * 0.1, HAZARD_PAINT.flameInner);
  tongue(left + s * 0.64, s * (0.28 - flick), s * 0.08, HAZARD_PAINT.flameInner);
  ctx.restore();
}

/**
 * Where an off-screen dragon is (owner, after the 0.26.0 build: "The dragon
 * showed up but I couldn't see it"): a small dark disc with a red rim at
 * (x, y), on the map's edge, with an arrow pointing out toward the dragon at
 * `angle` (radians, 0 = right, as Math.atan2).
 */
export function drawDragonPointer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
): void {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(24, 19, 15, 0.9)';
  ctx.strokeStyle = HAZARD_PAINT.dragonWing;
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // The arrow.
  ctx.rotate(angle);
  ctx.fillStyle = HAZARD_PAINT.dragonWing;
  ctx.beginPath();
  ctx.moveTo(r * 1.6, 0);
  ctx.lineTo(r * 0.9, -r * 0.45);
  ctx.lineTo(r * 0.9, r * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // A tiny dragon inside, upright.
  drawDragon(ctx, x, y, size * 0.55);
}

/** A marauder until its picture has loaded: a dark piece with a pale edge, centred on (cx, cy). */
export function drawMarauder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  c: number,
): void {
  ctx.save();
  ctx.fillStyle = HAZARD_PAINT.marauder;
  ctx.strokeStyle = HAZARD_PAINT.marauderEdge;
  ctx.lineWidth = Math.max(1, c * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy, c * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * The ring and arrow that point at a marauder off the screen (encounters),
 * centred on (x, y) at the map's edge; the caller draws the marauder inside.
 */
export function drawMarauderPointer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
): void {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(24, 19, 15, 0.9)';
  ctx.strokeStyle = HAZARD_PAINT.marauderEdge;
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = HAZARD_PAINT.marauderEdge;
  ctx.beginPath();
  ctx.moveTo(r * 1.6, 0);
  ctx.lineTo(r * 0.9, -r * 0.45);
  ctx.lineTo(r * 0.9, r * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * A dragon, centred on (cx, cy), `c` pixels a square: a body with two
 * spread wings, a tail and a glowing eye, a little bigger than a square so it
 * stands out on the map.
 */
export function drawDragon(ctx: CanvasRenderingContext2D, cx: number, cy: number, c: number): void {
  const s = c * 1.1;
  ctx.save();
  ctx.translate(cx, cy);
  // The wings.
  ctx.fillStyle = HAZARD_PAINT.dragonWing;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.05);
    ctx.lineTo(side * s * 0.5, -s * 0.35);
    ctx.lineTo(side * s * 0.42, s * 0.05);
    ctx.lineTo(side * s * 0.12, s * 0.08);
    ctx.closePath();
    ctx.fill();
  }
  // The body, head and tail.
  ctx.fillStyle = HAZARD_PAINT.dragonBody;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.05, s * 0.12, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.24, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, s * 0.28);
  ctx.quadraticCurveTo(s * 0.2, s * 0.45, s * 0.1, s * 0.5);
  ctx.quadraticCurveTo(s * 0.12, s * 0.42, s * 0.04, s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = HAZARD_PAINT.dragonEye;
  ctx.beginPath();
  ctx.arc(s * 0.04, -s * 0.26, s * 0.025, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The colours of each level of a camp's defenses: palisade, stone wall, gatehouse. */
export const DEFENSE_PAINT = [
  { face: '#9a6a3c', edge: '#4e3318' },
  { face: '#a9adb3', edge: '#4c5056' },
  { face: '#d9b45a', edge: '#5a4515' },
  // The fortress (owner, after the 0.25.0 build): dark iron.
  { face: '#7d8794', edge: '#262b33' },
];

/**
 * A camp's defenses as a shield tag centred on (x, y), `size` pixels
 * across: coloured by the level (`DEFENSE_PAINT`), with the level on it.
 * Nothing for level 0.
 */
export function drawDefenseTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  level: number,
): void {
  const paint = DEFENSE_PAINT[level - 1];
  if (paint === undefined) return;
  const w = size * 0.5;
  const h = size * 0.6;
  ctx.save();
  ctx.fillStyle = paint.face;
  ctx.strokeStyle = paint.edge;
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  ctx.beginPath();
  ctx.moveTo(x - w, y - h * 0.75);
  ctx.lineTo(x + w, y - h * 0.75);
  ctx.lineTo(x + w, y);
  ctx.quadraticCurveTo(x + w, y + h * 0.7, x, y + h);
  ctx.quadraticCurveTo(x - w, y + h * 0.7, x - w, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = paint.edge;
  ctx.font = `800 ${Math.round(size * 0.62)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(level), x, y + h * 0.05);
  ctx.restore();
}

/**
 * A camp's defenses round its 3 x 3 (the square `box`, in pixels): a
 * palisade of wooden stakes (level 1), a thick stone wall (level 2), or the
 * wall with a gate at the bottom (level 3). Nothing for level 0.
 */
export function drawCampWall(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; size: number },
  c: number,
  level: number,
): void {
  const paint = DEFENSE_PAINT[level - 1];
  if (paint === undefined) return;
  ctx.save();
  if (level === 1) {
    // Stakes round the edge.
    const step = c * 0.3;
    const stake = Math.max(2, c * 0.12);
    ctx.fillStyle = paint.face;
    ctx.strokeStyle = paint.edge;
    ctx.lineWidth = Math.max(1, c * 0.03);
    for (let d = 0; d <= box.size - stake; d += step) {
      for (const [sx, sy] of [
        [box.x + d, box.y],
        [box.x + d, box.y + box.size - stake],
        [box.x, box.y + d],
        [box.x + box.size - stake, box.y + d],
      ] as const) {
        ctx.fillRect(sx, sy, stake, stake);
        ctx.strokeRect(sx, sy, stake, stake);
      }
    }
  } else {
    // A stone wall: a thick grey edge with joints.
    const t = Math.max(3, c * 0.14);
    ctx.strokeStyle = paint.edge;
    ctx.lineWidth = t + Math.max(1, c * 0.04);
    ctx.strokeRect(box.x + t / 2, box.y + t / 2, box.size - t, box.size - t);
    ctx.strokeStyle = DEFENSE_PAINT[1]?.face ?? paint.face;
    ctx.lineWidth = t;
    ctx.setLineDash([c * 0.28, c * 0.06]);
    ctx.strokeRect(box.x + t / 2, box.y + t / 2, box.size - t, box.size - t);
    ctx.setLineDash([]);
    if (level >= 3) {
      // The gatehouse: two gold towers either side of a gate in the bottom wall.
      const gx = box.x + box.size / 2;
      const gy = box.y + box.size - t;
      ctx.fillStyle = '#2a1d10';
      ctx.fillRect(gx - c * 0.25, gy - t * 0.2, c * 0.5, t * 1.4);
      ctx.fillStyle = paint.face;
      ctx.strokeStyle = paint.edge;
      ctx.lineWidth = Math.max(1, c * 0.04);
      for (const side of [-1, 1]) {
        const tx = gx + side * c * 0.38 - c * 0.13;
        ctx.fillRect(tx, gy - t * 0.6, c * 0.26, t * 2.2);
        ctx.strokeRect(tx, gy - t * 0.6, c * 0.26, t * 2.2);
      }
    }
    if (level >= 4) {
      // The fortress: an iron tower at each corner.
      const iron = DEFENSE_PAINT[3] ?? paint;
      const side = Math.max(4, c * 0.34);
      ctx.fillStyle = iron.face;
      ctx.strokeStyle = iron.edge;
      ctx.lineWidth = Math.max(1, c * 0.05);
      for (const [cx, cy] of [
        [box.x, box.y],
        [box.x + box.size - side, box.y],
        [box.x, box.y + box.size - side],
        [box.x + box.size - side, box.y + box.size - side],
      ] as const) {
        ctx.fillRect(cx, cy, side, side);
        ctx.strokeRect(cx, cy, side, side);
      }
    }
  }
  ctx.restore();
}
