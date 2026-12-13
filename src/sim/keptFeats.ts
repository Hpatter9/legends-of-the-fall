// KEPT-RELICS (docs/notes/kept-relics-2.md): the Uniques' feats, read from the save: the Undead Legion cleared on Legendary, all nine
// armies cleared, and (LONG-ROAD 3) Gravesong's legend recorded. `settleKept` gives each Unique whose feat is done (the page reveals it). The
// third Unique, Karnok's Hourglass, was won by clearing the old Calamity: a save that had done so and not yet been given it is owed it
// (`Meta.hourglassOwed`, `calamityGone.ts`), and is given it here as the Reliquary stands. Pure: no Pixi, no DOM.

import type { Meta } from './meta';
import { ARMIES, armyCleared } from './armies';
import { tierCleared } from './autoReplay';
import { LEGEND_TIER } from './armyStars';
import { grantUnique, settleFeats, type Feats } from './keptCollection';
import { featureOpen } from './castleGates';
import { KEPT_RELICS, type KeptId } from './keptRelics';
import type { Run } from './run';

export function featsOf(m: Meta): Feats {
  return {
    lichKing: tierCleared(m, 'undead', LEGEND_TIER),
    allArmies: ARMIES.every((a) => armyCleared(m, a.id)),
    // (LONG-ROAD 3: the relic comes with the legend, whenever it was recorded: the road's sixth waystone, or the old gear's find)
    gravesong: m.legends?.gravesong !== undefined,
  };
}

/** Give each Unique whose feat is done, and the Hourglass an old Calamity clear is owed. Returns those newly given. */
export function settleKept(m: Meta): KeptId[] {
  const out: KeptId[] = [];
  // (CASTLE-GATES: as a feat's, once the Reliquary stands)
  if (m.hourglassOwed && KEPT_RELICS.on && featureOpen(m, 'relics')) {
    delete m.hourglassOwed;
    if (grantUnique(m, 'karnokHourglass')) out.push('karnokHourglass');
  }
  return [...out, ...settleFeats(m, featsOf(m))];
}

/** The modes whose runs carry the king's relics: those that take the party. */
export const keptMode = (run: Pick<Run, 'mode'>): boolean => ['army', 'daily', 'trial', 'quest', 'muster', 'road'].includes(run.mode?.kind ?? '');
