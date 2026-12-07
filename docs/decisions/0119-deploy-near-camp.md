# 0119: Troops deploy near their camp against a dragon too

Engine 0.50.0 (the first rule change after build 356); the state's shape is
unchanged. Owner, on build 356: "Looks like you can deploy troops from their
camp to any square on the map. It should be you can deploy them to any
square withing two of their camp. Then they move on their turn."

## What changed

- In a raid troops already deployed within `FRONTIER_ENCOUNTER.deployReach`
  (3) of their camp's middle. Against a dragon they deployed on any open
  square the camps light (note 0112), because a troop then moved 2 squares a
  round and would never have met it. That exception is gone: `deployRefusal`
  has one rule for both.
- Troops now move 5 to 7 squares a round and have their whole turn when
  deployed (notes 0116, 0118), so they deploy, walk and strike.
- The sim's dragon policy deploys on the square by the camp nearest where
  the dragon will land, then walks its troops there.

## Choice made without asking (question 231)

"Within two of their camp" is read as 2 squares past the camp's edge. The
camp is 3 squares across, so that is 3 from its middle: the raid's rule as
it stood, and the 7 by 7 block of outlines the deploy card showed. The
number was not changed.

## Tests and golden runs

- tests/engine/frontierDragons.test.ts: in a dragon's morning a square one
  past the reach is refused though the camp lights it; a troop deployed at
  the reach moves the same round.
- tests/e2e/hazards.spec.ts: the guard is deployed by the camp, walks to the
  square beside the dragon's mark, and strikes it when it lands.
- Golden runs were recorded again: the sim's troops deploy and walk
  differently in a dragon's morning.
