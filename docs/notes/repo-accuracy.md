# Repo accuracy: no spire or tower, and codex stones at milestones only

## Words (the owner: "there is no spire or tower")

Changed, player-facing:
- Codex "where met" lines (`codex.ts`): "Elite of the endless tower" is now "Elite of the Calamity (map N)", "Escort of tower elites" is "Escort of Calamity elites". The class label "Tower elite" (codex page and
  the unit card, `codexView.ts`, `unitInfoRules.ts`) is "Calamity elite". Elites are only met on the Calamity's map now.
- README: the height bonus is +15% a step (it said +10%). CREDITS: the "Tower map" art is named for the Calamity's map it now serves.
- Docs: a Status line on `rogue-tower`, `tower-elites`, `tower-look`, `tower-reset` and `tower-twists`; a note index (`README.md` here); a
  banner on `docs/TASKS.md` saying older entries' "spire/tower" mean the retired climb.
- `src/updates.ts` is untouched (past release notes stay as written).

Left as it is, and why:
- **Reachability.** Nothing a player taps starts a tower climb: `towerRun` is called only by tools and tests; a very old saved climb is
  settled once by `migrateOldClimb`. So no spire/tower *mode* is reachable.
- **Dead-looking code is not dead.** `tower.ts`, `towerView.ts`, `towerTheme.ts`, `towerElites.ts`, `rogue.css`, `run.tower`, `Meta.tower`,
  `mode.kind: 'tower'` and the `legends.tower` slot are the Calamity's map engine, old-save migration and the quest/mode
  keys; the `'spire'` scene family and `spire.opus` are scenes and a music track. Renaming them would
  touch saves and the service worker list, so nothing was renamed or deleted.
- "Mage Tower"/"Arcane Spire"/"Archivist Spire" are castle buildings and stay. Code comments that say "the spire" (about 40) are history, not shown.

## Codex stones (a requirement change: the owner's answer is "milestones only")

The codex paid 1 stone for each entry the first time it was discovered (about 108) beside 8 milestone stones. Now only the milestones pay.
Removed: `ENTRY_STONES`, `claimEntries`, `entriesWaiting`, `discoveredKeys`, `readCodexPaid`, `foeKey`/`heroKey`, `Meta.codexPaid`, the
`ENTRIES_CLAIM` button path, its "new entries" line and badge rule (the badge now shows for a waiting milestone). `CODEX_STONES` stays 1. Stones
already taken stay; an old save's `codexPaid` is dropped on load. The codex line reads "Each new entry counts towards a reward." The tests of
the entry stones were replaced by one that checks entries pay nothing and old saves load with their stones. `tools/unlockPace.ts` lost the
entry-stone model (and `--noentries`); `summon-stones.md` and the TASKS entry say so.

## Checked
`npm run typecheck`, `npm test` (full), `npm run web`. The codex page and the unit card carry only a label change; no layout changed.
