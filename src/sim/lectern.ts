// The Mage Tower's Spell Lectern (DEPTH-BUILD) is retired (KING-FIRST, the director's call: the king's three slots are swapped freely out of a
// fight, so a spare spell carried for the mid-boss camp has no use). A save whose Mage Tower had opened the room (level 3 or more) is paid
// `LECTERN_REFUND` crowns once, as it loads, and told so; a save from after it is not. Pure rules: no Pixi, no DOM.

import type { Meta } from './meta';
import { commas } from './numWords';

/** The Mage Tower's level that opened the Lectern, and the crowns a save that had it is paid back. */
export const LECTERN_LEVEL = 3;
export const LECTERN_REFUND = 300;

/** Settle the Lectern's retirement once a save: the crowns paid (0 when the room had not opened, or it was settled before). Changes `m`. */
export function settleLecternGone(m: Pick<Meta, 'crowns' | 'castle' | 'lecternGone'>): number {
  if (m.lecternGone) return 0;
  m.lecternGone = true;
  if ((m.castle?.mageTower ?? 0) < LECTERN_LEVEL) return 0;
  m.crowns += LECTERN_REFUND;
  return LECTERN_REFUND;
}

/** The line that tells it. */
export const lecternLine = (crowns: number): string => `The Spell Lectern is retired: your king swaps spells freely now · ${commas(crowns)} crowns returned`;
