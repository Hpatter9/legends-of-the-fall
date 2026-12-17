# RAVENS 4: the art

Stage 4 of RAVENS (`docs/design/ravens.md`): summoning is now ravens sent to heroes, and the Summoning Sanctum is the Rookery. This stage
makes the Rookery's building, the ravens' currency icon and the prompts for the paintings still to come. Stages 2 (the Rookery screen)
and 3 (the Heroes screen) are on their own branches; this one keeps to stage 4's files, with two small exceptions, both for the map's
circling ravens (below).

## The Rookery on the keep map

`g_sanctum` in `tools/keep-map/blender/build.py` is the Rookery now (the site and its pieces keep the name `sanctum`, so nothing else
changes). It stands west of the keep, the Hall of Heroes' twin:

- a tall square rook tower of dark stone with buttressed corners and pinnacles, rising in three stages, each a little narrower, with a
  string course between;
- rows of nesting holes with sills on its faces; corbelled ledges with straw nests and ravens on them; timber perches jutting from the top
  stage with ravens on them, one with its wings half open;
- an open timber loft at the top lit by lanterns, under a steep slate cap with gilt crests and a raven for a weathervane;
- the keeper's lodge at its foot under slate, with its chimney; a lantern either side of the door; black banners with a gilt lozenge;
  two ravens on the forecourt;
- **the ravens circling** over the tower: the map's life (`ravens` in `KEEP_FX`). It is drawn by `KeepMapView.life` from `ravenFlock`
  (`src/keepMapRules.ts`, pure): four birds on a wide, flat loop, each at its own speed and height, their wings beating. It holds still
  with motion reduced. These two files are the KEEP-MAP's, not on the design note's list, and the change is the director's ask: a
  `ravens` case in `life` and the pure rule beside the map's others.

It has one level, so one look. It is square, dark and roosting where the Mage Tower is round, pale and blue. It was rendered by day and
at dusk (the loft and windows lit, the lanterns and the door's fires lighting it) with the painterly finish (`post.py`).

A raven is a piece of the kit (`raven(x, y, z, rot, s, wings)`), with `raven` (black feathers) and `nest` (straw) materials. Its wings
and tail are flattened balls: thin boxes rendered pale at the map's size.

## The ravens' currency icon

The currency was the summoning stone's purple gem. It is now a raven with a sealed letter in its beak, rendered in Blender from code
(`tools/ravens/icon/build.py`): wings spread, a heavy beak, feathers with a fine grain, an envelope of old paper with a red wax seal. It is
lit warm from the front with a violet rim behind, so the currency keeps the old stone's colour and is still known at a glance.
`tools/ravens/icon/pack.py` outlines it in the ART-SWEEP icons' dark ink and writes it under the old files' names, so every place that
showed the stone shows the raven with no change of code:

- `src/art/ui/sweep/stone.webp`, 64 x 64: the small icon in lines, prices and cards (`ICONS.stones`, `sweepImg('stone')`);
- `src/art/ui/buttons/stones.webp`, 96 x 96: the top bar's medallion, its painted gold ring kept and the gem inside replaced by the raven on
  a deep violet night (it is not on the design note's list; it is the same currency's icon).

The render is kept as `art-source/ravens/raven-icon.png`.

## The paintings to come

`docs/notes/ravens-art-prompts.md` has ten prompts, one fenced prompt per sheet, copied in full into `docs/art-needed.md` (priority 1,
branch `art/ravens`):

1. the ravens in flight;
2. perched;
3. carrying a letter;
4. the king's seal pressed into wax;
5. the letters, sealed and opened;
6. a token for each class;
7. the horizon of far campfires;
8. a far campfire;
9. a silhouette for each class;
10. the Rookery inside.

`tools/ravens/cut.py` cuts each painting, as it lands, into the files stages 2 and 3 load by name (`src/art/ravens/`), and skips one not
painted yet. It was tried on stand-in sheets: 90 files.

- **The design note's names:** `raven-fly`, `raven-perch`, `raven-letter`, `seal-king`, `letter-sealed`, `letter-open`,
  `tokens/<kind>`, `horizon` and `campfire-far`.
- **Three new names, for the director to pass to stages 2 and 3:**
  - `seal-press.webp`: the press as six frames; `seal-king.webp` is its last frame.
  - `silhouettes/<class>.webp`: a hero still to answer, by its class.
  - `rookery.webp`: the Rookery screen's backdrop in place of `src/art/hall/sanctum.png`.
- **The tokens:** painted one a class (thirteen) and cut to every hero of the class, so `tokenFile(kind)` finds a file for all 70. The
  cutter's class list is checked against `classOf`.
- **The service worker:** the files go in its `FILES` with the stage that first loads them (the design note's rule), so this stage adds
  none.

## Checks

- `test/ravens-art.test.ts`:
  - the Rookery's render, by day and at dusk, is a tower, and its ravens are recorded;
  - the flock's flight, and that it holds still with motion reduced;
  - the icon at both sizes, a raven and not the violet gem;
  - every painting's prompt at the loaded names, ten outputs, each copied into the art list, and the list's row;
  - the cutter's classes cover all 70 heroes, each once, by the game's `classOf`.
- `npm run typecheck`, `npm run web` and the full `npm test` (3757 tests, 0 failures).
  `test/keep-map.test.ts`'s list of the life's kinds gained `ravens`.
- `node tools/keep-map/shots.mjs --castles mid --mid` at 393x852, 360x780 and 412x915, by day and at dusk:
  `docs/samples/ravens-4/rookery-*.jpg`. Its close-up shots now wait only for what the frame asked for (`want`), not for the whole
  queue cut ahead in idle time. At dusk, with the life drawn every frame, the page did not reach that queue's end within 90 s.
- `node tools/keep-map/check.mjs` at the three phones: every step passes (the map's cost as before: 30 frames a second at rest, a frame
  drawn in 0.3 ms median) up to its last, a tap on a walking hero opening its sheet. That step fails on the base branch too
  (`claude/ravens-1`, "tapping knight opens its sheet"), so it is not this change's; left for the director.
- `docs/samples/ravens-4/montage.jpg`: the Sanctum before, the Rookery by day and at dusk, the Mage Tower beside it, the icon before and
  after at its two sizes, and the Rookery on the map.

## The cost

- The game's download is 11 KB more. The Rookery's two pictures replace the Sanctum's (`sanctum.webp` 19 KB to 25 KB,
  `sanctum-dusk.webp` 15 KB to 20 KB). The icon's two replace the gem's under the same names (`stone.webp` 2.3 KB to 2.1 KB,
  `stones.webp` 5.2 KB to 5.3 KB).
- Not shipped: the icon's render, `art-source/ravens/raven-icon.png` (190 KB).
- Rendering here (Cycles, four CPU cores): the Rookery about 20 s by day and 30 s at dusk, the icon about a minute.
