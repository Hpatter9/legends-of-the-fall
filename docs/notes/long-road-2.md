# LONG-ROAD 2: the road map

Slice 2 of the Long Road (`docs/design/long-road.md`; slice 1 is `docs/notes/long-road-1.md`): the road page is now a winding parchment
road map in place of the plain list, the reach table is measured again with more saves, and the late growth is eased so a level-100
party with every talent reaches the design's 180+.

## The map (`src/roadMapRules.ts`, `src/roadMapView.ts`)

- **The road up a scroll.** One canvas on the road page: a road inked up a long parchment scroll from its foot, winding side to side
  (`roadX`: a long swing with a gentler one over it), the same for everyone. Each stage is a mark at the middle of its tenth of its
  stretch's band (`stageAt`). The road walked (to the best stage) is dark ink; the road ahead is dashed.
- **The stretches as lands.** Each stretch is a band of its land's wash (`LAND_INK`, the land from `roadLand`), its army's war-table
  piece standing where the road is furthest from it (`legBand`, `pieceSpot`, searched once and kept), lettered with the army and its land,
  and the lap past the first ("Orc Warband · the war camp · lap 2").
- **The marks.** A dagger at each mid-boss (stage 5 of a stretch, a red wax drop where it pins the road, dark once beaten). A waystone at
  each stretch's end (stage 10): lit and glowing once claimed, the next one beckoning, the rest dark (`stoneState`, `stoneGlow`, still for
  reduced motion). A small flag at the best stage; the player's medallion ("You") on the stage of a run under way, else "Start" on the
  stage the picked waystone starts from.
- **How much shows.** The stretches walked and two past the furthest, never fewer than three (`shownLegs`); past them the road fades into
  fog under "The road goes on…".
- **Pan and pinch** as the war table: a finger pans, two pinch, a wheel scrolls (Ctrl or a trackpad pinch zooms). The zoom runs from the
  scroll's width across the view to two and a half times that (`roadZoom`, `clampRoadCam`). A visit opens on the player's place, low in
  the view with the road ahead above it (`homeRoadCam`, `focusStage`). 30 frames a second at rest (the waystones breathe), 60 while a
  finger moves it, nothing drawn at rest for reduced motion; the canvas at two device pixels at most (`mapFps`, `mapRes`).
