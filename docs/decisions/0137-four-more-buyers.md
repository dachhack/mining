# 0137: Four more buyers

**Asked** (question 247): the owner, "Let's add more buyers and interactions. Like emergency needs and under cutting other buyers for repore." Of the buyers offered, the owner chose all four: the Quartermaster, the Potter, the Brewer and the Mint.

**Done** (part of engine 0.60.0, which is not yet released):

- `src/data/buyers.ts`: the four new buyers, each with a favourite, a dislike, a headshot (Gemini, in the style of the first four) and a line per rapport tier:
  - the Potter: favourite coal, dislikes raw iron ore;
  - the Brewer: favourite cider, dislikes coal;
  - the Mint: favourite gold bars, dislikes hay;
  - the Quartermaster: favourite potatoes, dislikes crystal.
- Contracts that moved:
  - to the Potter: the three small clay ones (pottery, bricks, kiln);
  - to the Brewer: both cider ones, grain and corn;
  - to the Mint: raw and barred silver and gold;
  - to the Quartermaster: provisions.

  The Builder keeps clay for roads and towns, so the Builder and the Potter are rivals for clay. Likewise the Cook and the Brewer for apples, the Smith, the Mint and the Quartermaster for ingots, and the Jeweler (the jeweller's order) and the Mint for gold. Rivalry has no rule yet: it is plan step 4c.

- Nine new contracts ([Default]): the Potter's clay and coal for a kiln (t1, stage 2) and for tiles (t2); the Brewer's apples for the press (t1, surface; it pays less than 30 apples cost at the market, so no money pump) and grain for the brewery (t2); the Mint's copper for pennies (t1, stage 4) and bronze for coins (t2); the Quartermaster's rations (t1, stage 3), iron for spearheads (t1, stage 4) and stores for a winter garrison (t2). There are 60 contracts in all.
- Stage 1 now offers the Builder's, the Cook's and the Potter's contracts.

**Golden runs:** every frontier hash changed: the rapport in the state has eight buyers, and the boards draw from more contracts. Seven of the longer runs took different steps, because their boards offered other contracts.

**Next:** selling cheap for rapport, then emergency needs (all three kinds), then the buyers on the market card (plan step 3), which is when any of this shows on screen.
