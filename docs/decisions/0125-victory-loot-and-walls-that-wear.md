# 0125: A card after a battle, loot for the beaten, and walls that wear

The owner, on build 385: "We need a victory card after battle and you
should earn loot for every battle won. Are the camp defenses and defenders
redundant?"

Engine 0.56.0, state version 46 (an encounter's `loot` and `defenseLost`).

## Were they redundant?

Against marauders, yes. A camp's defenses turned away one marauder for each
level, cost nothing to keep, and a raid never took them down: a fortress
(level 4) stopped every raid there could be, for good. Troops cost coins,
food every time the crew eats, and rest when wounded, and did the same job
less surely. They were needed only for dragons and cave trolls, which walls
do not stop.

Asked, the owner chose loot for "Each marauder beaten", and on the walls
said: "Maybe marauders damage your defenses or downgrade your camp if they
reach it. There still should be a reason to turn marauders away before they
reach your camp."

## The rules now

- **Loot.** Each marauder the troops (or dogs) beat drops coins into the
  store: thief 10, raider 15, brute 30, captain 40 (`loot` on each kind in
  `FRONTIER_MARAUDER_KINDS`; the troll's 60 coins and 2 crystal moved there
  too). One the walls turn away drops nothing.
- **Walls wear.** A marauder that arrives at a camp with defenses is turned
  away and takes a level of them with it
  (`FRONTIER_RAID.defenseLostPerTurnedAway`). So a level stops one marauder
  once, and has to be built again; troops that beat marauders on the way in
  keep the walls whole and earn the loot. A camp worn below the stone wall
  has no dogs until it is built again. This replaces question 191.
- **Won.** A raid is won if no marauder got into the camp; a troll's raid or
  a dragon's morning, if it was beaten (`won` on the raid's result).

So the two now do different jobs: walls are the last line, which saves the
camp's upgrades and store at the cost of a level; troops are how a raid is
won cleanly and paid for.

## The card

`src/app/lab/battleCard.ts` makes the words; `campScreen.ts` shows them over
the middle of the map when a battle ends: "Victory!" when won, else what
happened ("Camp 1 was raided", "The troll got away", "The dragon flew off",
"The dragon rests"), then who was beaten, how many the walls turned away and
what the walls are now, the loot, what was won back, what was lost, and the
wounded. Continue, a tap on the map, or End shift closes it; the tutorial's
tip and the market wait behind it.

## Defaults that are mine

The coin numbers; a whole level for each marauder turned away (it could be
one level a raid, or damage repaired for less); a card after lost battles
too. Questions 240 to 242.
