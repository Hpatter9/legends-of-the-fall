# FIX-SAVES: saving and loading, audited

Release 0.791.0 fixed Start over ([start-over-fix.md](start-over-fix.md)): the page's save as it is put away wrote the old game back. The
owner's worry was that there were more bugs of that kind. This is the audit of everything that saves or loads, the bugs it found and
fixed, what was checked and found sound, every key the game keeps on the device, and the ideas not acted on.

## Bugs fixed

Each was reproduced first, on the built page or in a test, and has a test in `test/`.

1. **Load save code did nothing.** A player pasted a code from another phone, tapped Replace and reload, and came back to the keep
   they already had. The cause was the Start over bug again: the code's keep was written, then the page's save as it is put away for
   the reload wrote the keep still in memory over it. Now saves stop (`stopSaves`) once the code is written, as Start over stops them.
   The old keep's notices owed and marks of what it had been shown (`SHOWN_KEYS` in `src/settings.ts`: the notices, the heroes'
   arrivals, the war table's ranks, the quest board's stamps) are cleared too, so the loaded keep is not shown the old keep's notices.
   `src/saveCodeView.ts`, `src/saveCode.ts` (`clearShown`); `node tools/fix-saves/load-code.mjs`.
2. **Two tabs: the tab left behind wrote its old keep over the newer one.** With the game open in two tabs or windows of one browser,
   whatever was earned in one was lost the next time the other saved (a wave's end, or just being put away), and a Start over made in
   one tab was undone by the other. Each page holds the whole keep in memory and writes the whole of it. Now a page that sees another
   page write a save (the browser's `storage` event) stops saving at once and puts up a card, "The game is open elsewhere", with one
   button, "Load the game again", which picks up the newer keep. `src/otherTabRules.ts`, `src/otherTab.ts`;
   `node tools/fix-saves/two-tabs.mjs`, the card at the three phones `node tools/fix-saves/shots.mjs`.
3. **A saved run that could not lay its board left the game on "Could not start" for good.** The page lays a loaded run's board as it
   starts. A run that read as a run but threw there (its king's relics written as something else, a land the game does not have, a
   castle of nothing) stopped the start on every visit, with the keep safe in the storage and no way to reach it. Three things now:
   - such runs are mended as they load (`mendRun`, `catalogueRun` in `src/sim/run.ts`: the castle a new one, the land the run's own by
     its army, the relics only what reads as relics; a road run on a stretch that is no whole number is not carried on);
   - the start-up tries the board first (`runLays`), and a run that still cannot lay it is treated as a damaged run: kept aside under
     `legends.run.unreadable`, taken out of its slot once that copy is safe, and the player told once ("Your run could not be read");
   - Continue and the three modes' own slots (quest battle, Muster, Long Road) check the same way, so a button never does nothing.
   A damaged run was also told of again at every visit until a new run was begun; it is now told of once.
   `node tools/fix-saves/bad-run.mjs` (run it with `ROOT=` on an older build to see "Could not start").
4. **One bad number could cost the whole keep.** `loadMeta` took a save for a keep only if its crowns and seed were numbers and its
   heroes a list. A number that is not one (the result of a bad sum anywhere in the game) is written to the storage as `null`, so one
   such sum in the crowns would have had the whole keep taken for a damaged save and begun afresh (the old one kept aside, but out of
   the game). Now a save that reads as a keep by the rest of it is mended (`mendKeep` in `src/sim/meta.ts`): crowns that are no number
   read as none, a missing seed takes a new one, a missing list of heroes is put together from the party and the heroes with XP or
   shards. The same for a run's gold (`mendRun`). No such bad sum was found; this is the net under one.
5. **An old keep learnt some spells a visit late.** A save from before the castle's gates is given its Mage Tower as it loads, but the
   tower's spells had been handed out a few lines earlier, so they arrived on the second visit, or at the first wave's end with a "new
   spells" notice for spells the save had long had the right to. They are now learnt in the same load (`loadMeta`).
6. **The camp offered to carry on a run never begun.** Closing the Rookery saved "the run"; with none going that is the board behind
   the home screen, so the Battle page showed Continue for wave 1 of a run the player had not started. It now saves only a run the
   storage already holds (`src/main.ts`). `node tools/fix-saves/phantom-run.mjs`.
7. **A run holding a hero the game does not have stopped the game from starting.** Found by opening the old saves in the built game.
   The fight's rules laid such a run's board without complaint, but the page draws every hired hero as it starts and had no picture to
   draw: "Could not start", on every visit. No hero has left the game so far, so no real save holds one today (the old run that showed
   it was made by the tool with a name 0.25.0 let through); the day a hero is taken out or renamed, this would have been the start of
   every player with one hired. A hero of a kind the game does not have now leaves the run as it loads, with its place in the squad
   and the draw pool (`catalogueRun`), and the rest of the run carries on. The page's first board is also laid inside a net of its own:
   whatever a saved run cannot draw, the game starts, the run is kept aside and the player told.
   `node tools/fix-saves/old-on-page.mjs` opens all 24 old saves in the built game.
8. **One wave could cost its lives twice.** A hero fell mid-fight, a life raised it, and the page was closed (or thrown away by the
   phone) before the wave ended. The wave is fought again from its start when the page comes back, as it should be, but the run had
   been written in the middle of the fight with the life already spent, and a party fall's gold already paid: the second fight began a
   life down, and could pay the gold again. Seen in the daily and a quest battle. The run is no longer written mid-fight (`onLives` in
   `src/main.ts`); the wave's end writes it, with the lives it really cost.
9. **A Boon pick was lost by closing the page on the Long Road.** With the pick of three up after a mid-boss (or on the card before
   it), the page was closed. Taking the road up again went straight to the next stage with no pick; it came back only after the next
   wave was won, and not at all if that wave was lost. Continue on the road now raises a pick left waiting, as Continue does for the
   other runs (`setOutOnRoad`).

## Checked and found sound

- **Every settle-once migration**, run twice, three times, and half-way (the keep read and saved, the page closed before the slots
  were settled or the notes said): the Assault, the Last Stand, the Calamity, the Weekly Trial, the old tower climb, the gear, the
  Spell Lectern, the stones' gift, the keep's map, the castle's gates, the kings, the spell tree and the passives' casts. Nothing is
  paid twice and nothing lost. `test/fix-saves-old.test.ts` does this on:
  - **24 real old saves**, made by those versions' own code out of the git history (0.25.0 to 0.791.0, evenly spread:
    `node tools/fix-saves/old-saves.mjs` writes `test/fixtures/fix-saves/<version>.json`: a new keep, a keep past the starter pick with
    some progress, the old starting five's keep, and a run at wave 1);
  - **one keep holding everything since retired at once**, with a run left in each old slot.
- **Missing fields, extra fields, wrong types**: `test/fix-saves-fuzz.test.ts` loads about 8,000 keeps as the page loads them (every
  field of three keeps, at every depth, swapped for each kind of wrong value or taken away, and every field `Meta` names that the keep
  lacks set to each wrong value): none throws, none is taken for a damaged save, each saves and loads again. `test/fix-saves-run-fuzz.test.ts`
  does the same for about 2,000 runs (an army's, the daily's, the road's), loading each and laying its board; this is what found bug 3.
- **A truncated or unreadable save**: kept aside under `legends.meta.unreadable` (a run's under `legends.run.unreadable`) and the
  player told, as GUARDED-SAVES built it (`node tools/release-audit/robust.mjs --only corrupt`, `--only run`: both pass).
- **Storage that is full, refuses or cannot be reached**: every write on the device is inside a `try` or goes through `guardedSave`;
  a storage that cannot be reached at all is stood in for in memory (IPHONE-SAVES 2). Read through, call by call.
- **The service worker updating mid-run** (`node tools/release-audit/sw-update.mjs`, passes): the new worker takes over without loading
  the page again; the card is offered on the home screen only, never in a fight; its Reload goes through the page's save as it is put
  away, and the new version reads the save the old one wrote.
- **Every key on the device** is either wiped by Start over or kept on purpose: `test/fix-saves.test.ts` reads every `legends.*` and
  `lotf*` name out of the source and fails on one that is neither (so a new key cannot be forgotten).

- **The page closed and loaded again at every awkward moment of a run**, on the built game: `node tools/fix-saves/reloads.mjs` plays
  each run twice from the same save and seed, once straight through and once hidden and reloaded at the moment, and compares the keep
  and the run at the end, field by field. Army run, daily, Long Road (a stage, a mid-boss's Boons, a waystone) and a quest battle; at
  the deploy, mid-fight, the fight just ended, the wave's card, the march, the next deploy, a lost fight and its card and recap, an
  army's first clear, the daily's chest, the waystone's pay. In every mode at every moment the crowns, stones, XP, king's XP, army
  waves and clears, chests, daily record, waystone pay and quest reward matched the run that was never interrupted: **no wave is paid
  twice and no pay is lost**. An ended run never came back as playable. A road run and an army run do not touch each other's slots.
  A hide and a show with no reload changed nothing. What it did find are bugs 8 and 9 above, and the two notes below. Its limits: the
  hide is simulated (the page told it is hidden, then a real reload), not a phone's tab really thrown away; the fights are stepped on
  the game's own clock; a whole pass takes about forty minutes. Events between waves, duels and the Warchief's Muster are switched off
  in this build (`RUN_EVENTS`, `NEMESIS`) and were not driven; nor were auto-replay or merges by hand.
- **Where the heroes stood was not kept** (a page loaded again at a deploy set them on default tiles). Built since: see below.

## Every key the game keeps, and what clears it

In `localStorage` unless marked. "Code" is whether a save code carries it (`SAVE_KEYS`). "Start over" is `WIPE_KEYS`. "Load code"
replaces a key the code holds, removes a save key it does not hold, and clears the four marks of `SHOWN_KEYS`.

| Key | What it is | Code | Start over | Load code |
| --- | --- | --- | --- | --- |
| `legends.meta` | the keep: heroes, crowns, castle, armies, quests, everything lasting | yes | wiped | replaced |
| `legends.run` | the run in progress (an army's, the daily's) | yes | wiped | replaced or removed |
| `legends.questRun` | a quest battle in progress | yes | wiped | replaced or removed |
| `legends.muster` | the Warchief's Muster in progress | yes | wiped | replaced or removed |
| `legends.road` | the Long Road's run in progress | yes | wiped | replaced or removed |
| `legends.roadStones` | the waystones' snapshots (the run as it stood at each) | yes | wiped | replaced or removed |
| `legends.tips` | the tips seen | yes | wiped | replaced or removed |
| `lotf-achievements-seen` | how many achievements the page has shown | yes | wiped | replaced or removed |
| `lotf-army-shown` | the army the Battle page last named | yes | wiped | replaced or removed |
| `legends.tower`, `legends.stand`, `legends.calamity`, `lotf-cal-hint` | old modes' slots and hint, read once on load, paid and emptied | yes | wiped | replaced or removed |
| `lotf.tavern.cam` | the old tavern's camera (`sessionStorage`; on the lists, never in a code) | no | (not reached) | (not reached) |
| `legends.notices` | notices owed to the keep, shown on the main menus | no | wiped | cleared |
| `legends.heroStatues` | the heroes the Heroes field has shown arriving | no | wiped | cleared |
| `legends.tableRanks` | the ranks the war table last showed | no | wiped | cleared |
| `legends.boardStamps` | the quest board's stamps seen landing | no | wiped | cleared |
| `legends.homeTip` | Safari's "add to home screen" tip, shown | no | wiped | kept |
| `legends.altarHelp` | an old help mark (also emptied on load, with the Calamity's) | no | wiped | kept |
| `legends.meta.unreadable` | a damaged keep's text, kept aside (the first only) | no | wiped | kept |
| `legends.run.unreadable` | a damaged run's text, kept aside (the first only) | no | wiped | kept |
| `legends.meta.unreadable.left` | the mark of a keep kept aside that the player chose to leave there | no | wiped | kept |
| `legends.ctxResume` | where to go back to after a lost graphics context (`sessionStorage`; read and removed at each start) | no | (not reached) | kept |
| `legends.ctxReloaded` | when the page last reloaded for a lost context (`sessionStorage`) | no | kept | kept |
| `legends.settings` | the settings, the ruler among them (the ruler travels in a code beside the keys) | ruler only | kept | ruler set |
| `legends.sound` | the sound switch | no | kept | kept |
| `legends.updatesSeen` | the release notes read | no | kept | kept |
| `legends.purchases`, `legends.fakeStore` | what was bought (the store's, and the test store's) | no | kept | kept |
| `legends.diag` | the device's log of stops (Settings, Diagnostics) | no | kept | kept |
| `legends.alive` | the page's mark while it is in sight, and its last deaths (begin-crash.md); the installed app only | no | kept | kept |
| `legends.faults` | the device's list of errors (Settings, Report a problem) | no | kept | kept |
| `legends.films` | how fast the device draws the shadow plays (Settings, Diagnostics) | no | kept | kept |
| `legends.probe` | written and removed at once, to see whether the storage holds | no | kept | kept |
| `legends.assault` (IndexedDB) | the withdrawn Assault's stored battle, dropped on load | no | kept | kept |

Two entries on Start over's list reach nothing, because the keys are in `sessionStorage` and it clears `localStorage`:
`lotf.tavern.cam` and `legends.ctxResume`. Neither matters (one is a camera, the other is read and removed at every start); they are
left as they are.

## The tools

All in `tools/fix-saves/`, each against the built game (`npm run web` first; `ROOT=<folder>` for another build):
`load-code.mjs`, `two-tabs.mjs`, `bad-run.mjs`, `phantom-run.mjs`, `start-over.mjs` (Start over with every key on the device and a
second tab open: nothing of the old game left, nothing written back), `shots.mjs` (the card at 393 × 852, 360 × 780 and 412 × 915, into
`docs/samples/fix-saves/`), `old-saves.mjs` (the old saves, from the git history), `old-on-page.mjs` (each of them opened in the built game), `start-failed.mjs`, `aside-keep.mjs`, `old-slots.mjs` (the second round's three), `reloads.mjs` (the page closed and loaded again at every moment of a run,
in each mode; `--only`, `--moment`, `--jobs`), and `lib.mjs` (the shared start).

## Found, not mine to fix

- **The Rookery settles the last run's end again each time it is closed** (`src/main.ts`, the Rookery's on-close callback calls
  `settleRun(..., { won: false })`). With an ended army run in memory, every close adds a "sat out" run to each hero not in it (three
  visits and every other hero is Rested), counts the Informant's runs down and ends a hunt again. Seen on the built page. Told to the
  director for FIX-RUNS.
- **The daily's Fight! replaces an army run in progress without a word.** The two share one slot (`legends.run`). The Armies page
  asks before a new army run replaces one ("Leave ...?"); the daily's start card does not. By reading, the reverse costs more: a
  counted daily left for an army run is practice when taken up again, with no chest. For the owner or FIX-RUNS to decide.

## Built next (FIX-SAVES 2, the director's four)

Four of the suggestions, built on the same branch after the first merge.

1. **A way back from "Could not start".** The loading screen's one line is now under a standard card, "The game could not start",
   with three choices that need nothing of the game to have started: Try again (load the page again), Copy save code (read straight
   from the storage) and Start over (two taps, as in Settings; `startOver` in `src/settings.ts` is now the one wipe both use). The
   fault is named in a line at the foot, for a report. `src/startFailed.ts`, `src/startFailedRules.ts`;
   `node tools/fix-saves/start-failed.mjs` (the start made to fail by a browser that gives no graphics context; the three phones).
2. **A damaged keep kept aside is tried again at each start.** If `legends.meta.unreadable` reads as a keep now (a later version may
   read what an earlier one could not), a card says what it holds and what the keep being played holds, and offers "Restore the old
   keep" or "Keep this one". It is never swapped in unasked. Restoring changes the two over: the old keep becomes the keep, and the
   keep being played is set aside in its place (with its runs in progress ended), so nothing is lost and the change can be made back
   the same way. "Keep this one" is remembered for that copy (`legends.meta.unreadable.left`, wiped by Start over), so the player is
   asked once. `src/sim/asideKeep.ts`, `src/asideKeepView.ts`; `node tools/fix-saves/aside-keep.mjs`.
3. **The heroes' places are kept with the run** (`Run.spots`, read with care in `catalogueRun`; the fight's rules never read it).
   Every save of the run on the screen carries them (`saveRun` in `src/main.ts`), and a run taken up from the storage (the start,
   Continue, a quest battle's, the Muster's and the road's slots) sets its heroes back on them; a tile that can no longer be stood on
   is passed over. The reload tool's deploy row, which failed on exactly this, passes.
4. **Old modes' slots are emptied only once the pay is safe.** The Last Stand's, the Calamity's and the old climb's slots are settled
   through a storage that holds their emptying back (`heldSlots`), and emptied by the first save of the keep that goes in (`onceSaved`,
   both in `src/sim/saveGuard.ts`). With the storage full, a page closed before a save goes in finds the slot again at the next start
   and pays it then; once the keep with the pay is written the slot is gone, so it is never paid twice.
   `node tools/fix-saves/old-slots.mjs`.

Two new cards (1 and 2) and the first round's "open elsewhere" card are all the standard ornate menu; shots of each at the three
phones are in `docs/samples/fix-saves/` on the branch.

## The storage gone wrong (FIX-SAVES 3)

Played on the built page: `node tools/fix-saves/storage.mjs` (`--only <name>`; `FROM=<folder>` for another version's build).

Bugs fixed (`test/fix-saves-full.test.ts`):

1. **An army's last win could be lost with its run.** With the storage full, the keep (grown by the win's pay) was refused and the smaller
   run, marked as finished, let in. Loaded again, the game had neither the pay nor the run. A finished run now waits for the keep that holds
   its pay (`saveAfter` in `src/sim/saveGuard.ts`): until that goes in, the run is still there to finish; once it does, both go in, so the
   wave is not paid twice. A run in progress is still saved at every chance.
2. **A full storage was taken for a private window.** At the next start the player was told "This browser is not letting the game save (a
   private window...)" and to open the game elsewhere, with their keep safe where it was. Now the first save refused says what is so: the
   phone's storage is full (`canHold` in `src/storageRules.ts`).
3. **The device's log of stops could keep a save out.** It is nobody's progress: a save with no room for it now takes the log's room.

Checked and sound: every write refused from the first, and a storage out of reach (the game plays, and says so once); room made again (what
was done meanwhile is kept); a keep, a run, and every other key cut off half written (the keep's and the run's text kept aside whole and the
player told, the rest read as none); a run begun under 0.795.0 carried on under this version and the other way about (the keep and the run the
same but for the king's tree's own marks); a new version arriving mid-run (`node tools/fix-first-hour/offline.mjs --only-update`).

Known limits:

- **An older version that opens a newer version's keep drops what it does not know.** Built since: SAVE-FORMAT, below. It protects only a
  phone whose version already has it (0.804.0 on).
- With the storage full for a whole session, a run in progress may go in while the keep does not: loaded again, the run goes on but the waves
  won meanwhile have not paid. The player has been told progress cannot be saved.
- The 5 MB is the web address's, shared with every other game at it.

## The number in the save (SAVE-FORMAT)

An older version that opened a newer one's keep dropped what it had never heard of (a hero with its XP and shards, a building, an army's
record), and its next save made that permanent. It takes a save code carried to a phone not yet updated, or a release taken back.

- Every keep is written with `format` (`SAVE_FORMAT` in `src/sim/saveFormat.ts`, 1 today). A keep with none is an old one and reads as before.
  The runs need no number: they are only ever written beside a keep of the same version.
- **When to raise it:** by one, only when a keep or a run can hold something the version before would drop or misread (a new hero, building,
  army, spell, relic, Boon, Eidolon or remedy; a field given another meaning). Not for each release. `test/save-format.test.ts` fails on a new
  name that came in without it; raise the number, then `UPDATE_SAVE_FORMAT=1 npm test -- save-format` writes the list again
  (`test/fixtures/save-format.json`). A field given another meaning it cannot see: that is for whoever changes it.
- **At the start**, a keep with a higher number stops the game before anything is made or read: saves are stopped, the keep and its runs stay
  as they are, and a card says so with Update the game and Copy save code (`src/newerSave.ts`). It comes back however it is closed.
- **In a save code**, it is refused before anything is written; the card offers Update the game, or Keep this keep.
- **Update the game** (`src/getUpdate.ts`): on the web the new version is fetched, let in and opened there and then, or a line says why not;
  the Android app from GitHub opens the release; a store's build has no button and says to update from the store.
- A newer keep kept aside as damaged is not offered back until the game is updated.
- Checked: `node tools/fix-saves/storage.mjs --only newer` (the three phones), `node tools/fix-saves/update-button.mjs` (the real worker, a
  next version put on the server).
- If a release is ever taken back below a raised number, its players meet the card until a newer one is out: raise the version, do not go back.

## Suggestions not acted on

- **One reader for the last unchecked fields.** Nineteen fields of the keep pass through `loadMeta` as they are (`purchases`,
  `clearHeroes`, `sparring`, `recalled`, `entrances`, `films`, `gatesNote`, `relicOwed`, `studyNext`, `lecternPaid` and nine flags).
  None has ever changed type, so no save can hold a wrong one today; a reader for each would keep that true if one ever does.
- **The other tab's small keys.** A tab that has stopped saving still writes its notices and tips. Routing those through
  `guardedSave` would make "stopped" complete.
