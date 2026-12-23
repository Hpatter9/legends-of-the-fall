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

The owner's paintings, made to this plan (`docs/notes/rookery-tower-art-prompts.md`, `docs/notes/ravens-art-prompts.md`). They are in: see
"The paintings, wired in" below.

## What was built

- `src/rookeryTowerRules.ts` (pure): the room's plan (`WINDOW`, `SKY_BOX`, `HORIZON`, `PERCHES`, `SILL`, `DESK_LETTER`, `FLAMES`, `UPPER`);
  each raven's place at home (`homeOf`, `homeSpot`, `facesLeft`); each land on the horizon (`horizonOf`, across the window as the land
  lies across the war table's map); where a raven is at a moment of the flight (`towerRavenAt`: its place, size, heading, how much it
  shows, whether it is in the room or out in the sky, and its pose); when the desk's letter goes (`letterGoneAt`); the room laid in a
  box (`roomFit`, `upperFit`, `onScreen`); and each resident's own time at rest (`restOf`, a hash, never `Math.random`).
- `src/rookeryTowerView.ts`, `TowerRoom`: the layers, the stars, the moon's light, the candle flames, the desk's letter, the glints, and
  the eleven ravens on two canvases of their own (one under the wall, one over everything).
- `src/rookeryTower.css`: the room and all its life. Transforms and opacity only, no blend modes.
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

## The paintings, wired in

The owner's four paintings of the tower and nine of the ravens replaced every stand-in, the drawn birds and `standin.py` with them.

**The room** (`tools/rookery-tower/pack.py`). Where things stand was measured on the paintings, and `test/rookery-tower.test.ts` holds it:
painted wood under every raven's feet and stone over it, a dark bare wick under each desk flame, a painted flame at each wall candle.

- The desk's candles have bare wicks: the page draws a flame on each. The wall's have their flames painted: only their light gutters.
- `heavens.webp` is the sky's upper part, thinning out over the far hills. It drifts a little (70 s there and back) over the still sky, so
  the moon, the stars and the clouds move behind the arch and the lands do not. The volcano's glow breathes.
- The cage is a picture of its own (`cage.webp`), hung by `cageAt`: whole inside the box, clear of the ledger and its button on the tab,
  its foot over the topmost raven. It sways on its chain.
- The Summoner stands behind the desk's left end.
- With the room's upper part over the reports, the desk's flames are put out, or their tips would stand there without their candles.
- The results screen's backdrop is the tower's wall under its dark wash, in place of the old sanctum.

**The ravens** (`tools/ravens/cut.py`). The take-off, the flight and the flight with a letter are cut by one window, so a bird keeps its
size and place from sheet to sheet; the perched one is painted larger, and the page evens them. A raven lifts off with `raven-lift` played
once, and lands with it played backwards. At rest it sits, looks about, ruffles and now and then caws.

**The seal** is the painted press: the wax, the king's ring down, lifted, the crowned raven left (`sealFrame`), on the letter folded once.

**The letters.** The open letter's scribbled writing is painted out from the paper round it, and the paper made into a sheet torn on every
side (`letter-paper.webp`), stretched as a nine-part frame. Our own words lie on it: a reply in a draw's report, a hero's Letters on its
card, and its answer as it arrives. The broken seal lies on a card's newest letter and on the answer.

**The tokens and the far figures** are one a class, thirteen to a strip (`tokens.webp`, `silhouettes.webp`, `RAVEN_CLASSES`), not a file a
hero: two files to fetch and keep offline in place of 83.

**The Heroes field's horizon** (`src/heroField.ts`). The hills of far fires lie along the plain's far edge (`layHills`, `hillTiles`), their
near ground thinning into the plain. Each hero still to answer is its class's painted figure by the painted fire, with the painted raven.
The field no longer fetches a hero's own sheet to make its silhouette. Two heroes of one class now have one outline; the words under them
and their cards tell them apart.

`src/art/ravens/` and `src/art/rookery-tower/` are about 1 MB together, all listed for offline play.

