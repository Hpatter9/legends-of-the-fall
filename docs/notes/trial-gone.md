# TRIAL-GONE: the Weekly Trial removed

The owner's list: "Remove trial mode". The Weekly Trial (WEEKLY-TRIAL: seven waves of one army a week under one or two rules, one
try a day, rewards at 3, 5 and 7 waves paid once a week, Trial Laurels for full clears) is gone, as the Last Stand and the Calamity
went before it (`stand-gone.md`, `calamity-gone.md`).

## What went

- The rules and the run: `src/sim/trialRules.ts` (the eleven rules, the week's army, `Battle.trial`'s blows), `src/sim/trial.ts`
  (entry, the five, the loans, the rewards, the laurels' titles), `src/sim/trialSave.ts` (`Meta.trial`), the run's `trial` mode
  (`TrialMode`, `TrialLoan`, `Run.trialPaid`) and every place that read it: the run's waves, the foes' answer to the squad, a
  horde's thin foes, the squad's who-may-stand, the bot's pick, a lent hero's level and its XP.
- The page: the card (`src/trialView.ts`, `src/trialCard.css`), the camp's Trial plaque over the Daily (the Dark Council's plate
  now stands where it stood), the run's end card and result lines, the deploy banner, the "On loan" mark, its tutorial
  (`weeklyTrial`) and its medallion (`src/art/ui/buttons/trial.webp`, `PB_ICONS.trialMedal`, and its painting
  `art-source/weekly-trial/`).
- The king's 40 XP a reward tier (`TRIAL_TIER_XP`).
- The tools: `npm run trial-rate` (`tools/trialRate.*`), `tools/weekly-trial/shots.mjs`, the bot's `playTrial`, the unlock pace's
  weekly line; the notes `weekly-trial.md` and `weekly-trial-art-prompts.md`; the samples `docs/samples/weekly-trial/`; its test.
- The Play listing's sixth picture was the Trial's card: it is the camp now (`phone-6-camp.png`), and the listing's line about the
  Trial names the Long Road instead (`store-readiness.md`).

## What stayed

- The week's clock: Monday 00:00 in Mountain time, the same for everyone (`src/trialClock.ts` is now `src/weekClock.ts`,
  `weekDayKey`): the King's free respec once a week still reads it (`library.ts`).
- `theArmy` ("The Orc Warband", never "The The Labyrinth") moved to `src/sim/armies.ts`.
- Other things called trials: the Eidolons' trials, the Mythics' trials and their rank shards (`mythicEcho.ts`), and the Dark
  Council's Trial of Strength.
- The Updates list's old entries, as history.

## An old save (`src/sim/trialGone.ts`)

Settled once as it loads, as the others were:

- `settleTrialMeta` (in `loadMeta`): the save's record of the week (`Meta.trial`) is read one last time. A reward tier its best wave
  reached that was never paid is paid now (80 crowns at 3 waves; 80 crowns and a stone at 5; 40 crowns and three stones at all 7).
  In play a tier was paid the moment its wave was cleared, so this is almost always nothing; it is there so nothing earned is lost.
  Then the record, the Trial Laurels and the week's pip are dropped.
- `settleTrialSlot` (on the page's load, `main.ts`, before the run is read): a trial run left in the ordinary run slot
  (`legends.run`, a run whose mode is the trial's) is ended and the slot emptied. Its waves were paid into the record as each was
  cleared, so the record covers them. Any other run there is left alone.
- The player is told once, by the standard notice: "The Weekly Trial has been retired: 80 crowns and 1 summoning stone paid for a
  reward you had earned", "...: a trial under way was ended; your 3 Trial Laurels retired with it", or just "The Weekly Trial has
  been retired" for a save that only ever looked at it.

`test/trial-gone.test.ts` covers the paying, a fully paid week, damaged records, the run slot (a trial run ended, any other run kept)
and the notice's words, and that the modules, tutorial and medallion are gone.

## Checked

`npm run typecheck`; the affected tests; the full suite; shots of the camp without the Trial's plaque at 393 x 852, 360 x 780 and
412 x 915 (`docs/samples/trial-gone/`, `node tools/trial-gone/shots.mjs` after `npm run web`), with an old save's notice, and the Credits
page from Settings at the same three (CREDITS-NOW, `credits-now.md`). The Weekly Trial's medallion's credit and its rule in
`credits-map.json` went with the file.
