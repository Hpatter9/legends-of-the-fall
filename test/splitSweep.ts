// TEST-SPLIT: the hero sweep's twelve thousand fights played on every core at once, so the two balance tests, which were three fifths of the
// whole suite's work in two files, no longer hold it up. Every fight has a seed of its own, so the parts add up to the very same table
// (`test-split.test.ts` checks it). A test file that uses it is loaded again in each worker: there it plays its part and registers no test.

import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { addTallies, heroTally, liftsOf, type Tally } from '../tools/heroSweep';

interface Part {
  sweep: [games: number, stage: number, seedOffset: number, level: number];
  part: number;
  parts: number;
}

/** Call first thing in a test file that uses `heroLiftsSplit`: true in a worker, which has then played its part and sent it (the file must
 *  register no test there). */
export function playedAsPart(): boolean {
  const d = workerData as Partial<Part> | null;
  if (isMainThread || !d?.sweep) return false;
  parentPort!.postMessage(heroTally(...d.sweep, d.part, d.parts));
  return true;
}

/** `heroLifts`, its fights shared out among `parts` workers running `file` (the test's own `__filename`). */
export async function heroLiftsSplit(file: string, games: number, stage: number, seedOffset = 0, level = 1, parts = Math.max(2, Math.min(8, availableParallelism()))): Promise<ReturnType<typeof liftsOf>> {
  const one = (part: number): Promise<Tally> =>
    new Promise((ok, bad) => {
      const w = new Worker(file, { workerData: { sweep: [games, stage, seedOffset, level], part, parts } satisfies Part });
      let got: Tally | undefined;
      w.once('message', (t: Tally) => (got = t));
      w.once('error', bad);
      w.once('exit', (code) => (got ? ok(got) : bad(new Error(`a part of the sweep sent nothing (exit ${code})`))));
    });
  return liftsOf(addTallies(await Promise.all(Array.from({ length: parts }, (_, i) => one(i)))));
}