- **Taps.** A tap finds the waystone, boss or army under it, a finger's size at any zoom (`roadTap`), and the line under the map says
  what it is (`markLine`): a lit waystone where it starts from and its gold, one ahead what it pays, a boss whose it is, a stretch its
  stages and lap. A tap on a lit waystone rings it and makes it the one the page's waystone choice starts from (`roadStarts(m, going,
  stone)`; a waystone not claimed is never a place to start).
- **The same choices.** Under the map are slice 1's ways on (continue, start from a waystone, start from the beginning), now compact rows
  one under another so the map keeps its room. The page never scrolls (the map pans itself). The four-row waystone list is gone (the map
  shows every waystone), so `waystoneRows` went with it; its test now checks the picked waystone's choice instead.

### The paintings, dropped in by file name

The owner's scroll, waystone and pins (`docs/notes/long-road-art-prompts.md`, prompts 2 to 4) are still owed. Until they land the map
draws stand-ins: the war table's map washed back to faint parchment (its own roads and camps would read as a second road), a plain
standing stone drawn in ink (the wax seal's cross read as "crossed out"), the war table's dagger, ink pins, and the camp's "continue"
medallion. `python3 tools/long-road/pack.py` cuts `art-source/long-road/scroll.png`, `waystone.png` and `pins.png` into
`src/art/long-road/<name>.webp`; the build lists what is there (`__ROAD_ART__`), serves and caches it (`ui/long-road/`, in the service
worker's files), and the map draws each in place of its stand-in (`ROAD_ART`, `artUrl`). No code changes when they land.

## The prizes: the Hymn of the Long Dawn and Gravesong (`src/sim/roadPrizes.ts`)

Two pieces lost their only source as modes left the game: the Hymn of the Long Dawn (`longDawn`, the Legendary hymnal a removed quest
chain ended in) and Gravesong (the named Legendary of the Last Stand's wave 40, STAND-GONE). The owner wants both earnable again, so
they are Long Road waystone prizes, once each:

| Waystone | Stage | Prize | About when (reach table, half-built castle) |
| --- | --- | --- | --- |
| 4 | 40 | The Hymn of the Long Dawn: a copy in the bag, read by a Hymnal reader to learn its lost technique | level 30 to 40, day 4 to 26 |
| 6 | 60 | Gravesong: found, its four verses in the codex's Legends | level 40 to 60, day 26 to 69 |

- **One table, easy to extend.** `ROAD_PRIZES` (waystone to prizes) sits apart from the stones and crowns (`WAYSTONES`); a prize is a kind
  and an id, and each kind says how it is held, given and named (`KINDS`: `book`, `legend`). Another orphaned piece is one row; another
  kind of prize (a kept relic's shards, say) one entry in `KINDS`. `waystoneReward(n)` carries the waystone's prizes, so its row on the map
  (the line under it and "Prize: ..." lettered under the stone until given) and its card both show them (`rewardWords`).
- **Once, ever.** A prize given is noted in the save (`RoadMeta.got`, read safely by `readRoad`) and never given again, however often the
  waystone is passed. A save that **holds it already** (the Hymn as a copy, being read, waiting to be read or learned by any hero;
  Gravesong found while the gear was kept) gets the waystone's other rewards only, and the card says "... is yours already, so the rest is
  paid".
- **A save from 0.755.0** that passed waystone 4 or 6 before they held prizes is owed them: `givePrizes` gives every prize up to the
  waystone reached, so the next waystone it reaches (or the same one passed again) gives them, its card saying "Owed from an earlier
  waystone".
- **Gravesong with the gear gone.** The gear and its powers are gone (KEPT-RELICS 4 and 5), so a legend now is a record that it was found
  (`Meta.legends`), and its prize is its entry and four verses in the codex's Legends tab; its "Kills heal" power runs nowhere. Its codex
  source reads "The Long Road's sixth waystone (stage 60)", and it is no longer one of the legends with no source (`sourcelessLegends()`
  is empty while the road is on).
- **The year is unchanged:** the prizes add no stones or crowns, so `npm run unlock-pace` is as below.

## The late growth and the reach

The curve's growth past stretch 5 is eased from x1.1 to **x1.08** a stretch (`ROAD_CURVE.late`); nothing before stage 51 changes.
`node tools/long-road/reach.mjs`, 12 saves a cell, 4 tries a stretch (the median stage reached, the range in brackets):

| Level | Castle none (rank 0) | Half (rank 21) | Maxed (rank 36) | Design (rank under 15 / 15 to 30 / 30 up) |
| --- | --- | --- | --- | --- |
| 30 | 49 (49 to 59) | 69 (59 to 79) | 59 (59 to 79) | 40 to 48 / 45 to 50 / 50 |
| 40 | 49 (49 to 59) | 69 (69 to 89) | 79 (79 to 89) | 50 to 55 / 55 to 60 / 60 |
| 60 | 79 (49 to 79) | 79 (79 to 119) | 119 (59 to 139) | 70 to 75 / 75 to 80 / 80 |
| 80 | 94 (79 to 109) | 109 (109 to 119) | 139 (119 to 149) | — / 90 to 100 / 100 to 120 |
| 100 | 109 (79 to 119) | 139 (139 to 139) | 169 (144 to 169) | |
| 100, every talent | 149 (139 to 159) | **159 (159 to 169)** | **199 (199 to 199)** | — / 130 to 170 / 180 to 250 |

Against slice 1 (4 saves a cell, x1.1): level 100 with every talent went from 119 / 159 / 159 to 149 / 159 / 199, so the top castle now
reaches the design's 180 to 250 and half built stays in its 130 to 170. The x1.08 runs at 8 saves had given 149 / 164 / 199, so the row
holds. The early rows (the curve to stretch 5 is unchanged) differ from slice 1's only by noise: the saves' shuffles still move a cell by
a stretch or two, which is why the ranges are given. A top castle at level 60 or 80 (rank 36 by day 69 or 130) is out of the pace's
reach and reads high; the cells a player meets (the half column, then the top with talents) sit in the design's ranges.

## The year

`npm run unlock-pace` with the road's reach points from the half column above (`ROAD_REACH`: day 26 stage 49, 69 79, 130 109, 191 159,
365 170):

| | Stones a year | Road waystones | Heroes 10 / 15 / 20 / 30 / 40 / 45 (median day) |
| --- | --- | --- | --- |
| Without the road (`--no-road`) | 3,114 | — | 12 / 36 / 70 / 149 / 256 / 316 |
| With the road | 3,138 | 222 (7%) | 12 / 28 / 63 / 141 / 238 / 301 |

The road's waystones pay 222 stones where the old endless mode's (the Last Stand's, STAND-GONE) moved stones paid about 205; the year is 0.8% richer, as slice 1's was.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test` (the full suite), with `test/long-road-map.test.ts` (new, 8 tests: the stretches shown, the road climbing inside the
  scroll and its bands, the bands' armies, lands and pieces clear of the road, the marks and waystone states, the camera's limits and the
  home view, taps at any zoom, the line under the map, the paintings' drop-in and the build's serving of them) and `test/long-road.test.ts`
  (two new: the prizes at waystones 4 and 6, once ever, on the row and the card, the save's record; a save holding one, and a 0.755.0 save
  owed them). `test/codex-legends.test.ts` and `test/first-hour.test.ts` now expect Gravesong listed (it has a source again) and unlisted
  only with the road off.
- `node tools/long-road/map.mjs` (after `npm run web`) at 393x852, 360x780 and 412x915 into `docs/samples/long-road-2/`: the map with
  nothing walked, two waystones claimed, seven claimed with a run under way at stage 74, pinched in, a waystone picked and a boss tapped.
  It fails unless a pan moves the map, a pinch zooms it, the page does not scroll, the map's frames at rest stay under its cap, waystone
  1's line and choice read right, and setting out from it starts stretch 2 with its gold.
