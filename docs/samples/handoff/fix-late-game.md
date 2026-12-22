# Handover: FIX-LATE-GAME (branch `claude/fix-late-game`)

**Last safe head: `8b0b48f3`** (main 0.797.0 merged in). The one commit after it is "WIP, not to merge": parts 2 to 4, written by two
helpers and not yet checked by the builder.

## Done, at the safe head

Part 1, the calendar, and the director's two additions. The full account is `docs/notes/fix-late-game.md`.

- The first part went to the director at `7cad66f5` (for 0.798.0): seven bugs.
- **New since then, not yet reported as safe before this handover:**
  1. *One week, turning on Monday* (director's decision): the Warband chests' and the pleas' week turns on Mondays from 4 January 2027, by
     the phone's own day (`weekOf`, `MONDAY_WEEKS_FROM` in `src/sim/council.ts`). 31 December to 10 January is one week, eleven days, once.
     The respec is left on Mountain time (director's decision).
  2. *The starter pack's 72 hours* (director's decision: this builder takes it): an offer begun under a clock that was ahead stood open
     for as long as the clock had been ahead; it now has 72 hours from now at the most (`src/iapRules.ts`, `src/iapView.ts`).

Run at the safe head: typecheck; build; `npm test -- fix-late-game iap release-trim council quest-wait castle daily fix-paid quest-board`
(341 pass); the page walks `starter`, `new-year` and `card-over` (every check held). The other calendar walks (leap days, clock changes,
date line, clock back, year ahead) last ran whole on 0.796.0 (79 checks held), before the Monday week and the starter change. Not run:
the full suite; 360x780 and 412x915; the changeover week in the page (rule-tested only).

## Half done, in the WIP commit

The game changes were read through once and look sound; the page was not looked at with them on 0.797.0. In the WIP tree: typecheck
clean, build made, `npm test -- fix-late-game road lives comeback talents topbar long-road` 156 pass.

Parts 2 and 3 (late saves, the walk):

| Change | Files |
| --- | --- |
| The defeat card sent a player with every hero owned and full to the Rookery (a raven brings only 40 crowns), and told a level-100 party each loss is XP | `src/sim/comeback.ts`, `src/sim/unlock.ts` (`ravensHelp`) |
| A full talent tree said "5 points to spend · 38 of 38 points used" on a gold button | `src/sim/talents.ts`, `src/talentView.ts` |
| "Next army · Lv 74 · ★ 11/11" with nothing left to win | `src/armyShown.ts`, `src/home.ts` |
| A thousand million crowns read "1000M" in the top bar: now "1B" | `src/topbarRules.ts` |
| Tools and tests | `tools/fix-late-game/` `saves.ts`, `build.mjs`, `walk.mjs`, `sheet.py`, `pick.py`; `test/fix-late-game-saves.test.ts` |

Part 4 (played):

| Change | Files |
| --- | --- |
| Far waystones' crowns had no end (waystone 5000 paid Infinity, which a save cannot keep): capped at 1,000,000,000 | `src/sim/road.ts` |
| With every hero owned a waystone named "pleas" and gave them to nobody: now an owned hero's oaths, or crowns, and said so | `src/sim/road.ts`, `src/roadRules.ts`, `src/roadView.ts` |
| "Ogre Clans's last boss" | `src/roadMapRules.ts` |
| A road run stopped at stage 210 said "The run ends at stage 10" | `src/roadRules.ts` (`endStage`), `src/main.ts` |
| A fight ringed by a Fox Spirit's decoys stood still for ten minutes and was lost: decoys fade when lives buy more time | `src/sim/lives.ts` (`fadeMirages`) |
| Tools and tests | `tools/fix-late-game/play-*`; `test/fix-late-game-play.test.ts` |

## Left, in order

1. **`fadeMirages` needs a decision before it merges.** It changes how a fight plays, if only one whose clock has already run out, and it
   fades every decoy, the Illusionist's too. The root cause is that a Fox Spirit's decoys stand on the *heroes'* side with no timer,
   though its kit says "for 3s" (38 of 38 seen). No decision from the director yet.
2. Look at each part 2 to 4 change on the page, on 0.797.0, then merge main and report. No director decision is outstanding on them.
3. **Open all's crowns tile**: on main, crowns paid for shards past a relic's highest rank are named on the chest's line but not added to
   the tile (`sumLoot` in `src/sim/armyStars.ts`). A helper had fixed it, but that work overlapped FIX-PAID's in 0.797.0 and was left out.
   The old version is described here only; it is one line.
4. Finish the walk. Reports exist for day 30, day 365, maxed and rich at 393x852; day 120 was cut off part-way. Not walked: days 3 (no
   result kept), 7, 14, 60, the `far` save, and every save at 360x780. The `loss` scene in `walk.mjs` is new and has not been seen to finish.
5. Judge the walk's leads (seen by the scan, none proved a bug): the trophy dot, the Rookery's and the Daily's badge still up after
   every page was opened on the maxed save; Hester's purse reading "1000007709" with no commas.
6. Play in the page: the road run from waystone 10 with a boon pick and a stretch boss (cut off at wave 5), and `--only shots`.
7. Write `docs/notes/fix-late-game-saves.md` and `fix-late-game-play.md` (neither exists, though comments name them), with the design
   options the brief asks for: what crowns buy, and what a raven brings, once everything is owned.

## Measurements not written down elsewhere

Logs: `fix-late-game-sim.txt` and `fix-late-game-page-runs.txt` beside this file. They were taken on 0.794.0. In short:

- Every army's Mythic with a level-100 party: all cleared in the runs seen, no bad number. Over 800 fights before the decoy change, five
  needed lives to buy time and the longest was the 600 s decoy fight in the Yokai Night Parade.
- Long Road, maxed save, two walks: stage 329 and 359 (lap 4), all 23 Boons taken, the longest fight 73 s. The curve becomes infinite at
  stretch 5062 (stage 50,611); nobody gets near it, so it is left alone.
- Daily, 24 dates over two years: 24 of 24 cleared by the maxed save and by the year-in save. The brief for the daily's scaling aims at
  about 70 to 75% clears, so the daily is easy late: a balance question for the owner, not a fix.
- Auto-replay x10: ran its whole count in the rules and in the page.

## How to run the tools

    node build.mjs --out out/late-cal  && node tools/fix-late-game/calendar.mjs [new-year|card-over|leap|clock-changes|date-line|clock-back|year-ahead|starter]
    node build.mjs --out out/late-walk && node tools/fix-late-game/walk.mjs --save maxed [--w 360] [--only king,quests]   (then --sum)
    node build.mjs --out out/late-play && node tools/fix-late-game/play-page.mjs --only daily|army|road|auto [--stone 10]
    node tools/fix-late-game/play-sim.mjs --armies --seeds 2   (or --road, --far, --daily, --auto, --fox)

Run calendar walks two or three at a time with their own `LATE_OUT=` folder; all of them in one go takes over ten minutes.

## Traps

- Change the save in storage (`p.edit` with the phone down), not `window.__game.meta`: the home page can hold another copy, and a hand
  edit is lost.
- A builder's wait is capped to its level's real length, so a test build must use a level that truly takes that long (Barracks 5 is 3 h).
- Do not run a build into a folder a walk is serving from: the page never opens and the walk times out.
- The page's auto-replay report says "asked for 10 runs and 2 tickets are spent": the machine's date turned at midnight UTC during the
  run and the day's tickets started again. It is not a bug.
- 404s for `ravens/*.webp` in the walk are paintings that have not landed; the code draws stand-ins.
- The starter offer and the Shop need `?shop=fake` in the web build.
