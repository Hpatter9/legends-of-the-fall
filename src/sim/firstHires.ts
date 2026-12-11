// FIRST-HOUR-2 B (docs/notes/first-hour-2.md): a brand-new save's first runs fill their party more easily (the owner said yes). In a run
// marked `Run.easyStart` (set by the page as a save's first runs begin, `firstRuns`), behind its own switch:
// - a Hire never brings a copy while a hero of the band has not yet been hired: it draws from the band's kinds the run does not hold, on
//   its own side stream (`HIRE_SALT`), so the player can field every hero of the band before copies come to merge (one of a kind stands on
//   the field, so a band of three fields three);
// - the Hire's price rises by `EASY_STEP` a hire, not `SUMMON_STEP`, so the waves' gold keeps up.
// Any other run (later runs, every recorded fight, the tools) has no mark and hires as before. Pure: no DOM.

import { mixSeed, Rng } from './rng';

/** The switch: off, a marked run hires as any other. */
export const FIRST_HIRES = true;
/** The Hire's rise a hire in a marked run (`SUMMON_STEP`, 5, elsewhere). */
export const EASY_STEP = 2;
/** The side stream of the fresh draw. */
export const HIRE_SALT = 0xf1a5;

/** What the rule needs of a run. */
export interface HireRun {
  seed: number;
  nextId: number;
  easyStart?: boolean;
  roster: readonly { kind: string }[];
}

/** Whether the rule is on for this run. */
export const easyHires = (run: Pick<HireRun, 'easyStart'>): boolean => FIRST_HIRES && !!run.easyStart;

/** The kinds of the band (the hire pool) the run does not hold yet, in the pool's order. */
export const unhired = (run: HireRun, pool: readonly string[]): string[] =>
  [...new Set(pool)].filter((k) => !run.roster.some((h) => h.kind === k));

/** The next Hire's kind under the rule, or null when the rule does not apply (off, or every kind of the band already held): then the
 *  ordinary draw stands. */
export function freshHire(run: HireRun, pool: readonly string[]): string | null {
  if (!easyHires(run)) return null;
  const left = unhired(run, pool);
  if (!left.length) return null;
  return left[new Rng(mixSeed(run.seed, HIRE_SALT, run.nextId)).int(0, left.length - 1)];
}

/** The Hire's rise a hire for this run. */
export const hireStep = (run: Pick<HireRun, 'easyStart'>, step: number): number => (easyHires(run) ? EASY_STEP : step);
