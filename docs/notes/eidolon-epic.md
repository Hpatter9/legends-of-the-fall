# EIDOLON-EPIC: the six Eidolons' calls, redone

The owner: each Eidolon's call more interesting and varied, its impacts powerful and epic, but clean: no pile of overlapping effects.
Each effect should fit the move (smoke where the ground smoulders, cold steam off ice, heat shimmer over flames, dust where a blow or a
creature lands). The painted art that shows first stays. After it the animated Eidolon comes on screen and performs its attack. The
creatures' motions are painted strips (ChatGPT, from `docs/notes/eidolon-epic-art-prompts.md`); the attack's effects are rendered in
Blender. Branch `claude/eidolon-epic`. Batch 1 is Askel and the shared machinery; batch 2 is Aurelan and Nivra.

**The director's calls after batch 1:**
- Both sim changes are approved: the next-tick hits, and Askel's aim in the order and the log.
- Askel's burn lies on his scorched cone, drawn low.
- A new call drops the old staged show (sigil, pillar, cracks).
- The worst frame is to be at or under today's by the end.
- Vaelkhar's painting pass is to be shortened so his call fits 10 s.

## The strike's shapes (the sim: `src/sim/eidolonShapes.ts`)

Each Eidolon's strike now has a shape. The shape is a multiplier on the strike's old share of full health (`SHARE`: an ordinary foe
1, an elite or mid-boss 0.65, a last boss 0.45...), worked out from where the foes stand as the horn is blown. No fight stream is drawn
from. Behind `EIDOLON_SHAPES` (on); off, the strike is the old one.

