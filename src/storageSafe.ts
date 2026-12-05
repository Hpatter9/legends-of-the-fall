// IPHONE-SAVES 2 (docs/notes/iphone-saves-2.md): imported first of all by the page, before any module reads the storage. Where reading
// `localStorage` or `sessionStorage` itself throws (Safari with "Block All Cookies" set throws "SecurityError: The operation is insecure"
// from the property, and the game stopped on "Could not start"), a storage held in memory is put in its place, so the game starts and
// plays; `tellStorage` then puts up the card that says nothing will be kept here.
import { MemoryStorage, reachable } from './storageRules';

let standIn = false;
for (const k of ['localStorage', 'sessionStorage'] as const) {
  if (reachable(() => window[k])) continue;
  try {
    Object.defineProperty(window, k, { value: new MemoryStorage(), configurable: true, writable: true });
    if (k === 'localStorage') standIn = true;
  } catch {
    /* (the property could not be replaced: the page's own guards are all there is) */
  }
}

/** Whether the game is saving into memory only, the browser's storage being out of reach. */
export const storageStandIn = (): boolean => standIn;
