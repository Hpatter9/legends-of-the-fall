// FIRST-HOUR-3 (docs/notes/first-hour-3.md): on a new save the Summoning Sanctum comes first. The director: right after the guided run,
// the first thing on the camp is the call to raise the Sanctum; the camp's other cards, the next army's card and the War Council's nudge
// wait until it stands and the first summon is made, so a new player holds four heroes or more before run 2.
// - `sanctumFirst`: a save that had the guided run (the coach on), its run over, with the Sanctum unbuilt or no stone yet used.
// - The first summon is always made and always a hero: the Sanctum, as it stands on such a save, tops the stones up to one
//   (`sanctumStones`), and that save's first pull is the lucky one, a whole hero not yet owned (`firstPullHero`, read by `pullOnce`).
// Behind its switch (`FIRST_SUMMON`); a save without the guided run (an old one, a skipped tutorial, the tools' started save) is as before.
// Pure: no DOM.

import { featureOpen } from './castleGates';
import type { Meta } from './meta';

/** The switch. */
export const FIRST_SUMMON = true;

/** A save that had the guided run and still has its coach (not skipped, not an old save). */
const guided = (m: Pick<Meta, 'firstSteps'>): boolean => !!m.firstSteps && !m.firstSteps.off;

/** The camp waits for the Sanctum: the guided run over (`runOver`: the caller knows it is, a run just ended, before the coach has noted
 *  it), and the Sanctum unbuilt or no stone used yet. */
export const sanctumFirst = (m: Meta, runOver = false): boolean =>
  FIRST_SUMMON && guided(m) && (runOver || !!m.firstSteps?.ran) && (!featureOpen(m, 'summoning') || m.pulls === 0);

/** The first pull of such a save brings a whole hero. */
export const firstPullHero = (m: Pick<Meta, 'firstSteps' | 'pulls'>): boolean => FIRST_SUMMON && guided(m) && m.pulls === 0;

/** The Sanctum stands on such a save: the stones topped up to one, so the first summon is in hand. Returns the stones given. */
export function sanctumStones(m: Meta): number {
  if (!FIRST_SUMMON || !guided(m) || m.pulls > 0) return 0;
  const give = Math.max(0, 1 - (m.stones ?? 0));
  m.stones = (m.stones ?? 0) + give;
  return give;
}
