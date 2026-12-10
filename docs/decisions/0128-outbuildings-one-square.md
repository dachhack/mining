# 0128: Every outbuilding on one square, and pictures that tell them apart

Engine 0.58.0 (the same batch as note 0127). The state's shape is unchanged.

The owner, after the helmet-icon build: "Let's have all of the outbuildings
be one square. They also all look too similar for the most point. The pump
icon would be better if we got Gemini to make one with a similar art style
to our other generated icons."

## What changed

- The lumberjack, farm and hermit camps (work camps) stand on one square,
  like the saw house, sugar shack, cider house, prospector's hut, barricade
  and trench. They were 2 x 2 (top-left square tapped, all four free).
  `buildingFootprint` (src/engine/frontier/state.ts) is one square for every
  kind. A work camp's reach is measured from its square.
- A lumberjack camp still touches a saw house: one of the 8 squares round it,
  corners too (`besideSawHouse`).
- A run saved before keeps its work camps, each on the top-left square of its
  old 2 x 2; the other three squares are free again.
- The build line says "Tap bare ground" for every building.

## Pictures

Made with the owner's Gemini key (approved for pictures), with the old icons
as the style reference, as one sheet on flat magenta, then cut out by shape
(each connected shape goes to the cell its middle is in) and the magenta
taken out of the edges:

- `saw-house.webp`: a big circular saw blade on a saw bench (was a cabin).
- `sugar-shack.webp`: a steaming iron cauldron over a fire, a sap bucket and
  a maple-leaf sign (was a cabin with a blue roof).
- `cider-house.webp`: a cider press, a barrel with a screw on top, heaped
  apples (was a cabin with a red roof).
- `lumber-camp.webp`: a green tent, a stack of logs, an axe in a stump (was a
  log cabin).
- `pump.webp`, new: a blue cast-iron hand pump pouring into a bucket. A pump
  set on flooded ground is drawn with it; the code's own drawing stays for
  when the picture has not loaded.

The farm camp (a red barn), hermit camp (a thatched hut) and prospector's hut
(a tent and compass) already looked their own and are unchanged.

## Tests and golden runs

- tests/engine/frontierWorkCamps.test.ts (one square; beside a saw house),
  tests/engine/frontierDemolish.test.ts, tests/e2e/workCamps.spec.ts.
- The golden runs that build work camps changed hash. Two lost what they were
  recorded to cover and moved seed: `careful-seed-32-troll` to
  `careful-seed-14-troll` (cave trolls), `random-seed-29-cider` to
  `random-seed-9-cider` (lumber).
