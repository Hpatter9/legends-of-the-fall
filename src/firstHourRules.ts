// FIRST-HOUR-2 (docs/notes/first-hour-2.md): the first hour, made quieter. The new-player review (docs/notes/new-player-review-1.md)
// met four cards in the first fifteen seconds of the first fight and eighteen in the first five waves. In a save's first runs (the guided
// run, then until `FIRST_RUNS` army runs have begun) at most one card stops a fight: the coach's mark, the Decree's card or an unlock
// tutorial, whichever comes first; the rest wait for the next deploy (the unlock tutorials meant for a fight's start are told on the deploy
// screen instead) or for a fight with room. Pure: no DOM.

import type { Meta } from './sim/meta';
import { runPartOn } from './firstStepsRules';
import { FIRST_HIRES } from './sim/firstHires';

/** The army runs a new save plays with one card a fight at most. */
export const FIRST_RUNS = 3;

/** In a save's first runs: the guided run still on, or fewer than `FIRST_RUNS` army runs begun. A save from before (`runsBegun` unset) has
 *  played past them. */
export const firstRuns = (m: Meta): boolean => runPartOn(m.firstSteps) || (m.runsBegun ?? FIRST_RUNS) < FIRST_RUNS;

/** STAMINA: the guided run costs nothing (the run a new save's coach walks through; replayed from Settings on an older save, it costs as any). */
export const guidedFree = (m: Meta): boolean => runPartOn(m.firstSteps) && (m.runsBegun ?? FIRST_RUNS) < FIRST_RUNS;

/** How many cards may stop one fight: one in the first runs, otherwise no limit of this rule's (the tutorials keep their own `WAVE_CAP`). */
export const fightCardCap = (m: Meta): number => (firstRuns(m) ? 1 : Infinity);

/** Whether a card (`id`) may come up over this fight now: the first card of the fight, the card already up (a coach mark waiting for its
 *  deed), or any card once the first runs are over. `shown`: the ids already shown in this fight, in order. */
export function mayStopFight(m: Meta, shown: readonly string[], id: string): boolean {
  if (shown.includes(id)) return true;
  return shown.length < fightCardCap(m);
}

/** An army run begins: counted once (by its seed: a run taken up again is not counted twice), so the first runs end. Returns whether it
 *  was counted (to save). A save from before (`runsBegun` unset) counts nothing. */
export function countRunBegun(m: Meta, seed: number): boolean {
  if (m.runsBegun === undefined || m.runCounted === seed) return false;
  m.runsBegun += 1;
  m.runCounted = seed;
  return true;
}

/** FIRST-HOUR-2 B: whether an army run beginning now is marked for the first runs' easier hiring (`Run.easyStart`, `sim/firstHires.ts`). */
export const easyStartFor = (m: Meta): boolean => FIRST_HIRES && firstRuns(m);
