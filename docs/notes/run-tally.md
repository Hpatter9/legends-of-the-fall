# The hero stats panel counts the run, and shows the runes (RUN-TALLY)

The owner: "The mid game battle stats should be for the whole round, not per wave. And the runes should be visible and removable from that
same screen."

## Which screen counted a wave

- **HERO-LIVE-STATS** (a tap on a hero mid-fight) showed "this fight's" tally: dealt, taken, healed, kills and casts, from the fight's own
  rows (`fightStats.ts`), which start again every wave. That was the per-wave tally.
- **DEPLOY-INSPECT** (a tap on a hero while placing) showed no tally at all, and its runes at the foot of a panel that scrolls (its moves
  list makes it 400 to 500 px taller than its place), so they were out of sight as it opened.

Both changed.

## The run's tally

- **Mid-fight** the panel counts the whole run so far, headed "This run · wave 5" ("This run · fight 4" on the Calamity's maps, which
  count fights). Beside each number, small and green, is this wave's share ("4820 +46"); the heading's title says so. I kept it: it costs
  no height, and it keeps what the panel said before.
- **While placing** the same panel shows "This run so far", once the run has counted anything (wave 1 has no tally, as before).
- **Where it comes from:** the run's recap (`Run.recap.heroes`, by hero kind), which already added up every fight's damage, kills and
  healing for the end recap. The page copies it as each fight starts (`runBefore`) and adds the fight's rows to it (`tallyOf`), so the
  panel never double counts as the fight's end adds the fight to the recap. The recap now keeps **casts** too (`KindTotals.casts`).
- **An old run in progress** keeps its recap, so its damage, taken, healing and kills count the whole run at once; its casts count from
  the wave it is in.
- **The battle is untouched:** the panel reads, and the recap is run state, not the fight's. The test plays one fight read every tick with
  the run's tally and one left alone; they end identical.

## The runes

- **Where:** on the tally's heading line, each worn rune's stone (its kind's icon in its level's frame), so they are seen the moment the
  panel opens at all three phone sizes. With no tally yet the line says "Runes". A tap on a stone opens its line over the panel's foot,
  with its name and level and what it gives ("Ember rune III: +49% attack, ...").
- **Taking one off while placing:** that line has **Take off**. It puts the rune back in the bag by RUNE-FLOAT's own rule (`dropRune` to
  the bag, the same as a drag off the hero), and the hero is placed again with its new numbers (`refitRunes`): the knight's Attack and Power
  drop as its Ember rune comes off. A full bag takes it anyway, as the drag does. Take off is there only while runes can change (a hero on the
  board, not a guest, not under Auto), as the Sockets card already was. The full list (each rune with its words, Take off and Sockets)
  stays lower in the panel.
- **Mid-fight the runes are read only** (the director's lean, and mine): the fight already holds the hero's stats, so a rune taken off now
  would change nothing until the next wave, and a removal queued for later would say one thing while the fight did another. The line says
  "Off between waves", and a stone's line ends "Take it off between waves."

## Fitting it in

The mid-fight panel fitted its place exactly before (0 px to scroll) and still does at 393, 360 and 412. The tally's heading and the
stones share one line, and that line's height came from the panel's "Lives left to the run: 10" line, which said what the ten hearts at
the top already show (DEPLOY-INSPECT had already left it out for the same reason). That is the one thing the panel no longer says.

The placing panel scrolled inside itself before and still does, for its moves; its tally and runes are at its top, in view without
scrolling, and taking a rune off needs no scroll.

## Checks

- `test/run-tally.test.ts` (new): the tally sums the run and the wave, keeps the wave beside it, and labels itself; casts kept in the recap
  and an old recap without them; the panel's run view and runes mid-fight and while placing; Take off follows the drag off (a full bag
  too) and is drawn only between waves; the page reads a copy of the recap; a fight read every tick with the run's tally plays out the
  same. `test/hero-live-stats.test.ts`: a fight with no run is its own tally, labelled "This fight" (the panel's new shape).
- `npm test -- run-tally hero-live deploy-inspect rune-float rune-floor ult-bar ui-standard recap wave-recap battle-flow`: 118 pass.
- `npm run typecheck`, `npm run web`.
- `node tools/run-tally/shots.mjs` (new) at 393x852, 360x780 and 412x915: a beasts army's wave 5 with four waves in the recap and the
  knight wearing two runes. It checks the placing panel's heading and numbers, the stones in view, a stone's line with Take off, the rune in
  the bag with nothing scrolled; mid-fight, the run's heading and numbers with the wave beside them, one stone read only with its line,
  the panel not scrolling, nothing sideways and no page error. `ROOT=<main's build> TAG=before` takes the before shots.
  `node tools/deploy-inspect/shots.mjs` and `tools/hero-live-stats/shots.mjs` still pass.
- Shots in `docs/samples/run-tally/`: `deploy-before` and `deploy-after`, `deploy-rune-after` (a stone's line with Take off),
  `off-after` (one rune taken off), `fight-before` and `fight-after`, `fight-rune-after` (a stone's line mid-fight), each at the three
  sizes.
