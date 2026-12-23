# SWING-READY: a fighter's sheets ready before its first swing

After an Eidolon's strike the first attack drawn from a fighter's sheet cost about 60 ms, once a sheet (left in `eidolon-restage.md`).
Looking for it found more of the same: a first fight after a cold start began with its fighters' views from behind, their attack strips
and the ailments' sheet still to go to the graphics card, each decoded on the frame it was first drawn.

## Why it cost what it did

A plain picture handed to the graphics card is decoded there and then on the page's thread, whatever was decoded of it before. One hero's
sheet, the middle of six, CPU x4:

| | ms on the page's thread |
|---|---|
| a plain picture handed over | 68 |
| the same after `img.decode()` | 69 |
| decoded apart from its own file (`createImageBitmap` of its blob) | 2 to ask, 10 to hand over |

## What it does now

- `render/decodeApart.ts` decodes a loaded picture again, off the page's thread, from its own file (the browser's cache or the offline
  worker answers). Where that cannot be had, everything goes as it did.
- `texReady.ts` decodes the kept sheets a few ahead (`DECODE_AHEAD`, four), hands each over by its bitmap, gives the sheet its own picture
  back and closes the bitmap. A still frame goes on for `HAND_BUDGET_MS`, so a quick phone hands over several and a slow one a single
  sheet. One already decoded may also go up while the deploy's camera eases, in a fight, or under a call's film, `QUICK_GAP_MS` apart.
- The order is `warmRank`: the fighters, their strips, what any fight draws, then what it may. The spells' atlases used to go first.
- A sheet's eased frames (`easedPose`, the first and last change of pose of a swing with no drawn strip) are made from the same bitmap as it
  goes up, or by `easeNext` for one that was up already.
- The picture is the same: 55 sheets handed over both ways and read back, 42 identical and none more than one step in 255 apart.

## Measured

`tools/fix-speed/wave.mjs`, CPU x4, the builds in turn, the middle of five rounds with nothing else running:

| | 0.808.0 | 0.810.0 | now |
|---|---|---|---|
| First fight after a cold start: pictures handed over in the middle of it | 208 ms | 214 | 9 |
| ... work past 50 ms a frame, in 12 s | 2,903 ms | 2,549 | 2,601 |
| ... the slowest one frame in twenty is over | 154 ms | 147 | 152 |
| A boss at x2: pictures handed over in the middle of it | 15 ms | 29 | 2 |
| ... work past 50 ms a frame, in 12 s | 1,981 ms | 2,266 | 1,746 |
| ... the slowest one frame in twenty is over | 133 ms | 143 | 120 |

The hand-over is gone in every round. The first fight's work as a whole is level: a round differs from the next by more than what was saved.

At most four sheets are held decoded at once (some 10 MB), for a moment; the most bitmaps held in a visit is unchanged, as that is its loading.

**A leak found and mended on the way.** A picture decoded for a fighter whose fight ended first was held until that fighter came back: 6 MB
more at every camp. An hour's play (`tools/fix-speed/long.mjs`) showed it; `easeNext` now gives such a picture back.
