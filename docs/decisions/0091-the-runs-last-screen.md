# 0091: The run's last screen

The owner finished a run of 100 shifts and sent the screen it ended on: one
banner over the map ("The pass is closing after 100 shifts: 2515 coins. 280
glory: the family is restored. Tap New world to start again."), and the HUD
reading "Shift 101 ⚡ 165". Asked whether a fuller end was wanted: "Fuller
end please."

- After the last night, and when a run that is over is opened, the whole
  screen says how the run went (`src/app/lab/runEnd.ts`): standing, glory,
  coins, shifts; the best run; heirlooms by name and keystones;
  accomplishments earned and missed; totals.
- "Look at the map" closes it; the banner over the map opens it again; "New
  run" starts again.
- The HUD says "Run over". The banner and hints named "New world", the
  sandbox's button; as the game it is "New run".

Screen only. Everything shown is worked out from the state (`runSummary`,
pure and tested); nothing new is stored. Question 206 (should glory replace
coins as the score?) is still open: the screen shows both, glory first.
