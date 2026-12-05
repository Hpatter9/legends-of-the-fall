# The Hero Field in one row (HERO-ROW)

The owner: "I want the unlocked heroes in one row as long as possible."

HERO-FIELD 2 stood the owned heroes in two or three rows (`ROWS_MIN`, `ROWS_MAX`), the strongest in the front row's middle, figures 62 px
at most. Now (`clumpField` in `src/heroFieldRules.ts`):

- **One row** along the front of the plain, however many are owned, in the field's order (`fieldOrder`, strongest first): **the strongest
  at the left end** and the rest to the right, so the row reads left to right and the page opens on the strongest (the camera's home is
  the first hero, clamped to the field's left edge). A row shorter than the screen stands in its middle. Each hero keeps its small seeded
  nudge out of line.
- **The field is as long as the row needs:** a slot a hero, plus a tenth of a screen at each end. All 70 owned make a field of about 6,400
  px (16 screens); the painting repeats along it as before (`paintingTiles`).
- **Size:** each figure is as tall as the height allows with the crowd's room kept over it, from 62 (`FIG_MIN`, the old largest) to 112 px
  (`FIG_MAX`); at all three phones that is 112, nearly twice the old 62. A slot is 0.8 of a figure (90 px), so about four heroes stand on a
  393 screen. Their names and levels are a size larger too (12.5 and 10.5 px, from 10 and 8.5; the plate 26 px tall and up to 96 wide).
- **The pinch:** kept, as it still shows a hero up close, but its top is now 2 (from 2.4): with the larger figures, 2.4 made a hero 270 px
  tall and cut its neighbours off; at 2 a hero is about 220 px, still whole with its name. The pan is unchanged.
- **The locked crowd** is as it was (the owner is choosing a new treatment), standing wholly behind the row: every blob's box above the
  row's heads. One change keeps it on the field: with the larger figures the crowd's rows climb further, so a blob is now kept wholly
  under the sky and the title (its feet at least its own height under the sky line); before, the farthest could reach into the title,
  where a tap on it would miss.
- **Taps:** a hero's tap still opens its page; inside two heroes' reach at once, the one standing lower is taken (there are no rows to
  rank by).

## Performance

Only the heroes on the screen are drawn (`onScreen`, each from its own strip, `stripOf`), and that holds with the longer row: at most 5 a
frame at rest and 6 while panning, against 25 or 26 with the rows. `node tools/hero-field/perf.mjs --owned N` (new: it owns N heroes, 999
all, and reports `drawnMost`, the most heroes one frame drew), 393x852 at two device pixels, the processor slowed four times, 6 s each:

| | Owned | Field | Heroes drawn (most) | Frame mean / p95 at rest | Frame mean / p95 panning | Long tasks panning | Draw mean | Field canvases |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Before (rows) | 32 | 756 px | 26 | 16.7 / 16.7 ms | 18.7 / 33.3 ms | 3 | 1.7 ms | 11.1 MB |
| After (one row) | 32 | 2,959 px | 6 | 16.8 / 16.8 ms | 18.2 / 33.3 ms | 1 | 0.8 ms | 24.4 MB |
| Before (rows) | 70 | 1,522 px | 26 | 16.8 / 16.8 ms | 21.8 / 33.4 ms | 7 | 2.6 ms | 17.5 MB |
| After (one row) | 70 | 6,379 px | 6 | 16.7 / 16.8 ms | 17.9 / 16.8 ms | 1 | 0.7 ms | 24.3 MB |

The drawing costs half what it did. The field's canvases hold more (24 MB, from 11 to 17): the plain's picture is as long as the field,
held to its pixel cap (`PLAIN_PX`), so it no longer grows past the 32-owned size.

## Checks

- `test/hero-field.test.ts`: one row in order, the strongest at the left end and on the opening view, figures between 62 and 112 and
  larger than before, a short row in the middle, the field longer (not taller) with more owned, names clear of every hero and name, every
  hero tappable, the crowd behind (and now under the sky), the wider plates. `npm test -- hero-field heroes-still calm-idles hero-sheet`:
  30 pass. `npm run typecheck`, `npm run web`.
- `node tools/hero-field/shots.mjs`: 56/56 at 393, 360 and 412 (its row checks now ask for one row, and 60 owned for many screens).
- `node tools/hero-row/shots.mjs` (new; `ROOT=<main's build> TAG=before` for the before, `CLIP=1` for the clip): 6 owned and all 70, at
  the three phones: one row, the strongest at its left end and on the opening view, in front of the crowd, figures no smaller than 62, a
  tap on a hero opens its page, no page error.
- Shots in `docs/samples/hero-row/`: `small-before` / `small-after` (6 owned), `all-before` / `all-after` (all 70, the opening view) and
  `all-far-before` / `all-far-after` (panned to the far end), each at 393, 360 and 412. The pan clips at 393 (`pan-before-393.mp4`,
  `pan-after-393.mp4`, 9 s each) are on `claude/hero-row-clips`.
