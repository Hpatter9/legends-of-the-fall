// QUEST-BOARD: the tests that take a quest to count or hand it in mean a paper pinned and read (a paper not yet read counts nothing).
import type { Meta } from '../src/sim/meta';
import { readQuest, takeQuest } from '../src/sim/quests';

/** Pin a quest from the pool and read it at once, as the player opening its paper would. */
export function takeRead(m: Meta, id: string, date: number, at?: number): boolean {
  const ok = takeQuest(m, id, date, at);
  if (ok) readQuest(m, id, date);
  return ok;
}
