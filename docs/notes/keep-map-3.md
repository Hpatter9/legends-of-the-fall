# KEEP-MAP 3: a more gothic castle that grows with every level

The owner, of the Castle tab: "The castle page works for me. Let's update it to make it more gothic, detailed and beautiful. I want the
border to expand when we add buildings to make it look like the town is growing. The upgrades need to make the upgraded buildings look
visually better. And as they all level up, the keep in the middle does too. The main thing is much more detail to the buildings."
Phases 1 and 2: `keep-map-1.md`, `keep-map-2.md`; the design: `docs/design/keep-map.md`.

## What changed

- **A gothic kit** (`tools/keep-map/blender/build.py`, "the gothic kit"): pointed windows with a stone frame, a mullion and a pointed
  head (`tracery`); rose windows (`rose`); spires with crockets climbing their edges and a finial, gilt at the grandest (`spire`);
  pinnacles; flying buttresses (`flying`); oak doors in a pointed arch, banded and studded with iron, gilt at the top level
  (`carved_door`); heraldic banners with a stripe and a lozenge (`heraldry`); jettied timber storeys with posts, rails and braces
  (`jettied`); stained glass (`stained`: cells of red, blue, gold and green, glowing faintly by day and brightly at dusk); old cracked
  render (`cracked`); a darker, weathered thatch; a duller copper.
- **One look a level** (the owner's "the upgrades need to make the upgraded buildings look visually better"): 49 looks in all (the
  Treasury 5, the Barracks 7, the Armoury 7, the Stable 5, the Library 5, the Mage Tower 7, the Chapel 3, the Smithy 3, the Watchtower
  3, the Hall of Legends 4). Every building climbs the same ladder (`civic`): a timber and plaster hall under thatch; stone below a
  jettied timber storey under tile; a stone hall with tracery, dormers and slate; dressed stone with buttresses and a corner tower with
  its spire; and the grandest, with a wing, flying buttresses, pinnacles along the ridge, gilt and heraldry. Every level is also a
  little wider and taller, with a banner and a light more, and each building's own things grow with it (the Treasury's chests and its
  gold dome, the Library's garden, rose window and copper dome, the Barracks' training yard and dummies, the Armoury's racks and tower,
  the Stable's paddock, hay and cupola, the Mage Tower climbing a storey a level to a floating crystal, the Chapel from a bell-cote to a
  bell tower to twin crocketed spires with a rose window, the Smithy's forges and chimneys, the Watchtower from timber to stone to a
  spired, bannered tower, the Hall's columns and statues). `lookOf(level, top)` is the level's look.
- **The keep levels up with the town** (`keepLookOf`): six stages by the castle's rank (every building's level added) as a share of
  the most it can be (so new levels never break it): a tower-house with a timber hall; turrets and a great hall; a donjon of four
  towers; a gothic chapel wing with a rose window and buttresses; spires and pinnacles; the great citadel, its central spire crocketed
  and gilt, hung with heraldry.
- **The town grows** (the owner's "make it look like the town is growing"): the wall pushes out as before and the town inside comes with
  it; now twelve kinds of outskirt (cottages with fences, hay and a tree, and crofts of strip fields with a shed; `out-<k>`) stand in a
  belt just outside the wall as it stands (`outskirtsShown`, `OUTSKIRT_BELT`, from 240 places in `KEEP_OUTSKIRTS`). As the wall moves
  out those are taken in, the town inside takes their place, and new outskirts stand further out. The countryside's trees and fields
  keep back from the largest wall to leave them room.
- **A fault mended:** a castle with nothing built drew no wall and no streets (the map laid them only when the plots changed); the
  first reading now always lays them.
- **The director's notes on the look round:** the sun raised so shadows are about half as long, the thatch weathered darker, and the
  dusk's light lifted so the stone reads at phone size.

## The cost

- Rendering here (Cycles on this container's four CPU cores, 48 samples): about 18 minutes for the day set and 18 for the dusk set.
- Download: 206 pictures (138 before), 3.4 MB in all (2.6 MB before), WebP, every one listed for offline play. The new pictures are
  the extra looks (49 buildings' looks and six keeps, from 30 and three) and the twelve outskirts, by day and at dusk.
- On the phone: nothing new is held beyond the pictures drawn (one look a building, the keep's stage, the outskirts in view), and the
  ground is still one canvas of 1536 x 2304. Measured by `node tools/keep-map/check.mjs` (`docs/samples/keep-map-3/results.json`):
  30 frames a second at rest, a frame drawn in 0.2 to 0.5 ms (median; 1 ms at most at the 90th percentile), the longest gap between
  two frames 19 to 37 ms, the canvas at two device pixels a CSS pixel at most.

## Checks

- `npm run typecheck`, `npm run web`, the full `npm test` (0 failures).
- `node tools/keep-map/check.mjs` at 393x852, 360x780 and 412x915 (reduced motion), a fresh save and an old one, with a dusk
  screenshot of each. It now pins the map's hours to day before it checks (it failed when run after 18:00 by the machine's clock).
- Before and after at 393x852 (`node tools/keep-map/shots.mjs`), a new castle, a mid one and a fully built one, by day and at dusk:
  `docs/samples/keep-map-3/before-*.jpg` (main at 0.661.0) and `after-*.jpg`. The look round: `look-*.jpg`.
