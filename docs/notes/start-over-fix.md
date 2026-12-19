## START-OVER-FIX: a new game is a new game

Start over (Settings, the save page) wiped the saves and loaded the page again, but the page's own save as it is put away (IPHONE-SAVES 2's
flush on `pagehide` and `visibilitychange`, `src/main.ts`) ran during that reload and wrote the game still in memory straight back, so the
player came back to the game they had left.

- `src/sim/saveGuard.ts`: `stopSaves()` / `savesStopped()`. Once stopped, `guardedSave` (which every meta, run and slot save goes through)
  writes nothing until a new page loads.
- `src/settings.ts`: Start over calls `stopSaves()` before it wipes, and wipes `WIPE_KEYS`: the saves (`SAVE_KEYS`, unchanged, still what
  the save code copies) and the device's record of what the game has shown (the notices owed, the heroes' arrivals, the war table's
  ranks, the quest board's stamps, the tips, a lost context's resume and any unreadable saves kept aside). Settings, sound, the updates
  read and purchases stay.
- `test/start-over.test.ts`.
