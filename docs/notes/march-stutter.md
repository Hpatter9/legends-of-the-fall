# MARCH-STUTTER: the hand-over between two waves kept smooth

The owner, on the 0.708 Android app (a Galaxy S21):

> the game gets slow once the heroes are walking to the next section but only after they get to their spot and the king zooms to
> behind them. it stutters a bit.

The march itself was smooth. The stutter came after it: the party arriving on its tiles, standing, the deploy opening, and the camera
easing in with the king's disc gliding in behind the rows.

## How it was measured

`node tools/march-stutter/measure.mjs` (new) plays an army's waves and keeps every frame from each wave's last foe to some seconds
into the next deploy. Each frame records:

- **Script time:** the main thread's own script that frame (Pixi's ticker: the game's frame and its drawing).
- **Named work:** the page's work by name (the next board's build, the fighters made, the bench refreshed, the march's step, the king
  on the field, the drawing, the old section's picture...). Each is wrapped and timed.
- **Uploads:** the pictures handed to the graphics card, with their sizes and times.
- **Long frames:** the browser's long animation frames, which also carry style, layout and forced layout.

It writes a graph of each hand-over (`graph.png`) and every frame to JSON. `--profile` takes a CPU profile of each window, for which
a plain build keeps the functions' names (`node build.mjs --plain --out out/web-plain`). `--check-bake` checks the old section's
picture against one baked the old way. `--film` records the run.

The CPU is slowed only from each wave's last foe to the window's end, so a run takes minutes. The figures below are at 412x915, a
pixel ratio of 3, the CPU slowed 6x, and x2 speed. They are the main thread's script a frame. On this machine the graphics card is a
software one, far slower than a phone's, so the time between frames here is set by it and is not the phone's. The script and the
browser's own work on the main thread are what the throttle makes phone-like.

The wave tutorials had come to hold every fight at 0:00 ("paused: tips") in the old tools' saves. `tools/march-stays/film.mjs` stood
still at its first fight on 0.708 for that reason. Its save, like the new tool's, now has every tutorial seen.

## What was found (0.708, four hand-overs on the swamp, two on the dungeon)

Every hand-over showed the same frames:

1. **The arrival, 199 to 369 ms.** `ChainView.finish` made the section just walked off into one picture for the road behind
   (`BoardView.retire`), all in the frame the party reached its tiles. It built the whole section again, drew it into a texture, and
   destroyed both sets of tiles. On top of that, the march's end (`body[data-move]` going) restyled the result card (60 to 180 ms
   of forced layout in that long frame). This is the "after they get to their spot".
2. **The deploy's first frame, 295 to 566 ms (`newBattle`).** The board built (and its columns painted: the fight's own board has
   traps, floods and sunk tiles that the march's section did not), the bench refreshed, the page laid out, and 15 to 42 pictures
   handed over.
