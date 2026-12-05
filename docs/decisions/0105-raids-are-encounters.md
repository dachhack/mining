# 0105: Raids are encounters on the map

The owner, on build 305: "How can we make the hazards more turn based
battles? Hazard vs your resources." Then: "Marauders appear on the map and
make for a building. You need to deploy troops or defenses. Same for the
dragon. The encounter should be on a different time scale than the daily
taps. We don't want a day to end in the middle of an encounter."

Plan: `docs/plans/encounters.md` (four PRs). This note is PR 1: the
encounter itself, with marauders and no troops yet.

- **The encounter clock** (`src/engine/frontier/encounters.ts`, engine
  0.38.0). An encounter is kept in `state.hazards.encounter` (state version
  34). While there is one, every action is refused with `encounter` except
  `endRound`, which costs no tap and does not move the shift on. So an
  encounter never runs into the end of a day. It starts in the morning, after
  the night's news and before a market day's market (question 209), and
  always ends: after `FRONTIER_ENCOUNTER.rounds` rounds at the latest.
- **The raid.** The night still rolls whether marauders come, for which camp
  and how strong (`rollRaid`). `startRaid` then puts one marauder for each
  point of strength on a random open edge square with a way to the camp.
  Each round each walks `marauderSteps` squares along the shortest way
  (a breadth-first search over open ground). One that comes within `reach`
  of the camp's middle has arrived: the camp's defenses turn away one for
  each level (question 211), the rest each loot for one point (`plunder`:
  the same share and the same upgrades as a point of shortfall did) and carry
  the loot to the nearest edge. A camp cut off by pits, water or trees is not
  raided at all.
- **What changed for the player, with no troops yet.** The sums are nearly
  the old ones: strength minus defense marauders get in. Each takes its share
  of what is left when it arrives, so two looters take 19 of 100, not 20.
  The loss now happens in the morning, a marauder at a time, where it can be
  seen (and, from PR 2, stopped).
- **Reports.** `ShiftReport.raid` is now `raidComing` (the camp and the
  strength). What the raid came to is on the outcome of the `endRound` that
  ends it (`FrontierOutcome.raid`); the "marauders turned away" feat is earned
  there.
- **Undo.** A round starts a new undo log, as End shift does.
- **The screen.** Marauders are pieces on the map (drawn over the fog, with a
  pointer at the map's edge for one off the screen). End shift reads "Next
  round" while they are there, the hint says the round and what they are
  doing, and a tap on the map only repeats it. A run saved in the middle of a
  raid opens in it.
- **Movement sprites** (owner, on this PR: "If we could do movement sprites
  that would be awesome"). `public/art/sprites/marauder.webp` is a sheet of
  4-frame walks, 128 px a frame: walking (side), walking away (back), and
  walking with a loot sack and a torch. It was made with the owner's image
  tool from the marauder icon as the reference, on flat magenta, and cut out.
  The owner then asked for "a few versions of the marauders sprites so there
  are different looking marauders. Same for dragons": there are four marauder
  sheets (`marauder-1` to `-4`; each marauder keeps a look, by its number,
  and each fits its square) and `dragons.webp`, four dragons from above with
  a 4-frame wing beat that plays while one flies.
  Then: "The defenders need sprites too. We need battle sprites for each
  sprite sets. Including defeat sprites." Each marauder sheet now has 8 rows
  (the 4 walks, then attacking, on guard, hit, defeated); `guard.webp`,
  `archer.webp` and `knight.webp` have 8 rows each (on guard, 3 walks, two
  attacks, hit, defeated), ready for the troops of PRs 2 and 3; and the
  dragons' sheet has 12 rows (wing beat, breath, defeat for each of the 4).
  Asked what was still missing ("knights, dogs, guards, archers? Others?"),
  the owner said to do the batch: a guard dog sheet (`dog.webp`), a wounded
  row (resting with a bandage) on each defender's sheet, and icons for a
  barracks, a barricade, a trench, an arrow, a bandage and a troop badge.
  The dog is drawn as the player's (question 212).
  `SPRITE_ROWS` in `art.ts` names the rows. Used so far: a marauder standing
  between rounds is on guard; one the camp's defenses turn away plays its
  defeat where it stood; a dragon driven off with the sword plays its
  defeat. The attack, hit and breath rows wait for the fights of PR 2 to 4.
  `art.ts` (`SPRITES`, `drawSprite`) draws a frame, mirrored to walk left; the
  frames turn while a marauder walks its round (`CAMP_LOOK.marauderStepMs`,
  `marauderFrameMs`), and one that has looted uses the loot row.
- **Checks.** `tests/engine/frontierEncounter.test.ts`; a browser test in
  `tests/e2e/hazards.spec.ts`; the simulator's policies end rounds, and its
  rules check that nothing else is done during an encounter, that a round
  costs no tap and adds no goods, and that one starts only at a night. Every
  golden run was recorded again (the raid's squares use the run's generator);
  `careful-seed-18-fire-out` was added, since no other run put a fire out any
  more.
- **Left open.** Questions 209 (dawn only?), 210 (troops wounded or lost?),
  211 (keep defense levels turning marauders away once there are troops?).
  With nothing to do in a round yet, a raid from the far edge is up to 12
  presses of Next round: PR 2 gives the rounds something to decide.

## The cast is mixed

The owner: "Let's make sure everyone isn't Caucasian". The sheets were redrawn with the same poses and outfits and
different people: the guard is a Black man, the archer an East Asian woman, the knight (seen only with his helmet off,
in the wounded row) a South Asian man, and the bearded marauder is brown-skinned, as the woman marauder already was.
The hooded and the old marauder are unchanged. New people added later should keep the cast mixed.

## Nothing is cut off at a frame's edge

The owner's once-over found heads and the dragons' breath clipped. The cutter used to trim a margin off every cell;
it now keeps the whole cell and fits every drawing inside its frame with a small margin, so figures are about 5%
smaller in their square. The woman marauder has a new side walk (her head looked back). The dragons' breath was cut off
in the generated art itself and is rounded into a tip for now; a proper flame belongs with the dragon encounter (PR 4).

## The dragon's breath is its own sprite

The owner: "Maybe we make the dragon fire a separate sprite so it can have its own movement." `breath.webp` has fire
and frost, each catching (4 frames) and then roaring in a loop; it blows down its frame from the top centre, where the
mouth is. The dragons' breath rows now only open the jaws. When a dragon attacks in the day, the screen turns it to the
square it attacks and plays the breath at its mouth, one square across (the owner, after a first build that stretched it: "The breath
sprite gets cut off. Maybe keep it to one square size"), every frame whole inside its square (`CAMP_LOOK.breathMs` and its neighbours); the
blue dragon breathes frost. It is a picture only: the attack itself is the engine's, as before.
