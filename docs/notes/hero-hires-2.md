# HERO-HIRES-2: a 2x battle sheet, tried on the Knight

The owner, after HERO-HIRES (0.639.0): "can we go even sharper, more detailed?" The director asked for step 4 after all, as a trial on
one hero, the Knight, with nothing wired for players: measure where a sheet pixel is shown largest, make the Knight's sheets at twice the
detail, put them behind a test-only switch, and shoot the same fight moments with each.

## Where a sheet pixel is shown largest

The Knight (`hero_soldier`, unit scale 0.521), stage resolution 3 (HERO-HIRES), device pixel ratio 3. Device pixels for each of the sheet's
pixels (`tools/hero-hires-2/shots.mjs` prints them):

| View | 393x852 | 412x915 | A 2x sheet's pixel |
| --- | --- | --- | --- |
| Deploy, the camera's fit of the whole board (HERO-HIRES) | 1.24 | 1.31 | 0.62-0.65: shrunk |
| Mid-fight, the follow camera's own framing | 1.54 | 1.62 | 0.77-0.81: shrunk |
| An ultimate's strike (the Knight's, 700 ms into its strike stage) | 2.02 | 2.13 | about 1: shown pixel for pixel |
| The player's pinch at its largest (`zoomLimits`: a world scale of 4) | 6.25 | 6.25 | 3.1: enlarged |
| Mid-fight with the fit 1.25x larger (`BIGFIT=1.25`) | 1.79 | 1.88 | 0.9: about pixel for pixel |

So a 2x sheet's extra detail reaches the screen only in an ultimate's close-up (just) and when the player pinches in. At the camera's
own framing it is shrunk, and only makes the edges smoother.

## The trial sheets

All four views of every row, the same frames, poses and timing, on the same grid at twice the size (1216 x 1624), in
`art-source/hero-hires-2/`:

- **`scale2x`**, the cheap pixel-art-aware baseline (`tools/hero-hires-2/scale2x.py`, Scale2x/AdvMAME2x, written here; installing a
  package for xBRZ was refused in this session). It changes almost nothing: the sheets are painted with soft shading, so two
  neighbouring pixels are seldom exactly the same colour, and Scale2x only rounds a corner where they are.
- **`esrgan`**, an AI 2x (`tools/hero-hires-2/esrgan2x.py`, Real-ESRGAN's animevideo v3 x2 model on the CPU, each frame's cell on its
  own, the alpha doubled by the model and made solid). Cleaner lines and plates and a smoother, more painted look. The face holds at
  this size (a little re-drawn around the eyes), unlike the awakened paintings' faces in HERO-HIRES, which the 4x model redrew.
