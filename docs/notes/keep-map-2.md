# KEEP-MAP 2: the castle rendered in Blender

The second phase of the Castle tab's map (`docs/design/keep-map.md`, section 4; phase 1: `keep-map-1.md`). The owner asked for "a
Blender-created detailed render with a living castle"; this phase renders the castle and lays it on the map in place of the stand-ins.
With the owner's go (through the director) it also brings the castle's life and its hours: flags in the wind, chimney smoke, firelight, the mill's wheel, the river glinting, guards on the wall-walks, and dusk and night.

## How it is made

- **The scene is code** (`tools/keep-map/blender/build.py`), as the battle effects, the Eidolons and the auras are: a kit of parts
  (masonry walls with level courses, tiled and slate roofs, timber, thatch, copper, gold, glowing glass; windows, doors, chimneys,
  crenels, banners, pennants, barrels, crates, hay, fences, dummies, statues, trees, flowers) put together into the wall's runs and
  spurs, the towers, the gatehouse, the keep in three looks and the ten buildings in three looks each, the countryside (meadow, the
  river, the road, fields in strips, a windmill and a farm, about 190 trees, rocks) and the town's ground (cobbles, the full castle's
  flagged streets, yards under the plots, gardens, the well, the bench, the market's striped stalls).
- **One camera for everything:** orthographic, looking north and down at 55 degrees, 8 world px a metre, the sun from the north-west
  about 58 degrees up. The map's geometry comes from the game's own rules (`node tools/keep-map/geometry.mjs` writes it from
  `src/keepMapRules.ts`), so every piece lands where the game expects it, to the pixel: no fitting.
- **Every piece is rendered over a shadow catcher**, so it brings its own shadow; with an orthographic camera and a sun, a piece
  rendered at the origin looks the same anywhere, so one render of a building serves all ten plots, one tower every corner and one
  gatehouse every ring. The wall's 18 runs (six sides by three rings) and 12 spurs are rendered where they stand.
- **Packed** by `tools/keep-map/blender/pack.py`: trimmed, WebP, into `src/art/keep-map/` (served as `ui/keep-map/<name>.webp`, listed
  in the service worker's files by `build.mjs` for offline play) with each piece's box on the world frame in `src/keepMapArtData.ts`.

## How the game draws it

- `KeepMapView` loads a piece the first time it is drawn and uses the stand-in until it has loaded.
- **The ground:** the rendered countryside, and over it the rendered town clipped to the wall's outline, put together once per wall
  shape into one canvas at 1.5 times the world (1536 x 2304); the two big pictures are then let go (fetched again from the cache when
  the wall next moves).
- **Walls, towers, the gatehouse, the keep, the buildings and the plots** are the rendered pieces, sorted with the heroes by their foot.
  A run raised for works in progress is drawn as timber (the stone warmed and darkened, with scaffolding) until its building stands; a
  building going up for its first level is the rendered building site; one being upgraded has scaffolding over it.
- The heroes, Duchess, the ruler, the level plates, names and the "+" are drawn as before.

## The look rounds

The director judged two look rounds before the full set was rendered (`docs/samples/keep-map-2/look-*.jpg`: the first, clean but
empty; `look2-*.jpg`: after the detail pass). The detail pass packed the town (`town()`: about 280 houses, sheds and corners of
clutter in the full ring, each house its own size, walls, roof and pitch, some jettied; nothing on a lower ring's wall line, so the
town reads whole at every ring), added four kinds of garden (a cemetery, a training yard, an orchard, a hedged garden), a courtyard
round the keep, worn streets with puddles and a busier market, and outside fields with hedgerows, an orchard, tents, a bridge and a
mill; buttresses, pointed windows, dormers and finials; per-stone shading, grime streaks, ambient occlusion and moss; a warmer,
lower sun; and a painterly finish on every picture (`post.py`: a warm grade, merged strokes, a dark rim on a cut-out piece).

## The life and the hours

- The renders record where their life is (`FX` in `build.py`, `KEEP_FX` in the packed data): every flagpole, chimney, fire and the
  mill's wheel. The game draws it over the pictures (`KeepMapView.life`): pennants in the wind, smoke rising and drifting (30 plumes
  at most, 12 on the saver), firelight (stronger at night), the wheel turning and glints drifting down the river. Up to five guards
  (three on the saver) patrol the wall-walks, sorted with the wall. Reduced motion holds all of it still.
- **Dusk and night** follow the device's clock (dusk from 18:00, night until 06:00): every piece has its dusk render (the sun low,
  the sky deep blue, the windows and fires lit), and the heroes are darkened to match (a copy cut once a hero, one a frame). The
  Keep's card has **Daylight** (`Settings.keepDay`) to keep the map in daylight.

## The cost

- Rendering here (Cycles on this container's four CPU cores, 48 samples): the day set 12 minutes, the dusk set 19 minutes.
- Download: 138 pictures, 2.6 MB in all (WebP), listed for offline play.
- On the phone: the ground is one canvas of 1536 x 2304 (14 MB), put together once per wall shape and time of day; the rendered
  pieces are loaded as first drawn (about 6 MB decoded by day). Measured by `node tools/keep-map/check.mjs`
  (`docs/samples/keep-map-2/results.json`): 30 frames a second at rest, a frame drawn in 0.1 to 0.6 ms (median; 1.1 ms at the 90th
  percentile), the longest gap between two frames 18 to 67 ms, the canvas at two device pixels a CSS pixel at most.
- A fault found and fixed on the way: Blender works out an object's place only when the scene updates, so the first full set was cut
  to boxes taken with every part at the origin (the wall's runs came out as empty strips). `bounds` now updates the scene first, and
  `test/keep-map.test.ts` checks that every piece is there by day and by night, is a real picture, and that each run reaches its corners.

## Checks

- `npm run typecheck`, `npm run web`, the full `npm test` (0 failures).
- `node tools/keep-map/check.mjs` at 393x852, 360x780 and 412x915 (reduced motion), a fresh save and an old one: as phase 1's, with the
  rendered castle loaded in place of the stand-ins and a dusk screenshot of each. Screenshots in `docs/samples/keep-map-2/`.
