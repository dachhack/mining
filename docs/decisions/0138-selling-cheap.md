# 0138: Selling cheap for rapport

**Asked** (question 247): the owner, "Let's add more buyers and interactions. Like emergency needs and under cutting other buyers for repore". Asked what undercutting means, the owner chose "Sell cheap for rapport": take less coin on a delivery for more rapport with that buyer.

**Done** (part of engine 0.60.0; no state change):

- A delivery, or a fill at the market, may name a price cut `off` (the actions' optional `off`). It must be one of `FRONTIER_RAPPORT.cheap` ([Default] 25% off for 50% more rapport, 50% off for double); 0 or left out is full price. Any other cut is refused (`'discount'`).
- The cut applies after everything else: the pay with its tip or late cut and its price trends is multiplied by (100 − off)%; the rapport with its favourite bonus and late cut by (100 + bonus)%. Each is rounded to the nearest whole number once.
- Play logs: "deliver ID OFF" and "fillContract ID OFF". The text play tool takes "deliver ID 25" and "fill ID 50". The rule checker checks the cut coins and the added rapport.
- No simulator policy sells cheap, so no golden run changed.

**Not yet:** the market and goals cards have no Cheap buttons; they come with the buyers on the market card (plan step 3).
