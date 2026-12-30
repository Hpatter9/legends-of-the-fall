// BUZZ (docs/notes/buzz.md): the page's part of the phone's vibration (`buzzRules.ts` has the rules). Settings, Display and motion turns it
// off; a phone that cannot buzz (every iPhone: Safari has no way to) is not shown the switch.

import { BUZZ, buzzDue, type Buzz } from './buzzRules';
import { settings } from './settings';

/** Whether this device can buzz: the browser has the way, and the screen is a finger's (a desktop's browser says yes and does nothing). */
export const canBuzz = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

let last = -Infinity;

/** Buzz for a moment, if the player has it on and the game is on the screen. */
export function buzz(what: Buzz): void {
  if (!settings().buzz || document.hidden || !canBuzz()) return;
  const now = performance.now();
  if (!buzzDue(what, now, last)) return;
  last = now;
  try {
    navigator.vibrate([...BUZZ[what]]);
  } catch {
    /* (refused: the game goes on without it) */
  }
}
