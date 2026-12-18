# Playing the early preview on a phone

The early preview (issues #64, #66 and #86) is a plain tap screen for the game as it stands on `main`: the same information as `npm run play`, with a coloured top-down map you can drag, pinch and tap. It is throwaway; M3 replaces it. You can play it two ways.

## In the phone's browser

Open the repository's GitHub Pages address: on GitHub, go to the repository's **Settings → Pages**, where it is shown under "Your site is live at". Nothing to install. It updates every time `main` changes.

## As an Android app

The app is a shrunk "release" build signed with a public preview key (below): Android installs it like any app, but it is not from the Play Store, so the phone asks you to allow it once. (Until December 2026 it was a debug build; the release build strips the library code the app never uses, and installs over a debug preview, since both are signed with the same key.)

### Download it

1. On the phone, open **https://github.com/dachhack/mining/releases/tag/android-preview** (the "Android preview" pre-release).
2. Under **Assets**, tap **mining-game-preview.apk**. The browser downloads it.

The release is rebuilt every time `main` changes, so this link always has the newest build. (Each build is also kept for 30 days as an artifact of the "Android preview" workflow run on the Actions tab, but artifacts download as a zip, which a phone cannot install directly.)

### Install it

1. Open the downloaded file (from the browser's downloads, or the notification).
2. The first time, Android says that for your safety the phone is not allowed to install unknown apps from this source. Tap **Settings**, turn on **Allow from this source** for the browser you used, and go back.
3. Tap **Install**. Google Play Protect may warn that it does not recognise the app; choose **Install anyway** (the wording varies by phone).
4. Open **Cosy Miner** from the app drawer.

You can turn "Allow from this source" off again afterwards; it is only needed while installing.

### Update it

Download the APK again from the same link and install it over the old one. Your saved run is kept. If the game's rules have changed since you saved it, the app says so when it resumes the run, because it is replayed under the new rules and may not be exactly where you left it; if it no longer replays at all, the app says so and starts a new run.

Every preview build is signed with the same key, so a new one installs over the old one. That key (`android/app/debug-preview.keystore`, the standard Android debug settings: alias `androiddebugkey`, password `android`) is public on purpose: it is for this debug preview only and is never used for the Play Store. The Play builds in M4 use a separate, secret upload key.

If Android ever refuses with "App not installed" or a "conflicting package" message (for example over a copy you built yourself on another machine, which is signed with that machine's own debug key), uninstall Cosy Miner first and install again. The saved run is lost on uninstall.

## Playing

![The preview at phone width (390 × 844): seed 7 after a small pit, a cut tree, and a tap the level rule refused](images/android-preview-top-down.png)

There is no miner. You look down on the whole surface and tap squares (design doc v0.2; issue #86).

- The gauges stay at the top. Below them: the map, the tool buttons, what came of your last tap, then **End shift**.
- **The map** is the whole 32 × 32 surface from above. Each square shows its top block as a coloured, patterned tile; the legend at the bottom of the page names what is on screen. A square you have dug is **darker the deeper it is**, shows its depth as a number, and has a shadow along each side where the square beside it is higher, so the terraces of a pit read at a glance. Trees are solid dark green and hide the block under them. Stumps, dirt paths, meadows and stone outcrops are faint marks over the block. Gold dots are mineral traces. There are no layers: only the top level is ever shown.
- **Tap a square** and it happens at once; there is no menu. A tap on a tree cuts it (2 AP, 2 timber; the block under it then shows). A tap on any other square mines its top block, wherever it is on the map.
- **A tap the rules refuse** changes nothing. The reason appears under the map, with the square's depth and block, and the square gets a yellow dashed outline. If it is the level rule (a square may be mined only when no square beside it is higher), the squares that are too high get **red dashed outlines**: mine those first. Too little AP is also said there. The outlines go at your next tap or choice.
- **Zoom.** The map opens on your pit (on a new run, on the nearest coal in sight), showing 14 squares across, so each square is big enough to tap. **Pinch** with two fingers to zoom, from 8 squares across out to all 32; on a computer the mouse wheel does the same. **Whole map** shows everything at once (squares are then about 11 px on a phone: good for looking, fiddly for tapping), and **Zoom in** goes back to 14 across. The phone remembers your zoom.
- **The numbers along the top and the left of the map** are the squares' x and y: the text under the map names a square as "x17 y12".
- **Marks** (decision note 0037). Every mark on the map is explained in the legend at the bottom of the page while it is on screen. Tells on the rock: blue drips are damp stone (water under or beside), dark pits are pitted rock (gas), orange heat lines are a warm glow (lava within 2), a pale ring is the hairline glow of unstable ore. Four white corners mark a square the crew worked this shift. A dashed green line runs round the squares where a camp makes mining cheaper. A number in a blue or dark red badge is units of water or lava; in a red badge, a crack's countdown; the plain white number is the depth.
- **Tools** are the buttons under the map (Support, Explosive, Pump, Vent, Seal, Scan as you come to hold them, and Inspect). With one on, a tap uses it; tap the button again to go back to mining.
- **Under End shift**: "When you end the shift" lists what will happen, one line each, the most dangerous first; "Hazards" lists the countdowns and what stands in the pit.

![Every mark together at phone width (390 × 844): a prepared state, not a played run](images/t14/after-default.png)

- **Drag** the map to look around. A drag or a pinch is never taken for a tap.
- **End shift** is the wide button under the map. Crafting and **Close the mine** are in **Other actions** below it. Closing the mine costs nothing and ends the run alive, so the phone asks "Close the mine?" first; **Cancel** changes nothing, so a stray tap does not end a run.
- **The stockpile** is the third line of the gauges. Everything you mine, cut or craft goes straight into it, and it has no limit: nothing is carried, picked up or dropped.
- No tap on the map needs a second tap. The double tap of earlier builds guarded a fall, and then a yield too heavy to carry; there are no falls and there is no carrying (decision notes 0026 and 0029). The "risky tap" of design doc 11 (a mine that would make a square unstable) comes with the hazards.
- The run is saved on the phone after every choice and resumed when you open the game again. A run saved by a build from before "close the mine" (or from before mining by square) cannot be replayed: the app says so once and starts a new run.
- **Restart** plays the same seed again from the start. **New run** asks for a seed (a random one is filled in); the same seed always makes the same cube.

## App icon and splash screen

The launcher icon, the splash screens and the browser icons are made from
`art-source/app-icon.jpg` by `python3 tools/make_app_icon.py` (needs Pillow).
It writes the PNGs in `android/app/src/main/res/mipmap-*/`,
`drawable-nodpi/splash_icon.webp`, the adaptive icon's background colour, and
`public/favicon.png` and `public/apple-touch-icon.png`. Android 12 and later
draw their own splash from the launcher icon on the colour in
`values/splash_background.xml`, the page background `#14110f`. Android 11 and
older show `drawable/splash.xml`: the splash icon, 144dp across, in the middle
of that colour (one small picture instead of a full-screen one for each screen
size and orientation).
The icon is the miner's helmet, option 8 of the 16 ideas in
`art-source/app-icon-options.jpg` (the first icon, a mine cart of crystals,
could not be made out at phone size). To change it, replace the source picture
with a square: one bold subject on a flat background that fills it edge to
edge, and run the script again.
