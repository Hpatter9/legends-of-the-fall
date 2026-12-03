# The runes over the board (RUNE-FLOAT 2)

The owner wanted the runes out of the bottom menu: "floating outside it, over the battlefield, just above the panel's top edge, in a row
hovering over the board's bottom with no box behind them". They also wanted them to feel alive: a slow float, a slow turn, flickering
flames in each rune's colour, and drops of flame falling now and then.

Everything [RUNE-FLOAT](rune-float.md) does is kept:
- the clusters (one stone a level);
- a dropped rune rising from below to the row;
- dragging onto a match (the snap and its preview);
- dragging onto a hero on the board to set it;
- dragging a worn rune off.

## Where they float

- **The row.** `#runeHover` holds the band. It sits in the panel, laid just above the panel's top edge (`bottom: calc(100% + 14px)`, clear
  of the ribbon), from 10 px in at either side. It has no box, and only the stones take a finger, so a drag on the board works wherever
  there is no rune. A bag that needs a second row grows upwards.
- **The board.** It is fitted above the row (`Game.layout`), so no hero's tile is ever under a rune. It is seen through the row below
  that.
- **Readable over any land.** Each rune has a soft dark halo under it (`.rfHalo`), and no box. The halo hides while the rune is held.
- **A held rune's place dims again.** A rune that had flown in kept its flight's opacity written on it, which beat the dimming while it was
  held (main has the same). The landing now lets it go.
- **Auto merge and the Satchel** stay in the panel, at the right of the synergy line (the director's choice, (b)), with their 44 px tap
  targets. The row the runes used closes up, so the panel is shorter.
- **A bag of six fits at 360 wide**, in one row. The shots check it.

## Never in the panel, spaced evenly, held where they fall

The owner's three further points:

- **No rune ever waits in the panel.** The band lives only in `#runeHover`. Nothing else draws a rune there; the rune cards and the
  hero's sockets are menus. This holds through every state:
  - the bench's first open;
  - after a merge;
  - a drop's arrival;
  - a rune set on a hero, or one dragged off;
  - a wave's start (in a fight and on the march the row is hidden and not laid out);
  - a save from before this (where a rune waits is not saved, only the bag).

  `test/rune-float.test.ts` holds the page's structure: the band in the row over the board, not in the bench. The shots check every rune
  is above the panel's top edge after each step: the bar full, a merge, a set, a drag off and an arrival.
- **Worn runes spaced evenly.**
  - A hero's n runes stand 360/n degrees apart on its orbit (`evenSlots`), all turning together.
  - Each rune keeps its place across the ring being made again (`RuneOrbit.slots`). When one is added or dragged off, the rest glide to
    their new spacing by the shorter way round, over about half a second (`glideSlots`), instead of jumping.
  - A new rune starts at its own place. Reduced motion goes straight there.
- **A dropped rune stays put in the world.**
  - `Game.noteFoesDown` keeps where the last foe fell in the board's own world (its sprite's layer and the point on it).
  - The drop's show is anchored there: each frame it asks where that tile is on the screen now, so it pans and zooms with the board, and
    goes by with it on the march (`RuneFloat.pop`'s `anchor`).
  - It hangs, bobbing, until the next deploy calls it up to the row (`dropHangAt`). It no longer rises and fades on its own.
  - The row is not laid out while it is hidden (a fight, the march), so the drop is new to it when the next deploy shows it. Its rise then
    starts from where it hangs at that moment.
  - If that board has been taken down by then, it holds its last place on the screen.
  - A belt takes it away after two minutes, however the run goes.

## Alive

The rules are in `runeFloatRules.ts`, "RUNE-FLOAT 2"; `runeFloat.ts` draws them.

- **The float** (`bobOf`): each rune bobs 3 px at its own pace (2.6 to 3.9 s) and phase, so two are never in step.
- **The turn:**
  - Each stone turns once in about 8 s (`HOVER_SPIN_FRAMES` 56 × `HOVER_SPIN_MS` 143) from a sheet of its own, `stones.webp`: the stone
    alone, rendered without flames.
  - A cluster turns together, once in 7 s, as before.
  - Each stone's frames change at their own moments, so a cluster never changes all at once.
- **The flames** (`flameFrame`, `flickerOf`): an animated flame round each rune in its colour, a 16-frame Blender loop, `flames.webp`.
  - A frame every 70 ms.
  - Its size and brightness waver on three quick beats that never meet, each rune its own.
- **The drips** (`dripsOf`): now and then a drop of flame in the rune's colour falls from the stone.
  - Each rune lets one fall every 1.8 to 2.8 s, and at most two fall at once.
  - A drop stretches as it falls and fades out over the board below.
  - They are drawn on a canvas laid over the row (`.rfDrips`), not as page elements.
- **Reduced motion:** no float, no turn and no drips; a still flame with a soft glow. A new rune is simply there, with no flight. Before
  this, with reduced motion, a new rune's flight waited on a draw that never came, so only the first rune of a bag showed (main shows the
  same today).