- **`pixellab`**: **not made. The PixelLab account is out of generations** (`/balance`: 0.4 of the plan's 10,000 left, credits slightly
  negative; the first frame was refused, "402 Insufficient resources"). `tools/hero-hires-2/pixellab2x.py` is ready: it repaints
  each frame at 2x with `/edit-images-v2` (the frame doubled as the picture to keep, "the same pose, size, place and colours ... no new
  features"), keeps each frame as it comes so a cut-short run carries on, and writes `hero_soldier-pixellab.png` and
  `hero_soldier_back-pixellab.png` on the sheet's grid. Once the account has generations again, run it, then
  `node tools/hero-hires-2/shots.mjs` adds its column to every comparison.

## The switch (test-only)

`src/render/sheets.ts`: under automation only (`toolsOn`, as RELEASE-TRIM's hooks), `?hires=<name>` draws the Knight's two sheets from
`trial/<sheet>-<name>.png` at a texture resolution of 2, so the frames, the scale and every rule that reads the sheet are unchanged (the
bench portraits and the idle boxes still read the shipped sheet). Shrunk on the screen the trial sheet is sampled through mipmaps;
enlarged, its pixels stay square. The trial files are served by the shot tool from `art-source/`; no build, service worker or player
ever loads them.

## The pictures

`node tools/hero-hires-2/shots.mjs [now scale2x esrgan pixellab]` (after `npm run web`; `BIGFIT=1.25` for the larger fit) writes, in
`docs/samples/hero-hires-2/`, for each view and phone width: `<view>-<w>.webp`, a 3x close-up of the Knight in each variant side by side
(labelled), and `<view>-<w>-full-now.webp`, the whole screen as shipped. Views: `fit`, `pinch`, `ult`, `bigfit`; widths 393 and 412.
Each variant is its own page load of the same seeded fight, so the Knight's pose and the foes around him differ a little between the
columns; the crop is the first column's box.

What they show:

- **Pinched to the largest** (`pinch-*`): the shipped sheet's pixels are 6 device pixels across, blocky. `scale2x` is the same picture.
  `esrgan` is clearly sharper: clean outlines, readable plates and shield, the face crisper. This is where a 2x sheet pays.
- **An ultimate's strike** (`ult-*`): a small gain for `esrgan` (cleaner edges); `scale2x` the same as now.
- **The camera's own framing** (`fit-*`): the 2x sheets are shrunk; `esrgan` reads a little cleaner and softer, `scale2x` a touch softer
  than now (the mipmaps), neither more detailed.

## What all heroes would take

`npx esbuild tools/hero-hires-2/count.ts --bundle --platform=node --loader:.png=empty --loader:.webp=empty --outdir=out/hh2 && node out/hh2/count.js`:

- **Sheets and frames:** 70 heroes wear 274 battle sheets (each grade's form, the awakened forms and the views from behind), 7,672
  frames. The Knight has 4 sheets (plain and awakened, front and back), 112 frames.
- **PixelLab:** at 2x a frame is over 128 px, so `/edit-images-v2` takes one frame a call, 10 generations, about 70 s (the median of the
  31 such calls in `tools/pixellab/requests.jsonl`). The Knight: 112 calls, 1,120 generations, about 2.2 hours run one after another.
  All heroes: about 76,700 generations, about 7.7 times the plan's 10,000, and about 150 hours of calls. Each frame is repainted on its
  own (the multi-frame `/edit-animation-v2` does not take frames this size), so the frames of an animation may not match each other
  exactly; the reskins in `docs/notes/pixellab-art.md` needed a repair pass (`fix.py`) for the same reason.
- **Download:** a sheet ships as lossless webp at about 0.4 MB. A 2x sheet with real new detail (the AI one) is about 1.46 MB as
  lossless webp (Scale2x's 0.45 MB only because it adds nothing). All 274 at 2x: about 290 MB more for the service worker to keep
  offline. The whole game is 297 MB now, so that is about double.
- **Texture memory on a phone:** a sheet is 1.97 MB in the graphics card's memory; at 2x 7.9 MB, 10.5 MB with its mipmaps. A fight
  keeps each hero's front and back ready (`keepGroup`): five heroes, 10 sheets, from about 20 MB to about 105 MB; the Calamity's ten,
  about 210 MB. A mid-range phone's browser can run short of that.

## Recommendation

- **Not for every hero now.** The gain shows when a player pinches all the way in, a little in an ultimate's strike, and hardly at the
  camera's own framing. The cost is about 77,000 PixelLab generations (or a long ChatGPT round), about double the download, and five
  times the hero sheets' texture memory in a fight.
- **If the owner wants it anyway,** a middle way: the 2x sheets only for the heroes on the field, loaded when the player pinches past
  about 2x or a moment's camera closes in, and dropped after. That keeps the memory down but not the download.
- **First, a top-up and one PixelLab Knight** (`pixellab2x.py`, about 1,120 generations) to see whether PixelLab's 2x beats the free AI
  2x enough to be worth it. If it does not, the AI 2x of the existing sheets costs nothing but a build step, and is the better trial.
- **A bigger default fit is worth trying:** `bigfit-393-full-now.webp` (and `-412`) shows the fight with the camera's fit 1.25x larger
  (held at about 1.16x by the follow camera's easing). The fighters are clearly bigger and easier to read, and the sky above the board
  still takes a third of it. It costs nothing to download and shows every hero larger at once. It is a camera change (`minZoom`, the
  follow camera's framing), to be tried on its own with the camera's tools (`tools/camera`, `tools/cam-safe`).
