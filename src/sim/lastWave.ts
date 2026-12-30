// LAST-WAVE RETRY (docs/notes/last-wave-retry.md, the owner's yes): an army run lost on its last wave may fight that wave once more, once a
// run. The run as that wave's deploy opened is kept with it (`Run.lastWave`): its warband, merges, runes, Boons and gold. A loss there is held:
// nothing of it is paid or recorded until the player chooses. The wave taken again puts that run back, and the first loss never counts;
// declined, it is settled as any loss is. So nothing pays twice, whatever is chosen, and a page closed on the choice opens on it again.
// Pure: no DOM; the storage's part is `livesKept.ts`'s.

import { duelOffer } from './duel';
import type { Meta } from './meta';
import { armyOfRun, hasLives, livesLeft, livesMax, livesSpent, ownHeroes, squadLimit, type Run } from './run';

export const LAST_WAVE = {
  /** The one switch (on, the owner's yes to what it measures: docs/notes/last-wave-retry.md). */
  on: true,
  /** The fewest lives the try is given, though never more than one for each hero: the owner's "never fewer than one for each hero" (a full party's four; `run.ts` and this
   *  file load each other, so the number is written here and a test holds it to `SQUAD`). */
  FLOOR: 4,
  /** What the try costs, in ravens (the owner: "Retrying a lost last wave costs ravens"): a raven is one draw at the Rookery; it stands in place of the wave's stamina,
   *  so the button has one price. */
  RAVENS: 3,
};

/** An army's own run (not the Daily, the Long Road, a quest's or the Muster's) standing on its last wave. */
export const onLastWave = (run: Run): boolean => run.mode?.kind === 'army' && !!armyOfRun(run) && run.stage === armyOfRun(run)!.waves.length && !run.over;
/** A nemesis has called the wave out, or may: it is a duel wave, which is fought once. */
const duelWave = (run: Run): boolean => run.duel?.wave === run.stage || !!duelOffer(run);

/** The last wave's deploy opens: the run is kept as it stands. True when it was kept now (the page saves). */
export function keepLastWave(run: Run): boolean {
  if (!LAST_WAVE.on || run.lastWave || run.again || !onLastWave(run) || duelWave(run)) return false;
  run.lastWave = JSON.parse(JSON.stringify({ ...run, lastWave: undefined })) as Run;
  return true;
}

/** Whether a run whose last wave is lost may fight it again. */
export const mayFightAgain = (run: Run): boolean => LAST_WAVE.on && !!run.lastWave && !run.again && onLastWave(run) && !(run.duel?.wave === run.stage);

/** The ravens still wanting for the try (0: it can be paid). */
export const againShort = (m: Meta): number => Math.max(0, LAST_WAVE.RAVENS - (m.stones ?? 0));

/** Pay for the try; false, with nothing taken, when there are too few ravens. */
export function payAgain(m: Meta): boolean {
  if (againShort(m) > 0) return false;
  m.stones = (m.stones ?? 0) - LAST_WAVE.RAVENS;
  return true;
}

/** How many lives the wave is fought again with: those it opened with, never fewer than `FLOOR`. */
export function livesAgain(run: Run): number {
  const was = run.lastWave;
  if (!was || !hasLives(run)) return 0;
  return Math.max(livesLeft(was), Math.min(Math.max(LAST_WAVE.FLOOR, squadLimit(was)), ownHeroes(was).length, livesMax(was)));
}

/** The run as its last wave opened, for the one more try. The wave lost counts as a party fall, whichever way it was lost (the star for a clear without one is
 *  gone); a fall's gold is not had, as for a wave whose page was closed. */
export function fightAgain(run: Run): Run {
  const r = JSON.parse(JSON.stringify(run.lastWave)) as Run;
  // (an old run's burnt hearts count among its lives spent: `livesSpent`)
  r.lives = livesMax(r) - livesAgain(run) - (livesSpent(r) - (r.lives ?? 0));
  const falls = (run.falls ?? 0) - (r.falls ?? 0);
  if (falls > 0) {
    r.falls = run.falls;
    r.fallsUnpaid = (r.fallsUnpaid ?? 0) + falls;
  } else r.falls = (r.falls ?? 0) + 1; // (lost with no life left to rise on, or by the clock: a fall too, one with no gold)
  r.again = true;
  return r;
}
