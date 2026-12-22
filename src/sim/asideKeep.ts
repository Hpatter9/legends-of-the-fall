// FIX-SAVES 2 (docs/notes/fix-saves.md): a way back for a keep kept aside. A save the game could not read is kept under
// `legends.meta.unreadable` and the Keep begun afresh (GUARDED-SAVES); nothing ever looked at that copy again. It is now tried at every
// start: a later version may read what an earlier one could not (FIX-SAVES' `mendKeep` reads keeps that were refused for one bad
// number). When it reads, the player is asked, and only on their word are the two changed over: the old keep becomes the keep, and the
// keep here is set aside in its place, so nothing is lost and the change can be made back the same way. A player who says no is not
// asked again about that same copy. Pure rules: no Pixi, no DOM; the storage is handed in.

import { loadMeta, UNREADABLE_KEY, type Meta } from './meta';
import { RUN_KEY, SLOT_KEYS } from './run';
import { STONES_KEY } from './roadStones';
import { count } from './numWords';
import { tooNew } from './saveFormat';

const META_KEY = 'legends.meta';
/** Where the copy the player chose to leave aside is marked (its length and a sum of its text), so they are asked once about each. */
export const ASIDE_LEFT_KEY = 'legends.meta.unreadable.left';
/** The runs in progress, which belong to the keep they were begun in: they go when the keeps are changed over. */
export const RUN_KEYS: readonly string[] = [RUN_KEY, ...Object.values(SLOT_KEYS), STONES_KEY];

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** A short account of a keep, for the card. */
export interface KeepSum {
  heroes: number;
  crowns: number;
  /** The armies' waves won, all told. */
  waves: number;
}
export const sumOf = (m: Meta): KeepSum => ({
  heroes: m.unlocked.length,
  crowns: Math.floor(m.crowns),
  waves: Object.values(m.armies ?? {}).reduce((n, a) => n + (typeof a?.won === 'number' ? a.won : 0), 0),
});

/** A mark of a text: its length and a sum of its letters (enough to know the same copy again). */
export function markOf(raw: string): string {
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) | 0;
  return `${raw.length}:${h}`;
}

/** The keep kept aside, if it reads as a keep now and the player has not already chosen to leave this copy aside: its text and what it
 *  holds. Null when there is none, it still cannot be read, it holds no heroes, or the storage will not be read. */
export function asideOffer(store: Pick<Storage, 'getItem'>, seed: number): { raw: string; sum: KeepSum } | null {
  let raw: string | null = null;
  try {
    raw = store.getItem(UNREADABLE_KEY);
    // (SAVE-FORMAT: a newer version's keep waits for the game to be updated)
    if (raw === null || tooNew(raw) || store.getItem(ASIDE_LEFT_KEY) === markOf(raw)) return null;
  } catch {
    return null;
  }
  const text = raw;
  let damaged = false;
  let m: Meta;
  try {
    m = loadMeta(seed, { getItem: (k) => (k === META_KEY ? text : null) }, () => (damaged = true));
  } catch {
    return null;
  }
  // (a keep with no hero is a game never begun: nothing to go back to)
  return damaged || !m.unlocked.length ? null : { raw: text, sum: sumOf(m) };
}

/** The player chose to leave this copy aside: they are not asked about it again. */
export function leaveAside(store: Pick<Storage, 'setItem'>, raw: string): void {
  try {
    store.setItem(ASIDE_LEFT_KEY, markOf(raw));
  } catch {
    /* (not marked: they are asked again next time) */
  }
}

/** Change the two keeps over: the copy kept aside becomes the keep, and the keep in the storage now is set aside in its place. The runs in
 *  progress, which were the replaced keep's, are removed. True when it was done; on a refused write the storage is put back as it was,
 *  as far as it allows, and false returned. The caller stops the page's saves first and loads the page again after. */
export function restoreAside(store: Store, raw: string): boolean {
  let here: string | null = null;
  try {
    here = store.getItem(META_KEY);
    if (store.getItem(UNREADABLE_KEY) !== raw) return false;
  } catch {
    return false;
  }
  try {
    // (the keep here first, into the aside's place: once that is safe, the old keep over it)
    if (here !== null) store.setItem(UNREADABLE_KEY, here);
    else store.removeItem(UNREADABLE_KEY);
    store.setItem(META_KEY, raw);
  } catch {
    try {
      store.setItem(UNREADABLE_KEY, raw);
      if (here !== null) store.setItem(META_KEY, here);
    } catch {
      /* (the storage is refusing writes: what it holds is all there is) */
    }
    return false;
  }
  for (const k of [...RUN_KEYS, ASIDE_LEFT_KEY])
    try {
      store.removeItem(k);
    } catch {
      /* (a run left behind reads as another keep's and is dropped or carried on as it can be) */
    }
  return true;
}

export const ASIDE_WORDS = {
  title: 'An old keep can be read again',
  line: (old: KeepSum, here: KeepSum): string =>
    `A saved game that was set aside on this phone as damaged can now be read: ${sumWords(old)}. The keep you are playing holds ${sumWords(here)}.`,
  swap: 'Restore it and the keep you are playing is set aside in its place, with any run in progress ended, so you can change back the same way. Nothing changes unless you say so.',
  restore: 'Restore the old keep',
  stay: 'Keep this one',
  failed: 'The phone would not let the game change the keeps over, so nothing was changed.',
} as const;

export const sumWords = (s: KeepSum): string => `${count(s.heroes, 'hero', 'heroes')}, ${count(s.crowns, 'crown')} and ${count(s.waves, 'army wave')} won`;
