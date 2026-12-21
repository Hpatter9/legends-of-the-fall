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

(QUEST-WAIT follows in its own commit.)
