# The page's memory on an iPhone (IPHONE-MEMORY)

IPHONE-SAVES 2 ([iphone-saves-2.md](iphone-saves-2.md)) found the game's tab using well over a gigabyte, close to what iOS Safari allows a
tab (roughly 1 to 1.5 GB on a recent iPhone, less on an older one), so an iPhone throws it away in the background or stops it mid-fight.
The director's goal: well under that, about 600 to 700 MB for the renderer through a normal session at 3 device pixels, and as low as is
sensible.

## How it was measured

`node tools/iphone-memory/measure.mjs` (`TAG=`, `ROOT=` for another build, `BLOCK=` to refuse requests as a what-if). It runs
Playwright's iPhone 14 profile (Chromium standing in for Safari, which cannot be installed here) at 393 × 852 and 3 device pixels, with a
mid-game save. Five checkpoints: the home screen, the first deploy of an army run, mid-fight, after five waves fought at x3 by the page's
own buttons, and after visiting every tab. At each it reads:

- the resident memory of Chromium's renderer and GPU processes;
- Chromium's own memory dump of the renderer: decoded pictures in the compositor's cache, encoded image bytes, canvases, WebGL, malloc
  and buffers;
- the JS heap;
- the textures the board holds on the graphics card (each source's pixels x 4).

Chromium's figures are not Safari's. In particular, the compositor's decoded-picture cache (about 440 MB here) is a cache Chromium sizes
to its own budget and drops under pressure; Safari keeps decoded pictures differently and also purges them. The figures that carry over
to an iPhone most directly are the textures on the graphics card (an iPhone's memory is shared with it), the decoded bitmaps
(`ImageBitmap`, never purged), the canvases and the JS heap.

## What holds the memory

The boot loads almost every picture in the game: **736 images, about 1.1 GB decoded**. That includes every unit sheet at 1x (474 MB),
the foes' sheets painted again at twice the density on top of those (169 MB), every school's spell atlas (88 MB), the effect atlases
(74 MB), every ruler's painting (63 MB) and the Blender effects (61 MB). `loadSheets()` loads the whole cast whether a fight needs it or
not. Most of that is decoded only when drawn, but:

- **the spell atlases** are made into `ImageBitmap`s (decoded at once, and kept), and every school's atlas is handed to the graphics card
  ahead of each fight by `texReady`, about 100 MB of textures, though the heroes' skills and the king's spells draw only some of them;
- **the foes' twice-density sheets** are four times the pixels of their 1x sheets on the graphics card;
- **the Blender effects** hold their core atlases and up to 24 MB more on the graphics card (48 MB decoded) for a fight's ultimates.

Blocking groups of art one at a time at the home screen showed that the effects' bitmaps were about 150 MB of malloc there
(357 → 204 MB). Unit sheets, rulers and paintings each barely moved the decoded cache, which fills to Chromium's budget whatever is in it.

## What it does now

On **a device short of memory** (`lowMemory` in `src/memoryRules.ts`: every iPhone and iPad, whatever the model, since the limit is
Safari's per tab; and any device reporting 4 GB or less through `navigator.deviceMemory`), read once by `src/render/memory.ts`:

- **The spell atlases load at half size.** `tools/iphone-memory/half.py` writes each `src/art/fx/spells/<session>.webp` again at half
  its width and height into `src/art/fx/spells/half/`, resized in premultiplied alpha so a glow's edge does not darken. `spellArt.ts`
  loads the half copy at a resolution of 0.5, so every part's frames keep the places the full atlas gives them. The one canvas that draws
  from an atlas directly (the ultimate moment's speed lines, `ultMoment.ts`) scales its source rectangle by `spellImageScale`.
  `build.mjs` copies the half atlases and lists them for the service worker, so they play offline. A quarter of the memory, on the
  graphics card and as a bitmap. The cost to the eye, at the phone's own size, is slight: `docs/samples/iphone-memory/spells-full-vs-half.png`
  (`node tools/iphone-memory/spells.mjs`) photographs the same spells at the same moment of the same fight, full and half.
- **The foes draw from their 1x sheets**, not those painted again at twice the density (FOE-HIRES-WIRE); the twice-density sheets are
  not fetched. In the orc army measured this saved little (its foes have few such sheets); a boss army's are larger.
- **The Blender effects get half their budget** for the atlases a fight loads (`bfxMemFor`: 6 million pixels decoded, 3 million on the
  graphics card). The core atlases are held as before, and nothing waits on a load: until an atlas is held, its clip plays its older look.

Every other device loads exactly what it did.

## The numbers

(filled in below)

## Not done, and why

- **The canvas resolution.** COOL-RUN's cap is no longer 2: HERO-HIRES raised it to 3 (`RES.full`), so that a hero's sheet pixel is
  never dropped on a ratio-3 phone. On an iPhone the board's canvas is 1179 × 2556. A cap of 2 on a device short of memory would save about
  7 MB of frame buffer (and some render textures), but would undo HERO-HIRES's look on every iPhone, so it is left for the owner to choose.
- **Loading only what a fight needs.** The largest remaining lever is the boot's loading of every unit sheet and every school's art.
  Making sheets load on demand touches every place that reads a sheet at once (`framesOf`, portraits, the cards, the codex, the maps), so
  it is a task of its own: IPHONE-MEMORY 2.

## Checked

(filled in below)
