# HERO-HIRES: more pixels in the hero art

The owner's ask: "Can we increase the pixels in the hero art?", meaning the battle sprites, the portraits in the fight (the HUD's hero
rows and the bench cards) and the awakened art. This note is step 1 (the measures) and step 2 (the bench cards). Steps 3 (the awakened
art) and 4 (the battle sprites) wait on the director, because the measures change what they should be.

Tools: `node tools/hero-hires/shots.mjs [prefix] [scene ...]` (after `npm run web`) takes each scene at 393x852, 360x780 and 412x915 at a
device pixel ratio of 3, prints the measures and writes the pictures and 3x close-ups to `docs/samples/hero-hires/`. `TRY=res3`, `linear`
or `res3linear` tries the cheap board fixes by hand on the page. `tools/hero-hires/sizes.ts` lists every hero's sheet frame, figure height and scale.

## Step 1: the measures (393x852, devicePixelRatio 3)

| Picture | Its own pixels | Shown at | Device px per own pixel | Sampling |
| --- | --- | --- | --- | --- |
| Battle sprite (board) | frame 122-194 x 101-144; figure 96 px tall (112 for two, 100 for the Archer) | figure x unit `scale` (0.4375-0.625, mostly 0.52) x layout 0.583 x zoom 1.36: about 0.41 CSS px per sheet px; the Knight 62x48 CSS | **0.82 on the canvas** (stage resolution 2), then the canvas is stretched 1.5x to the screen: 1.23 | nearest both times (the sheets' `scaleMode`, and the canvas inherits `image-rendering: pixelated` from `body`) |
| Fight HUD rows (`.fhRow`) | already the painted face since HUD-FACES: a 72 px canvas cut from the 640x960 portrait (face side about 180 px) | 38 CSS = 114 device | about 0.6 (shrunk: sharp) | smooth |
| Bench cards (before) | the 96 px sprite portrait, itself cut from the idle frame (side figure + 6 = 102 sheet px) | 46 CSS = 138 device | about 1.35 from the sheet, uneven | pixelated |
| Bench cards (after, step 2) | the painted face, a 144 px canvas cut from the portrait (or the awakened art) | 46 CSS = 138 device | about 0.8 (shrunk: sharp) | smooth |
| Awakened art `heroes/awakened-<kind>.webp` | 70 pictures. **45 (the first heroes) are exact 4x nearest blow-ups** of a pixel figure of 120-187 x 122-171 (the Knight 149x140). The twenty newer heroes' (596x560) are drawn at their full size, in a pixel style. The five Mythics' are 640x960 paintings | the hero page: about 360 CSS (1080 device) wide | about 7 per real pixel for the 45; about 1.8 for the twenty | pixelated (`heroArtwork.css`: "the production pixel artwork, kept crisp") |

What this means:

- **The board's sprites are not too small for the screen. They are shrunk, then stretched.** Each sheet pixel gets 0.82 of a canvas
  pixel, so nearest sampling drops about one row and column in five. The browser then stretches the canvas 1.5x, nearest again, so every
  other pixel comes out doubled. Both steps make uneven, noisy pixels (`before-zoom-board-deploy.webp`). A sheet painted at twice the
  resolution would make this worse at stage resolution 2: it would land at 0.41 canvas px per pixel and lose more than half its pixels.
- **The cheap fix is the stage's resolution.** Drawn at the device's own ratio (3), each sheet pixel gets 1.24 device pixels and nothing is
  dropped. The browser no longer stretches the canvas. See `board-cheap-fixes.webp`: before, `res3`, `linear` and `res3linear`. At `res3`
  the face, the shield's cross and the armour plates read clearly. Linear sampling at resolution 2 bleeds the neighbouring frames into the
  sprite (a stray line beside the Knight) and blurs. At `res3linear` the sprites are smooth but softer. COOL-RUN capped the stage at 2
  (`RES.full` in `src/coolRules.ts`) for heat and battery: 3 is 2.25x the pixels a frame. This is the owner's or the director's trade, so it
  is **not changed here**. One middle way: 3 on the full setting, 2 (or 1.5) on the saver and in the automatic cool mode, measured with
  `tools/cool-run/measure.mjs`.
- **The 45 blocky awakened pictures' real resolution is their pixel figure,** about 149x140 for the Knight, a sharper drawing of the same design as the battle sheet's
  idle frame (about 101x95 in `awakened_knight.png`). "More pixels" there means repainting or upscaling the figure, not re-exporting it.
  An upscale would have to start from the 149x140 figure: Real-ESRGAN on the 4x blocks would only smooth the blocks. The twenty newer heroes' 596x560 pictures already have the detail the
  45 lack, and set the look a redone 45 should match. `tools/hero-hires/blocky.py` lists which are blow-ups.

## Step 2: the bench cards' faces

The fight's rows already showed the painted face (HUD-FACES). The deploy bench's cards still cropped the battle sprite. They now use
`heroFace` too (`src/main.ts`, `refreshBench`): a 144 px canvas cut to the face box, the awakened form's once a hero has awakened (in a run
that levels its own heroes, the awakening its unit on the board has). The pixel portrait stands in until the painting loads, and stays for
a hero without a painting. `.card canvas.heroFace` drops the pixelated rendering (`src/index.html`). The grade still shows as the stars and
the frame, though the sprite portrait's grade tint no longer applies, as in the HUD's rows.

Pictures: `before-bench-<w>.webp` / `after-bench-<w>.webp` at the three sizes, `bench-before-after.webp` (a 3x close-up). The awakened Cleric's
face is soft for the reason above: its awakened art has only about 149 real pixels across.
