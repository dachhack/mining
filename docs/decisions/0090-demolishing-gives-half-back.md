# 0090: Every building can be demolished, for half its cost back

The owner, after the 0.31.0 build: "Need to make sure you can demolish all
buildings and get some resources back." Asked, the owner chose: half the
cost; a camp keeps its rule (another camp's ring must cover its ground);
add-ons only with the camp.

Until now only a camp could be demolished, and it gave nothing; a saw house,
a sugar shack, a cider house, a prospector's hut or a work camp, once built,
stood for the rest of the run.

- **Buildings**: a tap on any building opens its panel (only work camps had
  one), with Demolish: 1 tap. A saw house that a lumberjack camp leans on is
  refused until that camp is gone, since such a camp must touch one.
- **The refund** is half of everything spent, like items added together and
  rounded down (`FRONTIER_DEMOLISH.refundShare`, a default):
  - a building: its cost, and the coins its workers and horses were hired for;
  - a camp: its own cost (the first camp was free), each upgrade, and its
    smelter with the kits used on it, pen, defenses, lantern, watch tower
    and second level.
- Half of a single lantern or kit rounds down to nothing.
- **Not spent, so returned whole**: the ore and coal loaded in a smelter
  (it used to be lost with the camp), and a pen's animals (as before).
- No way to make goods from it: building and demolishing always loses half.

Part of the 0.32.0 batch.
