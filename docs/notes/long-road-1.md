# The Long Road, slice 1 (LONG-ROAD 1)

The owner's ask: "I want to add an endless run now. With checkpoints that give you rewards. And those check points are like save spots.
Once you pass them you can restart from there if you lose. But also have an option to start from the beginning again." The design is
`docs/design/long-road.md` (approved; its decisions in its section 8). This is its first slice: the road playable end to end on a plain
standard page, opened from the Battle Overlook at 15 army stars.

## The rules (`src/sim/road.ts`, pure)

- **The mode.** A road run is a `Run` with `mode: { kind: 'road', leg, from }` (`RoadMode` in `run.ts`), saved in its own slot,
  `legends.road` (`SLOT_KEYS.road`; in `SAVE_KEYS`, so "Start over" and the save code cover it). It is an army run in every other way
  (`run.ts`): gold, Hire, merging, the bench, TEN-LIVES, the runes, the long map (`chainOf`), the king's spells and kept relics
  (`keptMode`), the War Horn, Duchess (`duchessModeOk`), skill use (`useShare`).
- **Stretches of ten, one army each.** Stretch `L` is `roadArmy(L)`, a synthetic army of ten waves built from the real army
  `ARMIES[(L − 1) mod 9]` (the war table's order), as the Warchief's Muster builds its own (`muster.ts`): eight of the army's field waves
  taken evenly through its own, its mid-boss at stage 5 and its last boss at stage 10, its lands, its weaknesses and resistances
  (ARMY-WEAKNESS, `foeArmy`), and its troops only. `waveArmyOf` hands it to every part of the fight that reads a run's army.
- **The strength curve** (`ROAD_CURVE`, `roadStrength`): the foes' hp and attack at stage `j` of stretch `L` are
  `0.5 × 2.3^(min(L, 5) − 1) × 1.1^(max(0, L − 5)) × (1 + 0.05 × (j − 1))`. Steep through the first five stretches, while a run's gold grows
  (a restart's budget buys a full warband of grade-4 heroes from stage 40), then 1.1 a stretch: past that a warband can be no stronger, and
  the rise is the lasting power's own pace. Always rising: every stage above the one before in a stretch, every stretch starting above the
  last. The design's one curve of ×1.2 a stretch was measured first and was far too gentle (a level-40 party with no castle reached stage
  194: the full warband the budget buys is far stronger than any army run's), and walls then fell on the escorts' laps, not on strength.
- **The bosses** (`ROAD_BOSS`): every stretch's mid-boss is 6 times its troops' mean hp and 2 times their attack, its last boss 8 and 2.3.
  The armies' own walls run from 4.5 times (the Golems') to 12.7 (the Yokai's), and on the road the heavy ones were walls the rest were
  not.
- **Laps.** Each time round the nine armies every wave gains escorts (copies of its own, never a boss: +1, +2, then +3 from the fourth lap,
  `LAP_ESCORTS`) and speed (×1.05, ×1.1, ×1.15, `LAP_SPEED`; `Army.speed`, a new optional field read by `waveBoost`, missing on every real
  army). The traps thicken by lap (`hazardLevel` with the lap as the tier, `roadTrapTier`).
- **The same road for everyone.** A road run's boards, long map and land come from the road's own seed for its stretch (`roadSeed`, a
  side stream of `ROAD_SEED`; `fightSeedOf` in `run.ts`); its hires stay on the run's own seed. Every other run's boards are drawn from its
  own seed exactly as before (`boardSeedOf(run, n)` is `mixSeed(run.seed, 0x57a6e, n)` for them, tested).
- **Gold.** A road win pays `20 + 6 × min(stage, 30)`, a boss's 30 more (`roadPay`). A restart from waystone `n` hires with
  `roadBudget(n)`: two hires' gold and the road's pay for every stage before it, at most a full warband's price (`fullWarband()`, 5,100):
  65 from the beginning, 655 from waystone 1, 1,845, 3,635, then 5,100 from waystone 4 on. A fresh warband: no hero to begin with.
- **Waystones.** The stretch's last boss is waystone `L`: `passWaystone` pays its reward once, ever (the save's `longRoad.paid` counts
  them, as they are reached in order), and keeps the best stage. The run is saved walked on (`walkOn`: the next stretch, its first stage,
  ten lives again, the warband, bench, gold and runes kept), so "Back to camp" carries on from there.
- **XP** is paid at the stretch's army's own rate (`roadArmy`'s `xpStart`: `armyXpShare` takes the road's extra strength back out), so a
  road fight levels no faster than one against the army.
- **The save.** `Meta.longRoad` (`roadSave.ts`): `best` (the furthest stage won), `paid` (waystones paid) and `told` (its opening owed).
  Optional and read safely: an old save has none, and a broken one reads as none.
- **The gate.** The road opens at 15 army stars (`ROAD_NEED`, `roadOpen`), or for a save that has walked it.

## The page

- **The Overlook.** The Long Road's signpost is a piece of its own on the scene's left, below the painted watchtower (`roadSlot` in
  `camp.ts`, `places.road` in `overlookLayout.ts`, filled by `home.ts`): the castle's pixel signpost stands in until its painting lands,
  its plate says "Best: stage 47", "Stage 23 · continue" with a run saved, "Not walked yet", or, shut and dimmed, "3/15★ to open".
- **The road page** (`roadView.ts`, a standard sheet; its words `roadRules.ts`): "Set out": Continue (a run saved), Start from stage
  `10n + 1` (a fresh warband and its gold), Start from the beginning; "Waystones": the last one claimed, the next with its reward, and two
  after it. A way on opens the party's screen, then the run's muster.
- **A stage** reads "Stage 21 · 1/10" in the HUD.
- **A waystone** shows its card over the run's recap: its reward, "You can start from stage 31 any time", the lives refilled; "Walk on"
  (the next stretch, the warband kept) or "Back to camp" (the run saved walked on).
- **A loss** shows the loss card: "Restart from the waystone · stage 21" (a fresh warband with its budget), "Start from the beginning",
  "Back to camp". The slot is emptied: a run that is over is no run to carry on.
- **Its opening** is a QUIET-NOTICES notice (`{ kind: 'road' }` in `noticeRules.ts`, `oweRoad`), owed in `onOpened` as the camp opens and
  shown on the main menus only, never in a run: "The Long Road opens", with "See the road".
- **No crowns by the wave** on the road (its waystones pay), and none of the old endless pay (`earn`) or its stars (`recordStars`).

## The rewards and the stones

The design's table, with the stones from the sixth waystone on times about 0.63 (`WAYSTONES`). Measured, a daily player reaches about the
sixteenth waystone in a year, and the design's table paid 289 stones by then where the old endless mode's moved share it takes back was about
205; the first five are as designed.

| Waystone | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Stones | 10 | 10 | 12 | 12 | 15 | 10 | 10 | 11 | 11 | 16 | 13 | 13 | 14 | 14 | 19 | 16 | 16 | 18 | 18 | 25 |

Crowns, hero shards, tomes and the marks are the design's (250 crowns rising to 34,400; shards to the locked hero nearest joining; a tome
is a medium XP tome; the Wayfarer, Roadwarden, Far-strider and Walker of the Long Road marks at 5, 10, 15 and 20 are named on the card,
their medals slice 3's). Past the twentieth, 25 stones and crowns a quarter more each time.

**The stones moved back** (`hiddenModes.ts`). The old endless mode's stones and, while it is hidden, the Calamity's are moved into the daily,
Legendary and Warband chests (`MOVED_STONES`; `GONE_SHARE` 0.4 the old endless mode's, `CALAMITY_SHARE` 0.6 the Calamity's). With the road
on, the old endless mode's share is no longer moved (`hiddenStoneShare`). A part share is now paid a whole stone at a time, each chest in turn holding its part by its
date, army or seed (`movedStones(to, key)`, `dayTurn`): rounded, a daily chest's 0.6 of a stone was a whole one, and the old endless
mode's share never left. With the Calamity hidden and the road off every chest holds exactly what it did.

`npm run unlock-pace -- --road` (the default now; `--no-road` for the year without it), 20 seeds, 365 days:

| | without the road | with the road |
| --- | --- | --- |
| stones a year | 3,114 | 3,121 |
| of them the Long Road's waystones | — | 206 (7%) |
| the daily chests / Warbands' / Legendary first clears | 764 / 594 / 117 | 662 / 536 / 88 |
| crowns earned | 5,721,974 | 5,787,584 |
| heroes 10 / 15 / 20 / 30 / 40 (median day) | 12 / 36 / 70 / 149 / 256 | 12 / 28 / 63 / 140 / 240 |

The year's total is unchanged (+7). The heroes come about a week sooner from 15 on: the road's first waystones pay early (it opens about
day 13 and its first five are reached in days), where the moved stones came a little a day, and its crowns go to pulls too.

## The reach (`node tools/long-road/reach.mjs`)

The bot walks the road as a player would: from the beginning, on past every waystone; a lost stretch begun again from its waystone with
the budget; after 4 lost tries of one stretch it stops there. The recruits' party (Knight, Paladin, Archer, Warlock, Cleric) at the level
shown, no XP gained on the way, 4 saves a cell; the median furthest stage won (lowest to highest). Castles: none; every building at half
(rank 21); every building at its top (rank 36).

| Hero level | no castle | half (rank 21) | top (rank 36) | the design's estimate (rank <15 / 15 to 30 / 30+) |
| --- | --- | --- | --- | --- |
| 30 | 49 (49 to 49) | 59 (59 to 59) | 79 (69 to 79) | 40 to 48 / 45 to 50 / 50 |
| 40 | 49 (49 to 59) | 79 (59 to 79) | 69 (59 to 89) | 50 to 55 / 55 to 60 / 60 |
| 60 | 64 (59 to 79) | 84 (79 to 109) | 109 (109 to 119) | 70 to 75 / 75 to 80 / 80 |
| 80 | 89 (79 to 89) | 104 (89 to 119) | 119 (89 to 139) | — / 90 to 100 / 100 to 120 |
| 100 | 99 (79 to 109) | 119 (119 to 139) | 149 (149 to 149) | (with every talent) — / 130 to 170 / 180 to 250 |

With every talent the level opens (the balance tool's deep levels' way, `--talents`), level 100 reaches **119 (119 to 139)** with no castle,
**159 (139 to 169)** half built and **159 (149 to 169)** at its top: the design's 130 to 170 and 180 to 250.

Where it is not near the design:

- **The castle is worth more than the design guessed**: a full castle carries a party one to three stretches further (+20 to +50 stages),
  where the design gave it about half a stretch. A road built by the castle as much as the levels is the owner's "gated by the castle", but
  a level-30 party with a full castle reaches stage 79, not 50.
- **The walls fall on last bosses** (stage 49, 59, 79...: the run stops at a stretch's tenth stage), so the reach moves ten stages at a
  time, and four saves a cell is noisy (level 40's top castle reads under its half castle).
- **Level 100 with every talent** reaches 119 to 159, near the design's lower column and short of its 180 to 250 with a full castle: the
  road at stage 160 is already about where a late army's Elite sits, and a top castle adds no more there than a half one (the wall is the
  lap-2 escorts with the strength, not the castle). A gentler `late` (1.08) would carry it further; I left 1.1, as the earlier rows sit on
  the design.

Knobs: `ROAD_CURVE` (`start`, `early`, `knee`, `late`), `ROAD_BOSS`, `LAP_ESCORTS`. `--start`, `--early`, `--knee` and `--late` try a
curve without editing it.

## Checks

- `test/long-road.test.ts` (11 tests): the curve always rises and never stops; stretches of ten by army, the mid-boss at 5 and the last
  boss at 10, the army's troops only; laps' escorts and speed (a boss never copied); a waystone pays once, ever; the restart budget and the
  road's pay; the lives refilled walking on, the warband and gold kept; the road the same for everyone and every other run's boards
  unchanged; XP at the army's rate; the saves (optional fields, the run's own slot, a run over not carried on, the save keys); the
  15-star gate and its notice owed once on the camp's opening; the road page's and the loss card's choices.
- Shots: `node tools/long-road/shots.mjs` (after `npm run web`) writes `docs/samples/long-road-1/` at 393x852, 360x780 and 412x915: the
  Overlook's signpost shut and open, the road page, a restart's muster with its gold, a stage, a waystone's card, the loss card.
- Art: the signpost and slice 2's road map, waystones, pins, medals and the waystone's moment are asked for in
  `docs/notes/long-road-art-prompts.md` (one row in `docs/art-needed.md`).

## Left for the next slices

The road map itself (slice 2: the parchment scroll, its pins and waystones, the land paintings), the achievements ("Twenty Waves" and
"Thirty Waves" back for the road, and new ones at 50, 100 and 200), quests, the medals and titles drawn, and per-stage crowns beyond the
record if the owner wants them (slices 3 and 4).
