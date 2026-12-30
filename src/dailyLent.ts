// SECOND-HOUR (docs/notes/second-hour.md): the one line on the Daily's card that says whose heroes fight it. The day's four are the same
// for every player; one the player does not own starts at level 1, and the XP it wins is its own when it joins (`Meta.xp`). Pure: no DOM.

import { dailyTheme } from './sim/dailyThemes';
import type { Meta } from './sim/meta';

/** The line, or null when every one of the day's four is the player's own (or the day has no four named). */
export function lentLine(m: Pick<Meta, 'unlocked'>, date: number): string | null {
  const four = dailyTheme(date)?.four;
  if (!four || four.every((k) => m.unlocked.includes(k))) return null;
  return 'Lent for the day. One not yet yours starts at level 1 and keeps its XP.';
}
