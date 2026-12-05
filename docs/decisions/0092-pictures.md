# 0092: Pictures the owner sends are used where the code drew

The owner, after the 0.32.0 build: "I'd like to get some art in for some of
the scenes." The pictures are the owner's: made with an image tool from
prompts written for each scene, building and animal, and sent in.

- **Where they live.** `public/art/icons` (buildings and camps for the map:
  square, clear background, 192 pixels) and `public/art/scenes` (wide pictures
  for whole-screen moments). Vite copies `public/` into the build as it is, so
  the Android build carries them and needs no network.
- **How they are used** (`src/app/lab/art.ts`). The map's icons load once when
  the game opens; a building or camp with a loaded icon is drawn with it, and
  the code's own drawing stays as what shows until then, and for good where no
  picture has been sent or one fails to load. The ground's kept picture is
  drawn again when an icon arrives. The story (`STORY_ART` in `story.ts`) has
  one slot a page; a page with no picture shows only its words.
- **A pictured camp's tags** (level, fire, lantern, defenses) sit at the
  corners of its ground, clear of the picture, instead of round the old disc.
- **First pictures**: story page 1 (the bedside); the camp, the deep camp, the
  saw house, the sugar shack and the cider house. The icon sheet came on a
  dark background, not a clear one, so each was cut out (bright and coloured
  pixels kept, grown by the outline's width, inside filled); pictures sent on
  a clear background need no such step.

- **Second batch** (sent while the first was in review): the prospector's
  hut; the lumberjack, farm and hermit camps (the picture fills the 2 x 2, the
  workers' heads are drawn over it); the dragon (turned to its heading) and
  the sheep (turned the way it last stepped); the smelter, the pen and the
  watch tower, drawn small at the left edge of a pictured camp in place of
  their tags (the pen had no mark on the map before); story pages 2 and 4;
  the night's picture behind the moon and the words (`night.ts`); the
  market's picture at the head of its card.

- **Third batch**: the run's last screen is headed by a picture, the hold
  standing again if every heirloom was brought up, else the pass closing in
  the snow; and on a night a dragon flies in, the night's picture is the
  dragon's.

- **Fourth batch** (owner's art review on build 299; these were made here
  with the owner's Gemini key from the prompts written for the review, the
  icons as one 4 x 4 sheet on a flat magenta background, cut out and sliced):
  a small lantern in place of the lantern's tag at a camp; eleven small
  mushrooms, one kept by each square; story page 3; a night's picture for a
  raid and for rain (the dragon's first, then the raid's, then the rain's);
  and two "moments", shown like a page of the story, when the hold's first
  hoard is opened and when the first keystone is dug up. `title.webp` is kept
  in `public/art/scenes` but not shown yet: the game has no title screen.

Screen only: no rule, no state and no golden run changed.

Checked by `tests/app/art.test.ts` (every picture named is a file that is
there) and `tests/e2e/game.spec.ts` (page 1 shows its picture; pages without
one show none).
