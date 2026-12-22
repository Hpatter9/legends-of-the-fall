// FIX-LATE-GAME: the device's clock set back. The save keeps a few moments of the device's clock that the player waits for: when the
// builders finish, when a recalled mentor's seat opens again, when a sparring pair is done. Each is written as "now + its length", so a
// moment further off than its own length from now can only mean the clock was ahead when it was written (set forward by hand, then put
// right; a phone that woke with a wrong date) and has since gone back. Left alone, the builders would be busy for the months the clock
// was ahead, and nothing else could be built. Such a moment is brought back to its full length from now: the wait is never longer than
// it was when it was paid for. (The quest board's waits do the same, `restockBoard`.) A clock set forward only ends a wait early; nothing
// here minds that. Pure: no Pixi, no DOM, no clock: the page passes `Date.now()`.

import { buildMs, type Works } from './castle';
import { SPAR, type Sparring } from './bonds';
import { LEGACY } from './legacy';

/** The slice of the Meta that keeps a moment to wait for. */
export interface ClockMeta {
  works?: Works;
  sparring?: Sparring;
  recalled?: Partial<Record<string, number>>;
}

/** Bring every wait that is longer than its own length back to that length from `now`. Returns whether anything changed (the page saves). */
export function settleClockBack(m: ClockMeta, now: number): boolean {
  let changed = false;
  const cap = (at: number, length: number): number => {
    if (at - now <= length) return at;
    changed = true;
    return now + length;
  };
  if (m.works) m.works.doneAt = cap(m.works.doneAt, buildMs(m.works.id, m.works.level));
  if (m.sparring) m.sparring.doneAt = cap(m.sparring.doneAt, SPAR.MS);
  if (m.recalled) for (const c of Object.keys(m.recalled)) m.recalled[c] = cap(m.recalled[c] ?? 0, LEGACY.RECALL_MS);
  return changed;
}
