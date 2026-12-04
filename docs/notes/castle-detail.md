# CASTLE-DETAIL: more detail and texture in the castle's Blender renders

The owner: "I want more detail in the blender work of the castle. Much more detail and texture. It just looks like shapes on a board right
now." Everything is still rendered in Blender from code (`tools/keep-map/blender/build.py`), finished by `post.py` and packed by `pack.py`.
It is look-only: the footprints, anchors, plots, the heroes' paths and `keepMapRules.ts` are unchanged, and every piece's box moved by less
than a world pixel.

## Why it looked flat

The pieces are rendered at 1.5 px a world px, about 12 px a metre, so a texture finer than about half a metre averages to a flat colour on
the phone. The old roof tiles were rows of about 0.11 m and the paving stones about 0.4 m, and both had gone. The detail now works at the
scale of metres.

## What changed

- **Roofs** (`tiles`): rows of about 0.36 to 0.42 m, each tile its own shade, dark joints, moss and lichen in patches, broad weathering, deep
  relief; a dark ridge cap on every gabled roof (`prism`).
- **Stone** (`masonry`): broad tones a few metres across, lighter and darker, over the coursing; deeper courses. The contact shadow (AO)
  reaches 1.2 m, twice as far, so every join, eave and foot sits in its own shade.
- **The meadow** (`meadow`, new): two greens in broad swells, drier and darker patches, worn dirt, and a few small specks of clover and
  flowers. **The paving**: cobbles, flags and the street's stones about 1.7 times larger, so they read.
- **Trees** (`tree`): a trunk that flares into its roots, two boughs, and a crown of six to nine leaf clumps round a core, each clump made
  lumpy by a soft displacement (`lumpy`); each tree seeded by its place, so no two are alike. Pines are four tiers, each turned and lumpy.
  Bushes are lumpy too.
- **Towers**: arrow slits round them, a string course, corbels under the parapet, a smoother cone.
- **Walls** (`wall_run`): arrow slits along the outer face and timber hoardings jutting from the wall-walk, roofed and propped.
- **The gatehouse**: the portcullis's cross bars and machicolations under the parapet.
- **Houses**: a porch over some doors, barrels against some sides (both inside the street's clearance), and at dusk a warm light spilling
  on the ground in front of about half the lit houses.
- **The land**: two ruts down the road; rocks and reeds along the river's banks.
- **Light**: a warmer sun by day (1.0, 0.80, 0.55).
- **The finish** (`post.py`): a Kuwahara filter, blended half over the render, in place of the mode filter. Flat areas settle into dabs of
  paint while every edge stays sharp. Bright lights, lamps and lit windows are kept as rendered, because the filter squared them off.

## Sizes

206 pictures, **3.39 MB before, 3.48 MB after** (+2.6%); WebP quality is unchanged (80 for the full ground and town, 86 for pieces). The
biggest files are `town.webp` 305 KB (was 304), `ground.webp` 191 KB (was 111: the meadow's breakup costs bytes),
`town-dusk.webp` 156 KB (was 154) and `ground-dusk.webp` 94 KB (was 65). The pieces are within a few per cent of what they were.

## Frame cost

`node tools/keep-map/perf.mjs --a <main's out/web> --b out/web --rounds 6` (new) measures a fully built castle at 393x852 with the CPU
throttled four times. A finger pans it back and forth for four seconds, by day and at dusk, and the two builds are measured in turns.

|            | draw mean | draw p95 | frame gap mean | frame gap p95 |
|------------|-----------|----------|----------------|---------------|
| day, main  | 4.51 ms   | 7.00 ms  | 68.8 ms        | 102.3 ms      |
| day, after | 4.41 ms   | 7.00 ms  | 68.8 ms        | 101.6 ms      |
| dusk, main | 4.44 ms   | 7.00 ms  | 66.1 ms        | 91.7 ms       |
| dusk, after| 4.23 ms   | 6.50 ms  | 63.8 ms        | 81.1 ms       |

Main measured against itself differs by about 3 to 10% from run to run, so the two are level. The number and size of pictures are the
same; only what is painted in them changed. `tools/keep-map/check.mjs` passes at the three phones (30 a second at rest).

## Pictures (`docs/samples/castle-detail/`)

- `before-` / `after-` + `fresh|max` + `day|dusk` + `393|360|412`: the Castle tab at each phone, a new castle and a full one
  (`node tools/keep-map/shots.mjs --sizes 393,360,412 --castles fresh,max`).
- `zoom-keep-stage1`, `zoom-keep-stage6` (and `-dusk`), `zoom-barracks-level0`, `zoom-barracks-level4`: the pieces three times up, before
  beside after.
- `castle-pan.mp4` (after) and `castle-pan-before.mp4`: a slow pan at the map's closest zoom, by day and then at dusk
  (`node tools/keep-map/pan-clip.mjs`).

## Rebuilding

`node tools/keep-map/geometry.mjs`, `python3 tools/keep-map/blender/build.py --force` and `python3 tools/keep-map/blender/build.py --force
--dusk` (about 30 minutes each), then `python3 tools/keep-map/blender/pack.py`.

## What is left

At the map's home zoom (zoomed all the way out) the gain is modest: the roofs' rows, the paving, the trees and the meadow show, but a
building is still a few dozen pixels. Close up it is clearer. Further steps, if wanted: render the pieces at a higher resolution (the map
zooms to 1.1, so a phone with three device pixels to the CSS pixel shows about 3.3 device px a world px against the art's 1.5); more
texture on the bailey's worn ground; and more clutter in the streets.
