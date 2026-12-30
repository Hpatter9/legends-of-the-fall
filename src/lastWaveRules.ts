// LAST-WAVE RETRY on the page, its words (docs/notes/last-wave-retry.md): no DOM, so the tests can read them. The rule is `src/sim/lastWave.ts`'s.

import { armyOfRun, type Run } from './sim/run';
import { theArmy } from './sim/armies';
import { livesAgain } from './sim/lastWave';
import { count } from './sim/numWords';
import { ravens } from './ravenWords';

export const AGAIN_WORD = 'Fight the last wave again';
/** The button's second line: its price and what the player has. */
export const againPrice = (cost: number, have: number): string => `${ravens(cost)} · you have ${have.toLocaleString('en-GB')}`;
/** The button with too few ravens. */
export const againShortWord = (short: number): string => `${short} more ${short === 1 ? 'raven' : 'ravens'} needed`;
/** The card's second sentence with too few ravens: the run is not lost while they are found. */
export const AGAIN_WAITS = 'The run will wait at the camp while you find more ravens.';
export const END_WORD = 'End the run';

/** The loss card's line while the choice stands. */
export function againLine(run: Run): string {
  const army = armyOfRun(run)!;
  return `${theArmy(army.name)} holds at wave ${run.stage} of ${army.waves.length}. Once a run, the last wave may be fought again: the same warband, runes and Boons it opened with, and ${count(livesAgain(run), 'life', 'lives')}.`;
}
