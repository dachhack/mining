// How bright a square is drawn for its depth (pure: no DOM, so it is tested
// in plain Node).
//
// Deeper squares are a little darker, so a pit reads as a pit. The owner,
// after the 0.31.0 build, with a picture of a pit at depth: "Really dark at
// depths. Anyway to keep the depth but allow players to see the block?"
// Until then each level took a tenth off, down to half: by depth 7 every
// square was at half brightness, and ore on hard rock (dark already) could
// not be seen. Now:
// - plain ground (dirt, stone, hard rock, rubble, clay) dims gently, and
//   never below LAB_LOOK.depthMinBrightness;
// - a block with something to find in it (ore, coal, crystal, a gem, an
//   heirloom, a keystone) barely dims at all, so it stands out of the dark
//   ground round it: LAB_LOOK.findMinBrightness.
// The shadow along each edge that faces higher ground (shadows.ts) still
// shows every step down.

import { blockDefByCode } from '../../data';
import { LAB_LOOK } from './labLook';

/** What plain ground yields: a block that yields only these is not a find. */
const PLAIN_YIELDS = new Set(['stone', 'clay']);

/** True if block `code` has something to find in it: it yields an item other than stone or clay. */
export function isFind(code: number): boolean {
  return blockDefByCode(code).yields.some((stack) => !PLAIN_YIELDS.has(stack.item));
}

/** How bright (0 to 1) a square whose top block is `code` is drawn at `depth` levels down. */
export function depthBrightness(code: number, depth: number): number {
  const levels = Math.max(0, depth);
  if (isFind(code)) {
    return Math.max(LAB_LOOK.findMinBrightness, LAB_LOOK.findBrightnessPerLevel ** levels);
  }
  return Math.max(LAB_LOOK.depthMinBrightness, LAB_LOOK.depthBrightnessPerLevel ** levels);
}
