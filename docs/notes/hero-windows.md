# HERO-WINDOWS: the Heroes tab as a chapel of stained glass

The owner: "I like the stained glass look. That keeps the themes we've been building in." The Heroes tab is the keep's chapel. It replaced
the Hero Field (`hero-field.md`, `hero-field-2.md`, `ravens-3.md`'s horizon), which is gone with its code, its tests and its shipped painting.

## What a player sees

- **Pages of windows**, three across, following the finger. Each hero owned is a lit window: its own painting in leaded glass, its class's
  colour behind it, its name, level and rank on the sill. The metal round the glass is its rank's; an awakened hero shines brighter.
- **A hero still to answer** is a dark window: the shape alone, its pleas on the sill, a raven perched there. A secret hero is "???", with
  a raven's shadow circling behind the glass.
- **The head**: All, "N to rank up", "N to answer", and the order (strongest, class, name).
- **The gold chevron** on a window: a rank or an awakening to take (it opens that card), or talent points alone (it opens the tree).
- **A tap** brings the window up at the page's full height with the hero's card: numbers, the next step as a button (Rank up, Awaken, or how
  many oaths it wants, leading to the Rookery), **Open hero** and **Talents**. Talents glows and counts while there are points to spend. A
  swipe goes to the next hero. A dark window's card has its pleas, its Letters and To the Rookery.
- **A hero who has answered** has its window lit once, the next time the page is seen: the raven leaves, the light comes up through the glass
  from the foot. What was last shown is kept under `ARRIVALS_KEY` (`legends.heroStatues`, the old field's key, so nothing plays twice).
- **A rank taken** sends a band of light over the window, and its metal flares.

## How it is made

- `src/heroWindows.ts` the page; `src/swipePager.ts` its pages under the finger; `src/heroWindowRules.ts` the rules (pure: order, layout,
  crops, light); `src/windowPaint.ts` a window's lay and small paints; `src/render/glassGl.ts` the glass (one WebGL 2 canvas, each window drawn
  once, by `src/glassWorker.ts` apart from the page's thread, and copied on to its page; without WebGL the painting with its leading laid over it).
- **The leading is made, not drawn**: `tools/hero-windows/leads.py` cuts each painting into panes along its own edges and keeps the face one
  whole pane (tested). It writes `src/art/hero-windows/<hero>[-awakened].webp` and `src/heroWindowsData.ts`. A repainted hero needs it run
  again for that hero; `--marks` writes only the colours and places again.
- `box` and `cut` in the data: where the figure is, and which sides of the painting cut through it. `cropOf` uses them so no window shows a
  cut-off edge. `tools/hero-windows/sheet.mjs` draws all 140 on one sheet: look at it after any new painting.
- The stone is cut from the throne hall by `stone.py`, a stand-in (`hero-windows-art-prompts.md`).

## Kept cheap

Measured by `tools/hero-windows/perf.mjs` (393x852, a four times throttled processor, software graphics; the field in the same sitting):

| | The Hero Field | The windows |
| --- | --- | --- |
| The longest wait as the tab opens | 617 to 667 ms | 130 to 200 ms |
| Everything in view drawn | 693 to 764 ms | 260 to 310 ms |
| Frames at rest, median | 33 ms | 17 to 33 ms |
| Frames while swiping, median and 95 in 100 | 33 and 33 ms | 17 and 33 ms |
| The longest stall in a run of swipes | 50 ms | 33 to 150 ms |
| The page's canvases | 19 MB | 20 to 27 MB |

It has not been measured on a real phone.

The rules that keep it so: the page in view first, its neighbours one at a time at rest (`SwipePager.make`); only bare windows in view laid
while the pages move; the shafts of light are pieces of the page that are only moved, not redrawn; the raven and candle decoded apart from
the page's thread; the glass canvas let go after 8 s; nothing moving with motion reduced or the page hidden.

### Off the page's thread (the swipe)

At first a swipe stalled for up to 380 ms. What held it, and what was done:

- **Each window's glass was drawn on the page's thread** (and waited for the graphics card). `src/glassWorker.ts` now does it apart: it
  fetches the two pictures, draws the glass, lays it in its arch, and hands back a picture the page copies. It is a file of its own,
  `glass.js` (`build.mjs`, in the service worker's `FILES`). Where it cannot run, says it cannot, or never answers in 15 s, the page draws
  its windows itself as before (`apart`, `noFar`, `drawHere`).
- **A page's arches were painted nine at a time.** A window is one finished picture now (`layBody`), and a bare one is made once (`bareOf`).
- **Putting anything into the page or taking it out has every style worked out afresh** (the `:has()` rules on the body and `#home`), about
  60 ms here. So the page left and the page to come wait until the pages are within 10 px of rest (`SwipePager.swift`), the dots only change
  their marks, and `inert` is said only when it changes.

## Checked by

`test/hero-windows.test.ts` (order, crops, the face whole, the lighting's steps), `hero-horizon`, `quest-bundle`; and in the built page
`node tools/hero-windows/shots.mjs` (the screens at the three phones) and `light.mjs [--clip]` (an answer and a rank-up, motion reduced too).

## Chosen without asking (small things, easily changed)

- The chapel's stone is cut from the throne hall rather than left waiting for a painting.
- The chevron marks talent points as well as ranks, as it did on the field; the "to rank up" filter counts ranks and awakenings alone.
- The amber glass classes keep away from olive, which looked dull behind brown heroes.
- The owner's painted plain stays in `art-source/hero-field/`, no longer shipped.
