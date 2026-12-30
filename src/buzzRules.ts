// BUZZ (docs/notes/buzz.md): the phone's vibration, how long each moment buzzes and which moments do. Pure: no DOM, so the tests read it;
// `buzz.ts` is the page's part. Three moments only (a merge, an ultimate of the player's, a boss's fall): a buzz for every blow would be
// noise, and would warm the phone.

import type { BattleEvent, Unit } from './sim/battle';
import { isBoss } from './sim/foes';
import { ultsIn } from './sim/quests';

export type Buzz = 'merge' | 'mergeHigh' | 'ult' | 'boss';

/** Each moment's buzz, in ms: on, off, on... */
export const BUZZ: Readonly<Record<Buzz, readonly number[]>> = {
  merge: [18],
  mergeHigh: [18, 50, 30],
  ult: [35],
  boss: [60, 60, 140],
};

/** The least time from any buzz to an ultimate's (ms): with Auto on, a party's ultimates come together. A merge and a boss's fall never wait. */
export const BUZZ_GAP_MS = 900;

/** Whether a buzz may go now, the last one having gone at `last`. */
export const buzzDue = (what: Buzz, now: number, last: number): boolean => what !== 'ult' || now - last >= BUZZ_GAP_MS;

/** A merge's buzz by the best grade it made. */
export const mergeBuzz = (grade: number): Buzz => (grade >= 3 ? 'mergeHigh' : 'merge');

/** What a tick of the fight buzzes: a boss of the foes' newly fallen (`seen` keeps those told), else an ultimate a hero fired. */
export function fightBuzz(events: readonly BattleEvent[], units: readonly Unit[], seen: Set<number>): Buzz | null {
  let fell = false;
  for (const u of units) {
    if (u.side !== 'foe' || !isBoss(u.def)) continue;
    // (one that gets up again may fall again)
    if (u.alive) seen.delete(u.id);
    else if (!seen.has(u.id)) {
      seen.add(u.id);
      fell = true;
    }
  }
  return fell ? 'boss' : ultsIn(events, units).length ? 'ult' : null;
}
