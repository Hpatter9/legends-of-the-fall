// GUARDED-SAVES (docs/notes/guarded-saves.md): a save never stops the game. A phone's storage can be full (the browser's quota for the
// site, 5 MB in Chrome) or refuse a write for another reason (a private window, the storage switched off); `setItem` then throws, and a
// throw from a save made in the middle of the game's own flow (beginning a run, a wave's end, the start-up) stopped that flow for good.
// Every save goes through here: a write that fails is caught, the game carries on with what it holds in memory, and whoever listens
// (the page, `saveNotice.ts`) is told, so the player can be.
// Pure rules: no Pixi, no DOM.

/** Why a save failed: the storage is full, or the write was refused for another reason. */
export type SaveTrouble = 'full' | 'refused';

let listener: ((why: SaveTrouble, key: string) => void) | null = null;

/** START-OVER-FIX: set once Start over has wiped the saves, so nothing in memory (the page's save as it is put away, a wave's end) writes
 *  the old game back before the page has loaded again. Only a new page clears it. */
let stopped = false;

/** Stop every save until the page is loaded again (Start over). */
export function stopSaves(): void {
  stopped = true;
}

/** Whether saves are stopped (Start over has wiped them). */
export const savesStopped = (): boolean => stopped;

/** The page's ear for a failed save (one listener: the page's notice). */
export function onSaveTrouble(fn: ((why: SaveTrouble, key: string) => void) | null): void {
  listener = fn;
}

/** Whether an error is a storage quota's (the names and codes the browsers give it). */
export function isQuotaError(e: unknown): boolean {
  const x = e as { name?: string; code?: number } | null;
  return !!x && (x.name === 'QuotaExceededError' || x.name === 'NS_ERROR_DOM_QUOTA_REACHED' || x.code === 22 || x.code === 1014);
}

/** FIX-SAVES 2: what waits for a key's next write to go in (`onceSaved`). */
const waiting = new Map<string, (() => void)[]>();

/** Run `fn` once, after the next write under `key` has gone in (not before, and not at all if none does before the page closes). For what
 *  must only happen once a save is safe: an old mode's slot is emptied only after the keep that holds its pay is written. */
export function onceSaved(key: string, fn: () => void): void {
  waiting.set(key, [...(waiting.get(key) ?? []), fn]);
}

/** Write `value` under `key`. True if it was written; false if the storage refused it (the listener is told why), never a throw. */
export function guardedSave(store: Pick<Storage, 'setItem'>, key: string, value: string): boolean {
  if (stopped) return false;
  try {
    store.setItem(key, value);
  } catch (e) {
    try {
      listener?.(isQuotaError(e) ? 'full' : 'refused', key);
    } catch {
      /* (a notice that fails is no reason to stop either) */
    }
    return false;
  }
  const due = waiting.get(key);
  if (due) {
    waiting.delete(key);
    for (const fn of due)
      try {
        fn();
      } catch {
        /* (what waited on the save is no reason to call the save failed) */
      }
  }
  return true;
}

/** FIX-SAVES 2: a storage for the old modes' settling that reads as the real one but holds back the emptying of `keys` (the old slots)
 *  until `empty` is called, once the keep with their pay is safely written. Any other key is removed at once. */
export function heldSlots(real: Pick<Storage, 'getItem' | 'removeItem'>, keys: readonly string[]): { store: Pick<Storage, 'getItem' | 'removeItem'>; held: string[]; empty: () => void } {
  const held: string[] = [];
  return {
    held,
    store: {
      getItem: (k) => real.getItem(k),
      removeItem: (k) => {
        if (!keys.includes(k)) return real.removeItem(k);
        // (only a slot that is there waits to be emptied)
        if (!held.includes(k) && real.getItem(k) !== null) held.push(k);
      },
    },
    empty: () => {
      for (const k of held.splice(0))
        try {
          real.removeItem(k);
        } catch {
          /* (a store that will not let go: the slot is read, and paid, at the next start) */
        }
    },
  };
}
