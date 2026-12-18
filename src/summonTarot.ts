// The heroes' arrivals, queued one after another, and the token a hero's raven carries home. RAVENS 2 put the Rookery's flight in place of
// the tarot cards and the summoner's chamber; RAVENS 2b took away what no draw reached since (the cards, the chamber's reveal and the
// summoning show). Every hero now arrives by `earnedArrival.ts`: one earned by a deed walks in under the deed, one who answered the
// ravens under its token and its reply. The queue covers a draw's answers, heroes earned in play, and reveals once missed.

import { UNITS } from './sim/units';
import type { Meta } from './sim/meta';
import { heroSeen, unseenHeroes } from './sim/heroesSeen';
import { traitsOf } from './sim/traits';
import sigilsUrl from './art/release/class-sigils.webp';
import { earnedArrival, warmArrival } from './earnedArrival';
import { arrivalOf } from './sim/heroArrival';
import { CLASS_SIGIL_ORDER as SIGIL_ORDER } from './classSigilOrder';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
};

/** RAVENS: a hero's token, the thing its raven carries home when it answers: its class's painted sigil in a gold-rimmed round, a
 *  stand-in until each hero's own is painted (`tokenFile` in `ravenShared.ts`). `px` square. */
export function heroToken(kind: string, px: number): HTMLElement {
  const t = el('i', 'rkToken');
  t.style.setProperty('--tk', `${px}px`);
  const trait = traitsOf(kind)[1] ?? 'guardian';
  const i = Math.max(0, SIGIL_ORDER.indexOf(trait));
  const s = el('i', 'rkSigil');
  s.style.cssText = `width:100%;height:100%;background-image:url(${sigilsUrl});background-size:${SIGIL_ORDER.length * 100}% 100%;background-position-x:${(i / (SIGIL_ORDER.length - 1)) * 100}%`;
  t.append(s);
  return t;
}

/** SUMMON-SMOOTH: a hero's arrival warmed ahead (its painting and sheet decoded while its raven flies). */
export const warmReveal = (kind: string): void => warmArrival(kind);

// The arrivals wait in one line, one after another; a hero already waiting (or seen) is not queued twice.
let line: Promise<void> = Promise.resolve();
const waiting = new Set<string>();
let playing = 0;

/** Queue a hero's first arrival. `force`: a pull's answer plays whatever the list says (it has just answered). Resolves when it has
 *  played. */
export function queueReveal(meta: Meta, kind: string, opts: { lucky?: boolean; force?: boolean; onward?: number } = {}): Promise<void> {
  if (waiting.has(kind) || (!opts.force && heroSeen(meta, kind)) || !UNITS[kind]) return line;
  waiting.add(kind);
  line = line.then(async () => {
    playing++;
    try {
      // (RECAP-REVEAL: a hero earned by a deed walks in under the deed; RAVENS 2: one who answered the ravens under its token and reply)
      if (opts.force || !heroSeen(meta, kind)) await (arrivalOf(kind, opts.force) === 'earned' ? earnedArrival(meta, kind) : earnedArrival(meta, kind, { raven: { lucky: opts.lucky, token: heroToken(kind, 46) }, onward: opts.onward }));
    } finally {
      playing--;
      waiting.delete(kind);
    }
  });
  return line;
}

/** Play the arrival of every hero owned and not yet seen (one that joined in play, or one whose arrival was missed). */
export function revealUnseen(meta: Meta): Promise<void> {
  for (const kind of unseenHeroes(meta)) void queueReveal(meta, kind);
  return line;
}

/** Whether an arrival is showing or waiting. */
export const revealing = (): boolean => playing > 0 || waiting.size > 0;
