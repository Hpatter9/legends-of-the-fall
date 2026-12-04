# CASTLE-DETAIL 3: a richer bailey, the artefacts swept, and no hitch on the first zoom

The third pass on the castle's Blender renders (`castle-detail.md`, `castle-detail-2.md`). From the director's look at the close-up shots:
the bailey was a pale, flat beige that had lost the first pass's cobbles; there were black slivers on the ground and flat cream and gold
shapes by the keep; and the first pan at the closest zoom hitched while the full sizes were cut.

## The bailey (`tools/keep-map/blender/build.py`)

- **The streets** (`street`, rebuilt): deep, warm packed earth with damp mottling, worn down to its cobbles in patches (each stone its own
  shade, dark joints, more of them along the middle), two dark cart ruts a cart's width apart and darker worn edges. The ruts and edges are
  read across the street's own band (its UV, laid by `strip`), so there are no separate bands any more.
- **The yard** (`yard`): a deeper, warmer earth with more between its light and dark: darker damp hollows, fewer pale patches, more stones.
- **Cobbles before every door** (`door`): a worn patch under each step.
- **Puddles**: dark water in a rim of wet mud.

## The artefacts

- **The black slivers** were the second pass's rut and shoulder bands: one street's rut lay at exactly the height of a crossing street's
  shoulder, and two bands in one plane render black where they overlap. With the ruts and edges in the street's material there are no such
  bands left.
- **The flat cream and gold shapes** were stall awnings (a flat box, often in plain canvas) and round hay bales seen from above. The awning
  is now a sloped canvas roof, striped red, green, blue or the old stripe, so the light falls across it (`stripes`); a bale's top is rolled
  in rings and it is bound twice (`bale`); crates are boards with a framed lid, barrels have iron hoops and a lid set in the rim.
- **The black squares at the top of the round towers** (the keep's corner towers, and the towers of several buildings): square crenels
  set on a round tower hung past its stone, and their shaded undersides showed black close in. Round towers now carry a ring of merlons
  on their stone (`ring_crenels`).
- **Two more of the same in the countryside**: where two fields overlapped, their tops and furrows lay in one plane (a black stripe), and
  the windmill's four sails shared one front plane (solid black). Each field now stands a hair higher than the last, and each sail a little
  before the last.
- **Crenels on square towers**: at the corners the front and side rows each put a merlon in the same place, and the front merlons' faces
  lay in the plane of the coping, both rendered black (the keep's first stage, the watchtower). The side rows now leave the corners to the
  front and back rows, and every merlon stands a few centimetres back from the coping.
- **The sweep**: every piece, by day and at dusk, was scanned for opaque black pixels (what the faults above leave). What is left is a few
  dozen in a piece (deep shadow in a window or a joint) and about 700 in the whole town (the dark undersides of lids and crowns). The dark
  band at the foot of every building is its contact shadow, half see-through, laid on the ground as before.
- One flat gold rectangle near the keep in the shots is not in the renders: the map draws it.

## No hitch on the first zoom (`src/keepMapView.ts`)

The second pass cut a piece's full size, or a ground tile's, only when it was first drawn close in, so the first pan there hitched (the
draw's p95 37 ms). Now, once the castle is drawn, every full size is queued to be cut ahead (`settleArt`, `ahead`): the ground's tiles
nearest the view first, then the pieces of the hour, one in each idle moment (`requestIdleCallback` with no deadline, so it never takes a
frame's time). A frame that wants one not yet cut still asks for it at once, as before. The full sizes are held while the Castle tab runs
and let go when it stops (`letGoFull`; the second pass let them go after half a minute zoomed out). Changing between day and dusk lets
the other hour's full pieces go.

## Sizes

208 pictures, **6.62 MB on main (0.700), 6.53 MB after**: the darker town packs smaller (`town.webp` 445 KB, was 510; `ground.webp`
319 KB, was 339); WebP quality is unchanged.

## Frame cost and memory

`node tools/keep-map/perf.mjs --a <main's out/web> --b out/web` (0.700.0 against this; 393x852, the CPU throttled four times, a finger
panning four seconds by day and at dusk, the builds in turns):

|                               | draw mean, main → after | draw p95       | frame gap mean | frame gap p95  |
|-------------------------------|-------------------------|----------------|----------------|----------------|
| home zoom, day (6 rounds)     | 5.54 → 5.80 ms          | 7.8 → 9.0 ms   | 67.1 → 68.8 ms | 93.4 → 95.1 ms |
| home zoom, dusk               | 5.58 → 5.48 ms          | 7.6 → 7.2 ms   | 65.0 → 64.2 ms | 78.4 → 74.2 ms |
| zoom 1.1, day, first pan      | 8.58 → 4.77 ms          | 40.1 → 6.7 ms  | 55.8 → 56.1 ms | 87.7 → 81.4 ms |
| zoom 1.1, dusk, first pan     | 8.58 → 4.70 ms          | 40.4 → 7.2 ms  | 55.6 → 56.6 ms | 83.1 → 81.8 ms |
| zoom 1.1, day (warm)          | 4.29 → 4.03 ms          | 6.1 → 5.7 ms   | 49.2 → 47.3 ms | 60.2 → 58.2 ms |
| zoom 1.1, dusk (warm)         | 4.10 → 3.81 ms          | 5.9 → 5.3 ms   | 49.4 → 46.9 ms | 64.0 → 59.2 ms |

The first pan close in no longer hitches (its p95 from 40 ms to 7); everything else is level.

Memory (the pictures held decoded): as the castle opens, the same as main (11.2 MB of pieces, 14.2 MB of ground). Once the full sizes have
been cut ahead, about 47 MB of pieces (25 full, 22 two thirds) and 46 MB of ground while the Castle tab is open, against main's 22 and 14
at the home zoom and 72 and 35 after a pan close in; all let go when the tab is left. The JS heap is 30 to 43 MB in both, run to run.
`tools/keep-map/check.mjs` passes at the three phones (30 a second at rest).

## Pictures (`docs/samples/castle-detail-3/`)

`before-` (0.700) / `after-` + `max-` + `day|dusk` (+ `-close`) + `-393|360|412`: the Castle tab at each phone, a full castle, at the home
zoom and at the closest zoom over the keep (`node tools/keep-map/shots.mjs --sizes 393,360,412 --castles max --close`).

## Rebuilding

`node tools/keep-map/geometry.mjs`, `python3 tools/keep-map/blender/build.py --force` and `... --force --dusk` (about 50 minutes each),
then `python3 tools/keep-map/blender/pack.py`.
