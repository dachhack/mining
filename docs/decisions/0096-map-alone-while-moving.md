# 0096: The map is alone while it is being moved

**Dropped** (note 0098): the owner tried it and found it distracting.

The owner, on the build whose ⛶ button slides the bars off: "Let's try this,
when you move the map it goes full screen..when you stop it goes back."

- From the start of a drag or a pinch of the map, the title, the counts and
  the idle tray slide off as they do for ⛶ (note 0093), and the map grows.
  They slide back 450 ms after the last finger lifts
  (`CAMP_LOOK.movingBackMs`): the wait keeps them away between two drags
  made one after the other.
- The ⛶ button's own choice is separate and unchanged: with it on, the bars
  stay off.
- The map stays under the finger. The map's box moves up the page as the
  bars go, and the camera is moved by as much the other way (note 0093); a
  drag or pinch in progress is told of that move
  (`shiftCamera` in `labGestures.ts`), since it works from where the camera
  was when it began.
- A still tap, a hold and dragging a camp's place do not count as moving.

Screen only; a trial, to be kept or dropped on the owner's word. Checked by
`tests/e2e/miners.spec.ts`.
