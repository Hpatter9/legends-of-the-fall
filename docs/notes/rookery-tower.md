# ROOKERY-TOWER: the Rookery as a raven tower

The owner's call: "A real rookery tower: a painted raven tower room: perches, cages, a window to the night sky, ravens flying out of
it, instead of the war-table map." The Rookery's tab and a draw's stage are now one room, the top loft of the raven tower. Only the look
and the staging change. The draw is still made and saved before any of it plays, and every rule and word of it is as RAVENS left it
(`docs/notes/ravens-2.md`): the order (`drawOrder`), the times (`flightPlan`), the lost raven (`lostOf`, flavour only), the letters in
each hero's voice, the hero who answers home last with its token and then its arrival, Starfall, single and ten-raven draws, the costs.

## The design

### The room

One tall painting for an upright phone, 1024 x 1536, in three layers so a raven can pass behind the window's frame and in front of the
sky:

1. **The sky** (`sky`): the night sky and the lands beyond, seen through the window. A moon, stars, and the horizon the ravens fly to.
2. **The wall** (`wall`): the loft's back wall with the tall arched window cut out of it (transparent), the perches fixed to it either
   side of the window and the beam under it, nesting holes, sconces.
3. **The foreground** (`fore`): the letter desk across the foot of the room (inkwell, quill, wax, candles, letters waiting) and a cage
   hung from the rafters.

A raven out in the sky is drawn between the sky and the wall, so the window's frame hides it as it should. In the room it is drawn over
all three, with the desk's letter and the seal.

Where things stand is data (`src/rookeryTowerRules.ts`, shares of the painting), and the paintings are asked for to that plan:

| Thing | Where (share of the painting) |
| --- | --- |
| The rafters, kept calm (the tab's title and ledger lie over them) | the top 13% |
| The window's opening | x 27% to 73%, y 14% to 47% (an arch) |
| The horizon in the window | y 36% to 41% |
| Ten perches | three up each side of the window (x 18.5% and 81.5%; y 27%, 38%, 49%), four along the beam under it (y 56%) |
| The sill, an eleventh place | the middle of the window's sill |
| The desk and its letter | y 68% to 96%, the letter at (50%, 79%) |

The room is laid to cover its box, top and centre kept, never losing more than 12% off a side (every perch stays in view). A draw's stage shows the whole room through the seal and the flight; as the
first reply lands the box eases to its place over the reports and shows the room's upper part (the window and the perches), the desk
below the fold. This is the map's own move (RAVENS 2c), and the reports under it are unchanged.

### The room at rest (the Rookery's tab, and a draw's results once it is told)

Eleven ravens are at home: ten on the perches and one on the sill. They shift and preen, each on its own time. The candles on the desk
and the sconces gutter, the stars twinkle, the moon's light breathes in the window. With reduced motion nothing moves; a hidden page
costs nothing (the life is the stylesheet's, a few small pieces moved by the compositor: ALIVE's rules, without a canvas to paint).
The tab's title, ledger, corner buttons, the Summoner's plaque and the two send buttons are as they were, laid over the room.

### A draw, beat by beat

| The map flight (RAVENS 2) | The tower |
| --- | --- |
| The king's seal falls and is pressed into wax at the keep, in the middle of the map | A letter lies on the desk; the seal falls and is pressed into its wax there, and glows (the same times: `SEAL_MS`) |
| A raven a pull leaves the keep, a moment apart, and flies a curved path to its hero's land | A raven a pull drops from its perch, a moment apart (`OUT_GAP`), swoops low over the desk for its letter, and flies out through the window, growing small against the sky towards its hero's land on the horizon (`OUT_MS`) |
| The land's name is inked on the map as its raven gets there | A glint lights over that land on the horizon as its raven reaches it, and stays while it is away. A draw that flies to three lands or fewer names each beside its glint; a larger one shows the glints alone |
| A lost outrider (a draw of ten, about one in three) flies out with the others and fades before its land | The raven on the sill is the outrider: it leaves last and fades out in the sky short of its land. Its place on the sill stays empty, and the line is told among the replies as before |
| The ravens come home one after another in `drawOrder`'s order; each landing adds its hero's report under the map | Each grows out of its glint, comes in through the window and lands on its own perch with its letter (`BACK_MS`, `BACK_GAP`); each landing adds or updates its hero's report under the room, the same rows and words |
| A hero who answers comes home last, its raven glowing gold with its token | The same raven, gold, its token at its feet on the perch |
| The map eases from the whole stage to its place over the reports as the first reply lands | The room does the same, to its upper part |
| Skip brings every raven home at once; reduced motion has no flight, every reply in at once | The same: Skip puts every raven on its perch with its letter; with reduced motion the ravens never leave, the letters are simply there |
| Starfall worn: the seal's burst, the ravens' glow and trail, a burst a reply | The same pieces on the same beats |
| Then each hero's arrival (`earnedArrival`), and the screen comes back | Unchanged |

### Art

The room's three layers and a raven lifting off and landing are new paintings (`docs/notes/rookery-tower-art-prompts.md`, rows in
`docs/art-needed.md`). The ravens flying, perched and carrying a letter, the seal's press and the letters are RAVENS stage 4's requests
already; the tower loads them at the same names. Until each lands a stand-in shows: the room's layers composed from paintings the game
has (`tools/rookery-tower/standin.py`), the drawn raven, the quest board's seal and letter.

