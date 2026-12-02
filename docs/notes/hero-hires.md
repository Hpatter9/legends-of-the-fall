# HERO-HIRES: more pixels in the hero art

The owner's ask: "Can we increase the pixels in the hero art?", meaning the battle sprites, the portraits in the fight (the HUD's hero
rows and the bench cards) and the awakened art. Step 1 measured them, step 2 gave the bench cards the painted faces, the director then chose
the stage's resolution (below: 3 on the full setting), step 3 tried an upscale of the awakened art and wrote prompts for a repaint instead,
and step 4 (new battle sheets) is skipped.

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
  (`RES.full` in `src/coolRules.ts`) for heat and battery: 3 is 2.25x the pixels a frame. The director chose the middle way: see "The stage's resolution" below.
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

## The stage's resolution (the director's call)

The full setting now draws the board, and every canvas that asks `stageRes`, at the device's own ratio up to 3 (`RES.full` 3 in
`src/coolRules.ts`). The battery saver, and the automatic cool mode with it, keep 1.5. The 60 frames a second cap and the rest of
COOL-RUN are unchanged. At 3 a hero's sheet pixel gets 1.24 device pixels and none is dropped (`after-zoom-board-*`, `res3-*`).

The canvas's `image-rendering` now follows its stretch to the screen (`stageRendering`): it stays pixelated when the stretch is by whole
pixels (none at 3 on a ratio-3 phone; 2x for the saver's 1.5) and is smoothed when it is by a part of one (a ratio-3.5 phone at 3, or a
ratio-3 phone at 2), where nearest pixels come out uneven. Before, the canvas inherited `pixelated` from `body` at every ratio.

`node tools/hero-hires/coolstep.mjs`: a fight at 412x915 at a ratio of 3 with the CPU throttled six times starts at resolution 3
(pixelated). The automatic cool mode comes on and steps it down to 1.5 (still pixelated, a whole 2x stretch). Passed.

What it costs, `node tools/cool-run/measure.mjs --only camp,fight,paused --nodraw --cpu 1 --runs 3` (412x915 at 3, 120 Hz, WebGL draws
skipped, the median of three runs; `ROOT=out/web-before` for the build before):

| Screen | frames/s | busy ms/s (script, style+layout) | canvas Mpx/s | stage res |
| --- | --- | --- | --- | --- |
| Camp, idle | 59.9 → 59.9 | 109 (53, 6) → 108 (53, 6) | 16.8 → 16.8 | 2 → 3 |
| Fight wave | 56.7 → **34.3** | 810 (226, 88) → **980** (166, 73) | 85.6 → 116.5 | 2 → 3 |
| Paused fight | 12 → 12 | 149 (14, 2) → **267** (13, 2) | 18.1 → 40.7 | 2 → 3 |
| Saver (and cool mode), after | 30 / 29.9 / 12 | 84 / 467 / 79 | 8.4 / 25.4 / 10.2 | 1.5 |

How to read it: the game's own work did not grow (the script and style times are the same or lower). The extra busy time in the fight
and the paused fight is painting and compositing a canvas of 2.25 times the pixels (3.4 Mpx a frame against 1.5), which this machine
does in software, on the same thread the tool counts. A phone's graphics card does that work, so the fight's drop to 34 frames here is
the worst case, not a phone's number. It is still the open risk: **the S21 the owner plays on should be checked in a long fight** (warmth
and frame rate). If it runs hot, the automatic cool mode takes it back to 1.5 after twelve slow seconds, as the check above shows, or
`RES.full` can go back to 2 in one line.

## Step 3: the awakened art: the upscale tried, prompts written

`python3 tools/hero-hires/upscale.py <models> <out> [kind ...]` takes a blocky picture back to its real pixel figure and upscales it 4x
with Real-ESRGAN (ncnn on the CPU; the models from the `realesrgan-ncnn-py` wheel on PyPI, run by the `ncnn` package, since Hugging Face's
downloads are closed to this machine), the alpha upscaled the same way, then written at the old size. Tried on the Knight, the Cleric and
the Samurai with the anime x4plus model and the animevideo v3 model: `awakened-upscale-trial.webp` (each row: now, x4plus, v3, a 1.5x
close-up of the face). The armour and the gold come out clean, but **the faces are redrawn**: the Knight's eyes change shape and lose
his look, the Samurai's nose and mouth turn into a new face, and the Cleric's hair smears. Faces of about 30 real pixels do not hold
enough to upscale. So nothing is wired. Instead, [hero-hires-art-prompts.md](hero-hires-art-prompts.md) holds one ChatGPT prompt for each
of the 45 (written by `tools/hero-hires/prompts.py`): repaint at twice the game's size, the same canvas and framing (so the face boxes
hold), the hero's face from its plain painted portrait, the look of the twenty newer awakened pictures.

## Step 4: the battle sprites: skipped

At resolution 3 a sheet pixel gets about 1.24 device pixels (1.13 at 360 wide, 1.31 at 412). A sheet with twice the pixels would land at
about 0.62 device pixels each and be shrunk away, so new sheets (PixelLab or otherwise) would cost a great deal for nothing the eye can
see. The director's call: skipped.

## HERO-HIRES-WIRE: the 45 repaints wired

The 45 repaints landed as `art-source/hero-hires/awakened/<id>.png` (PR #726), each exactly twice the size of the picture it replaces.

- `python3 tools/hero-hires/wire.py` halves each (Lanczos) to that picture's size and writes it over `src/art/heroes/awakened-<id>.webp`
  (webp at quality 90, the alpha kept whole). The service worker already lists every file under `heroes/` (`build.mjs`), so nothing
  else changes. The 45 now weigh 8.0 MB against 4.2 MB before (the twenty newer pictures, painted the same way, are about 80 KB each).
- **The face boxes moved.** The old pictures were cropped tight to the figure. The repaints leave a margin round it, as the twenty newer
  ones do (about 8% a side; up to 12% for the Lightning Mage). So each awakened face box in `src/heroFaceRules.ts` was moved with the
  figure: the same place in the figure, scaled with it. `python3 tools/hero-hires/faces.py origin/main <sheet>` does it from the commit
  before the wiring and writes `docs/samples/hero-hires-wire/faces.webp`: each face as it was cut (left) and as it is cut now (right).
  All 45 land on the face; none needed a hand fix.
- `node tools/hero-hires/page-shots.mjs` shoots the hero page at 393x852 (device pixel ratio 3). The before is a copy of the build with
  main's old pictures put back.
  - `page-knight.webp`, `page-cleric.webp`, `page-samurai.webp`: before and after.
  - `page-contact.webp`: all 45 as they are now.
- `docs/art-needed.md`: the two HERO-HIRES rows moved to Done.
