// REMINDERS (docs/notes/reminders.md): what the phone tells a player who is away: the builders have finished, the stamina is full. Off
// until the player turns it on. Pure: no DOM and no plugin, so the tests read it; `reminders.ts` is the page's part.

import { siteName } from './sim/castle';
import type { Meta } from './sim/meta';
import { STAMINA, staminaWait } from './sim/stamina';

export interface Reminder {
  /** Its own number: a kind of reminder is only ever waiting once. */
  id: number;
  /** When it shows (ms since 1970). */
  at: number;
  title: string;
  body: string;
}

export const REMINDERS = {
  WORKS: 1,
  STAMINA: 2,
  /** One due sooner than this after the player leaves is not sent: they have only just seen it (ms). */
  SOON_MS: 60_000,
  /** None shows in the night, by the phone's own clock: one due from this hour waits for the morning's. */
  NIGHT: 22,
  MORNING: 8,
} as const;

/** The moment a reminder due at `at` may show: itself by day, the morning's hour for one due in the night. */
export function byDay(at: number): number {
  const d = new Date(at);
  const h = d.getHours();
  if (h >= REMINDERS.MORNING && h < REMINDERS.NIGHT) return at;
  if (h >= REMINDERS.NIGHT) d.setDate(d.getDate() + 1);
  d.setHours(REMINDERS.MORNING, 0, 0, 0);
  return d.getTime();
}

/** What to leave with the phone as the player goes at `now`. */
export function remindersFor(m: Meta, now: number): Reminder[] {
  const out: Reminder[] = [];
  const add = (id: number, due: number, title: string, body: string): void => {
    if (due - now >= REMINDERS.SOON_MS) out.push({ id, at: byDay(due), title, body });
  };
  if (m.works) add(REMINDERS.WORKS, m.works.doneAt, REMINDER_WORDS.works(siteName(m.works.id), m.works.level), REMINDER_WORDS.worksBody);
  if (STAMINA.on) {
    const { full } = staminaWait(m, now);
    if (full > 0) add(REMINDERS.STAMINA, now + full, REMINDER_WORDS.stamina, REMINDER_WORDS.staminaBody);
  }
  return out;
}

export const REMINDER_WORDS = {
  row: 'Reminders',
  hint: 'The phone tells you when your builders finish and when your stamina is full. Never between 10 at night and 8 in the morning',
  refused: 'Your phone is not letting the game send these. Allow notifications for the game in the phone’s settings, then turn this on',
  /** The name of the kind, in the phone's own settings. */
  channel: 'Reminders',
  works: (site: string, level: number): string => (level > 1 ? `${site}: level ${level} is finished` : `${site}: finished`),
  worksBody: 'The builders are waiting for their next work.',
  stamina: 'Your stamina is full',
  staminaBody: 'The heroes are rested and ready to march.',
} as const;
