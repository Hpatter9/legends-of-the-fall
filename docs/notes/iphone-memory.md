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

**What the phone stores** (the director's second part): a first visit in a browser tab asked the service worker to store the whole game,
about 350 MB, before the player had played a wave. Safari caps a site's storage and, under pressure, can clear all of a site's data, the
save with it (the origin, `hpatter9.github.io`, is shared with the owner's other Pages sites). Now, in `build.mjs`'s `sw.js`:

- **A browser tab that is not installed** keeps only the shell up front: the page, the code, the manifest, the icons and the fonts
  (`SHELL`). Everything else is kept as the game fetches it, up to `RUNTIME_CAP` (1500 files), the oldest given up first; the shell is
  never given up.
- **Installed** (opened from the Home Screen, or an installed app, in standalone mode), the page tells the worker so (`main.ts`, with
  `browserFlags().standalone`). The worker makes a small mark (`legends-installed`, a cache of its own that outlives each version) and
  keeps every file of the game, fetching what is missing in batches. Every later version sees the mark at its install and keeps the whole
  game there, as before, so an installed game plays offline across updates. On an iPhone a Home Screen web app has its own storage,
  apart from Safari's: its first opening tells the worker, which keeps everything then.
- **The Android app** registers no service worker at all (its files are in the app; `inApp()`), so it is unchanged.
- **Safari's one tip** (IPHONE-SAVES) now says it: "Your keep is kept on this phone for seven days between visits unless the game is on
  your Home Screen.", then Share → Add to Home Screen, then where the save code is (Settings → Save and data). Still one card, once on the
  device.

## The numbers

Memory, `node tools/iphone-memory/measure.mjs`, iPhone 14 profile at 3 device pixels, a mid-game save, 0.728 (before) and this branch
(after). The renderer and GPU are the processes' resident memory; textures are what the board holds on the graphics card; malloc is from
Chromium's dump (the effects' bitmaps are in it).

| checkpoint | renderer | GPU process | textures | malloc | decoded-image cache |
| --- | --- | --- | --- | --- | --- |
| home | 1197 → 1158 MB | 123 → 123 MB | 0 → 0 MB | 356 → 293 MB | 444 → 463 MB |
| first deploy | 1219 → 1136 | 348 → 273 | 109 → 51 | 408 → 322 | 448 → 472 |
| mid-fight | 1305 → 1193 | 461 → 324 | 219 → 91 | 450 → 373 | 454 → 474 |
| after five waves | 1497 → 1309 | 500 → 385 | 246 → 174 | 464 → 362 | 456 → 477 |
| after every tab | 1397 → 1317 | 492 → 379 | 246 → 174 | 479 → 402 | 478 → 498 |

On the graphics card, a fight now holds less than half what it did (mid-fight 219 → 91 MB), and the GPU process about 115 to 140 MB
less; the bitmaps the effects keep decoded are about 60 to 100 MB less. The renderer as Chromium counts it is still 1.1 to 1.3 GB, far over
the director's 600 to 700 MB: most of what is left is Chromium's decoded-image cache (about 460 to 500 MB, which Chromium fills to its own
budget and drops under pressure, and which Safari does not hold the same way) and the boot's loading of every picture. The figures that
carry over to an iPhone most directly (textures, bitmaps, canvases, the JS heap) come to roughly 350 to 450 MB in a fight now, against
roughly 500 to 600 MB before.

Storage after a first visit, `node tools/iphone-memory/storage.mjs` (the iPhone profile with the service worker on, played to the first
deploy; `navigator.storage.estimate()` and every cache read):

| | 0.728 | this branch |
| --- | --- | --- |
| a browser tab, first visit | 371 MB (the whole game: 3076 files, 352 MB, kept up front) | 70 MB (186 files, 53 MB; the save 13 KB) |
| installed, the whole game kept | 371 MB | 373 MB (3086 files, 354 MB) |
| loaded again offline: a browser tab | starts | does not start |
| loaded again offline: installed | starts | starts |

A browser tab no longer plays offline after a first visit: the first visit's own loads come before the new worker has taken the page,
so few are kept, and the rest of the game was never stored. That is the trade the director asked for (the whole game offline when
installed; the owner plays installed on planes).

## Not done, and why

- **The canvas resolution.** COOL-RUN's cap is no longer 2: HERO-HIRES raised it to 3 (`RES.full`), so that a hero's sheet pixel is
  never dropped on a ratio-3 phone. On an iPhone the board's canvas is 1179 × 2556. A cap of 2 on a device short of memory would save about
  7 MB of frame buffer (and some render textures), but would undo HERO-HIRES's look on every iPhone, so it is left for the owner to choose.
- **Loading only what a fight needs.** The largest remaining lever is the boot's loading of every unit sheet and every school's art.
  Making sheets load on demand touches every place that reads a sheet at once (`framesOf`, portraits, the cards, the codex, the maps), so
  it is a task of its own: IPHONE-MEMORY 2.

## Checked

- `npm run typecheck`, `npm run web`.
- `npm test -- iphone-memory iphone-saves spell-fx ult-epic ult-moment blender-fx wave-delay foe-hires`. The new
  `test/iphone-memory.test.ts` checks the rule, what is loaded each way, the halved budget, every half atlas exactly half its full one
  and listed for the service worker, the page asking the rules, the service worker's shell, mark, cap and message, and the tip's words.
  `spell-fx.test.ts` read the atlas's address in `spellArt.ts`; the address is now the rules' (`spellAtlasUrl`), and the test reads it
  there, the full and the half.
- **No new long frames.** `node tools/march-stutter/measure.mjs` as an iPhone (`UA=iphone`, a new option of both stall tools, which
  marks Safari's tip seen), 0.727 against this branch, 4 hand-overs at 412 × 915 x3, CPU x6: frames over 100 ms 4 and 4; worst 345 and
  330 ms; long animation frames 46 (3774 ms) and 43 (3636 ms); no page errors.
- `tools/wave-delay/delays.mjs` could not be used: on 0.727, 0.728 and this branch alike, and with or without the iPhone's user agent,
  its fights never start ("the battle's clock moved 0 s"), so it measures pages standing still. That is a fault of the tool's own on
  current builds, not of this change, and needs a look of its own.
- `node tools/iphone-memory/spells.mjs`: the spells at the phone's size, full and half (`docs/samples/iphone-memory/`).
