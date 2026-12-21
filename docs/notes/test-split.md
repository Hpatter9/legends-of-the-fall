# TEST-SPLIT: the two balance tests played on every core

`hero-balance.test.ts` and `hero-balance-ultimates.test.ts` play twelve thousand fights each. In one long loop apiece they were about 680 of the
suite's 1,130 seconds of work, and as `node --test` shares out whole files, the suite could not end before they did, however many cores were free.

- `tools/heroSweep.ts`: `heroTally(games, stage, seedOffset, level, part, parts)` plays every `parts`-th fight from `part` on; `addTallies` adds the
  parts up and `liftsOf` makes the table. Every fight has a seed of its own (`g + 1 + seedOffset`), its team and its band by the same number, so the
  parts give the very same table as the one loop. `heroLifts` is what it was.
- `test/splitSweep.ts`: `heroLiftsSplit(__filename, ...)` loads the test's own bundle again in a worker for each part; `playedAsPart()` is called first
  in the file and is true there: the worker plays its part, sends its counts and registers no test.
- `test.mjs` starts the slowest files first (`SLOW`), so none is left running alone at the end: `node --test` runs its files in the order of their
  names, so these are built as `00-hero-balance.test.cjs` and so on.
- `test/test-split.test.ts` holds the parts, by hand and by workers, to the table the one loop gives.

The fights played, the band and the seeds are unchanged: nothing is measured less.
