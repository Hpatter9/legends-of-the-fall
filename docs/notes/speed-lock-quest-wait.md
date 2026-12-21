# SPEED-LOCK and QUEST-WAIT: two rule changes

Two of the owner's calls, one commit each.

## SPEED-LOCK: ×2 opens at 7 army stars

**Before:** ×2 was open from the first fight; ×3 opened on a tier already cleared, or during an auto-replay.

**Now:**

- **Under 7 army stars a fight runs at ×1 only.** The stars are `totalStars` (`src/sim/armies.ts`), the same count that opens the armies,
  the spell slots and the rune bench's Auto. The number is `FAST_STARS` in `src/sim/speedLock.ts` (pure).
- **The speed button shows as locked:** the one-chevron medallion dimmed, with the painted lock (`ui/sweep/lock.webp`, ART-SWEEP) at its
  foot (`#top #speed[data-locked]`, `src/paintedButtons.css`). A tap changes nothing and says why in a toast: "Faster fights open at 7 army
  stars (you have 3)" (`fastLockLine`); tapped again and again it says so once every few seconds. Its `aria-label` says the same.
- **At 7 stars ×2 opens, told once:** "Faster fights unlocked · tap the speed button for ×2" (`FAST_LINE`, `tellFast`), a toast on the next
  deploy screen, where the deploy helpers tell theirs (`Game.tellUnlocks`), so the run's recap lists it in its news. `Meta.fastTold`
  remembers it.
- **×3's rule is unchanged** (a tier already cleared, or an auto-replay), but it is never open while ×2 is shut: `maxSpeed`
  (`src/sim/autoReplay.ts`) now answers 1, 2 or 3, and answers 1 whenever `fastOpen` is false. An auto-replay under the stars runs at ×1.
- **Everything that sets the speed goes through one place:** `Game.setSpeed` holds the speed to `fastest()`, which is `maxSpeed`. The
  test checks nothing else writes `this.speed`.
- **Old saves.** A save from before the lock has no `fastTold`: on load (`settleFast`, called from `loadMeta`) one with 7 stars or more
  is marked told, so it has ×2 open and gets no notice; one with fewer is told when it wins them. A save that had picked ×2 in Settings and
  has under 7 stars fights at ×1 (the setting is kept, and is its starting speed again once the stars are won).
- **Settings, Gameplay, Fight speed:** under the stars the ×2 choice is disabled and the row's hint is the lock's line.

Files: `src/sim/speedLock.ts` (new), `src/sim/autoReplay.ts`, `src/sim/meta.ts`, `src/main.ts`, `src/settings.ts`,
`src/paintedButtons.css`; `test/speed-lock.test.ts` (new: the gate, ×3 behind it, the notice once, old saves, the page),
`test/autoplay.test.ts` (its ×3 test now wins the stars first); `tools/speed-lock/shots.mjs` (the fight's top bar shut, tapped and open at
the three phones, with checks).

The tutorials and tips: none speaks of ×2 or ×3 (the pause tutorial only says the pause button is "beside the speed"), so none changed.

**For the tools:** many tools call `__game.setSpeed(3)` on a save with no stars. It was held to ×2 before; it is held to ×1 now, so those
runs take about twice as long. A tool that needs the speed should give its save 7 stars (as `tools/speed-lock/shots.mjs` does).

Older notes this changes: `docs/notes/auto-play.md` ("x3 speed") and `docs/notes/battle-ui.md` (the speed carried from wave to wave).

## QUEST-WAIT: a claimed place refills after 4 hours

**Before (QUEST-DAILY):** a claimed paper left its place empty until the first opening on a new day.

**Now:**

- **Each place emptied by a claim records when** (`QuestState.emptied`, by place; the device's clock in ms, passed in by the page as the
  date is: `handIn(m, id, date, now)`, `claimPaper(m, id, date, now)`).
- **It takes the waiting pool's head the first time the board is opened, or the home screen drawn, 4 hours or more after**
  (`QUEST_WAIT_MS` in `src/sim/questBoard.ts`; `restockBoard(m, date, pool, now)`, `openBoard` the same). Each place has its own wait, so
  they refill one by one; two due at once fill in the board's order.
- **Midnight still refills every empty place**, as before (the day's restock, `restockDue`), and ends every wait. Nobody waits longer than
  they did.
- **A king's quest keeps its exception** (`pinsAtOnce`): it goes up at once, into the first empty place, waiting or not.
- **The clock set back.** A time recorded later than now counts as now: `waitLeft` never answers more than the whole wait, and the restock
  writes the time back to now, so a place is never held longer than 4 hours from the moment the game is next seen.
- **Old saves.** An empty place with no time recorded fills at the next opening. The same goes for a place the pool had nothing for: once
  its wait is over it keeps no time, and takes the next quest to join the pool.
- **The sim reads no clock.** Without `now` (the old tests, the bots) only the day's turn and the king's quests fill a place, as before.
- **The board shows the wait:** an empty place has its nail and, burnt into the planks, "New quest in 2 h 14 m" (`waitLine`, to the
  minute, rounded up), the sooner of its own wait and the day's turn (`soonest`). The sub line says the soonest of them. While the board
  is open the lines are written again every 5 seconds (`WAIT_TICK_MS`), and as a wait ends its paper is pinned up then and there (not
  while a paper is being read or torn down; the next tick sees to it). A place that waits only for a quest to give says "No quest waiting"
  (`EMPTY_LINE`, which was "New quests tomorrow").
- **Nothing glows for a paper that is not there:** `questsWaiting` is unchanged; the home screen's restock pins a due paper, unread,
  before the "!" or the bundle lights.

Files: `src/sim/questBoard.ts`, `src/sim/quests.ts`, `src/questBoard.ts`, `src/questBoardRules.ts`, `src/questBoard.css`, `src/home.ts`;
`test/quest-wait.test.ts` (new: the wait, one by one, midnight, the clock set back, old saves, a save and a load, the king's exception, the
words), `test/quest-daily.test.ts` and `test/quest-complete.test.ts` (the page's calls and the empty line's words, to match);
`tools/quest-wait/shots.mjs` (the board at the three phones: a claim, three waits, a wait ending with the board open, a time from the
future).

Older notes this changes: `docs/notes/quest-daily.md` ("Claims wait", "an empty place says so") and `docs/notes/quest-board.md` (the empty
place after a claim).

## Checked

`npm run typecheck`, `npm run web`, `npm test -- quest speed-lock autoplay ui-standard settings painted` (230 pass),
`node tools/speed-lock/shots.mjs` and `node tools/quest-wait/shots.mjs` at 393x852, 360x780 and 412x915 (all good). Pictures:
`docs/samples/speed-lock-quest-wait/` (`top-locked-*`, `top-tapped-*`, `top-open-*`, `speed-locked-*`, `speed-open-*`; `quest-claimed-*`,
`quest-waits-*`, `quest-refilled-*`).
