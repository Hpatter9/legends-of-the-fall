# Hand-over: claude/fix-saves (FIX-SAVES, FIX-SAVES 2, and FINGERS begun)

Written as the builder was moved to another session. Everything below is on the branch `claude/fix-saves`.

## Heads

- **Safe to merge: `34f91342`.** It holds 0.795.0 (`claude/rel-795`, merged in as the director asked), FIX-SAVES and FIX-SAVES 2 (both
  already taken by the director: `4c51d8bf` in 0.795.0, `5b8ea1c8` for 0.796.0), and from FINGERS one small fix with its test plus tools.
  Typecheck passes; `npm test -- fix-fingers fix-saves.test` passes (15). The web build of this head was made (`out/web-ff`) and the
  player run on it. The full test suite was not run on it.
- **Final head: the commit after it, "WIP, not to merge".** It adds only the helpers' unfinished tools (`tools/fix-fingers/twice.mjs`,
  `closed.mjs`, `closed-probe.mjs`) and this note. No `src/` or `test/` change is in it.

## Done

- FIX-SAVES (nine save and load bugs) and FIX-SAVES 2 (the director's four): see `docs/notes/fix-saves.md`. Nothing is owed there.
- FINGERS, so far:
  - `tools/fix-fingers/lib.mjs`: the three saves (`SAVES.new/mid/rich`; rich has a full War Horn and an Eidolon bound), a phone's page
    with real touches through the debugger (`fingers.tap/double/two/drag/pinch/long/back`; a drag can end in `touchCancel`), and
    `look()` (the page's state, wallet, and every error since the last look; `console.error` and fault-like `console.warn` count).
  - `tools/fix-fingers/player.mjs`: the seeded player and its checks after every step (fault, dead, flows, left, clock). Flags go to
    `out/fix-fingers/<save>-<width>-s<seed>.json` with the last 14 steps and a picture.
  - One fault fixed, with its rule in `test/fix-fingers.test.ts`: a fight that ended with a spell half aimed left the aim's slow pace
    (or, with Pause while aiming, its stop) behind, so the next fight opened slowed or stopped (`begin()` in `src/main.ts` now sets
    `aimPace = 1`).
- `docs/notes/fix-fingers.md` is **not written yet**.

## Half done, and where

- **The player's reach is thin.** In the first twelve players (350 steps, 393 wide) most time was spent at the camp; fights were met by
  the seeds that start in one, and **no show was ever met** (no boss entrance, ultimate, Eidolon call, film, draw's flight). I then
  weighted it towards fights, made it go back into a run after 25 steps at the camp, and gave the rich save a full horn; that second
  run (seeds 2,5,8,11,14,3, rich and mid, 360 wide, 450 steps) was stopped part-way for the hand-over. The `new` save has not been run
  at all, nor 412 wide. `--until N` replays only the first N steps of a seed, for shrinking; replay is in real time, so it is close to
  repeatable, not exactly.
- **`tools/fix-fingers/twice.mjs`** (a helper's): runs end to end, `--only a,b --kinds d0,d15,d30,d50,two,roll,close --probe --list -v`;
  20 to 35 s a trial, so run it in `--only` batches; `--probe` first on the scenarios never run. A press that does what two patient
  presses would is passed only where the scenario carries a `twice:` reason (the helper set that on Hire, talents, a spell's Rank up,
  achievements' Claim and the Hall's Claim: the last four are guesses to check).
- **`tools/fix-fingers/closed.mjs`** with `closed-probe.mjs` (a helper's): rule 1 runs end to end
  (`--sizes 393 --rule 1 --quick --only name --ways own,back -v`); rule 2 has never run. Its results file is written only at the end,
  so read the `-v` log; a leftover from one scenario gets into the next one's baseline and hides a repeat.

## Read this first: the player's taps were not landing

`fingers.tap(target)` passed a target's `id: ''` (its element id) as the touch's id, the debugger refused it, and the error was
swallowed. So in every player run so far, **taps, double taps and two-finger presses on buttons did nothing**; only taps on bare
points, drags, pinches and Back reached the page. That is why the player barely left the camp, and its "no flags" means little.
Fixed in `tools/fix-fingers/lib.mjs` in the WIP commit (`typeof p.id === 'number'`), not yet re-run. **Run the player again before
anything else.** The helpers' tools passed bare points and were not affected.

## Faults confirmed by a helper, not yet fixed (393x852, rich save; none re-checked by me)

1. **The king's spell nodes lie over Settings in a fight and answer taps.** Rich save, army run, Hire, Fight!, phone's Back (Settings
   opens): four small spell nodes show on top of the Settings list, and a tap on one opens the spell fan over Settings. 4 of 4.
   Cause: `src/spellFan.css:40`, `.sfNodes` is fixed at z-index 15 and `#settings` is 7 (`src/index.html`); the rule near
   `spellFan.css:100` hides the peek outside a fight but not under Settings. Smallest fix: hide it while Settings is up. Picture:
   `out/fix-fingers/closed/393-fight-settings.png` (not committed).
2. **Back cannot close the War Horn's fan, and opens Settings under it.** A save with a full horn and an Eidolon bound, a fight, tap
   the War Horn (the fan `.hfLayer` opens), Back: Settings opens underneath, and every later Back does the same; nothing closes. 3 of 3.
   Cause: `.hfLayer` (`src/hornFan.ts:36`) is not in `BACK_LAYERS` (`src/backRules.ts`). Smallest fix: add it as an overlay (check that
   a tap on the layer is its close, else name its control).
3. **The rune row's frame loop runs on under the camp.** A run, a wave won so the run holds a rune, the next deploy, Back to the
   camp: `src/runeFloat.ts:368` runs at about 57 frames a second and its drips canvas is painted 5 to 7 times a second, for minutes.
   3 of 3 with a rune in the bag. Cause: under the camp `Game.frame` returns early, so RuneFloat's own `loop()` takes over, gated only
   on the band being hidden; the band is not hidden because `canEdit` (`src/main.ts`, about 5804) ignores `homeUp`. Smallest fix:
   `canEdit` false while the camp is up, with a `syncRunes()` where `homeUp` changes. (Speed and battery: tell the director too.)
4. **Back does nothing while a tip's "Got it" is up beside its anchor.** Rich save with no tips seen: Back closes the first tip, the
   next tip is up, Back answers "none" five times. Seen in one run only. Cause: `topLayer()` (`src/phoneBack.ts`) hit-tests four
   points on the centre column, and a bubble beside its anchor can miss all four. Smallest fix: also hit-test each open layer's own
   middle.

## Suspected, not confirmed

- **The fight runs on under Settings** (the clock went 3500 to 4300 ms in 1.5 s with Settings open, 2 of 2). The gear does the same, so
  it may be by design; with fault 1 it means spells can be cast from under Settings. Ask the director.
- **The defeat sting rings on at the camp** after a loss, result, recap and home (seen once). Nothing stops it on leaving
  (`endVictory` in `src/render/sound.ts` returns unless victory music is on; `setScene` never stops a sting). May be intended: the
  owner's call.
- **Recycle's "Sure?" on a two-star hero** (`src/main.ts`, about 5745): the confirm is "a second tap within 3 s" with no least gap,
  so a 30 ms bounce should ask and answer at once and sell the hero. By reading only: the helper could not reach the button.
- **`afterResult()` has no guard of its own** (`src/main.ts`, about 4865; `#next`): fine in what was run; the army's last wave
  (`armyWon`) was never pressed twice.
- **A chest's button keeps the index it was drawn with** (`src/chestStash.ts:55-60`): passed every press because the chest's show
  covers the button at once; safe by accident, not by rule.
- **Ten ravens, Back twice mid-flight**: a hero's arrival was still up after four more Backs. May simply not be skippable yet.
- **Between a won wave and the next deploy, Back does nothing for about 7 s** (through the march). Probably by design.
- **Settings, a sub-page, at 360 wide** (`rich-360-s11`): the player flagged "nothing to tap". With its taps not landing (above), this
  is almost certainly the tool.
- Not faults: the Castle's one extra layer after five visits (probably one element made lazily), the daily's "loops doubled" (a slow
  first visit), the achievements view's interval (a toast's timer, gone in four seconds).
- **Seen in passing:** this build shows a "Developer" row in Settings under automation, though CLAUDE.md says no build has one. Check
  whether a player's build does (`toolsOn`), and tell the director if so.

## What the helpers' checks passed

- **Twice (`twice.mjs`), against a single-press control:** Build on a plot, a chest from the stash, Open all chests, the Rank up card,
  the wave card between waves, a lost run's Next, Auto merge, merge by tap, Fight! (the clock not running double), Send 1 raven, Send 10
  ravens. Hire pressed twice hires twice, as two patient presses would. Two fingers truly down at once make no click in Chromium, so
  the real second-finger test is a tap on a second button 20 ms later (`roll`). **Never run:** Upgrade, Hester's stall, the quest
  board's Claim, achievements' Claim and Claim all, the Hall's set, talents and Auto talents, a spell's Rank up, the daily chest, the
  plot's "+" and list, Auto place, March to battle, the army's last wave, Recycle, a Boon pick, the card's Merge button, rune merges,
  merge by drag, the rank-up list, the raven shop's Chests; gaps of 15 and 50 ms.
- **Closed (`closed.mjs` rule 1), sound, loops, paint and leftovers:** the camp, Castle, Heroes, Rookery, king's tree, Settings and a
  page of it, achievements, codex, shop, trophies, a hero's page (own way out, Back, Back twice, Back at 50 ms, two fingers, five
  visits); the War Room, quest board, Long Road, party, a film skipped mid-way, one raven's draw (own, Back, Back at 50 ms); a deploy,
  a fight, an ultimate, victory music. **Never run:** anything at 360 wide; rule 2 (Back from every layer: its walker was rewritten
  and has not run once); a show confirmed up at the moment of Back (boss entrance, ultimate, Eidolon call); a loss confirmed lost.

## Left to do, in order, with the director's decisions

The director's brief for FINGERS (his words, shortened; all of it stands):

1. The seeded player: random taps, double taps, two fingers, drags off the screen or cancelled, pinches, long presses and Back
   (`window.__phoneBack`), weighted towards buttons and moments of change (a card opening or closing, a march, a merge half dragged, a
   spell half aimed, a draw's raven in flight, a show playing, a page changing). Several seeds side by side, at 393x852 and 360x780,
   over every tab, card, deploy, fight and result, on a new save, a middling one and a rich one. **Still owed:** the new save; reach
   into shows, merges half dragged, spells half aimed, a draw's flight; more seeds.
2. After each step: no fault on the console; never a screen with nothing that answers a tap; never two flow screens at once; nothing
   left lit, dimmed, dragged or paused after its card has gone; the fight's clock running when nothing should hold it; nothing gained
   or lost by a double tap (every Buy, Claim, Send, Build, Merge, Rank up and Fight! twice within 50 ms, and with a second finger on
   another button); every closed screen's sound and loops stopped. **Still owed:** the double-tap half (`twice.mjs`) end to end; the
   sound-and-loops half confirmed.
3. Shrink each fault to its few steps, fix it small, keep the steps as a test: the rule in `test/`, the page's half in
   `tools/fix-fingers/`.
4. Layout, speed and words faults go to the director in a line with a picture, not fixed here.
5. Split among parallel helpers by area without overloading the machine (four cores: three browser pages at once is the most that
   stayed steady here).
6. Report as before: the head safe to merge, each bug in one plain sentence, what ran and what did not. The note is
   `docs/notes/fix-fingers.md`.

Standing decisions from earlier: never change `package.json`'s version or `src/updates.ts`; never open a pull request; push only to
this branch; when merging a release, take `origin/claude/rel-<number>`, not `main`; keep this branch's `saveRun` at the foot of
`src/main.ts` in any conflict; the version stamp in the save and the nineteen unchecked fields' readers are left for now.

## How to run the tools

```bash
npm install && npm run typecheck && npm run web
node tools/fix-fingers/player.mjs --seeds 1,2,3 --saves mid,rich,new --sizes 393,360 --steps 400 --jobs 2   # ROOT=<folder> for another build
node tools/fix-fingers/player.mjs --seeds 11 --saves rich --sizes 360 --until 390 -v                          # replay a seed's first steps
node tools/fix-fingers/closed.mjs --only fight        # a helper's; see its head for the names
node tools/fix-fingers/twice.mjs --only <name>        # a helper's, unfinished
npm test -- fix-fingers fix-saves                     # the rules
```

A seed's starting place is fixed by the seed (`seed % 6`: camp, army deploy, fight, Long Road, daily, fight); `--start` overrides it.
The FIX-SAVES tools are in `tools/fix-saves/` and listed in `docs/notes/fix-saves.md`.

## Traps

- **Do not rebuild `out/web` while a tool is serving it.** Build a side copy (`node build.mjs --out out/web-ff`) and point the tool at
  it with `ROOT=`.
- **`git add -A` takes a helper's half-written tool with it.** That is how early drafts of `closed.mjs`, `twice.mjs` and (earlier)
  `reloads.mjs` got into commits. They are tools only, but check `git status` before a commit meant to be safe.
- **The game opens cards on its own at the camp** (gates settled, tutorials). `ready()` in `tools/fix-saves/lib.mjs` closes them; a
  blind "press the last button" opens the Tutorials sheet instead.
- **A save with no king chosen opens on the king's pick, not the camp**, so a tool waiting for `__game.home` waits for ever.
  `settled(save)` in `tools/lib/settledSave.mjs` gives a save a king, its gates and its tutorials read.
- **Storage events reach the other tab only.** With two pages in one browser context, the second page loading can change the save
  (settling old slots) and take the first page over ("The game is open elsewhere"); that is the FIX-SAVES rule working, and it will
  stop a two-page tool that did not expect it.
- **A foreground command is moved to the background after ten minutes, and a background one is stopped at its time limit**; pipe
  nothing through `tail` if you want to read progress while it runs.
- **The software renderer is slow and uneven**: fixed sleeps are not enough. Wait for a condition, and re-run a failure three times
  before calling it real (the service worker update check failed once under load and passed twice).
- **`settleRun` is still called by the Rookery's on-close** (`src/main.ts`); FIX-RUNS has it. If it shows up as a gain from "a double
  tap" at the Rookery, it is that, not a new fault.
- **The leftover check for `aimPace`** is only meaningful during a fight (it is stepped only then); the player checks it that way now.