3. **Under the camera's ease and the disc's glide, more stops:**
   - **The king's sheets.** His painted south-east idle went to the graphics card the first time he turned to the foes, 0.6 s in
     (113 ms). The king's sheets were loaded and handed over on their first frame.
   - **The kept sheets, 25 to 127 ms each, one a frame, from about 3 s to 10 s into the deploy.** These were the atlases, the spell
     sheets, the Eidolon's ground sheets and the fighters' sheets. WAVE-DELAY let them go after every fight (`mayRelease`: "freely
     otherwise"), and Pixi's tidying took them back. The next deploy then handed them over again one a frame. On the dungeon it was
     1.2 s of the main thread in one window.
   - **Forced layout every frame.** The runes' orbits asked the canvas's box (`getBoundingClientRect`) every frame, and the vista's
     lock asked its offsets. After any change to the page (the bench, the runes' row, a toast) that forced the page's layout again
     in the frame: 300 to 340 ms over a window, single frames up to 146 ms.
   - **A collection of the heap** (94 MB to 60 MB) in one 200 ms frame.

Not found to matter: the music change, the disc's glide arithmetic, the bench's party line.

## What changed

- **The kept sheets stay on the graphics card while the board is up** (`texReadyRules.ts`, `mayRelease(onBoard)`). They are let go
  only when the board is left for the home screen. A fight holds every one of them anyway, so this adds nothing to the most the game
  holds; it stops each deploy sending them all again. They are handed over (`mayWarm(fighting, still)`) only on a still frame
  outside a fight.
- **A still frame** (`src/render/handOverRules.ts`, pure; `test/march-stutter.test.ts`): no march, the camera moved under half a
  screen px and its zoom under 0.0005 since the last frame, and the king's disc gliding under 4 world px a second
  (`KingField.speed`). Work that waits for one waits for three in a row (`QUIET_FRAMES`), so a camera that pauses for a frame
  mid-ease is not taken for one at rest.
- **The king's sheets are asked for as a ruler takes the field** (`kingField.ts`, `WARM_SHEETS`: his idles, cast, revive and rise).
  Each is kept ready, so it goes to the graphics card on a still frame before he first turns. The kneel waits, as it shows only
  under the loss card.
- **The section walked off becomes its picture a slice a frame** (`BoardView.retireAhead`, `retire`, `stepRetire`):
  - It begins as the march sets out, since the section does not change as the party walks.
  - Its tiles are made through `sectionSteps`: `section` as a generator that pauses before each tile, which every other caller
    runs straight through.
  - It is drawn into its picture a dozen columns at a time, in depth order, onto what is drawn (`RETIRE_DRAW_EACH`).
  - Each frame gets at most `RETIRE_SLICE_MS` (3 ms) of this.
  - Once the march is over and the screen is still, the picture is taken in place of the live tiles in one frame, and the tiles
    are destroyed a slice a frame after (`emptyBin`).
  - Anything that needs the old section gone sooner (the deploy's build, the next march) finishes it there and then.
  - The picture is the one the old bake made, pixel for pixel: `--check-bake` compares them, 0 of 632,896 values different.
  - Found on the way: the camera's cull (`BoardView.cull`) queued any section 12 or more tiles wide that was in view and not yet
    baked, which included the one being made. It was baked whole a second time in one frame (269 ms). The cull skips it now.
- **The next fight's own board is painted ahead** through the march and the stand. `startWalk`'s rehearsal of the next fight (it
  was already made, to walk each hero to the tile the deploy will give it) is handed to `BoardView.prewarm`. Outside a fight, each
  column painted ahead also goes to the graphics card then (`BoardView.upload`), so the deploy's first frame hands over 0 to 2
  pictures, not 15 to 42.
- **The canvas's box is measured once and kept** until the page is laid out again (`Game.canvasBox`, cleared by `layout` and a
  resize). The canvas is fixed to the window (`#stage`), so nothing else moves it. The runes' orbits and the vista's lock read it
  without forcing the page's layout.
- **The disc's trail reuses its sprites** (a hidden pool) and prunes its list in place: nothing is made or thrown away frame by
  frame through the glide.

No gameplay changed (nothing in `src/sim/`), and nothing looks different. The road behind is the same picture, and the sheets,
columns and picture are the same, only handed over at another moment. The march carries the new slices: its frames average a few
ms more of script (on a phone, well inside a frame), which buys the arrival, the stand and the deploy's ease.

## The numbers

412x915, pixel ratio 3, CPU slowed 6x, x2 speed; the main thread's script a frame, from the party's arrival to 15 s into the deploy.
Before is main 0.708 (`c351fa49d`), after is this branch.

| Swamp (wildwood), 4 hand-overs | Before | After |
| --- | --- | --- |
| The arrival frame | 199 to 369 ms | 34 to 76 ms |
| The stand's worst frame | 199 to 369 ms | 42 to 76 ms |
| The deploy's first frame | 295 to 566 ms | 332 to 425 ms |
| The worst frame after the deploy's first | 31 to 200 ms | 50 to 98 ms |
| Frames over 100 ms | 11 | 4 (the deploy's first frames) |
| Pictures handed to the graphics card in the window | 114 (868 ms) | 4 (75 ms) |
| Script past a 60 Hz frame's budget, the four windows together | 5,994 ms | 5,057 ms |

The last row is mostly the deploy's steady frames: about 25 to 30 ms of script a frame at this slowdown, before and after. Each is
the drawing and the deploy's own life, the same every frame, which this change does not touch. The stutter was the spikes on top of it.

| Two more lands, 2 hand-overs each | Dungeon (undead), before | after | Snow (ogres), before | after |
| --- | --- | --- | --- | --- |
| The arrival frame | 286 to 289 ms | 33 to 59 ms | 229 to 496 ms | 25 to 45 ms |
| The deploy's first frame | 341 to 555 ms | 342 to 404 ms | 399 to 422 ms | 275 to 489 ms |
| The worst frame after the deploy's first | 38 to 114 ms | 42 to 65 ms | 65 to 377 ms | 37 to 45 ms |
| Frames over 100 ms | 8 | 2 | 6 | 2 |
| Pictures handed to the graphics card | 44 (826 ms) | 5 (27 ms) | 40 (817 ms) | 3 (76 ms) |
| Script past a 60 Hz frame's budget | 2,731 ms | 1,597 ms | 3,224 ms | 1,849 ms |

The graphs are in `docs/samples/march-stutter/`: `graph-before.png` and `graph-after.png` for the swamp, and
`graph-{before,after}-{undead,ogres}.png` for the other two lands. In them blue is the march, gold the party standing, and then the
deploy; each bar is a frame's script. The clips are `handover-before.webm` and `handover-after.webm`: one hand-over on the swamp at
393x852, pixel ratio 3, the CPU slowed 4x. Their own frame rate is this machine's software graphics card's, a few frames a second,
so they show the hand-over's course (the march, the stand, the deploy's ease), not the phone's smoothness; the graphs are the measure.

## Still left: the deploy's first frame

It is 330 to 425 ms here (on the phone about a sixth of it), all `newBattle` in one frame:

- **The board's build, 92 to 170 ms.** Its columns are now painted and on the graphics card; what is left is making its hundred or
  more tiles' containers.
- **The bench and rows refreshed, 71 to 108 ms**, a part of it the page's layout forced by the party line's widths.
- **The page laid out, 24 to 53 ms.**
- **The first drawing.**

Building the board ahead through the stand would take most of it. It is not done here: the board's tiles hold closures on the board
they were made from (a trap's look, a repaint when the floor arrives), and the deploy's board is made afresh by `startStage`, so tiles
made from the rehearsal's copy would not follow the fight's own traps. It needs the deploy to take the rehearsal's board itself,
which is a change to how a fight is started and is for the director to choose.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- march-stays wave-delay cool-run combat-king march-stutter eidolon-smooth king-disc`. The WAVE-DELAY test of the kept
  sheets is brought to the new rule: held while the board is up, handed over on a still frame.
- `node tools/march-stays/film.mjs --cpu 2 --waves 3`: three hand-overs, all held (no picture short of a hero or the settled section,
  no tile in the air again, no picture undrawn, no fault, no dead picture on the stage).
- `node tools/march-stutter/measure.mjs --check-bake`: the old section's picture made a slice a frame is the one baked whole, pixel
  for pixel.
