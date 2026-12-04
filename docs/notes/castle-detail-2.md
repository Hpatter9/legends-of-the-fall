# CASTLE-DETAIL 2: the castle at full sharpness, a worn bailey, busy streets and weathered walls

The second pass on the castle's Blender renders (`docs/notes/castle-detail.md` was the first). The director: render every piece so nothing
is upscaled; the bailey's worn ground; street clutter; more texture on the walls and towers at the home zoom; keep the frame cost level and
watch the memory. Everything is still rendered in Blender from code (`tools/keep-map/blender/build.py`), finished by `post.py` and packed by
`pack.py`. It is look-only: footprints, anchors, plots, the heroes' paths and the rules of the map are unchanged.

## Resolution

The pieces are rendered at **2.25 px a world px** (`RES`, was 1.5). The map's canvas is two device px a CSS px at most (`mapRes`), and its
closest zoom is 1.1, so the most a world px is ever shown at is 2.2 device px: the art covers it, so nothing is drawn larger than it was
rendered at the closest zoom (a phone of three device px a CSS px draws at two, like every other). `pack.py` checks every render is at one
resolution and writes it as `KEEP_ART_RES`.

## What changed in the renders

- **The bailey** (`yard`, new): packed earth in broad swells, damp hollows and pale dust, straw strokes and scattered stones in place of
  cobbles under the town. Each street has two cart ruts and a darker wear on either shoulder (`band`), puddles along it, and grass at the
  foot of every wall on both sides.
- **Street clutter** (`clutter`): market stalls under striped awnings, washing lines between posts, troughs with a bucket, sacks by a crate,
  as well as the hay bales, woodpiles, carts, barrels and trees there were; the well stands as before.
- **Walls and towers**: lighter, clearly drawn mortar lines (`masonry`), stone darker toward its foot (the wet and the dirt), grime in the
  joins, a weathering streak run down under every arrow slit, ivy climbing some stretches, the castle's banners on the inner face every 18 m.
