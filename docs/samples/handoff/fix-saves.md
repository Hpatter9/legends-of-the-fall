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
- **`tools/fix-fingers/twice.mjs`** (a helper's: every Buy, Claim, Send, Build, Merge, Rank up, Fight! pressed twice within 50 ms and
  with a second finger, against a control page). Unfinished; its probes' pictures are in `out/fix-fingers/twice/` (not committed). I had
  no report from it when I stopped: treat it as a draft and run it before trusting it.
- **`tools/fix-fingers/closed.mjs`** (a helper's: every closed screen's sound and loops, and Back from every layer). It ran several
  batches; its logs are in `out/fix-fingers/closed/run-393-*.log` (not committed; the lines that matter are copied below).

## Faults seen, not yet fixed (none confirmed by me; each needs its three re-runs and its cause)

From `closed.mjs`'s logs at 393 wide (129 and 336 checks; the helper had not yet sent its own account of which are real):

1. **A fight ran on under Settings.** Back in a fight opened Settings; the fight's clock went 3500 to 4300 ms in 1.5 s under it, and the
   king's spell nodes lay over Settings and answered taps (picture: `out/fix-fingers/closed/393-fight-settings.png`). Likely the most
   serious. Look at `pauseFight` and the Back hook's `pause(place)` in `src/main.ts`, and `#spellFan`'s layer against `#settings`.
2. **Back twice during a ten-raven draw** left the hero's arrival (`.earnedArrival` in `#revealHost`) up over the Rookery.
3. **Back mid Eidolon call, then the wave won, then Back** ended with Settings open over a running fight (same family as 1).
4. **The rune drips' canvas kept painting** (`src/runeFloat.ts:368`, about 57 frames a second, `canvas.rfDrips`) four seconds after a
   boss entrance was backed out of and the wave won; again after Settings, Back, a wave won and the next deploy.
5. **The daily opened five times ran its loops several times over**: Pixi's ticker and `runeFloat`'s frame 25 a second on the fifth
   visit against 3 on the first; the interval at `src/main.ts:566` 10.8 a second against 2.2.
6. **The Castle visited five times** left one more fixed layer and one more child of the body each time (45 to 46, 43 to 44).
7. **After a loss, at the camp, the defeat sting still rang** four seconds on.
8. **The achievements view's interval** (`src/achievementsView.ts:158`) ran about ten times a second after a draw and after a victory;
   the log says it was gone four seconds on, so this may be nothing.

From the player:

9. **Settings, a sub-page, at 360 wide** (`rich-360-s11`, steps 377 to 390, picture `out/fix-fingers/rich-360-s11-0-dead.png`): flagged
   "nothing to tap for 6 s" four times. I think this is the tool not seeing that page's rows as buttons, not a dead screen. Check the
   picture first.

For the director, not for this branch: none of the above is layout, speed or words as far as I could tell.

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
