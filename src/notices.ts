// QUIET-NOTICES (docs/notes/quiet-notices.md): the queue of notices owed to the player (spells unlocked, a building finished, a gate
// building's first stand), kept on the device and shown on the main menus, one at a time, a beat after the page settles, never in a run
// and never over a card, a film or the coach. The rules (the hold, the merge, the order, the storage) are `noticeRules.ts`; the page hands
// in what the screen is doing and how each notice is shown.

import { dropNotice, mayShowNotice, nextNotice, NOTICE_BEAT_MS, NOTICE_POLL_MS, readNotices, writeNotices, type Notice, type NoticeScreen } from './noticeRules';

export interface NoticeHooks {
  /** A notice as it is still news, or null (`stillNews`). */
  still: (n: Notice) => Notice | null;
  /** What the page is doing now. */
  screen(): NoticeScreen;
  /** Put a notice up; `done` once it (and anything it opened in its stead, a reveal) has gone. */
  show(n: Notice, done: () => void): void;
}

const store = (): Storage | undefined => {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
};

export class Notices {
  private q: Notice[] = readNotices(store());
  /** The notice up now (kept on the device with the queue until it closes, so a closed app shows it again). */
  private current: Notice | null = null;
  private timer = 0;

  constructor(private hooks: NoticeHooks) {}

  /** Notices are owed (and kept); the next is shown at once when the main menus are clear, else as soon as they are. */
  owe(add: (q: Notice[]) => void): void {
    add(this.q);
    this.keep();
    this.pump(0);
  }

  /** Something owed that could show now: the coach waits for it (so it never lands between a notice and the coach). */
  get due(): boolean {
    this.clean();
    return !!this.current || (this.q.length > 0 && this.hooks.screen().menus);
  }

  /** News still owed, wherever the player is: for a page about to open over the camp. (`due` asks whether it could show now, and just after
   *  a win the menus are not yet noted as up: the next army's page opened over the news.) */
  get waiting(): boolean {
    this.clean();
    return this.owed.length > 0;
  }

  /** What is owed (for the tools). */
  get owed(): readonly Notice[] {
    return this.current ? [this.current, ...this.q] : this.q;
  }

  /** Look for a moment to show the next, after `delay` (the beat after a page settles). */
  pump(delay = NOTICE_BEAT_MS): void {
    if (this.current || !this.q.length) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.tryShow(), delay);
  }

  private tryShow(): void {
    this.timer = 0;
    if (this.current) return;
    this.clean();
    const n = nextNotice(this.q);
    if (!n) return;
    const s = this.hooks.screen();
    if (!mayShowNotice(s)) {
      // (on the main menus under a card or the coach: look again soon; in a run nothing is looked for, the camp's opening pumps it)
      if (s.menus) this.timer = window.setTimeout(() => this.tryShow(), NOTICE_POLL_MS);
      return;
    }
    this.current = n;
    this.q = dropNotice(this.q, n);
    this.keep();
    let gone = false;
    this.hooks.show(n, () => {
      if (gone) return;
      gone = true;
      this.current = null;
      this.keep();
      this.pump();
    });
  }

  /** What is no longer news, having been used, is let go (`stillNews`). */
  private clean(): void {
    if (!this.q.length) return;
    const was = JSON.stringify(this.q);
    this.q = this.q.map((n) => this.hooks.still(n)).filter((n): n is Notice => !!n);
    if (JSON.stringify(this.q) !== was) this.keep();
  }

  private keep(): void {
    writeNotices(store(), this.owed);
  }
}
