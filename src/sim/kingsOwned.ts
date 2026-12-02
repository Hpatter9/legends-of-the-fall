// KING-FIRST 4 (docs/design/king-first.md sections 2 and 8; docs/notes/king-first-4.md): which kings and queens a save may rule as. A new save
// chooses one of the three starting kings (`STARTING_SCHOOLS`: the Iron Stag, the Ash Empress, the Sun Viper) before anything else; the other
// five are won by play, each when an army falls for the first time (phase 5 puts a short quest between the clear and the king); the two sold in
// the Shop stay owned by their entitlement (`PAID_RULERS`, the page's). No menu lets a king be taken that is not owned.
//
// Pure rules: no Pixi, no DOM.

import { armyCleared } from './armies';
import type { Meta } from './meta';
import { STARTING_SCHOOLS } from './schools';

/** The army whose first clear wins each king's service: the five others, and (for a new save that chose one) the two starting kings it did not
 *  choose, at the third army (about day 8). */
export const KING_MILESTONES: Readonly<Record<string, { army: string; name: string }>> = {
  iron_stag: { army: 'beasts', name: 'the Beast Packs' },
  ash_empress: { army: 'beasts', name: 'the Beast Packs' },
  sun_viper: { army: 'beasts', name: 'the Beast Packs' },
  gilded_necromancer: { army: 'undead', name: 'the Undead Legion' },
  frost_witch: { army: 'wildwood', name: 'the Wildwood' },
  rose_duchess: { army: 'labyrinth', name: 'the Labyrinth' },
  storm_corsair: { army: 'ogres', name: 'the Ogre Clans' },
  moon_oracle: { army: 'yokai', name: 'the Yokai Night Parade' },
};

/** The kings this save may rule as (the bought ones aside: the page asks their entitlement). Before any record, the three starting kings. */
export const kingsOwned = (m: Pick<Meta, 'king'>): string[] => m.king?.owned ?? [...STARTING_SCHOOLS];
export const kingHeld = (m: Pick<Meta, 'king'>, id: string): boolean => kingsOwned(m).includes(id);
/** Whether the save has yet to choose its first king (a new save, or one after Start over). */
export const needsKing = (m: Pick<Meta, 'king'>): boolean => !!m.king && Array.isArray(m.king.owned) && m.king.owned.length === 0;
/** How a king not yet owned is won, in words ("Clear the Wildwood to win her service"). */
export function kingWay(id: string, female: boolean): string | null {
  const ms = KING_MILESTONES[id];
  return ms ? `Clear ${ms.name} to win ${female ? 'her' : 'his'} service` : null;
}

/** The first pick: the king chosen becomes the one owned. False for a king that is not one of the three. Changes `m`. */
export function chooseKing(m: Pick<Meta, 'king'>, id: string): boolean {
  if (!STARTING_SCHOOLS.includes(id as never)) return false;
  const k = (m.king ??= { xp: 0 });
  k.owned = [id];
  return true;
}

/**
 * Settle the kings owned (on load and after each fight): a save with no record (from before) owns the three starting kings, the one it rules
 * as now, and every king whose army it has cleared; after that, a king whose army falls joins. Returns the kings newly won (none on the first
 * settle of an old save: they are simply had). Changes `m`.
 */
export function settleKings(m: Pick<Meta, 'king' | 'armies'>, current?: string): string[] {
  const k = (m.king ??= { xp: 0 });
  const met = Object.keys(KING_MILESTONES).filter((id) => armyCleared(m as Meta, KING_MILESTONES[id].army));
  if (!Array.isArray(k.owned)) {
    k.owned = [...new Set([...STARTING_SCHOOLS, ...(current && current in KING_MILESTONES ? [current] : []), ...met])] as string[];
    return [];
  }
  // (a new save still choosing owns none, and wins none until it has chosen)
  if (!k.owned.length) return [];
  const won = met.filter((id) => !k.owned!.includes(id));
  k.owned.push(...won);
  return won;
}
