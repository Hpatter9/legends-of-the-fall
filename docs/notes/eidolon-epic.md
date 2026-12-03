# EIDOLON-EPIC: the six Eidolons' calls, redone (in progress)

The owner: each Eidolon's call more interesting and varied, its impacts powerful and epic, but clean: no pile of overlapping effects.
Each effect should fit the move (smoke where the ground smoulders, cold steam off ice, heat shimmer over flames, dust where a blow or a
creature lands). The painted art that shows first stays. After it the animated Eidolon comes on screen and performs its attack. The
creatures' motions are painted strips (ChatGPT, from `docs/notes/eidolon-epic-art-prompts.md`); the attack's effects are rendered in
Blender. Branch `claude/eidolon-epic`. Batch 1 is Askel and the shared machinery.

## The strike's shapes (the sim: `src/sim/eidolonShapes.ts`)

Each Eidolon's strike now has a shape. The shape is a multiplier on the strike's old share of full health (`SHARE`: an ordinary foe
1, an elite or mid-boss 0.65, a last boss 0.45...), worked out from where the foes stand as the horn is blown. No fight stream is drawn
from. Behind `EIDOLON_SHAPES` (on); off, the strike is the old one.

| Eidolon | Shape | Numbers (`SHAPE`) |
| --- | --- | --- |
| Askel | a cone from where he stands: in it ×1, outside ×0.5 | half-angle 30° |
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

### Power: before and after (`node tools/eidolon-epic/power.mjs`)

Each fight is set up twice from one seed: the nine armies, four waves each (wave 3, the middle, the mid-boss and the last), six seeds,
and the call made at the start and again 4 s in. That is 432 fights an Eidolon. The party is the recruits (knight, paladin, archer,
warlock, cleric), all at level 30. The Eidolon is called once with the old strike and once with the new. "Took" is the health the
strike took, as a share of the foes' health on the board. "Felled" is the share of foes it felled. "Boss" is the share a boss or
elite lost. "Won" is the fight played out.

| Eidolon | took old → new | ratio | felled | boss | won | hero hp left | fight s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Askel | 82.3% → 82.2% | 1.00 | 86.6 → 86.6% | 53.4 → 53.1% | 53.0 → 52.7% | 48.0 → 48.0% | 11.6 → 11.6 |
| Nivra | 82.3 → 82.9 | 1.01 | 86.6 → 86.3 | 53.4 → 55.6 | 51.8 → 53.0 | 47.4 → 48.2 | 12.0 → 12.3 |
| Aurelan | 82.3 → 83.9 | 1.02 | 86.6 → 79.0 | 53.4 → 58.6 | 51.5 → 52.7 | 47.3 → 47.4 | 12.2 → 11.6 |
| Voltara | 82.3 → 80.9 | 0.98 | 86.6 → 84.5 | 53.4 → 51.7 | 52.4 → 51.5 | 48.4 → 47.8 | 11.7 → 12.2 |
| Gorm | 82.3 → 82.7 | 1.00 | 86.6 → 79.7 | 53.4 → 57.2 | 54.5 → 54.2 | 49.7 → 49.1 | 13.2 → 13.9 |
| Vaelkhar | 82.3 → 82.3 | 1.00 | 86.6 → 86.6 | 53.4 → 53.4 | 51.8 → 52.1 | 47.4 → 47.8 | 12.2 → 11.8 |

The power tool calls without an aim, so Askel's cone is the board-side one. Most foes stand in it, so his numbers barely move. With
the page's aim the cone is narrower in practice, and his number will be measured again with aims like the page's in batch 2.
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
- `ground` in the call's options (`main.ts`, `standView.ts`): a point of the ground, fractional and off the board too.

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
