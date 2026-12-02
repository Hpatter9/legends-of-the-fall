# KEEP-MAP 2: the castle rendered in Blender

The second phase of the Castle tab's map (`docs/design/keep-map.md`, section 4; phase 1: `keep-map-1.md`). The owner asked for "a
Blender-created detailed render with a living castle"; this phase renders the castle and lays it on the map in place of the stand-ins.
The life (flags in the wind, smoke, fire, water, guards, a cart, day and night) is phase 3 and 4.

## How it is made

- **The scene is code** (`tools/keep-map/blender/build.py`), as the battle effects, the Eidolons and the auras are: a kit of parts
  (masonry walls with level courses, tiled and slate roofs, timber, thatch, copper, gold, glowing glass; windows, doors, chimneys,
  crenels, banners, pennants, barrels, crates, hay, fences, dummies, statues, trees, flowers) put together into the wall's runs and
  spurs, the towers, the gatehouse, the keep in three looks and the ten buildings in three looks each, the countryside (meadow, the
  river, the road, fields in strips, a windmill and a farm, about 150 trees, rocks) and the town's ground (cobbles, the full castle's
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

## The cost

RENDER_COST

## Checks

CHECKS