## What was built

- `src/rookeryTowerRules.ts` (pure): the room's plan (`WINDOW`, `SKY_BOX`, `HORIZON`, `PERCHES`, `SILL`, `DESK_LETTER`, `FLAMES`, `UPPER`);
  each raven's place at home (`homeOf`, `homeSpot`, `facesLeft`); each land on the horizon (`horizonOf`, across the window as the land
  lies across the war table's map); where a raven is at a moment of the flight (`towerRavenAt`: its place, size, heading, how much it
  shows, whether it is in the room or out in the sky, and its pose); when the desk's letter goes (`letterGoneAt`); the room laid in a
  box (`roomFit`, `upperFit`, `onScreen`); and each resident's own time at rest (`restOf`, a hash, never `Math.random`).
- `src/rookeryTowerView.ts`, `TowerRoom`: the three layers, the stars, the moon's light, the candle flames, the desk's letter, eleven
  ravens and the glints. A raven is restyled only when something about it changes; it is moved between the sky's holder (under the wall)
  and the room's (over everything) as it passes the window.
- `src/rookeryTower.css`: the room and all its life. Transforms and opacity only, no blend modes, one shadow a raven.
- `src/rookeryView.ts`, `RookeryFlight`: the same class, loop, `hold`, `skip` and hooks as RAVENS 2, drawing the plan in a `TowerRoom`
  in place of the map. `flightPlan`, `lostOf`, `landedBy` and `reportsOf` are untouched, and so are the reports' rows and words.
  `warmRookery` now warms the room's three layers, the letter and the seal.
- `src/hall.ts`: the Rookery's tab is the same room at rest, in place of the sanctum's painting and its canvas loop. The room starts
  under the title's plate; its life rests while another tab shows (`.resting`). The Summoner stands by the desk, as the Eidolon chains
  need him.
- `src/rookeryRules.ts`: the map's own sums went with the map (`ravenAt`, `mapFit`, `bigScale`, `LOST_AT`).
- `build.mjs`: the room's layers are copied to `ui/rookery-tower/` and listed for the service worker; so, now, is everything under
  `src/art/ravens/` (served as `ravens/<name>`, which RAVENS stage 3 and 4 already ask for by address but the build never copied), and
  the page is told which raven sheets are in (`__RAVEN_ART__`).

### The stand-ins, and how the paintings drop in

`tools/rookery-tower/standin.py` composes the three layers from paintings the game has, to the plan: the Battle Overlook's valley turned
to night for the lands, its stone laid in courses for the wall, the war table's oak, inkwell, quill and candles for the desk, the quest
board's sealed letters; the moon, stars, timber and the cage are drawn by the tool. They are real files at the names the page loads
(`src/art/rookery-tower/{sky,wall,fore}.webp`), so there is one path through the code.

