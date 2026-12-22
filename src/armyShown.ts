// The Battle page's army ribbon ("Undead Legion · next · Lv 8") is shown only when the army it names is new to the player: the first
// time an army becomes the one in front (an unlock, a clear), or after a run against a different army. Once named, it stays up for the
// rest of that visit and is quiet on the next launches. What was last named is kept in localStorage (`lotf-army-shown`, one of the
// keys Start over wipes). Pure, with the store passed in, so the tests run it without a page.

import { midArmy } from './sim/armies';
import { TIERS } from './sim/tiers';

export const ARMY_SHOWN_KEY = 'lotf-army-shown';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** The army named on this visit (it stays up until the page closes, so a redraw does not take it away). */
let namedNow: string | null = null;

/** Whether the ribbon names `id` now: a new army is recorded as shown and named for the rest of the visit. */
export function announceArmy(id: string, store: Store | null): boolean {
  if (id === namedNow) return true;
  let last: string | null = null;
  try {
    last = store?.getItem(ARMY_SHOWN_KEY) ?? null;
  } catch {
    /* storage blocked: every visit counts as new */
  }
  if (last === id) return false;
  try {
    store?.setItem(ARMY_SHOWN_KEY, id);
  } catch {
    /* storage blocked */
  }
  namedNow = id;
  return true;
}

/** FIX-LATE-GAME: whether an army in front is a "next army" at all: one with a star still to win. With every army beaten and every star
 *  won the front is the last army, and the ribbon ("Next army · Lv 74 · ★ 11/11") named a fight with nothing left in it each time the
 *  player came home from a run against another army. */
export const armyIsNext = (stars: { got: number; max: number }): boolean => stars.got < stars.max;

/** Forget the visit's army (a fresh page, for the tests). */
export const resetArmyShown = (): void => void (namedNow = null);

/** SECOND-HOUR: the camp's banner over the army ahead. One beaten already is never "Next army · Lv 1" (the Orc Warband, beaten three times
 *  and pointed to for its Hard, read so): the tier the camp points to is named, or, with none, the stars still to win. */
export function armyBanner(a: { name: string; level: number }, stars: { got: number; max: number }, beaten: boolean, tier?: number): string {
  const count = `★ ${stars.got}/${stars.max}`;
  if (!beaten) return `Next army · Lv ${a.level} · ${count}`;
  return tier ? `Next: ${midArmy(a.name)} on ${TIERS[tier].name} · ${count}` : `${a.name} · ${count}`;
}