- **The Hall of Heroes** (HERO-FIELD 2's fixed building) is rendered with the pass, at the same resolution.
- **Black bands fixed**: two flat bands lying in one plane rendered pure black where they overlapped (the new ruts and shoulders crossing
  at the junctions, and the verge at a wall's foot). Each rut, shoulder and verge is now laid at a height of its own, between the streets'
  heights, stopping short of the crossings, and every flat polygon is laid facing up.

## Drawing it at the same cost

At 2.25 the full set is about 2.25 times the pixels: about 40 MB of pieces and 32 MB of ground decoded, where the first pass's were 17 and
14. Drawn as it was, the map went from about 3.3 ms a frame to 28 ms on the throttled phone: a frame drew from about 70 MB of pictures, more
than the browser keeps on the graphics card, so they were sent to it again every frame (the cliff came between 33 MB, the first pass's, and
43 MB). Holding the full set, even undrawn, also slowed the closest zoom by a fifth. So the map now (`src/keepMapView.ts`, its rules in
`src/keepMapRules.ts`):

- holds every picture at two sizes (`ART_LEVELS`): two thirds (1.5 px a world px, what the first pass rendered), whole, made as each
  picture loads; and the full size, in tiles (512 px for the ground, 256 for a piece: `groundTiles`, `cutTiles`);
- draws from the two-thirds size below `FULL_FROM` device px a world px (zoom 0.95 or closer on a phone of two device px a CSS px), the full
  size from there to the closest zoom (`artLevel`), only the tiles on the screen, their edges on whole device px so no seam shows
  (`drawArt`);
- cuts the full size only once it is drawn close in, a piece at a time or a ground tile at a time (the ground's straight from its two
  pictures, the town clipped to the wall), in the page's idle time, not in a frame; the two-thirds is drawn in its place meanwhile
  (`settleArt`, `cutGround`);
- lets the full sizes go after half a minute zoomed out.

So as the castle opens it holds what main does, and what a frame draws from stays at about 20 to 33 MB at any zoom, as the first pass's did.
The trade: between zoom 0.75 and 0.95 (on a phone of two device px a CSS px) a picture is drawn from the two-thirds size, up to 1.27 times
larger than it holds; at the home zoom and from 0.95 to the closest, nothing is drawn larger than rendered.

## Sizes

208 pictures, **3.50 MB on main, 6.62 MB after** (+89%), under the 9 MB allowed, so WebP quality is unchanged (80 for the full ground and
town, 86 for pieces). The biggest: `town.webp` 510 KB (was 308), `ground.webp` 339 KB (188), `town-dusk.webp` 245 KB (157),
`ground-dusk.webp` 170 KB (95); a long wall run such as `run-NW-2` 114 KB (54), the full keep `keep-5` 79 KB (38), the Hall of Heroes 18 KB
(9).

## Frame cost and memory

`node tools/keep-map/perf.mjs --a <main's out/web> --b out/web` (0.699.0, with the Hall of Heroes, against this), a fully built castle at
393x852, the CPU throttled four times, a finger panning for four seconds by day and at dusk, the two builds in turns. `--zoom` pans at that
zoom over the keep; `--warm` pans once first, unmeasured, so the full sizes are cut (the steady cost). Draw is the time `draw()` takes; the
frame gap is the time between the page's frames.

|                           | draw mean, main → after | draw p95      | frame gap mean | frame gap p95  |
|---------------------------|-------------------------|---------------|----------------|----------------|
| home zoom, day (6 rounds) | 5.54 → 5.64 ms          | 7.8 → 8.6 ms  | 69.0 → 68.2 ms | 95.4 → 96.8 ms |
| home zoom, dusk           | 5.77 → 5.88 ms          | 7.8 → 9.1 ms  | 67.6 → 66.8 ms | 80.5 → 88.7 ms |
| zoom 0.8, day (warm)      | 4.62 → 3.86 ms          | 6.2 → 5.5 ms  | 50.7 → 45.7 ms | 59.9 → 55.5 ms |
| zoom 0.8, dusk (warm)     | 4.06 → 4.08 ms          | 5.8 → 7.0 ms  | 47.2 → 47.6 ms | 60.4 → 66.9 ms |
| zoom 1.1, day (warm)      | 3.05 → 3.60 ms          | 4.5 → 5.1 ms  | 37.8 → 44.6 ms | 47.2 → 55.2 ms |
| zoom 1.1, dusk (warm)     | 3.35 → 4.31 ms          | 5.0 → 5.9 ms  | 40.2 → 51.0 ms | 50.4 → 63.0 ms |
| zoom 1.1, day, first pan  | 3.41 → 7.47 ms          | 5.0 → 37.2 ms | 41.9 → 50.0 ms | 54.8 → 74.6 ms |
| zoom 1.1, dusk, first pan | 3.13 → 6.85 ms          | 4.7 → 34.8 ms | 41.1 → 46.1 ms | 52.3 → 68.6 ms |

The home zoom and the middle zooms are level (main against itself moves by 5 to 10%). The closest zoom costs more: the draw a little, the
frame gap about a fifth (the graphics card drawing from 2.25 times the pixels), and the first pan close in hitches while the full sizes are
cut. Drawing the closest zoom from the two-thirds size instead (`FULL_FROM` above 2.2) costs what main does, but is no sharper than the first
pass.

Memory (the pictures held decoded; the JS heap):

|                                   | pieces                                | ground   | JS heap  |
|-----------------------------------|---------------------------------------|----------|----------|
| main, the castle opened           | 11.0 MB                               | 14.2 MB  | 36.4 MB  |
| after, the castle opened          | 11.2 MB                               | 14.2 MB  | 31.1 MB  |
| main, after panning at zoom 1.1   | 21.8 MB                               | 14.2 MB  | 33.3 MB  |
| after, after panning at zoom 1.1  | 71.5 MB (49.4 full + 22.2 two thirds) | 35.1 MB  | 43.5 MB  |

(The pans went by day and at dusk, so both sets are held.) Zoomed in, the full sizes add up to about 70 MB more; half a minute zoomed out
they are let go. The JS heap moves by a few MB from run to run. `tools/keep-map/check.mjs` passes at the three phones (30 a second at rest).

## Pictures (`docs/samples/castle-detail-2/`)

- `before-` / `after-` + `max-` + `day|dusk` (+ `-close`) + `-393|360|412`: the Castle tab at each phone, a full castle, at the home zoom
  and at the closest zoom over the keep (`node tools/keep-map/shots.mjs --sizes 393,360,412 --castles max --close`). Before is the first
  pass.
- `zoom-keep-stage1`, `zoom-keep-stage6` (and `-dusk`), `zoom-barracks-level0`, `zoom-barracks-level4`, `zoom-wall-north`: the pieces at
  the same world size, three times the first pass's, before beside (or above) after.
- `castle-pan.mp4` (after) and `castle-pan-before.mp4` (the first pass): a slow pan at the closest zoom, by day and then at dusk
  (`node tools/keep-map/pan-clip.mjs`).

## Rebuilding

`node tools/keep-map/geometry.mjs`, `python3 tools/keep-map/blender/build.py --force` and `... --force --dusk` (about 50 minutes each at
2.25), then `python3 tools/keep-map/blender/pack.py`. `node tools/keep-map/perf.mjs --a <before out/web> --b out/web [--zoom 1.1] [--warm]`
measures the cost at the home zoom or any other.