| Eidolon | Shape | Numbers (`SHAPE`) |
| --- | --- | --- |
| Askel | a cone from where he stands: in it ×1, outside ×0.6 | half-angle 35° |
| Aurelan | a column on the foe nearest their middle, strongest at its heart | ×1.15 within a tile, then 0.08 less a tile, never under ×0.7 |
| Nivra | two hits: the wave (×0.45 inside the ring, ×0.3 outside), then on the next tick the shatter (×0.6 inside only); the freeze after the last | ring 5 tiles out each way |
| Voltara | a cage (a box round the foes' middle, at most 6 tiles a side): inside ×1, outside ×0.55 | |
| Gorm | a fault line (of eight ways, the one with most foes) from a tile and a half in front of the foes: on it ×1.1 and launched (stunned 1.2 s), the rest ×0.75 | within a tile of the line |
| Vaelkhar | every foe ×1, and those left standing held by the chains 1.5 s | |

- **More than one hit.** The first hit lands at once. Each later hit lands on the next tick (`EidolonFight.next`, `tickEidolon`), with
  an `eidolon` event of phase `hit`. The rider and any holds come after the last hit.
- **Askel's aim.** His cone is aimed by the page: from the side of the screen he stands on, turned back into the board's tiles. A
  board is seen from a corner and may be turned, so its own sides are not the screen's. The aim rides in the order and the fight's
  log (`EidolonAim`, `keptAim`: two decimal places), so a fight replays it. A call with no aim (the balance tools) takes the side of
  the board whose cone holds more foes (`askelApex`).
- Old saves are not touched: nothing new is saved. No recorded fight has an Eidolon in it, so no hash changed.
- Tests: `test/eidolon-epic.test.ts` (each shape, the two hits, the holds, the aim's replay, the switch).
  `test/eidolons.test.ts` reads the base shares with the switch off; its Nivra rider check steps one tick more for the shatter.

### Askel's burn on the scorched cone (batch 2)

His rider's burning ground used to cover "the foes' half": the rows nearest the foes' edge, laid edge to edge. Once the foes have marched
forward, those rows are where the heroes stand. Now it lies on the ground his torrent scorched: the board's tiles in his cone within two
tiles of a foe (`coneGround`, shared with the page's scorch). Its 3x3 patches never overlap (`burnCentres`).

Laid where the foes stand, it is under them far more often, so each tick burns `RIDER.CONE_BURN` (0.47) of the old. The fight draws
each patch as one low flame at its middle (`Fx.smoulder`, the `ground-fire` sheet); the call's scorch and smoke carry the rest.
`--burn --aimed` measures it: the burn takes 66 of the foes' health a fight against 69 before (0.96). The heroes' +15% attack is
unchanged.

### Power: before and after (`node tools/eidolon-epic/power.mjs`)

Each fight is set up twice from one seed: the nine armies, four waves each (wave 3, the middle, the mid-boss and the last), six seeds,
and the call made at the start and again 4 s in. That is 432 fights an Eidolon. The party is the recruits (knight, paladin, archer,
warlock, cleric), all at level 30. The Eidolon is called once with the old strike and once with the new. "Took" is the health the
strike took, as a share of the foes' health on the board. "Felled" is the share of foes it felled. "Boss" is the share a boss or
elite lost. "Won" is the fight played out.

| Eidolon | took old → new | ratio | felled | boss | won | hero hp left | fight s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Askel (page-like aims, `--aimed`) | 82.3% → 80.6% | 0.98 | 86.6 → 83.8% | 53.4 → 51.3% | 53.0 → 51.8% | 48.0 → 46.8% | 11.6 → 12.0 |
| Nivra | 82.3 → 82.9 | 1.01 | 86.6 → 86.3 | 53.4 → 55.6 | 51.8 → 53.0 | 47.4 → 48.2 | 12.0 → 12.3 |
| Aurelan | 82.3 → 83.9 | 1.02 | 86.6 → 79.0 | 53.4 → 58.6 | 51.5 → 52.7 | 47.3 → 47.4 | 12.2 → 11.6 |
| Voltara | 82.3 → 80.9 | 0.98 | 86.6 → 84.5 | 53.4 → 51.7 | 52.4 → 51.5 | 48.4 → 47.8 | 11.7 → 12.2 |
| Gorm | 82.3 → 82.7 | 1.00 | 86.6 → 79.7 | 53.4 → 57.2 | 54.5 → 54.2 | 49.7 → 49.1 | 13.2 → 13.9 |
| Vaelkhar | 82.3 → 82.3 | 1.00 | 86.6 → 86.6 | 53.4 → 53.4 | 51.8 → 52.1 | 47.4 → 47.8 | 12.2 → 11.8 |

With `--aimed`, Askel is aimed as the page aims him: from the screen's side with more room, three tiles across. That is narrower than
the board-side cone, so his cone was widened to 35° and the outside share raised to 0.6, which brings him back to 0.98.
Aurelan and Gorm fell fewer ordinary foes (the edges and the quake leave them low) and hit bosses harder; the health taken and the
fights won stay level.

## The page (Askel, batch 1)

- `src/eidolonEpicRules.ts` (pure): each new call's beats (`ASKEL`, `epicTimes`) and its moment times (`epicMoment`), so the camera,
  the skip, the freeze and FREEZE-FIX's deadlines work on it as on any call. It also has the stand-in creature's pose by time
  (`askelPose`), the places (`askelGeo`), the trail, the torrent's reach and the effect sheets (`EPIC_SHEETS`).
- `src/eidolonEpic.ts` (`EpicRun`): draws a show as pieces on the call's canvases (EIDOLON-SMOOTH 2: no element a strip). The scorch
  is laid on the board's own ground under the fighters, three tiles a frame.
- `src/eidolonCall.ts`: an Eidolon in `EPIC_IDS` keeps the horn, the sigil, the pillar and the painting's pass. From the painting's exit
  the new show plays instead of the sprite, the runs and the staged blow. It frames the creature's ground and the foes together
  (`epicFrame`) and holds the frame until the fight runs again. The freeze lands on the hit (`epicBeat`), with a soft flash of the
  element.
- `ground` in the call's options (`main.ts`): a point of the ground, fractional and off the board too.

**Askel, 6.8 s in full** (the painting's pass 0.4 to 1.7 s, then the show):

| ms after the painting goes | beat |
| --- | --- |
| 0 to 950 | sprints across the screen from the far side, a trail of low flames catching behind him |
| 950 to 1400 | skids (dust), turns to face the foes |
| 1400 to 2150 | rears up, the fire gathering at his jaws |
| 2150 to 2410 | drops onto his forepaws (dust); the torrent pours out and reaches across the foes; **the hit** at 2410 (a 140 ms freeze, a shake) |
| 2410 to 3250 | the torrent holds; the cone's ground scorches as it reaches it; heat shimmer rises off it |
| 3250 to 4150 | the torrent stops; he turns and runs off the near side |
| to 4900 | the scorched cone smoulders, smoke curling off it, embers falling; the fight runs again |

The short call (Auto, or the setting off) plays the same beats at 0.6 of the pace, with no horn and no letterbox. With reduced motion
the creature fades in and out where it stands, the torrent shows on one frame, and there is no shake and no flash.

## The effects (Blender: `tools/blender-fx/eidolons/epic_parts.py`, `epic_finish.py`)

| Sheet | What | Frames | Bytes |
| --- | --- | --- | --- |
| `epic-flamejet` (+ `-glow`) | the flamethrower: one solid torrent, white-hot at the root, widening to a cone, a loop | 16 of 448 × 176 | 123,498 + 30,470 |
| `epic-shimmer` | heat haze: faint warm bands wavering up, a loop | 16 of 96 × 176 | 28,066 |
| `epic-dust` | a puff of dust where feet skid or strike, or something lands (shared) | 14 of 176 × 104 | 20,222 |
| `epic-smoulder` | a thin wisp of smoke curling off burnt ground, a loop (shared) | 16 of 64 × 160 | 10,416 |

**212,672 bytes added** (0.21 MB), in `src/art/eidolons/fx/`, which `build.mjs` already copies and lists in the service worker's
`FILES`. Askel's existing staged sheets (the tile fire, the scorch, the embers) are reused.

## Performance (`node tools/eidolon-smooth/measure.mjs --picks askel`)

These are throttled four times, on the software renderer, at 393 × 852, one run each. Before is `origin/main` (0.678.0).

| | call: mean frame | 95th | worst | pieces on the page at most |
| --- | --- | --- | --- | --- |
| before (two runs) | 141 / 153 ms | 217 / 217 | 450 / 467 | 77 |
| after (last two runs) | 118 / 116 ms | 200 / 183 | 517 / 500 | 28 |

The worst frame lands at the painting's pass in both builds. Batch 1 does not change the pass; the 30 to 50 ms over today's worst is
within the run-to-run spread seen (450 to 583). A heavier spike, first seen before the two fixes below, was cut by:
- laying the scorch a few tiles a frame;
- bringing the painting down to its drawn size once (`warmFigure`);
- drawing each effect sheet once, small, while the heroes are placed.

## Checked so far

`npm run typecheck`; `npm test -- eidolon freeze-fix relics-3 vaelkhar-heart horn` (144 pass); `npm run web`;
`tools/eidolon-epic/shots.mjs` and `strip.py`. Askel's call at 393 × 852 is in `docs/samples/eidolon-epic/askel-393-strip.webp`: no
page errors, no missing files, no sideways overflow.

## Batch 2: Aurelan and Nivra

**Aurelan, 7.5 s in full** (ms after the painting goes):

| ms | beat |
| --- | --- |
| 0 to 900 | walks in calmly from the side of the screen over the foes |
| 900 to 1750 | crouches and leaps over the field in a long arc; lands on the far side (dust) |
| 1750 to 2050 | turns to face the foes |
| 2050 to 2700 | the sun on his brow kindles and blazes |
| 2700 to 3050 | rears and slams his forefeet down (dust) |
| 3000 to 3400 | a thread of light falls on the foes' middle and swells into the column; its wave races out over the ground; **the hit** at 3400 (a 120 ms freeze, a shake) |
| 3800 to 5300 | the screen goes to blinding white (with reduced motion, a soft fade to at most half) and comes back; the lion is gone, and the ground round the column's foot smoulders |

**Nivra, 7.1 s in full:**

| ms | beat |
| --- | --- |
| 0 to 1100 | slithers in from the side, waves running through her |
| 1100 to 1850 | snaps round, coils, and whips her tail down on the foes' middle |
| 1900 | **the first hit**: the screen shakes; the ice wave races out to the ring |
| 2150 to 2600 | the ring's jagged walls burst up, five tiles out every way, cold steam off them |
| 2700 to 3150 | she leaps up off the top of the screen |
| 3500 to 3750 | she dives straight down onto the ring's middle; **the second hit** at 3750: an eruption of ice, every wall shattering outward from the middle, a harder shake |
| to 5400 | sheets of ice on the foes' ground, cold steam curling off them |

- **Two hits on the page.** The call's beats are the show's hits (`epicHits`). At a later hit the call lets one tick through
  (`releasing`), and the sim's `hit` event holds the fight again. The show plays on, unpaused.
- **Each call's ground.** `EPIC_GROUND` says whose ground decal a call lays: Aurelan's smoulders as Askel's burnt ground does; Nivra's is
  her own sheets of ice.
- **The camera** keeps the creature's places in its frame with the foes (`standPoints`). Aurelan lands a quarter of the screen in, so a
  closer frame does not cut him off.

### The effects (Blender, `epic_parts.py`)

| Sheet | What | Frames | Bytes |
| --- | --- | --- | --- |
| `epic-column` (+ glow) | the column of light: a thread falls, swells to full width, burns on (frames 8 to 15 loop); a white core, a body with threads, a soft sheath | 16 of 176 × 512 | 67,170 + 13,210 |
| `epic-lightwave` (+ glow) | its wave: a thin bright front with dimmer bands trailing, racing out past five tiles | 14 of 480 × 272 | 71,400 + 30,776 |
| `epic-emblem` (+ glow) | the sun on his brow kindling, its rays turning | 12 of 96 × 96 | 7,484 + 4,156 |
| `epic-icewave` | Nivra's wave: a frost ring racing out, crystals standing up behind its front | 14 of 480 × 272 | 78,970 |
| `epic-icewall` | a piece of the ring's wall: jagged spires bursting up and standing (frames 6 to 11 loop) | 12 of 96 × 176 | 13,206 |
| `epic-iceshatter` | the wall breaking: shards thrown up and out, mist | 12 of 176 × 208 | 12,100 |
| `epic-iceburst` | the dive's eruption: a cold white core, spires driven up, shards thrown wide | 16 of 288 × 320 | 50,174 |
| `epic-steam` | cold steam curling up off ice, a loop | 16 of 72 × 160 | 7,108 |

Each sheet now has its own 32-colour palette, so fire, light and ice don't share one. All fourteen sheets together come to **639,864
bytes** (0.64 MB; batch 2's sheets add about 0.36 MB, and re-finishing Askel's on their own palettes added about 0.07 MB).

### Performance (`measure.mjs`, 4 times throttled, software renderer, 393 × 852; before is `origin/main`)

| | call: mean | 95th | worst | pieces at most |
| --- | --- | --- | --- | --- |
| Aurelan before / after | 115 / 103 ms | 183 / 167 | 450 / 500 | 84 / 30 |
| Nivra before / after | 116 / 106 ms | 167 / 183 | 500 / 467 | 84 / 30 |

In both builds the worst frame falls at about the same moment of the call (8 to 10 s of the throttled wall clock). It is still to
be named with `--trace`, and to be brought under today's before the end.

Samples: `docs/samples/eidolon-epic/<id>-<393|360|412>-strip.webp`.

## Batch 3: Voltara and Gorm

**Voltara, 7.6 s in full** (ms after the painting goes):

| ms | beat |
| --- | --- |
| 0 to 1200 | strides in with a clockwork step (a stride, a held tick) and plants her staff (a jolt, dust) |
| 1350 to 2130 | four brass coil-pylons hammer into the cage's corners one at a time, nearest her first, each with a clank and a puff of dust; then they hum |
| 2450 to 3300 | arcs leap pylon to pylon round the cage; the field darkens a shade (`charge`, `.ecShade`) and static motes rise in it |
| 2900 to 3550 | she lifts her staff; the colossal bolt falls into it (3300); she drives it down; **the hit** at 3550: the cage discharges, at its middle and at every pylon |
| 3550 on | the pylons smoke; fern burns on the ground under the foes in the cage; sparks crawl and die |
| 4200 to 5700 | she winds the key on her back (two ratcheting twists) and walks off the way she came |

**Gorm, 7.6 s in full:**

| ms | beat |
| --- | --- |
| 0 to 1500 | the ground trembles (a light shake); a mound heaves up and he rises out of it, the stones grinding into place, dust pouring off |
| 1750, 2250 | two heavy steps towards the foes, each with a thud, a shake and a burst of dust |
| 2450 to 3000 | raises his hammer, a held moment, and slams (dust; the hardest shake of the six) |
| 3040 on | the fault breaks open tile by tile along the sim's line (`gormLine`), racing away from him. A pillar bursts up under each foe on it, and on every third tile between, one after another, throwing gravel. **The hit** at 3080. The foes on the line are thrown up off their pillars and dropped with a puff of dust (`UnitView.toss`, looks only: the sim holds them for the launch's 1.2 s) |
| 4300 on | he crumbles into rubble that settles; the pillars sink; grit falls |

- **A fighter thrown up** (`UnitView.toss`, the call's `toss` option in `main.ts`): px over its own ground, set from the show's clock
  (`tossOf`: up fast, a hang, down by 700 ms) and put back to 0 when the show is dropped.
- **Voltara's ground** is her fern burn (`FERN`, a decal of its own: white-hot branches cooling to a dark scar). Gorm's is his own
  broken ground (`STAGED.gorm.scorch`). `EPIC_GROUND` now names the decal sheet itself.

### The effects (Blender, `epic_parts.py`)

| Sheet | What | Frames | Bytes |
| --- | --- | --- | --- |
| `epic-pylon` | a brass coil-pylon: dropping, hammered in, humming (6 to 13 loop) | 14 of 80 × 208 | 6,230 |
| `epic-arc` (+ glow) | an arc leaping across, stretched pylon to pylon, a loop | 8 of 256 × 64 | 6,592 + 4,922 |
| `epic-bolt` (+ glow) | the colossal bolt: forming from the sky down, blazing with forks, thinning | 10 of 160 × 560 | 32,892 + 19,124 |
| `epic-sparks` (+ glow) | small sparks crawling along the ground, a loop | 10 of 96 × 56 | small |
| `epic-motes` (+ glow) | static motes rising, a loop | 12 of 160 × 224 | 1,338 + 5,858 |
| `epic-discharge` (+ glow) | forks thrown out from a small blue-white core | 10 of 224 × 224 | 12,164 + 6,116 |
| `epic-fern` | on the ground: a lightning-fern burn, cooling and fading | 8 of 88 × 48 | 9,390 |
| `epic-mound` | the mound heaving up, boulders grinding up out of it, dust | 14 of 224 × 176 | 18,870 |
| `epic-gpillar` | a stone pillar bursting up, gravel thrown, standing, sinking back | 16 of 128 × 288 | 18,652 |
| `epic-gravel` | gravel thrown up off a blow and falling | 10 of 128 × 128 | 1,588 |
| `epic-grit` | grit falling, a loop | 12 of 128 × 192 | 8,646 |
| `epic-crumble` | the titan's stones tumbling into a heap and settling, dust rolling out | 16 of 224 × 224 | 31,642 |

All the epic sheets together now come to **826,442 bytes** (0.83 MB).

### Performance (`measure.mjs`, 4 times throttled, software renderer, 393 × 852; before is `origin/main`)

| | call: mean | 95th | worst | pieces at most |
| --- | --- | --- | --- | --- |
| Voltara before / after | 124 / 91 ms | 183 / 150 | 583 / 500 | 108 / 29 |
| Gorm before / after | 110 / 90 ms | 183 / 167 | 483 / 433 | 83 / 29 |

Both are under today's on every count.

Damage: the shapes are batch 1's (Voltara 0.98, Gorm 1.00 of today's strike; see the table above).

## Batch 4: Vaelkhar, the Shadow Hunt

His painting crosses quicker (`PASS_OF`: 0.3 to 1.3 s), so his whole call is **8.95 s**, under the ten (the director's call).

| ms after the painting goes | beat |
| --- | --- |
| 0 to 900 | the light goes: the field drops to deep violet night (`nightOf`, `.ecNight`); each foe in its own cold spotlight; a low hum, a slow heartbeat |
| 1000 to 2300 | foe after foe, nearest him first (`chainAt`): its shadow smokes, a black chain coils up out of it and pins it with a snap and a puff of black mist |
| 2500 to 3500 | two huge violet eyes open high behind the foes; his head slides forward out of the black (only the head and neck: `headFigure`, the top of his painting fading into the dark); the roar: one shake, the spotlights flicker, a ring of dust and black mist blowing out |
| 4000 to 4700 | he draws breath, violet light gathering in his throat, the chains taut and glowing; one torrent of black fire down onto the chained foes; each foe bursts in black flame where it stands, nearest first; **the hit** at 4700 |
| 5200 to 7000 | the chains crumble to ash and drift up; his head sinks back, the eyes closing last; the sun returns slowly; a scorched black ring under each foe, violet embers rising |
| after | for the rider's 10 s each foe he burnt trails a thin purple wisp from its shadow (the sim's `eidolonWisp` mark, `Fx.wisp`; a look, nothing more) |

His sheets (Blender): `spot`, `chain`, `darkpuff`, `eyes` (+ glow), `mistring`, `voidglow` (+ glow), `blackfire`, `blackburst`,
`ash`, and the decal `darkring`. The eyes in the dark give way to his painted eyes while his head is out, and come back as it sinks.

| Vaelkhar, `measure.mjs` | call: mean | 95th | worst | pieces at most |
| --- | --- | --- | --- | --- |
| before / after | 132 / 103 ms | 217 / 167 | 533 / 483 | 86 / 29 |

## The worst frame, settled

Askel's and Aurelan's worst frames were the two over today's. The longest piece of each, traced (`--trace`), is the compositor
reading the board's WebGL picture back (`GLES2::ReadPixels` under a commit) on the software renderer. It falls in the painting's pass,
which this work does not change, and it swings 100 ms from one run to the next on the same build. Measured three times each:

| | today (`origin/main`) | the new call |
| --- | --- | --- |
| Askel, worst frame | 450, 467, 467, 533 | 467, 450, 483 |
| Aurelan, worst frame | 450, 567, 550 | 500, 500, 433 |

Both are at or under today's. Their mean and 95th-percentile frames are under today's in every run. Voltara, Gorm, Nivra and Vaelkhar
were under today's on every count.

## All six, in sum

| Eidolon | full call | strike's health taken (vs today) | pieces at most (today → new) |
| --- | --- | --- | --- |
| Askel | 6.8 s | 0.98 (page-like aims); his burn 0.96 | 77 → 28 |
| Aurelan | 7.5 s | 1.02 | 84 → 30 |
| Nivra | 7.1 s | 1.01 | 84 → 30 |
| Voltara | 7.6 s | 0.98 | 108 → 29 |
| Gorm | 7.6 s | 1.00 | 83 → 29 |
| Vaelkhar | 8.95 s | 1.00 | 86 → 29 |

- **Art:** the six creatures are their paintings, moved and posed by code, until the painted strips land. The prompts are in
  `eidolon-epic-art-prompts.md`, and `docs/art-needed.md` has the row.
- **Effects:** 45 Blender sheet files (33 effects and 12 glow sheets), **1,101,200 bytes** (1.1 MB), in `src/art/eidolons/fx/`, which the
  service worker's `FILES` lists.
- **Short call** (Auto, or the setting off): the same beats at 0.6 of the pace, with no horn and no letterbox
  (`docs/samples/eidolon-epic/<id>-short-strip.webp`).
- **Reduced motion:** the creature fades in and out where it stands, the effects hold a frame, and there is no shake. The white-out
  and the night are soft fades (`<id>-reduced-strip.webp`).
- **What is left of the old calls:** the horn and the painting's pass (its trail goes as the show starts). The old staged sheets
  (sigil, pillar, explosion, cracks) are no longer drawn by these calls. They stay in the game for now: the Pact Gallery and the
  cinematics read them, and Askel's show reuses his tile fire and embers.

## Checked (the finish)

- `npm run typecheck`.
- The full `npm test`: **3653 pass, 0 fail**.
- `npm run web`.
- `tools/eidolon-epic/shots.mjs` for all six at 393 × 852, 360 × 780 and 412 × 915, plus the short and reduced runs: no page errors, no
  missing files, no sideways overflow.
- `node tools/eidolon-epic/power.mjs --seeds 6 --aimed --burn` (the table above), and `tools/eidolon-smooth/measure.mjs` before and
  after for each.

## The finish, part 2: the painted strips and the director's last fixes

These came in while batch 4 was being finished (main 0.681.0 merged in).

### The owner's painted motion strips

The 30 strips (PR #775, `art-source/eidolon-epic/`, 35 MB of PNG) are packed by `tools/eidolon-epic/pack_strips.py` to
`src/art/eidolons/fx/motion-<id>-<beat>.webp`: each frame at three quarters of its size (192 px; Vaelkhar's 288; Nivra's tall leap and
dive 192 × 384), lossy WebP with alpha, **6,241,392 bytes** (6.2 MB). They are in the service worker's `FILES`, and they are warmed and
primed with their Eidolon.

- **`MOTIONS`** (`eidolonEpicRules.ts`) plays them beat by beat on each show's own clock, with each strip's key frames on the show's
  moments:
  - Askel's blast;
  - Aurelan's and Nivra's slams on frame 14;
  - Voltara's bolt on frames 11 to 16 and her drive on frame 20;
  - Gorm's steps on frames 9 and 21, and his hammer on frame 16.
- **`motionAt`** gives the strip and frame for a time. A segment is played once over its stretch or looped, then held on its last frame
  until the next. The Dragon King's breath holds its last nine frames, looping.
- **Mirroring:**
  - a side view (`travel`) is mirrored when the creature goes left;
  - a pose turned to the foes (`foes`, painted facing up and to the left) is mirrored when they stand to its right.
  - Nivra and Voltara now come in from the side nearer the foes' middle and pass it, so their painted turns face back to the foes.
- **Code movement:** the code poses still move the creature across the field (its x, y and the leaps' arcs), but no longer lean or
  squash it. A strip that rises or sinks in its own frame drops the pose's lift (`ground`). Nivra's tall leap and dive are drawn still,
  where she stands as each begins or ends (`anchor`).
- **Vaelkhar's head** is his strips, 1.05 times the head's width, behind and above the foes. Its last, dark frames fade with the night,
  so nothing is left over the day. The rendered eyes in the dark give way to the painted eyes strip.
- **The stand-in:** until a strip is decoded the creature's painting stands in for it, as before.

**Frames that read ghosted or smeared in the game**, for a redraw if wanted:

| Strip | Frames | What |
| --- | --- | --- |
| `aurelan-leap` | 21, 22 | motion-blurred: a soft second outline trailing the body |
| `aurelan-slam` | 8 to 11 | the rearing frames are smeared, the forelegs doubled |
| `nivra-leap-up` | 9 to 13, and 16 | a doubled, see-through body (a ghost of the coil beside her) |
| `askel-run-off` | 6, 7 | smeared through the wheel round: the turned pose ghosted under the new one |

### The director's fixes

- **Nothing covers a call.** A boss's change of form (its "PHASE 2" card, its line, the camera's push in on it) and its signature
  attack's cut-in ("Skullsplitter") are held while a call plays and shown once it is over. A fight that ends meanwhile drops them
  (`main.ts` `afterCall`).
- **The king on his disc** (main 0.681.0) fades out as a call begins and comes back once it is over (`kingField.root.alpha`), so he
  never stands in a strike.
- **Aurelan's column, whole on the screen.** The camera can't bring a column at the screen's edge to the middle without pulling the
  board's edge into view. So, as Askel's cone is, Aurelan's column and Nivra's slap are now aimed by the page: on the foe nearest the
  middle of the screen (`aimFor`), the aim riding in the order and the log. The strike's frame is centred on that point
  (`epicFrame`). The column is drawn at 0.85 of its old width and its wave at 0.72.
- **The column's numbers.** Aimed at the screen's middle, the column's centre is no longer always the foes' own middle. Its heart is
  widened to two tiles (`COLUMN_HEART` 2) at ×1.1 (`COLUMN_CORE`), so it fells about as many as before.

### Power, final (`node tools/eidolon-epic/power.mjs --seeds 6 --aimed --burn`; the aims as the page makes them)

| Eidolon | took old → new | ratio | felled | boss | won | hero hp | fight s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Askel | 82.3 → 80.6% | 0.98 | 86.6 → 83.8% | 53.4 → 51.3% | 53.0 → 51.8% | 48.0 → 46.8% | 11.6 → 12.0 |
| Nivra | 82.3 → 82.4% | 1.00 | 86.6 → 83.9% | 53.4 → 56.1% | 51.8 → 53.0% | 47.4 → 48.3% | 12.0 → 12.1 |
| Aurelan | 82.3 → 83.3% | 1.01 | 86.6 → 73.1% | 53.4 → 58.0% | 51.5 → 52.1% | 47.3 → 46.9% | 12.2 → 12.0 |
| Voltara | 82.3 → 80.9% | 0.98 | 86.6 → 84.5% | 53.4 → 51.7% | 52.4 → 51.5% | 48.4 → 47.8% | 11.7 → 12.2 |
| Gorm | 82.3 → 82.7% | 1.00 | 86.6 → 79.7% | 53.4 → 57.2% | 54.5 → 54.2% | 49.7 → 49.1% | 13.2 → 13.9 |
| Vaelkhar | 82.3 → 82.3% | 1.00 | 86.6 → 86.6% | 53.4 → 53.4% | 51.8 → 52.1% | 47.4 → 47.8% | 12.2 → 11.8 |

Askel's burn: 66 against 69 (0.96).

### Performance, final (with the painted strips; `measure.mjs`, 4 times throttled, 393 × 852)

| Eidolon | today: worst (runs) | new: worst (runs) | new mean / 95th | pieces at most |
| --- | --- | --- | --- | --- |
| Askel | 450, 467, 467, 533 | 450 | 104 / 167 | 28 |
| Aurelan | 450, 567, 550 | 417 | 109 / 200 | 30 |
| Nivra | 500, 450, 533 | 567, 417, 450 | 101–109 / 167–183 | 30 |
| Voltara | 583 | 500 | 98 / 167 | 29 |
| Gorm | 483 | 433 | 91 / 167 | 29 |
| Vaelkhar | 533 | 400 | 92 / 167 | 30 |

Nivra's first run had one heavier frame (567, early in the call, in the painting's pass). Her other two runs were 417 and 450, and
today's ran 450 to 533, so she is level with today's. The rest are at or under today's.

### Checked

- `npm run typecheck`.
- The full `npm test`: **3662 pass, 0 fail**.
- `npm run web`.
- `tools/eidolon-epic/shots.mjs`: all six at 393 × 852, 360 × 780 and 412 × 915, and their short and reduced-motion calls, with no page
  errors, no missing files and no sideways overflow.
- Samples: `docs/samples/eidolon-epic/<id>-<393|360|412|short|reduced>-strip.webp`.

## EIDOLON-EPIC 2: Vaelkhar's fire made black, and the redraws asked for

The director's follow-up (after 0.682): in the strips his fire still read as bright violet. "Dark dragon" is the owner's word.

- **The black fire is black.** `tools/blender-fx/eidolons/darkfire.py` recolours the torrent (`epic-blackfire.webp`) and the foes' bursts
  (`epic-blackburst.webp`): the flame near-black with a faint smoky swirl from the old light, a violet rim two pixels deep, and violet to pale
  lilac only in its brightest tenth (the hot core). The sheets in the game were recoloured once from the violet ones; `epic_finish.py` now calls
  `darken` on both parts itself (`DARK`), so a fresh Blender render comes out the same. Sizes barely move (134 → 124 KB, 14.7 → 14.6 KB).
- **The torrent is thicker.** Black fire at the sheet's own girth read as a thin stick where the violet did not, so it is drawn 1.9 times
  as thick, its length kept (`TORRENT_GIRTH` in `src/eidolonEpic.ts`).
- The violet light gathering in his throat (`voidglow`) and his eyes stay violet: they are the fire's core.
- **The worst frame** (`measure.mjs --picks vaelkhar`, 4 times throttled, 393 × 852, five runs): 417, 417, 433, 433, 383 ms; today's (before
  EIDOLON-EPIC) 533, 0.682's 400. Mean 90 to 99 ms, p95 150 to 167.
- The strips: `docs/samples/eidolon-epic/vaelkhar-dark-<size>.webp` at the three phones, 4.5 to 8.7 s.
- **Redraw prompts** for the four ghosted strips (aurelan-leap 21–22, aurelan-slam 8–11, nivra-leap-up 9–13 and 16, askel-run-off 6–7) are in
  `eidolon-epic-art-prompts.md`, "Redraws", on the branch `art/eidolon-epic-2`, with a row in `docs/art-needed.md`. Each redraws the whole
  strip with clean in-betweens; `tools/eidolon-epic/pack_strips.py` packs them again when they land.
## The clips (the owner's videos)

One clip a call, for the owner to watch each Eidolon's new call: `docs/samples/eidolon-epic/clips/<id>.mp4`, from the 0.682 build (bfee7e78).
A real fight (the Orc Warband's wave 15, the same party and seed as the photographs) at 393 × 852 and two device pixels, not throttled,
from half a second before the horn to a second after the call ends, at normal speed: H.264 at 30 frames a second, made to play on a phone.

They are filmed on the fight's own clock, not a screen recording: `node tools/eidolon-epic/shots.mjs --clip --picks <id>` steps the page
32 ms a frame and photographs each, so every frame is whole whatever the machine (a screen recording of the software renderer drops
frames); `sh tools/eidolon-epic/clip.sh <frames> <id> <out.mp4>` makes the MP4 (31.25 frames a second taken to 30).

The black fire (EIDOLON-EPIC 2) changes Vaelkhar's call, so his clip was filmed again from this branch; the other five are unchanged.

## EIDOLON-EPIC 3: the owner's notes on the clips

The owner watched the six clips and sent changes for all six (through the director). For all of them: no painted pass before the
creature, about twice the show's length with the time spent on beats that read, the fight held through it, the same power, the worst frame
held, no more pieces on the page.

- **No painted pass.** `epicMoment` gives the pass an empty stretch (`PASS` = `EXIT`, 420 ms after the horn; 0 in the short call), so the
  painting never crosses the screen and the creature comes on straight after the horn. The name card, which stamped in over the pass,
  stamps in as the creature comes on and shows the whole name for about two seconds (`.ecLayer.epic[data-stage='sprite']`).
- **The fight waits for the whole show.** It did already: the page holds the fight while a call plays (`EidolonCall.holds`) and lets one
  tick through for each of the strike's hits, so nothing in the sim (the riders' timers, foes walking or striking, the lives' revive timers)
  runs while the show does. The test plays each call through the page's loop at its own length and at 2.2 times it, then 120 ordinary ticks,
  and checks the two fights come out the same tick for tick and the call let through one tick a hit
  (`test/eidolon-epic.test.ts`, "a longer call does not change the fight").

### Askel (batch 1)

- **One crossing.** The pass is gone, so his sprint with the trail of fire is the one time he crosses the screen.
- **The flamethrower leaves his jaws.** His jaws are measured in each of the blast strip's 24 frames (`tools/eidolon-epic/mouth.py`, the
  tip of his upper jaw and the fire in his throat; smoothed over the loop) into `ASKEL_MOUTH`; the torrent is drawn from the frame's
  jaws each frame (`stripPoint`, mirrored with him), still turned on the foes' middle. It used to start from a fixed point in his chest.
- **The howl.** After the torrent stops he throws his head back and howls for two seconds, embers rising from his throat (`ASKEL.HOWL`
  to `HOWL_END`, the `wolfHowl` cue). It needs a painted strip: the prompt is `askel-howl` in `eidolon-epic-art-prompts.md` ("New strips"),
  on `art/eidolon-epic-2`, with a row in `docs/art-needed.md`. Until it lands the game holds his rear strip's last frame tipped back 13°
  about his feet (`HOWL_TIP`, a `hold` segment) with a new Blender plume of embers and little flames at his jaws (`epic_parts.py` `plume`,
  23 KB with its glow).
- **Twice as long.** The show is 10.6 s where it was 4.9 s (with the 1.7 s pass, the call was 6.6 s; now 11 s): a longer run (1.7 s), the
  turn (0.65 s), the rear (1.3 s, the fire gathering), the torrent (2.3 s), the howl (2 s), the run off (1.2 s). The strike's framing holds
  through the howl (its aftermath begins at `HOWL_END`), and the cone's smoke stays off his feet and is thinner, so it does not bury him.
- **Power:** `power.mjs --seeds 6 --aimed --burn --only askel`: the strike 0.98, the burn 0.96 (unchanged: the sim is not touched).
- **The worst frame** (`measure.mjs --picks askel`, 4 times throttled, 393 x 852, a run each, 0.683 and this build taken in turn): 0.683
  433, 517, 500, 433 ms; this build 433, 550, 467, 517, 500, 450. Mean frame 85 to 103 ms against 109 to 119, p95 133 to 167 against 183
  to 200; the page's pieces at their most 28 in both. The long frames are the software renderer reading back the board's picture
  (`GLES2::ReadPixels` in a commit, 300 ms and more), wherever in the call they fall; a call twice as long meets more of them.

### Aurelan (batch 2)

- **No painted intro**, and **twice as long** (the show 11.8 s where it was 5.8 s): the walk 1.9 s, the leap 1.4 s, the landing and turn
  1.1 s, the emblem's charge 1.4 s, the slam over 1.1 s (the slam strip's blow, frame 14, on `SLAM`: `SLAM_MS`). The column comes down and
  spreads at half the old pace (its sheet played over 2.2 s), its wave a little slower, and burns on for a second after the hit before the
  white-out.

### Nivra (batch 2)

- **No painted intro**, and **about twice as long** (10.4 s where it was 5.4 s): the slither 2 s, the coil and slap over 1.8 s, the
  ring's walls standing and glinting 1.7 s before she leaps, a held breath with her gone (0.8 s) before the dive.
- **Better ice.** The walls, their shattering and the dive's eruption are rendered in a new ice (`epic_parts.py` `shiny_ice`): deep clear
  blue where a face looks at the camera, a bright cold rim where it turns away, sharp highlights from a sky of bright bands mirrored in
  its facets (a reflective, metallic finish), faint veins, and a glint: a band of white light sweeping up and across the spires while they
  stand (the walls' looping frames, so it sweeps again and again).
- **A bigger splash** as she dives through the ring: `icesplash`, a crown of spray and glinting shards thrown up and out, a column of spray up
  the middle, frost mist rolling out wide and low, laid over the eruption.
- **The whole ring freezes.** Every tile inside the ring's reach (`ringTiles`, the sim's square ring) gets the ice decal, laid from the middle
  out as the wave crosses it, and it melts off well after. Looks only: the board's own ice terrain is not laid, so the field is unchanged.

### Voltara (batch 3)

- **No painted intro**, and **about twice as long** (11.8 s where it was 5.9 s): a longer clockwork stride, the four pylons half a second
  apart, the cage crackling a second and more, the lift strip over 1.4 s (its bolt and drive on `BOLT` and `DRIVE`).
- **The pylons land.** Each falls from above the screen's top into its tile (`PYLON_DROP`, 420 ms, quickening), then plays its own frames from
  the hammering on; a ring of dust and a burst of sparks where it strikes, and a clank.
- **Far more shock.** Arcs crackle between every pair of pylons (`pylonPairs`: the four sides steady, the two diagonals flickering) from the
  moment both are down to the discharge; small arcs jump foe to foe in the cage (`foeArcs`, each foe to its nearest, six at most) and from
  foes down to the ground (four), each flickering out a beat in every few (`crackle`, out of step with the others); sparks crawl on every
  caged foe (six); and the bolt branches, two forks striking the farthest pylons. The arcs are the same clean Blender arc, stretched and
  turned; the small ones half or a third as thick.

### Gorm (batch 3)

- **No painted intro**, and **about twice as long** (11.3 s where it was 5.9 s): the gathering 1.9 s, the build 1.7 s, the steps over 1.4 s, the
  hammer held a second before the slam, the dust hanging 2.5 s before he crumbles.
- **He gathers from stones, not out of the ground.** A new Blender piece (`rockring`): a ring of twelve stones bursts up out of the earth with
  dust, hangs, and flies in to pile into a heap at the middle, where his build strip (which assembles him from a heap of stones, frames 0 to
  11) takes over. He is no longer drawn up from under the ground. The build strip shows the gathering's second half well, so no new painted
  strip was needed (a `gorm-gather` strip could still replace the Blender stones, if the owner wants one).
- **On an empty patch.** He forms where no hero or foe stands under his footprint (`gormSpot`: the tile and those round it free of the living,
  on the board, within four tiles of the tile he strikes from, nearest the foes, then nearest that tile); with no such patch, where he did
  before. Tested.
- **More dust and debris.** At the slam: a ring of dust round the blow, gravel flung high, grit falling for two seconds. At every pillar: dust
  bursting round it, gravel and grit.

### Vaelkhar (batch 4), a new staging

1. **The dark.** The camera pulls out over the whole battlefield (`vaelkharFrame`: every fighter in view, the far edge brought down nearly
   half way so there is room behind it) and the screen goes black, but for his targets: a soft hole round each (on its own canvas over the
   whole screen, `.ecDark`, its holes placed by the board's frame as it glides, repainted only when it moves) and a soft violet light over
   each. No spotlights.
2. **His head** rises out of the shadow beyond the far edge, behind everyone, wholly above the highest target (`headGeo` with the frame),
   so it covers none; the same head and painted strips as before.
3. **Hooked chains.** Three a foe (two on the saver), shot out of the dark round it in three batches, each latching on to an arm, the body
   or the legs (`hookChains`), then taut (`chainReach`). A new Blender chain (`hookchain`: shadow iron with a barbed hook, a glint running
   down it, then glowing violet), stretched from the dark to the foe.
4. **The breath.** The chains glow as he draws breath; he breathes the black torrent, and each foe's middle chain erupts in black flame as
   the torrent reaches it, each foe bursting.
5. **The drag.** Fire and darkness explode; the chains drag the foes down (`dragOf`, looks only: their figures sink) and a tear opens under
   each: a rip in the world looking into starlit space (`tear`, a ground decal under every fighter: tearing open, its stars twinkling,
   sealing; `tearFrame`).
6. **The day.** The dragon fades, the colour comes back as the camera eases back to the fight's view, and the tears seal over the fallen.
7. **The spit.** Those left standing are spat back out of their tears and crash down for more: **a second hit, on survivors only** (the
   sim's: `SHAPE.DRAG` 0.78 of the strike at the drag, `SHAPE.SPIT` 0.25 more on the tick the page lets through as they land; the sim's
   second hit already skips the fallen). It rides in the order as any shaped strike's later hits do, so the log replays it (tested); the
   chains' hold comes after it, then the rider. An ordinary foe is no longer felled by the drag alone (0.78 of it): it falls to the spit.
8. **Pieces.** The chains are canvas pieces, as every strip of the call is; the page holds no more elements than before (the dark is one
   canvas, in place of the old violet sheet).

### Power, EIDOLON-EPIC 3 (`node tools/eidolon-epic/power.mjs --seeds 6 --aimed --burn`)

| Eidolon | took (ratio) | felled old → new | boss old → new |
| --- | --- | --- | --- |
| Askel | 0.98 | 86.6% → 83.8% | 53.4% → 51.3% |
| Nivra | 1.00 | 86.6% → 83.9% | 53.4% → 56.1% |
| Aurelan | 1.01 | 86.6% → 73.1% | 53.4% → 58.0% |
| Voltara | 0.98 | 86.6% → 84.5% | 53.4% → 51.7% |
| Gorm | 1.00 | 86.6% → 79.7% | 53.4% → 57.2% |
| Vaelkhar | 1.01 | 86.6% → 86.6% | 53.4% → 55.0% |

Askel's burn 0.96. Only Vaelkhar's strike changed in the sim (the drag and the spit, 0.78 and 0.25, tuned to keep him at 1.01: with the
spit at 0.45 he took 1.07).

### Performance, EIDOLON-EPIC 3 (`measure.mjs --picks <id>`, 4 times throttled, 393 x 852; 0.683 and this build in turn, a run each)

| Eidolon | worst, 0.683 (ms) | worst, this build (ms) | mean frame, 0.683 → this | p95, 0.683 → this |
| --- | --- | --- | --- | --- |
| Askel | 433, 517, 500, 433 | 433, 550, 467, 517, 500, 450 | 109–119 → 85–103 | 183–200 → 133–167 |
| Aurelan | 400, 933 | 500, 517, 450 | 105–125 → 90–93 | 183–200 → 150–183 |
| Nivra | 567, 500 | 550, 450 (and 517 in a run that met a Blender render) | 110–113 → 103–107 | 183–217 → 183 |
| Voltara | 517, 483 | 500, 517, 583 | 101–107 → 78–87 | 183 → 133 |
| Gorm | 467, 433 | 433, 417, 433 | 87–103 → 81–83 | 167 → 150–167 |
| Vaelkhar | 500, 583 | 400, 483, 483 | 96–104 → 84–87 | 167 → 150 |

The page's pieces at their most are the same as 0.683's for every call (28 to 30): the new effects are all pieces on the call's canvases
and the ground; Vaelkhar's dark is one canvas in place of the old violet sheet. Every call's mean and p95 frame are better; the worst
single frame is the software renderer reading back the board's picture in a commit (`GLES2::ReadPixels`, 300 ms and more) wherever it falls,
and varies by 100 ms and more from run to run (0.683's Aurelan once 933). Gorm and Vaelkhar are under today's in every run; Askel, Aurelan,
Nivra and Voltara are within that spread (a call twice as long meets more of those frames).

### Checked (EIDOLON-EPIC 3)

- `npm run typecheck`, `npm run web`, the full `npm test` (3667: one test of Vaelkhar's Heart's drain was updated for the spit's extra tick,
  as `eidolons.test.ts`'s rider test was).
- Every call filmed at 393 x 852, 360 x 780 and 412 x 915 (`docs/samples/eidolon-epic/epic3-<id>-<size>.webp`), no page errors or missing
  files. The owner's clips are on `claude/eidolon-clips` only (`docs/samples/eidolon-epic/clips/epic-3/<id>.mp4`, 393 x 852 at two device
  pixels, H.264 at 30 frames a second, 12 to 14 s each, crf 28 to stay under 4 MB).
- New files, all under `src/art/eidolons/fx/` and so in the service worker's list: `epic-plume` (and its glow), `epic-icesplash`,
  `epic-rockring`, `epic-hookchain`, `epic-tear`; `epic-icewall`, `epic-iceshatter` and `epic-iceburst` rendered again in the new ice
  (about 240 KB in all).

### Askel's in-breath and howl (the owner's notes on his EPIC-3 clip)

- **The in-breath.** His rear strip is retimed through the beat (`INHALE_KEYS`, a `keys` segment: the strip's frames at set times): a
  slow pull up and back to its tallest frame (13) over 850 ms, his head up and jaws parting; a held beat at the top (300 ms, his throat
  pulsing); then the snap forward and down (frames 15 to 23) as the torrent fires. His chest swells with it (`swellOf`: up to 7% bigger,
  let go at the snap). Embers and wisps of fire are drawn spiralling into his mouth (a new Blender piece, `indraw`, the reverse of the
  howl's plume), a hot glow builds in his throat (`glowSheet`), and heat shimmer rises round his head; a gust as he draws it in.
- **The howl.** Tipping the rear's last frame back did not read. The stand-in is now built from the frames there are (`HOWL_KEYS`): the
  rear strip's descent played backwards, so he rises off his forepaws to stand tall, his muzzle to the sky (500 ms); held there with his
  chest working (frames 12 to 14 and back, the throat pulsing) for a second and a half; and down again (500 ms). Rings of sound roll off
  his muzzle every quarter-second (`ringSheet`), embers and a jet of flame shoot straight up out of his jaws like a geyser (the torrent's
  own sheet turned upright, and the plume), a faint orange shockwave runs out over the ground under him, and the camera pushes in a
  little on him (`EpicEnv.push`, 1.1 times, eased back as he comes down), with a low rumble.
- **The painted strips** to replace the stand-ins: `askel-inhale` (18 frames) and `askel-howl` drawn again frame by frame (20 frames), in
  `eidolon-epic-art-prompts.md` "New strips", on `art/eidolon-epic-2`, with one row for both in `docs/art-needed.md`.
- **The board's frame rate during a call.** Capping it at 30 a second during a call (the saver's rate) was tried and measured on Voltara: no
  change under the throttled measure (its frames are all slower than 30 a second already), and on a real phone it would only halve the
  camera's smoothness through a call, so it is not kept.

## EIDOLON-EPIC 4: the owner's notes on the 0.685 calls

On `claude/eidolon-epic-4`, from main at 0.686 (with Askel's in-breath and howl stand-ins from EPIC-3 merged on).

### The owner's painted strips (PR #785)

Packed by `pack_strips.py` (6.6 MB in all): `askel-inhale` (18 frames) and `askel-howl` (20) are new; `askel-run-off`, `aurelan-leap`,
`aurelan-slam` and `nivra-leap-up` are redrawn without the ghosting.
- **Askel's in-breath** plays `askel-inhale` through the rear beat (`INHALE_KEYS`: planting and pulling back to the full breath over 850 ms,
  frames 0 to 10; held at the top, 10 to 13; the snap forward into the blast's pose, 14 to 17), with the Blender in-draw, the throat glow
  and the shimmer laid over it at his jaws in the strip (`INHALE_MOUTH`, `INHALE_THROAT`); his chest's code swell is cut to 2.5%, as the
  painting swells it.
- **His howl** plays `askel-howl` (`HOWL_KEYS`: the rise, frames 0 to 5; the held howl, 5 to 15; the fall, 15 to 19), the rings, the geyser
  of flame, the shockwave and the push-in laid over it at his muzzle in the held frames (`HOWL_MOUTH`).
- **Aurelan's slam** redraw strikes on frame 11, not 14: the strip is timed so frame 11 falls on `SLAM` (`SLAM_FRAME`). The leap, the run-off
  and the leap-up keep their timing (the same frame counts).
- **Nivra's leap-up** redraw still rises and fades, so it is not used: see her take-off below, and `nivra-coil-spring` in the prompts.

### Aurelan

- **No light over his face.** The emblem sheet is gone from his call. **His charge is his eyes burning**: two bright points, each a
  gold-white flare with a thin cross of light (`flareSheet`) and a short tongue of the flamethrower's fire streaming back from it, away from
  his face; kindling as the charge begins, building through it and blazing at the slam (`eyeBurn`), gone with him in the white-out.
- **On his eyes, frame by frame.** His eyes are read by hand on key frames of the emblem and slam strips (`EYE_KEYS` in
  `eidolonEpicRules.ts`), stepping evenly between them (`aurelanEyes`), and placed through the strip's box, mirrored with him
  (`stripPoint`). A tool was tried first (`tools/eidolon-epic/eyes.py`, finding the tip of his nose): his mane hangs further out than his
  face, so it found his mane, and the keys are by hand. The column and the white-out are kept.

### Nivra

1. **Glassy ice on the ground.** A new ground decal (`icefloor`, made as pictures: it lies flat under every fighter): the sky mirrored in
   it (pale at its far edge, deep blue at its near), thin white cracks, a band of light sweeping across it and sparkles twinkling. Each
   tile's loop starts a little later than the last along the field (`iceFrame`, `phase` by the tile), so the glint travels across the
   iced ground. It melts off, wet and dark, a second and a half after the call.
2. **Denser walls.** Eleven spires a cluster where there were five, taller, jagged, at many angles (`ice_cluster(dense=True)`), in the
   glassy ice, its glint sweeping up them; the shatter rendered again with them.
3. **More steam.** Off every wall the whole time it stands, a thick burst off half of them as they shatter, off the iced ground from the
   time it freezes (nine wisps), and five thick plumes at the dive's shatter.
4. **The coil and spring.** No drifting up. Until the owner's `nivra-coil-spring` strip lands: her tail-slap's end pose pressed down into a
   coil (`stretch`: 22% wider, 40% lower, a tremble at the last) for 650 ms, then a launch straight up in 220 ms, stretched tall and tipped
   head up, off the top of the screen; a burst of ice spray and dust where she left the ground, and three streaks of light under her.
   The owner's `nivra-coil-spring` strip (#792, 18 frames: the coil 1 to 8, the burst 9 and 10, the launch 11 to 18) now plays it, packed
   by `pack_strips.py` and keyed to the timeline (`COIL_KEYS`: frames 0 to 7 over the coil with a tremble, 7 to 9 in the last 120 ms, the
   launch 9 to 17 from `SPRING` to `GONE`, lifted off the top of the screen); the squashed stand-in and the unused `nivra-leap-up` are
   gone. Over it: the ice spray, a cloud of frost (it was dust, brown on the ice) and the three streaks. Its row in `docs/art-needed.md`
   is under Done.

### Voltara

The cage of lightning: each side of it crackles pylon to pylon at three heights (low, middle and top: the lowest steady, the others
flickering and re-forming out of step), so the sides read as walls of bars; the two diagonals cross over the top a little above the
pylons' heads; forked arcs skitter over the ground inside it, each pylon's foot to the next and to the nearest foe's feet. All the same
clean Blender arc (bright core, soft glow), the small ones thinner. Then the bolt and the discharge as before. On the saver: two heights,
no arcs to the foes' feet.

### Vaelkhar

1. **Total dark, tight circles.** The dark is fully black (it let three per cent through), and each foe's circle is about a tile across
   (`holeR`, 0.78 of a tile's height, a little taller than wide), soft only at its edge; the soft light over each is smaller to match.
2. **The chains spring out, bite and snap taut** (`chainReach`): each hook shoots out of the dark fast with a whip (a turn that dies away as
   it flies), overshoots its mark by 12% and springs back to it as it bites, with a small violet-white flash (`biteSheet`); it hangs slack
   for a moment (sagging below its line, a little long), then snaps taut (`CHAIN_SNAP`, 480 ms after it was shot), with the flash again,
   and the foe jolts.

### Performance, EIDOLON-EPIC 4 (`measure.mjs`, 4 times throttled, 393 x 852; 0.685 and this build in turn, a run each)

| Eidolon | worst, 0.685 (ms) | worst, this build (ms) | mean, 0.685 → this | p95, 0.685 → this |
| --- | --- | --- | --- | --- |
| Askel | 433, 567 (av. 500) | 450, 483, 450 (av. 461) | 91–105 → 94–110 | 150–183 → 150–200 |
| Aurelan | 467, 450 (av. 459) | 400, 417, 433 | 74–81 → 74–80 | 133–150 → 133–150 |
| Nivra | 467, 417 (av. 442) | 467, 417, 483 | 90–96 → 90–92 | 150 → 150–167 |
| Nivra, with the painted coil and spring | | 450, 500, 450, 417 (av. 454) | 90–96 → 84–98 | 150 → 150–167 |
| Voltara | 483, 467, 633, 533 (av. 529) | 467, 550, 517, 583 (av. 529), with the thin arcs' glow off | 82–88 → 79–90 | 133–167 → 117–150 |
| Gorm (unchanged in EPIC-4) | 417, 400 (av. 408) | 483, 467, 450 | 76–78 → 76–88 | 150 → 150–167 |
| Vaelkhar | 417, 450 (av. 433) | 550, 417, 433 | 80–87 → 85–99 | 133–150 → 150–167 |

Gorm's call did not change in this round, and its runs moved by 50 ms on the worst frame and 10 on the mean: that is the measure's own
spread on this machine (the renderer's `ReadPixels` stalls, as before), and the other calls' differences are within it. The page's
pieces at their most are 28 to 30 for every call, as in 0.685. Voltara's cage, the one change with many more pieces on the canvases, draws
its thin arcs without their glow.

### Checks, EIDOLON-EPIC 4

- Every call filmed at 393 x 852, 360 x 780 and 412 x 915 on the build with Nivra's painted coil and spring
  (`docs/samples/eidolon-epic/epic4-<id>-<size>.webp`, a frame every 750 ms), no page errors or missing files. Since 0.688 the horn
  opens a fan of the Eidolons: `shots.mjs` (`blow`) picks the filmed one's node and waits for its call, and `PIECES=1` lists the call's
  canvas pieces showing at each frame (how the brown dust under Nivra's launch was found).
- The clips, one a call at 393 x 852, are on `claude/eidolon-clips` under `docs/samples/eidolon-epic/clips/epic-4/`.

## Vaelkhar back in his own call (0.810.0)

His head, eyes and breath were never seen. The board now stands higher on the screen than when the call was made, so `vaelkharFrame` slid it far
down to make him room; he then stood above the page's own top, and the call's canvases were only the page's size, so all of him was cut off, with
the chains, smoke and fire past the right edge.

- `canvasBox` (`callPieceRules.ts`) and `CallCanvas.cover`: the canvases take in all of the page the camera's frame shows, for every call, at no
  more than a third over the screen's own pixels.
- `headGeo` keeps him below the black bar across the top (it cut his crown off), and the field is brought down a little further (`vaelkharFrame`).
- A foe standing past the edge of the board's picture has no pool of light: it lit a bare brown disc.
- `test/eidolon-epic.test.ts` holds his head to the canvas and the screen, with the field at three heights.