## The sheets

`tools/blender-fx/runes/runes.py` has two new modes:
- `PART=stone FRAMES=56` renders the stone without its flames;
- `PART=flame FRAMES=16` renders the flames alone, not turning, as a loop.

`pack.py --hover` packs them into `src/art/fx/rune/`:
- `stones.webp`, 4032x432, 338 KB;
- `flames.webp`, 1152x432, 78 KB;
- `hover.json`.

Both are a row a kind, in the atlas's order. The atlas (a stone in its flames, turning quickly) stays for a held rune, a drop's show and
the heroes' orbits.

## Frame cost

The row is drawn in the game's own frames (`RuneFloat.tick`, called from `Game.frame`), at most 20 times a second. So it never adds a frame
the screen's cap does not allow (COOL-RUN: 30 on the saver), and never paints apart from the board. Its own loop draws only while the game
is not drawing.

A frame writes only the styles that changed (`put`), reads nothing back from the page (each rune's place and the band's size are kept at
layout), and moves the stones and flames on layers of their own (`will-change`).

`node tools/cool-run/measure.mjs --only deploy` is a new screen: the deploy with a full bag of six. Every screen now also gives its frames'
mean and worst gap. This container's graphics are software, so `--nodraw` is used: the WebGL draws are counted but not run, and the page's
own cost is measured. The setting is 412x915, CPU throttled ×4, with the screen driven at 120 Hz.

| Deploy, six runes | Frames/s | Mean ms | Worst ms |
| --- | --- | --- | --- |
| Main (5 runs of 8 s) | 16.7 | 59.5 | 104.8 |
| This branch (5 runs of 8 s) | 15.6 | 63.6 | 92.2 |
| Main, saver (3 runs) | 29.9 | 12.0 | 39.5 |
| This branch, saver (3 runs) | 29.9 | 11.5 | 42.9 |

- **The cap holds:** 29.9 frames a second on the saver.
- **Mean and worst:** each run differs from the next by more than the two builds differ. In shorter interleaved pairs this branch's mean was
  52 to 60 ms against main's 55 to 60, and its worst 80 to 85 ms against 74 to 88.
- **What it took to get there:** a first try added about 8% to the mean and broke the saver's cap. It drew on its own clock (so its canvas
  painted in frames of its own), blended its flames, and read places back from the page. All three are gone.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- rune-float`: 31 pass. The new tests hold:
  - the float's own pace and phase, and reduced motion;
  - the slow turn (6 to 10 s) and the flame's loop;
  - the flicker;
  - the drips: a few at most, falling, stretching and fading, and none for reduced motion;
  - the sheets and their order;
  - the orbit's even spacing and its glide;
  - the dropped rune's hang;
  - the row's place in the page.
- `node tools/rune-float/shots.mjs` at 393, 360 and 412. Every check passes:
  - the bar full;
  - a merge drag;
  - a rune held over the board and set on a hero;
  - a worn rune dragged off;
  - a drop hanging, still waiting after the old show's length, then called up and rising from where it hung;
  - every rune above the panel after each step;
  - every rune's tap target at least 44 px;
  - nothing over the bar covering a card or its Merge;
  - no sideways scroll;
  - no page errors.

  `REDUCED=1 TAG=still-` takes them with reduced motion. The photographs are in [docs/samples/rune-float-2/](../samples/rune-float-2/).
- `node tools/rune-float/clip.mjs` films the rune system in use for the owner. It runs the page on a clock of its own (its time,
  animation frames, timers and stylesheet animations moved on a thirtieth of a second a picture) and steps the game with it, so the film
  plays at the game's speed. The clip is on `claude/rune-clips`.