When the owner's paintings land in `art-source/rookery-tower/`, `python3 tools/rookery-tower/pack.py` writes them over the stand-ins and
checks them against the plan (the window open, the wall solid round it, the desk under the letter); `test/rookery-tower.test.ts` holds
the same. The raven sheets (`raven-perch`, `raven-fly`, `raven-letter` from RAVENS stage 4, `raven-lift` from this request) are picked
up by name once they are in `src/art/ravens/`; until then the perched and flying ravens are drawn birds. The sheet path has not been
seen with real art yet: whoever wires the sheets should look at a draw once.

RAVENS' flat `rookery.png` backdrop (its tenth prompt) is withdrawn for the layered room.

### Smoothness (SUMMON-SMOOTH)

`node tools/summon-smooth/measure.mjs --runs 2`, 393x852, the CPU throttled 4x, the whole flight watched without Skip. "Before" is
0.791.0's map flight, measured the same hour on the same machine.

| | Before (the map) | After (the tower) |
| --- | --- | --- |
| Ten, the draw: frames at the 95th percentile | 17 ms | 17 ms |
| Ten, the draw: worst frame (its first, the stage laid) | 217 to 267 ms | 233 to 317 ms |
| Ten, the draw: frames over 33 ms | 4 to 5 of 414 | 6 to 9 of about 400 |
| Ten, the arrivals: frames over 33 ms; worst | 2 to 3; 83 to 117 ms | 2 to 5; 150 to 183 ms |
| One, the draw: 95th percentile; worst; over 33 ms | 17 ms; 50 to 67 ms; 1 | 17 ms; 83 to 100 ms; 2 to 6 |

The tower is a little heavier than the map: the same at the 95th percentile, a few more frames over 33 ms. Where they fall (a probe of
two more runs): the stage's first frame, one as the first ravens turn for home, and one as each report lands with its portrait, which
the map flight had too. Taking the blend modes off the candle and moon light and the ravens down to one shadow did not move the
numbers, so they are the page's work at those beats, not the room's effects. The arrivals' code is unchanged; their spread is the
measure's.

### Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- rookery ravens summon-flip summon-smooth credits-now store-credits ui-standard cool-run`: 66 pass. `test/rookery-tower.test.ts`
  is new (the plan, the places at home, the horizon, a raven through a draw, a ten with its outrider, reduced motion, the room at each
  phone, the layers' files against the plan). `test/rookery.test.ts` lost the map's tests (the path over the map, `mapFit`, `bigScale`);
  its tests of the draw's rules are as they were. `test/ravens-starfall.test.ts`, `test/summon-flip.test.ts` and `test/ravens-art.test.ts`
  were told the new class names and that RAVENS now asks for nine paintings.
- `node tools/rookery-tower/shots.mjs`: the room at 393x852, 360x780 and 412x915 (at rest, the seal, out, away, home, told, a single,
  a lucky single's token), failing on a raven off the room, a missing layer, a missing reply or lost line, or a page error. Clean.
- `node tools/rookery-tower/clip.mjs --reduced`: the two clips, and a ten-raven draw with motion reduced (no raven in the air, nothing
  of the room moving).
- `node tools/credits-now/audit.mjs`: every asset file has a credit (the stand-ins' is "The raven tower's room" in `CREDITS.md`).

Samples (this branch only): `docs/samples/rookery-tower/` has `ten.mp4`, `single.mp4`, the shots named above and `reduced-*.jpg`.

### Left for later, and things to know

- The stand-in has no painted cages in the room beyond the one hung from the rafters, and its wall is rough; the prompts ask for the
  real thing.
- The results screen behind the room (`#gacha`) still has the old sanctum painting under its dark wash; `src/art/hall/sanctum.png` and
  `SCENE_LIFE.sanctum` are otherwise no longer drawn by the tab. They can go, or the wash can take the tower's wall, once the paintings
  are in.
- `tools/sanctum-checks.mjs` and a few older shot tools look for the tab's old canvas; they were already stale (they call the hall's
  altar show, gone since RAVENS 2b) and are left as the record of their own work. `tools/ravens/rookery.mjs` was told the box's new
  class name only; `tools/rookery-tower/shots.mjs` is the tower's own.
- Starfall is worn on the same beats (the seal's burst, the ravens' glow and their trail in the air, a burst a reply); it was checked by
  its test, not by a shot.
- In the tab the corner's Shop and Odds buttons lie over the wall beside the window's point and touch the top left perch's raven.
