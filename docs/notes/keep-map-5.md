# KEEP-MAP 5: the three painted buildings rendered, and every level its own look

The owner's list: "Remake the 3 castle buildings that are currently art into [rendered] versions so they work like the others. Also, the
castle buildings should look different when upgraded." Phases 1 to 4: `keep-map-1.md` to `keep-map-4.md`.

## The three

Every building on the Castle map is rendered in Blender from code (`tools/keep-map/blender/build.py`), except three that ART-WIRE-7 put on
the map as the owner's flat paintings (`GATE_ART`, `ui/castle/<site>.webp`): the **Hall of Heroes**, the **Summoning Sanctum** and the
**Eidolon Shrine** (the three CASTLE-GATES buildings). A painting is lit its own way, takes no dusk, carries no life and sits on the map
like a sticker. Now:

- **The Hall of Heroes** stands as its render (`heroes-hall`, HERO-FIELD 2's gothic hall: corner towers with gilt spires and pennants, a
  marble porch, a rose window, braziers and four bronze heroes on a flagged forecourt), which was built but hidden behind the painting.
- **The Summoning Sanctum** (`g_sanctum`, the piece `sanctum`, on its spot west of the keep, the Hall's twin): an eight-sided rotunda of
  pale stone on a stepped dais under a green copper dome, a pillar of blue light rising from its oculus, pointed windows lit blue,
  buttresses with pinnacles, a gilt door under a copper gable with a rune over it, standing stones with glowing runes round the dais,
  blue braziers and the summoning circle glowing on the flags before it.
- **The Eidolon Shrine** (`g_shrine`, `b-shrine-0`, on a plot): an open canopy of dark stone on four piers under a crocketed slate spire
  with a gilt finial, the War Horn in gold on its altar beneath, a violet banner, and round it in a half ring the six Eidolons' obelisks,
  each crowned with its own flame (fire, ice, stone, lightning, light, shadow), on a stepped round platform with braziers at its way.

Each is rendered by day and at dusk (lights in the flames and windows), with the painterly finish (`post.py`) and its life recorded
(`KEEP_FX`: pennants, fires). The map draws them as it draws every piece (`KeepMapView.piece`); the painting path (`gatePainting`,
`GATE_ON_MAP`) is gone from the map, and `ART_STAND_IN` is empty (no building borrows another's look). The paintings stay on the
buildings' cards and their build rows, where they are pictures, not pieces of the map. The three have one level each (`costs` of length
one), so one look each.

## The audit: which levels looked alike

Every building had one look a level since KEEP-MAP 3 (`lookOf`), but some steps were too small to see at the map's size. Read from the
renders side by side at one scale (`docs/samples/keep-map-5/levels-before.jpg`):

| Building | Levels | Before | Why |
| --- | --- | --- | --- |
| Barracks | 7 | 1 = 2 (a banner more), 4 = 5 (near the same) | `civic`'s five stages spread over seven levels: two pairs fell on one stage |
| Reliquary (Armoury) | 7 | 1 = 2, 4 = 5 | the same |
| Mage Tower | 7 | 4 to 7 alike (a storey taller each, a thin white crystal at 7) | only its height grew past level 4 |
| Mentors' Lodge (Hall of Legends) | 4 | 1 = 2 (a column more), 3 = 4 (a ball on the ridge) | the same marble temple a level |
| Treasury, Stable, Library | 5 | each level its own stage | fine; the top level gains the new crown below |
| Chapel, Watchtower | 3 | clearly different | fine |
| Hall of Heroes, Sanctum, Shrine | 1 | flat paintings | the three above |

## What changed

- **A ladder for `civic`** (`LADDER`): each level's stage set out by hand, so no two levels share one. A seven-level building's second
  looks of a stage are their own: level 2 the timber hall on a stone foot with a lean-to annex under red tile and lanterns at the door;
  level 5 the gothic hall with a square tower porch over its door, crenellated, bannered and with a pennant, braziers before it.
- **The top level's crown** for every `civic` building: a gilt cresting along the ridge (`cresting`) and tall braziers by the door
  (`brazier`), with the wing, flying buttresses, pinnacles and gilt door it had.
- **The Mage Tower**: glowing blue rune bands round its top storey from level 5 (one a level), a ring of six standing stones lit blue
  round its foot from level 6, and at the top a great floating crystal in a ring of motes (it was a small white box).
- **The Mentors' Lodge**: a different roof each level (marble, slate, red tile, green copper); from level 2 a gilt frieze and banners,
  from 3 two side pavilions, at 4 a gilt dome, cresting, pinnacles and braziers.
- New kit pieces and materials: `brazier`, `cresting`; `rune` (a soft blue glow that keeps its colour; the old `glow` washes to white),
  the six flames (`ice`, `violet`, `holy`, `storm`, `earth`, with `fire`) and `dark` stone.
- `tools/keep-map/montage.py` draws every building's levels side by side at one scale; `tools/keep-map/shots.mjs` now closes any card
  over the map before a shot, has the gate buildings standing in its mid and full castles (no Smithy, which brought up its pay-back card),
  and takes `--mid` (the keep with the Hall and the Sanctum either side).

## Checks

- `test/keep-map-5.test.ts`: the three have renders by day and at dusk and the map draws no painting; every building on the map has one
  look a level, no two levels share a picture, and each level looks clearly unlike the one before: both stood on one ground at the map's
  one scale and shrunk eight times, their colours must differ by 9 on average by day and 6 at dusk (darker, so its steps measure
  smaller). The old pictures fail it (the Barracks' levels 4 and 5 measure 6 by day, the Mage Tower's steps 4 to 6 at dusk).
- The Mage Tower's steps measured about 8 by day before, all growth; it was given more (above, and a walled yard round its foot from
  level 2, its second turret at 4, gilt bands on the spire and blue braziers at 5, front flying buttresses at 6) until each step
  measured over 10. The Reliquary's top level gained a gilt dome on a drum and a glowing relic case to clear the bar.
- `npm run typecheck`, `npm run web`, the full `npm test` (3733 tests, 0 failures).
- `node tools/keep-map/check.mjs` at 393x852, 360x780 and 412x915, a new castle and an old one: passes (`check-results.json`), 30 frames a
  second at rest, a frame drawn in 0.3 to 0.5 ms (median). It failed on main as it stood: a notice and then the Castle's word of advice
  came up over the map and caught the keep's tap; it now closes them first.
- `node tools/keep-map/shots.mjs --castles mid,max --mid` before (main at 0.764.0) and after, at the three phones.

## The samples (`docs/samples/keep-map-5/`)

- `levels-before.jpg`, `levels-after.jpg`, `levels-after-dusk.jpg`: every building's levels side by side at one scale
  (`python3 tools/keep-map/montage.py`).
- `map-before-after.jpg`: the map before and after, the full castle by day and at dusk and a mid one; `before-*-mid.jpg` and
  `after-*-mid-<width>.jpg` the shots it was made from.

## The cost

- Rendering here (Cycles, four CPU cores, 48 samples, Blender 5.3 as a Python module): every building, day set about 12 minutes, dusk
  about 10. The unchanged pieces came out byte for byte as before; the walls, ground and keep were not rendered again.
- Download: 212 pictures (208 before); 6.66 MB in all, 132 KB more than before: 73 KB the four new pictures (the Sanctum and the Shrine,
  by day and at dusk), the rest the levels redrawn. `build.mjs` lists the folder for offline play, so the new files are cached.
