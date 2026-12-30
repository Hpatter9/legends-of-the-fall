# WAVE-START: the hitch at the start of each wave

The director measured one frame of about 330 ms as each deploy opens (the CPU at a sixth), a hand-over's long frames about 15% dearer than in
0.816.0, and a row of slow frames at the orcs' stage 7. No look and no rule of the fight is changed here (nothing in `src/sim/`).

## What was found

- **The page laid out again and again in one frame.** The deploy wrote to the page and then asked it for sizes, three times over: where the
  board's room is (`layout`), the window's size (`innerWidth`, as the runes' row was laid), and each new rune's box. These were most of the
  "bench and rows" (the bench's own cards are a small part) and of the "page laid out".
- **The board taken down.** The board made ahead was taken in a moment, but the section it replaced, a hundred columns, was destroyed there and
  then. That was most of the board's build. It was so in 0.816.0 too, and nothing one release added was found to be the cause.
- **The camera asked the window's size each frame** (`placeVista`), and a dropped rune hanging over the march asked for the canvas's box and four parts of
  the page each frame.
- **The orcs' stage 7** is no matter of the orcs. A run entered part-way (Continue, or the soak) has every finished section of the road
  behind to make into a picture, and each in view was made whole in one frame: 1.2 to 1.6 s here at a quarter of the CPU, one after another.
- **The tools measured the camp too.** They hid the home screen without stopping the camp's own drawing, as the game does when it is left, so it
  ran under every frame. `measure.mjs`, `film.mjs` and `soak.mjs` stop it now, so figures from before this are too high.

## What changed

- The wave's card is closed one frame before the deploy (`passOn`, `goOn`), and the page is measured once, before anything is written
  (`measurePage`). What changes after is told by the browser, as before (`watchTopHud`).
- The bench, the runes' row and the synergies are made on the deploy's second frame (`oweBench`, `drawBench`).
- A rune's flight begins on the frame after its row is laid; the drop it rises from hangs until then.
- The tiles taken down go to the bin, destroyed a slice a frame. The older section behind is drawn down to half on a still frame of its own.
- The next foes' sheets, once decoded, may go to the graphics card while the party stands before the deploy.
- A creature's tile is picked from the open tiles found once (the same creatures: compared over 1,499 boards, two weathers, saver on and off).
- The road behind is made a slice a frame (`stepBake`, `bakeSlice`): 3 ms while the camera moves, 8 on a still frame, more where few frames are
  drawn. The pictures are the ones baked whole, pixel for pixel (`enter.mjs --check`: 0 differ). Each section shows when it is done, so
  on a run carried on they come up one by one over some seconds with the game moving, where the game used to stop for each.

## The numbers

Wildwood, three hand-overs a run, two runs of each build in turn, 412x915, pixel ratio 3, the CPU slowed 6x, x2 speed, the camp stopped.
Averages, with the range:

| | 0.816.0 | 0.822.0 | now |
| --- | --- | --- | --- |
| The deploy's first frame, script | 363 ms (221 to 581) | 427 ms (251 to 574) | 133 ms (75 to 192) |
| The frame after it | 46 ms | 47 ms | 58 ms |
| The longest whole frame of a hand-over, layout and paint in | 404 ms | 463 ms | 222 ms |
| Script a frame in the deploy after that | 38 ms | 36 ms | 31 ms |
| Script past a 60 Hz frame's budget, a run | 2.7 s | 3.3 s | 2.0 s |
| Long frames added up, a run | 3.7 s | 5.3 s | 4.7 s |

(0.816.0 and 0.822.0 were measured just before the last change, the hanging drop's, and this branch again after it.)

**The last row is not back to 0.816.0's.** It adds up every frame over 50 ms, and here most frames of the deploy are over it, the drawing being done
by this machine's own processor. It grows with the frames drawn: 154 in the deploys measured now, 110 in 0.816.0's. Each frame is shorter than it was
then. It swings by a quarter between two runs of one build.

A run entered at the orcs' stage 7 (seed 8887, the CPU slowed 4x): its slow frames were 2,754, 1,723 and 404 ms, and are 1,788 and 303.

## What is left

- The first frame of the first board after the game is opened: 1.8 s here. It is the pictures all handed to the graphics card at once (the land's
  sheets, the king, the effects), not the board. They could be handed over behind the loading card; that is a change to loading, not made here.
- The deploy's page still has to be laid out once, about 80 ms here, now by the browser at the frame's end.

## Checks

`node tools/march-stays/film.mjs --cpu 2 --waves 3`: three hand-overs, no hero or tile missing, no picture undrawn, no fault. The deploy was looked at
at 360x780, 393x852 and 412x915, beside 0.822.0: the same. The full suite: 4,730 pass. `test/march-stutter.test.ts` has the new rules; `test/drop-view.test.ts` reads the covers' new wording.