**Drawn on two canvases.** With the paintings in, each raven as a page element cost a draw too much on the throttled phone (52 to 64
frames over 33 ms), whichever way its wings were stepped: eleven moving layers over full-size pictures. So the room draws its ravens
itself, as an Eidolon's call draws its pieces: those out in the sky on a canvas under the wall, those in the room on one over everything
(`TowerRoom.draw`), by the flight's own loop. At rest they are looked at five times a second and drawn only when one stirs. The glow of an
answer and of Starfall is made once a sheet. Through a flight the large soft lights and the sky's drift hold still.

Measured on a ten-raven draw alone, 393x852, CPU x4, by turns with `claude/next-808` (117ad342, the map), three runs each:

| | The map | The painted tower |
| --- | --- | --- |
| Frames over 33 ms | 18, 19, 18 | 24, 19, 17 |
| 95th percentile | 50, 50, 50 ms | 67, 50, 33 ms |
| Worst (its first, the stage laid) | 217, 200, 133 ms | 267, 250, 283 ms |

The two are level through the flight; the tower's first frame is a little longer. (The figures under "Smoothness" below are an earlier
day's, on a build whose every number was lower.)

### After the merge: the last crystals, the letters, the first frame

- **The last crystals.** The Rookery's tab (plain and lit) and the results page's two send buttons still wore the summoning crystal. Each
  keeps its painted brass ring and has the owner's ravens dark against the owner's moon inside it (`tools/ravens/medals.py`). Every
  picture under `src/art/ui/buttons/` and `sweep/` and the Treasury's packs was looked at: no other crystal stands for ravens.
  (`src/art/ui/ic-stone.png` is a blue one, but nothing draws it.)
- **The waiting letters** are cut off the desk's painting (`notes.webp`, the bare wood under them from beside them) and laid by
  `notesAt`: where they were painted on a draw's stage; on the tab in the middle of the desk, whole, over the send buttons; put away if
  the Summoner's plaque leaves no room.
- **The first frame** of a draw made three things on the spot. (1) The portraits' sheets of the "Nearest to joining" row were decoded for
  a row hidden behind the stage: it is drawn as the draw is told. (2) The results' backdrop scaled a second full wall: it is a small
  picture with its wash (`backdrop.webp`). (3) The room was made and its paintings decoded: it is made as the Rookery opens
  (`readyRoom`, `takeRoom`). Laying the paintings on canvases was tried and thrown away: each became a layer of its own, and a flight had
  four times the slow frames. What is left of it is the browser styling the results page as it shows.

By turns with 117ad342 (the map, before the paintings), 393x852, CPU x4, two runs each:

| | Before the paintings | Now |
| --- | --- | --- |
| Ten ravens: worst (first) frame; frames over 33 ms | 133 to 217 ms; 18 to 19 (three runs, above) | 200, 217 ms; 17, 17 |
| One raven: worst frame; frames over 33 ms | 200, 250 ms; 10, 11 | 200, 183 ms; 11, 7 |
| Heroes field at rest: frame mean; 95th percentile | 55, 52 ms; 83, 83 ms | 47, 52 ms; 67, 83 ms |
| Heroes field dragged: frame mean; 95th percentile | 53, 58 ms; 167, 183 ms | 55, 52 ms; 133, 133 ms |
| Heroes field: pictures held; its canvases | 14.2 MB; 9.2 MB | 26.3 MB; 11.3 MB |

(`tools/hero-field/perf.mjs --owned 6 --seconds 4`, 64 far heroes on the screen.) The field is as quick as it was, and holds about 14 MB
more.

### Smoothness (SUMMON-SMOOTH)

The numbers of the stand-in room, before the paintings: `node tools/summon-smooth/measure.mjs --runs 2`, 393x852, the CPU throttled 4x, the whole flight watched without Skip. "Before" is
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
- `node tools/credits-now/audit.mjs`: every asset file has a credit ("The raven tower's room and the ravens" in `CREDITS.md`).

Samples (this branch only): `docs/samples/rookery-tower/` has `ten.mp4`, `single.mp4`, the shots named above and `reduced-*.jpg`.

### Left for later, and things to know

- `src/art/hall/sanctum.png` and `SCENE_LIFE.sanctum` are still used by the painted films (`paintedArt.ts`), no longer by the Rookery.
- `tools/sanctum-checks.mjs` and a few older shot tools look for the tab's old canvas; they were already stale and are left as the record
  of their own work.
- In the tab the corner's Shop and Odds buttons lie over the wall beside the window's point.
