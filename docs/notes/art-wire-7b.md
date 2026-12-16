# ART-WIRE-7: the Dealer, the medals, the castle gates, the opening and the White Werewolf

(Named `art-wire-7b` because `docs/notes/art-wire-7.md` and `docs/samples/art-wire-7/` were already taken by an older wiring of the same
number, the Assault's holds; this job's work lives under `art-wire-7b` and its tool under `tools/art-wire-7/`.)

Four accepted art branches are merged into `claude/art-wire-7` from main 0.745.0. Each touches only `art-source/`. Every picture below is
the owner's painting, cut, resized and converted only, never repainted. No version bump.

| PR | Art (`art-source/`) | Packed to | Where it shows |
|---|---|---|---|
| #884 `art/loose-ends` | `shop/gloaming-dealer.png` (360x360) | `src/art/shop/gloaming-dealer.webp` (`tools/shop/import-shop-art.py`, now from this file) | Hester's stall on the Dealer's day: his tab and the stall's head, in place of the flat code-drawn stand-in |
| #884 | `ui/achievement-medals.png` (1024x512, 4x2) | `src/art/ui/release/achievement-medal-<theme>.webp`, eight, 128 px tall (`tools/art-wire-7/cut.py`) | The Achievements page: each row wears its own theme's medal (`src/achievementMedalRules.ts`), greyed until earned as before |
| #883 `art/castle-gates` | `castle-gates/gate-buildings.png` (1536x512, three) | `src/art/castle-remake/{sanctum,heroHall,shrine}.webp`, 480 px (`cut.py`) | Each building's card, its gate card ("Not yet built", greyed) and its "stands" card; and on the Castle map (below) |
| #882 `art/first-hour-2` | `first-hour-2/opening-backdrop.png` (1024x2048) | `src/art/first-hour/opening-backdrop.webp`, 720x1440 (`cut.py`) | Behind the title card, the king pick and the starter pick, in place of the pixel gate (`starter-backdrop.webp`, removed) |
| #882 | `first-hour-2/summon-dais.png` (512x192) | `src/art/first-hour/summon-dais.webp` (`cut.py`) | Under the new hero on the summoning's reveal; the hero now stands a little higher, on its top face, clear of the name plate; the plain ring it replaces no longer shows |
| #869 `art/foe-hires-army` | `foe-hires/werewolf_white.png` (2508x900) | `src/art/units/hires/werewolf_white.png` (`tools/foe-hires/pack.py`, now in `ACCEPTED`) | The White Werewolf on the board at twice the density |

## The White Werewolf: check.py passes it

`python3 tools/foe-hires/check.py werewolf_white` reports:

```
werewolf_white  PASS  shape 0.72 (worst 0.62, mirrored 0.41)  feet 177/177  body 116/116  colour 11  soft 0.0%  specks 0
```

The third try fixed what the second came back with: the walk's cels 7 to 11 are now in the one look of the rest, with crisp edges (no half
see-through pixels: "soft 0.0%"). By eye on the contact sheet, every row is one wolf. The last sheet sent back is now wired in, so all 26
foe sheets painted again are on the board (`test/foe-hires-wire.test.ts` now checks that).

## The Castle map: the paintings, not the stand-ins

I tried the three paintings on the Blender-rendered map (`GATE_ON_MAP`, `keepMapView.ts` `gatePainting`):

- the Sanctum and the Hall of Heroes on their fixed spots either side of the keep;
- the Shrine on its plot.

Each stands on its box's foot, fitted to the box, in place of its stand-in render (the Library's for the Sanctum, the Chapel's for the
Shrine, the old Hall's).

They sit well: the same three-quarter view from above, the light from the upper left, the footing on the ground, at every zoom. They
are a touch more finely painted than the rendered buildings round them, but not out of place. Each is also far closer to what it is than
the stand-in was.

So the map uses them (`GATE_ON_MAP = { on: true }`). Turning that to `false` brings back the stand-ins (`ART_STAND_IN`), which stay as the
fallback until a painting has loaded. The shots:

- `castle-<w>`: the map as it opens;
- `castleNear-<w>`: zoomed in on the west side (the Sanctum, the Shrine);
- `castleEast-<w>`: the east side (the Hall of Heroes).

## Offline, and game.js

- **The building paintings** are served by URL as `ui/castle/<site>.webp`. `build.mjs` copies all of `src/art/castle-remake/` and
  lists each in the service worker's files.
- **The medals** are in `ui/release/`, which `build.mjs` copies and lists in the same way.
- **The backdrop** (112 KB) and the dais (32 KB) are imported. Each is over the small-art limit, so the build writes them as files beside
  game.js and lists them, as every imported picture is. They are not data URLs, so game.js does not grow. The old pixel gate (105 KB) is
  gone.
- **The White Werewolf's sheet** is lossless WebP beside game.js, as every hires sheet is.

## Done in the lists

- **`docs/art-needed.md`:** the six rows are out of the list and into Done, with their prompts taken out of "The prompts". No request is
  open now. The prompts stay in their notes.
- **`CREDITS.md`:** a section for this wiring. The foe-hires line names the third try. The release line no longer names the pixel gate.
- **The in-app Credits page** (`src/data/credits.ts`): its art made for the game now names the opening backdrop, the castle's buildings
  (the Sanctum, the Hall of Heroes and the Eidolon Shrine), Hester's visitors and the Gloaming Dealer, the achievement medals and the
  summoning's dais.

## Tests

- **`test/art-wire-7.test.ts`:**
  - every achievement has one of the eight medals, and every medal is worn;
  - the three gate paintings exist, are served under `ui/castle/` and are listed for offline play;
  - the backdrop and the dais are where the pages look, and the pixel gate is gone.
- **`test/foe-hires-wire.test.ts`:** brought in line with the change. The White Werewolf, once "sent back", is now wired in.

What ran:

- `npm run typecheck` and `npm run web`.
- The related tests (foe-hires, achievements, castle-gates, keep-map, castle, store-credits, summon, starter, title, king pick,
  first-hour, the stall, the traders, art).
- The full `npm test`: 3958 tests, all passing.

## Shots

All shots are in `docs/samples/art-wire-7b/`, at 393x852, 360x780 and 412x915.

`node tools/art-wire-7/shots.mjs [393 360 412] [--only=a,b]` takes:

- the title card (`title`) and the king pick (`kingPick`), on a new save;
- a lucky summon's reveal, the new hero on the dais (`reveal`);
- Hester's stall with the Dealer, on his Gloaming tab (`dealer`);
- the Achievements page (`achievements`);
- the three buildings' cards (`sanctum`, `heroHall`, `shrine`);
- the shut cards (`shutSanctum`, `shutShrine`) and the "stands" card (`standsHall`);
- the Castle map (`castle`, `castleNear`, `castleEast`).

The White Werewolf in a fight is FOE-HIRES's own tool, with a scene added for a wave that has him (`whiteWolf`, the Beast Packs' wave 2;
wave 4 has none):

```
SIZES=393,360,412 OUT=docs/samples/art-wire-7b node tools/foe-hires/wire-shots.mjs werewolf whiteWolf
```

It writes `werewolf-whiteWolf-<w>.webp`, and `werewolf-zoom-whiteWolf-werewolf_white.webp` up close.

That tool now closes the one-time "Each feature has its building" card CASTLE-GATES shows an old save on its first load. That card stood
over the camp, so no fight began.
