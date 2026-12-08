# 0121: Guard dogs, and the sprite frames nothing played

Date: 2026-12-08. Engine 0.53.0, state version 44.

## What the owner said

On build 367: "Do we need any more animations for our sprites? (Receive damage)", and, told which frames the sheets had that nothing played and that the dragon had no hit frames: "Let's build the new sprites and get the others into the game. Let's have a level of camp defenses come with guard dogs".

Asked which level, and what the dogs do: "Stone wall, level 2" and "Fight as free troops".

## Guard dogs

- A camp with defenses at level 2 (the stone wall) or more has 2 guard dogs. Nothing is stored for them but who is resting (`dogsHealing` on the camp): the number a camp has is worked out from its defense level, so there is no way for the two to disagree.
- In a raid or a dragon's morning they are troops like any other: on the deploy card, moved once a round, striking once a round. They need no barracks, cost nothing, eat nothing, and do not count against the barracks' 3.
- A beaten dog rests 2 shifts. Defenses are never taken down, so dogs are never lost for good.
- Numbers are in `src/data/frontier.ts` (`FRONTIER_DOGS`, `FRONTIER_DOG`) and are defaults: 2 hits, 7 squares a round, strikes for 1 beside it. Faster than a guard and weaker.
- Question 212's earlier guess (a bark that slows a marauder, chasing loot) is dropped: the owner chose plain troops.

The state's shape changed (a camp's `dogsHealing`), so the state version is 44 and a run saved by an older build is not loaded. The golden runs were recorded again: the careful policy now deploys dogs, so its raids go differently.

## The frames now played

- **Troop, hit:** when a troop loses a hit and still stands (pull request 219's first half).
- **Troop, second attack:** when a troop strikes back at a marauder that struck it at the end of a round.
- **Troop, wounded:** in the camp panel, a small picture for each troop that is resting (the Guards tab) and each resting dog (the Defense tab).
- **Marauder, attack:** when a marauder strikes a troop, strikes back, or breaks a barricade.
- **Dragon, hit:** when a troop strikes it and it is not beaten.
- **Dog:** the whole sheet, now that dogs are in the game.

All of this is drawing only: the renderer reads what the engine did and changes nothing.

## The dragon's hit frames

The dragon sheet had wing beat, breath and defeat rows, and no hit. Four rows were added (rows 12 to 15 of `public/art/sprites/dragons.webp`, one for each dragon), made with the owner's Gemini key (the owner approved its use for pictures), with each dragon's own frames as the reference so the new ones match, on a magenta ground that was then cut away. The sheet is now 4 frames by 16 rows.
