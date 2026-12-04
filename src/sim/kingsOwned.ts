// KING-FIRST 4 (docs/design/king-first.md sections 2 and 8; docs/notes/king-first-4.md): which kings and queens a save may rule as. A new save
// chooses one of the three starting kings (`STARTING_SCHOOLS`: the Iron Stag, the Ash Empress, the Sun Viper) before anything else; the other
// five are won by play: KING-FIRST 7, an army's first clear opens its king's short quest (three battles, `questData/kings.ts`), and the quest's
// end wins the king (`Reward.king`, `quests.ts`); the two starting kings not chosen join at the Beast Packs. The two sold in the Shop stay
// owned by their entitlement (`PAID_RULERS`, the page's). No menu lets a king be taken that is not owned.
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
/** KING-FIRST 7: the kings won by a quest, each its quest's three parts (the last pays the king), opened by its army's first clear. */
export const KING_QUESTS: Readonly<Record<string, readonly string[]>> = {
  gilded_necromancer: ['kqNecro1', 'kqNecro2', 'kqNecro3'],
  frost_witch: ['kqWitch1', 'kqWitch2', 'kqWitch3'],
  rose_duchess: ['kqRose1', 'kqRose2', 'kqRose3'],
  storm_corsair: ['kqCorsair1', 'kqCorsair2', 'kqCorsair3'],
  moon_oracle: ['kqOracle1', 'kqOracle2', 'kqOracle3'],
};

/** The five won kings' names, for the sim's own words (a quest's reward; the page's `rulerRules.ts` holds every ruler's). */
export const QUEST_KING_NAMES: Readonly<Record<string, string>> = {
  gilded_necromancer: 'the Gilded Necromancer',
  frost_witch: 'the Frost Witch',
  rose_duchess: 'the Rose Duchess',
  storm_corsair: 'the Storm Corsair',
  moon_oracle: 'the Moon Oracle',
};

/** How a king not yet owned is won, in words ("Clear the Wildwood, then answer her summons on the quest board"). */
export function kingWay(id: string, female: boolean): string | null {
  const ms = KING_MILESTONES[id];
  if (!ms) return null;
  return KING_QUESTS[id] ? `Clear ${ms.name}, then answer ${female ? 'her' : 'his'} summons on the quest board` : `Clear ${ms.name} to win ${female ? 'her' : 'his'} service`;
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
    k.quests = true;
    return [];
  }
  // (a new save still choosing owns none, and wins none until it has chosen)
  if (!k.owned.length) return [];
  // (KING-FIRST 7: a save from before the quests keeps every king whose army it had cleared, at once and quietly; their quests stay to be
  // played as story, paying the other reward. After that, a quested king is won by its quest alone)
  if (!k.quests) {
    k.quests = true;
    k.owned.push(...met.filter((id) => !k.owned!.includes(id)));
    return [];
  }
  const won = met.filter((id) => !KING_QUESTS[id] && !k.owned!.includes(id));
  k.owned.push(...won);
  return won;
}

/** KING-FIRST 7: the king whose summons an army's first clear sends (its quest now on the board at the tavern), for a save that has yet to
 *  win that king: none for an army with no quested king, or a king already had. */
export function kingSummons(m: Pick<Meta, 'king'>, army: string): string | null {
  const id = Object.keys(KING_QUESTS).find((k) => KING_MILESTONES[k].army === army);
  return id && m.king?.owned?.length && !m.king.owned.includes(id) ? id : null;
}

/** KING-FIRST 7: a quest's end wins its king: owned now (a save still choosing its first is never paid one). False when it was owned already. */
export function winKing(m: Pick<Meta, 'king'>, id: string): boolean {
  const k = (m.king ??= { xp: 0 });
  if (!Array.isArray(k.owned) || !k.owned.length || k.owned.includes(id)) return false;
  k.owned.push(id);
  return true;
}
