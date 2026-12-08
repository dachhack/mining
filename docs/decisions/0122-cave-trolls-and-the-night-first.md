# 0122: Cave trolls, and the night comes first

Date: 2026-12-08. Engine 0.55.0, state version 45.

## What the owner said

On build 373, asked what to battle next and offered cave creatures in the mine: "1. Let's have cave trolls demolish a mine able block at level 12 or lower and appear at night. Right now the combat view and map is drawn before the night screen. Let's have the night screen come first so there are no changes to the map or view before the night scene."

Asked what the troll does once it is out: "Smash the camp". Asked what becomes of the block: "Lost".

## Cave trolls

- A troll is a new kind of marauder that never comes with a raid (its weight is 0). Its fight is a raid of one, so everything a raid has works for it unchanged: the rounds, deploying, moving, strikes, counterattacks, barricades and trenches, the plan shown for a foe, the pointer at one off the screen.
- The night rolls for it first, and only if some square is dug 12 deep or more, so a run that never digs that deep draws nothing extra from the generator. When one comes, no dragon or raid is rolled.
- It smashes the top block of one deep square (`smashTop`): the block is gone and nothing is gained. That square is kept in the encounter (`hole`), because the troll goes back to it. This is the one change to the state's shape, so the state version is 45 and a run saved by an older build is not loaded.
- Three differences from a marauder, all in `endRound` (`src/engine/frontier/encounters.ts`): defenses do not turn it away; at the camp it tears down upgrades and steals nothing; leaving, it walks to its hole, not to the map's edge.
- Beaten, it drops loot into the store (`strikeMarauder`), and the raid's outcome says so (`troll`, `loot`).
- Rain does not fill the hole the troll stands in on its night.
- "A mine able block": it smashes only a block the level rule would let be mined (no face neighbour of the square is shallower), so the ground's shape still obeys the rule after it. A lone deep shaft with shallow ground round it is not a hole.
- The combat playtest's world has a pit 7 squares square and 12 deep near its camp, so trolls can be tried there. The squares inside its rim are the holes; each smash uses one up for a while, so the pit gives about 35 trolls before none is left.

Assumed, and open to change: defenses do not stop a troll (question 237), its numbers (238), and the blocks it spares (239).

## The troll's pictures

`public/art/sprites/troll.webp`: the marauders' eight rows, made in one go with the owner's Gemini key (approved for pictures) from the brute's sheet as the reference for layout and style, then cut out of its white ground. Its "loot" row is a walk with the club on its shoulder: it carries nothing off.

## The night comes first

End shift used to put the morning's world on the screen at once and then let the night fade in over it, so for a moment the deploy card, "Next round", the new shift number, the new counts and the night's hint were all visible before the night scene. (The map itself was already held until the night was over.)

Now the morning's world is kept aside (`dawn` in `src/app/lab/campScreen.ts`) from End shift until the night is tapped away, and only then put on the screen. Nothing changes behind the night as it falls. The run is still saved at End shift, as the morning's world, so closing the app in the night loses nothing. Drawing only: no rule changed.
