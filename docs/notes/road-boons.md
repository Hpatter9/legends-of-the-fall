# ROAD-BOONS: the Calamity's Boons, found on the Long Road

The owner: "take care of the loose ends". The eighteen Boons of the Eidolons' hoards and the Storied Boons (Vaelkhar's Heart, Voltara's
Wedding Ring, the Void's Eye, the Book of Names, the Unfinished Chronicle) could be found only in the old Calamity and tower, and since
CALAMITY-GONE nowhere. This is the Long Road design's open question 7 (`docs/design/long-road.md`) and slice 4's note
(`long-road-4.md`): they are found again at the road's mid-bosses. Branch `claude/road-boons`.

## The offer (`src/sim/roadBoons.ts`)

- **When:** a road run's win over its stretch's mid-boss (stage 5 of every ten, `BOON_STAGE`) lays an offer of three Boons on the run
  (`Run.boons`, `offerBoons`). Nothing at any other stage, at the last boss, on a loss, or in any other mode (`boonDue`). The run events
  stay off everywhere (`RUN_EVENTS`): this offer is not one of them, and draws no event card.
- **What:** the road's 23 (`ROAD_BOON_IDS`): every hoard's three and the five Storied ones. The Crown of the First King is a kept relic now
  (`FOLDED_BOONS`) and is never offered. None the run already holds; three distinct, fewer when fewer are left.
- **How likely:** the old draw (`pickRelic`): a hoard's Boon as often as a Common (weight 3), a Storied one a third as often (weight 1),
  as they were in the Calamity. A hoard whose Eidolon the save has bound has twice the weight in the draw (`BOUND_WEIGHT`; FIX-PAID measured what that comes to over 3,000 stretches: one of its three is the first card 1.7 times as often and among the three 1.5 times as often, not twice): its bound echo works only
  for an Eidolon the save has earned (RELICS-3). The old rules had no land or army tie for the hoards, and no once-per-save rule for the
  Storied ones (a run could never hold one twice; that still holds), so neither is added.
- **Deterministic:** on the road's own side stream (`mixSeed(ROAD_SEED, 0xb0057, leg)`), so the same stretch with the same holdings and
  Eidolons offers the same three to everyone, on every try; no other draw moves.
- **Taking:** `takeBoon` puts it on the run (the run's Boons work as ever: `startStage` reads `run.relics`), marks it found on the save
  (`RoadMeta.boons`), and the offer is gone. Skip takes none. Walking on past a waystone keeps the run's Boons; a restart from a waystone
  begins a fresh warband without them.
- **Switch:** `ROAD_BOONS` (on; in `roadSave.ts` beside `LONG_ROAD`, so the achievements read it without the road's rules).

## The card (`src/roadBoonsView.ts`)

A standard ornate card, "Spoils of the mid-boss": the three Boons as gilded rows (icon, name, rule and price, the hoard or "Storied: a
rare find"), a tap gilding one; "Skip", "Details" (the chosen Boon's own card, `relicCard.ts`) and "Take". It opens once the wave's result
card has closed and no other card is up (`offerBoonsWhenClear` in `main.ts`, polling `cardUp()`), and tutorials wait while it is up (it is
an `.omVeil`). A Boon taken sets the next stage up again at once (`afterEvent(…, true)`), so it is on the board the player is about to
fight. A run saved with an offer waiting (the page closed) raises it again on resume. Closed any other way than its buttons, it is skipped.

## Found (the codex)

The codex has a Boons tab (`codexView.ts`, rows from `src/codexBoons.ts`): each hoard's three under its name, then the Storied Boons;
a Boon taken shows its icon, name and rule (a tap opens its card), the rest "???". The count found sits at the top.

Boon Hoarder (five Boons in one run, hidden by LOOSE-ENDS while no run could find a Boon) shows again: the road can earn it
(`boonsFound`).

## Old saves

`readRoad` reads `boons` safely (strings only, no repeats); `catalogueRun` keeps only real Boon ids in a waiting offer. A save from
before has found none.

## Balance

`node tools/long-road/reach.mjs --levels 30,40,60,80,100 --castles none,half,maxed --saves 16 --tries 4` (and `--levels 100 --talents`),
the bot taking the first Boon of every offer. Medians of the furthest stage won (castle none / half / maxed):

| level | before (no Boons, `late` 1.08) | Boons, `late` 1.08 | Boons, `late` **1.12** (shipped) |
|---|---|---|---|
| 30 | 59 / 69 / 59 | 64 / 109 / 89 | 64 / 89 / 79 |
| 40 | 59 / 69 / 89 | 59 / 89 / 89 | 59 / 84 / 89 |
| 60 | 79 / 119 / 119 | | 79 / 89 / 109 |
| 80 | 109 / 109 / 149 | | 109 / 109 / 149 |
| 100 | 109 / 139 / 174 | | 149 / 179 / 149 |
| 100, every talent | 149 / 159 / 199 | 199 / 199 / 269 | 159 / 149 / 199 |

(The "before" column was run again on this branch with `--no-boons` for 30, 40 and 100 with talents and matched LONG-ROAD 3's table
exactly; the rest is that table. The Boons at 1.08 were stopped once they were plainly too much.)

The Boons at the old curve made the road far easier, and more so the longer a run walks on (a Boon a stretch: up to seven stretches at
level 100 with every talent). So the curve's growth past stretch 5 is raised from x1.08 to **x1.12** a stretch (`ROAD_CURVE.late`;
nothing before stage 51 changes; 8-save sweeps of 1.10 and 1.12 chose it). With it, 11 of the 18 cells move by a stretch or less; the
other seven swing both ways (up 20 to 40 in five, down 25 to 30 in two) with no lean: the mean change over the 18 is about +4 stages. A
cell's median sits on a stretch's end and jumps by whole stretches, so no one value of `late` keeps every cell within ten (1.10 left the
low levels three to four stretches up). A player who chooses Boons better than the bot's first-offered will go a little further.

## Checks

- `test/road-boons.test.ts` (new): the pools (23, the folded Crown never, a bound hoard twice), only at a road mid-boss (every stage of a
  stretch, an army run, a loss, the switch off, no event card), deterministic (same three, distinct, none held, fewer when few are left,
  Storied rarer, a bound hoard likelier), taking and skipping (the run, the save, walking on), old saves, the codex's rows, the card.
- `test/loose-ends.test.ts`: Boon Hoarder hidden only with both the events and the road's offer off.
- `node tools/long-road/boons.mjs` (new): shots at 393x852, 360x780 and 412x915 into `docs/samples/road-boons/` (the pick, the prep
  screen with the Boon in the run's strip, the codex's Boons tab); fails on two cards up, a Boon not taken, not in the strip, not marked
  found, or a page error.
- `node tools/long-road/reach.mjs` takes the first Boon of each offer; `--no-boons` measures the road without them.
