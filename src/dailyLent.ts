// SECOND-HOUR (docs/notes/second-hour.md): the one line on the Daily's card that says whose heroes fight it. The day's five are the same
// for every player; one the player does not own starts at level 1, and the XP it wins is its own when it joins (`Meta.xp`). Pure: no DOM.

import { dailyTheme } from './sim/dailyThemes';
import type { Meta } from './sim/meta';

/** The line, or null when every one of the day's five is the player's own (or the day has no five named). */
export function lentLine(m: Pick<Meta, 'unlocked'>, date: number): string | null {
  const five = dailyTheme(date)?.five;
  if (!five || five.every((k) => m.unlocked.includes(k))) return null;
  return 'The day lends you these five. One you do not own starts at level 1, and keeps the levels it wins for the day it joins you.';
}
