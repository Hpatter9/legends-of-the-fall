// KEPT-RELICS (docs/notes/kept-relics-2.md): the Uniques' feats, read from the save: Karnok the Calamity beaten (a Calamity cleared),
// the Undead Legion cleared on Legendary, all nine armies cleared, and (LONG-ROAD 3) Gravesong's legend recorded. `settleKept` gives each Unique whose feat is done (the page reveals it).
// Pure: no Pixi, no DOM.

import type { Meta } from './meta';
import { ARMIES, armyCleared } from './armies';
import { tierCleared } from './autoReplay';
import { LEGEND_TIER } from './armyStars';
import { settleFeats, type Feats } from './keptCollection';
import type { KeptId } from './keptRelics';
import type { Run } from './run';

export function featsOf(m: Meta): Feats {
  return {
    karnok: (m.calamity?.clears ?? 0) > 0,
    lichKing: tierCleared(m, 'undead', LEGEND_TIER),
    allArmies: ARMIES.every((a) => armyCleared(m, a.id)),
    // (LONG-ROAD 3: the relic comes with the legend, whenever it was recorded: the road's sixth waystone, or the old gear's find)
    gravesong: m.legends?.gravesong !== undefined,
  };
}

/** Give each Unique whose feat is done. Returns those newly given. */
export const settleKept = (m: Meta): KeptId[] => settleFeats(m, featsOf(m));

/** The modes whose runs carry the king's relics: those that take the party (not the tower or the Calamity, which have their Boons). */
export const keptMode = (run: Pick<Run, 'mode'>): boolean => ['army', 'daily', 'trial', 'quest', 'muster', 'road'].includes(run.mode?.kind ?? '');
