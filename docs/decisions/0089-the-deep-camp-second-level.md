# 0089: The deep camp's second level

The owner, after the 0.31.0 build: "Let's have a second level deep camp that
you can mine in." Asked, the owner chose: dig the camp's own ground; a bigger
ring only; late-game materials.

- **The upgrade**, from the deep camp's panel: 40 lumber, 100 stone, 20 iron
  ingots, 10 bronze ingots and 1 tap (defaults). Ring 12 becomes 16. It
  still mines as a level-3 camp.
- **Digging its ground.** A camp's 3 x 3 is never dug by a tap, so a deep
  camp was left standing on a pillar as the pit went down round it. At level
  2, "Dig down" in its panel mines all nine of its squares at once, and the
  camp is a level deeper.
  - All nine or none, so the camp always stands on level ground.
  - The level rule holds: the ground round the camp must be at least as deep
    as the camp, so it goes down a step behind its pit, never ahead of it.
  - It costs a tap a square (9), or the miners' cap, as a long press does.
  - It is careful: a camp's ground is never flooded.
- **Why a button and not taps on its squares:** a tap on a camp opens its
  panel, and digging single squares would leave the camp on uneven ground,
  which no camp may stand on.

A camp has a new field, `shaft`. State version 31 (already new in this
batch). Part of the 0.32.0 batch.

Not covered by a simulated run: the policies do not take a deep camp to
level 2. The unit and browser tests cover it.
