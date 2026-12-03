# 0097: The game is "Cosy Miner", with its version next to the title

Date: 2026-12-03

Owner: "Can we get version num next to the game title? game is 'Cosy Miner' not the old hold or mining game."

- The game's title is **Cosy Miner**: on the game's top bar, the browser tab, and the Android app's name. The old game under "Other versions" keeps its "Mining Game" heading. The Android package id (`com.dachhack.mininggame`) does not change: the phone would treat a new id as a different app.
- With the title, on the small line under it (in place of "Camps and fog", a label from the labs): `v<engine version> · <build>`, for example `v0.32.0 · 412`, then the seed. On the title's own line it did not fit a 360 px phone beside the back and New run buttons without being cut off. The engine's version only moves when the rules do, so the build number (the Android preview workflow's run number, passed in as `VITE_BUILD`) is what tells two phone builds apart. A local build shows the engine's version alone.
- Code: `src/app/version.ts`.
