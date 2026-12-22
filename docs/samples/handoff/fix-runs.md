# Handover: fix-runs

Branch `claude/fix-runs`. **Safe head: `302b25b0`** (`91244c6c`, already taken for 0.798.0, plus a correction to the note). The commit after it is WIP:
one line of a tool, and this file. No game code is half done. The branch is based on 0.791.0 and has NOT had a release merged in: start by
merging the newest `origin/claude/rel-<number>` (not main: no clashes that way).

## Done (each with its cause in docs/notes/fix-runs.md, each confirmed in the browser)

1. The Daily asks before it replaces an army run in progress (`twoTap.ts`, `dailyView.ts`).
2. An auto-replay's summary is seen (`resultShown`, `screenRules.ts`); its button's words; no "Gear found 0".
3. Back collects an opened chest (`backRules.ts`).
4. The road's pick of Boons opens only over a deploy (`boonPickNow`, `roadRules.ts`), and after the road's Continue.
5. A tap on a button's icon whose click lands on its label is no ghost click (`tapGuardRules.ts`).
6. The road's wave card has no "+0 crowns".

Checked at the safe head: typecheck; 109 tests over the 11 files touched or near, all pass. **The full suite has not been finished**: it was
killed for lack of memory while browsers were running. Run it alone.

## Left, in order. None of it is started

1. **The false "Rested"** (director: fix with a test). `src/main.ts` about line 727: the Rookery's on-close calls `settleRun` with the run in
   memory; if that run is over, `noteRest` counts one more army run sat out each time (three closes: every other hero +50% XP), and
   `endInformant` / `endHunt` run again. Read in the code, not reproduced by me; the saves builder reproduced it. Probably wants
   `checkAchievements` only. The test: open and close the Rookery several times; rest counts, lives and every payout unchanged. The only
   other `settleRun` call in main.ts is the wave's own (about line 6076, behind `this.settled`); look for other double settles too.
2. **The deploy screen** (director's decisions):
   - No placement tile and no placed hero under `#formBtn` or behind the king's disc, on all four turned sections, at 360x780, 393x852 and
     412x915. Fix it where the camera's room is worked out (`measureSafeRect`, `deployFrame`, `render/deployCam.ts`), so later buttons are
     counted too; do not just move the button. A pure rule with a test; before and after pictures.
   - Same cause, likely: wave 3's deploy pushing the party into the top corner (`suggest-wave-3-deploy-camera.jpg`,
     docs/samples/fix-first-hour/ on `claude/fix-first-hour`).
   - The king hides heroes on the near row's middle tiles: fade him to about a third while a hero stands in, or is dragged over, his box
     (`kingCover` in `src/kingFieldRules.ts` on that branch), or something better with the reason. Before and after at 393x852 and 360x780.
   - `#relicSeal` lies wholly under `#formBtn`. Lay Formation, the seal, the tactics switch, the round buttons and the rune bar out together:
     none over another or over a deploy tile, at the three sizes, on a new, a middling and a full save; add a check that no two overlap.
   What I know: army runs only show it on some sections. Undead Legion, Normal or Hard, waves 9 and 13 showed it at 393x852; I also saw a hero
   under `#relicSeal` on the road at 360x780.
3. **`tools/freeze-fix/soak.mjs`** (director: fix the tool, then run it once). `poke()` must tap Resume on the `#fightPause` card that
   PAUSE-TIPS raises when it hides the tab. Until then its "stall" flags mean nothing.
4. **The raven pictures answering 404**: `ravens/raven-perch.webp`, `raven-fly.webp`, `letter-sealed.webp`, `campfire-far.webp`
   (`RAVEN_ART`, `src/heroField.ts:75`). Art still to come, listed in docs/art-needed.md, with code-drawn stand-ins: not a player's bug, but four
   failed requests a page load, and they make `tools/march-stays/film.mjs` exit 1 although every hand-over held. I have no decision from the
   director on it; asking only for files the build has would do.
5. Finish the pass at 412x915: `--only restless-modes` (the daily and the road) and restless ogres and golems. Restless golems has not been
   finished at any size.

## The tools

```
npm run web
node tools/fix-runs/runs.mjs --only army,daily,road,loss,quit,reload,restless,restless-modes \
  [--armies 0,3] [--tiers 0,2] [--strong] [--real] [--size 360x780] [--seed 1] [--pages 3] [--name x]     # OUT= and ROOT= as well
```
An army run takes 4 to 7 minutes, the road scenario about 18. `play()` in player.mjs also takes `backOnly: true` (everything answered with
Back); no scenario uses it yet. Build a fix aside with `node build.mjs --out out/web2` and set `ROOT=`.

## Seen, not fixed

- At 360 wide the Daily card's theme block runs past the card's frame.
- A boss's Hunter's mark pays crowns (40 to 180 by tier) told only by a toast: the wave card's "+N crowns" leaves them out.
- `tools/long-road/map.mjs` fails: the War Council is up where it wants the camp. I believe the road's first film delays the Council past its
  fixed wait; not proven.

## Traps

- **`covered` in report.json is always `{}`**: it is a Set, which JSON drops. The key says it happened, never on which waves. Make it an array.
- **Leaving mid-fight is untested.** A fight has no Home button, so the `quit` scenario's step is skipped in silence (`homeInFight: false`). My first
  report to the director said it was checked; it was not.
- The WIP line: `quit` stops at wave 3 with 1 hero placed, not 3. At 412x915 the party had only 2 or 3 heroes there, the stop was missed, the
  army was played to its end and two false "no Continue" problems were reported. Not run since the change.
- In that same batch `restless-daily` ended with "Target crashed" at about the time the full test suite ran out of memory. I take it to be that,
  but did not run it again. Do not run three pages and the test suite together.
- 0.793.0 locks x2 speed until 7 army stars: `richSave()` has far more, a thinner save needs them.
- A page fades in: tap only once it is wholly shown (`tapOn` waits). The stepped clock does not move CSS or timers.
