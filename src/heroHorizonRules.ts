// RAVENS stage 3 (docs/design/ravens.md, docs/notes/ravens-3.md): the heroes still to answer the keep's pleas, as the Heroes page shows them
// (HERO-WINDOWS: each a dark window with a raven on its sill; before it, a far campfire on the Hero Field's horizon, which gave these rules
// their name): their order, the words, the letters, and which arrivals are due. Pure for the tests (no DOM, no clock).
//
// A secret hero (SECRET-HEROES, `sim/secretHeroes.ts`) keeps its secret here as on every screen: no figure of its own, "???", no class,
// no count and no letters, and only its vague hint.

import type { Meta } from './sim/meta';
import { haveOf, needOf } from './sim/unlock';
import { isSecret, SECRET_NAME, secretHint } from './sim/secretHeroes';
import { isMythic } from './sim/mythicRules';
import { classOf } from './sim/armyWeakness';
import { traitById } from './sim/traits';
import { heroName } from './sim/heroNames';
import { ARRIVALS_KEY, lettersOpen } from './ravenShared';
import { letterOf, type LetterStage } from './ravenLetters';
import { pleasReceived } from './ravenWords';

export { ARRIVALS_KEY };

/** The heroes still to answer, nearest to answering first: those some pleas have reached, the most first (all need the same count at a
 *  time), then those none has reached, each group in the game's own order; the secret heroes last, in the game's order (they show no
 *  progress). */
export function horizonOrder(m: Pick<Meta, 'unlocked' | 'unlock'>, all: readonly string[]): string[] {
  const waiting = all.filter((k) => !m.unlocked.includes(k));
  const open = waiting.filter((k) => !isSecret(m, k));
  const secret = waiting.filter((k) => isSecret(m, k));
  const have = (k: string) => haveOf(m as Meta, k);
  return [...open.map((k, i) => ({ k, i, n: have(k) })).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.k), ...secret];
}

/** One letter on a hero's card: its stage and the hero's words. */
export interface Letter {
  stage: LetterStage;
  text: string;
}

/** What a hero still to answer says: its name (or "???"), the words under it, its bar (none for a secret), and its card's class, how
 *  it answers, its progress and its letters. */
export interface HorizonWords {
  kind: string;
  secret: boolean;
  name: string;
  /** The words under it: "Pleas 7/14", "???" for a secret, "Answered!" once it has. */
  plate: string;
  /** Pleas received of pleas needed (`need` 0 for none). */
  now: number;
  need: number;
  /** The card's lines: the hero's class (none for a secret), how it answers, and its progress (none for a secret). */
  cls?: string;
  how: string;
  progress?: string;
  /** Its replies so far, one a plea milestone, in order (none for a secret). */
  letters: Letter[];
}

/** A hero's letters, as its card shows them: one for each stage its pleas have reached (`lettersOpen`), all four once it has answered. */
export function lettersOf(m: Meta, kind: string): Letter[] {
  if (isSecret(m, kind)) return [];
  const owned = m.unlocked.includes(kind);
  return lettersOpen(haveOf(m, kind), needOf(m), owned).flatMap((stage) => {
    const text = letterOf(kind, stage);
    return text ? [{ stage, text }] : [];
  });
}

/** The headings over a hero's letters, a stage each. */
export const LETTER_HEADS: Readonly<Record<LetterStage, string>> = {
  ignored: 'The first raven',
  read: 'Read',
  considering: 'Weighing it',
  coming: 'Answered',
};

/** The words for a hero still to answer, and its card. */
export function horizonWords(m: Meta, kind: string): HorizonWords {
  // (a hero who has answered, its window about to be lit)
  if (m.unlocked.includes(kind)) return { kind, secret: false, name: heroName(kind), plate: 'Answered!', now: 0, need: 0, how: 'It has answered your call.', letters: lettersOf(m, kind) };
  if (isSecret(m, kind)) return { kind, secret: true, name: SECRET_NAME, plate: SECRET_NAME, now: 0, need: 0, how: secretHint(kind), letters: [] };
  const now = haveOf(m, kind);
  const need = needOf(m);
  const cls = traitById(classOf(kind) ?? '')?.name;
  return {
    kind,
    secret: false,
    name: heroName(kind),
    plate: `Pleas ${now}/${need}`,
    now,
    need,
    ...(cls ? { cls } : {}),
    how: now ? "Your ravens carry the keep's pleas from the Rookery: when all are received, this hero answers your call." : 'No raven has reached this hero yet: send them from the Rookery.',
    progress: pleasReceived(now, need),
    letters: lettersOf(m, kind),
  };
}

/** The few words a secret's card leads with: a tale's hero or an old legend. */
export const secretKind = (kind: string): string => (isMythic(kind) ? 'An old legend' : 'A tale untold');

/* ------------------------------------------------------------ the arrival, played once */

/** The heroes last shown waiting who have answered since: the arrivals due, in their order then. None on a first look (nothing
 *  was shown yet: the page simply notes what it shows). The list is kept under `ARRIVALS_KEY`, the statues' own key, so an old save's
 *  reveals are not played again. The Rookery never writes it (the hand-off, docs/design/ravens.md). */
export function revealsDue(shown: readonly string[] | null | undefined, owned: ReadonlySet<string>): string[] {
  return shown ? shown.filter((k) => owned.has(k)) : [];
}

/* ------------------------------------------------------------ the ravens (motion only) */

/** A small fixed number from a hero's kind (the same every time), 0 to 1. */
function kindHash(kind: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < kind.length; i++) h = Math.imul(h ^ kind.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return (h % 10000) / 10000;
}

/** A secret hero's raven circling behind its glass at time `t` (ms): its place from the circle's middle as shares of the circle's size
 *  (`dx` across, `dy` up and down, flattened as seen from afar), and whether it flies to the right (its sheet faces that way). */
export function circling(t: number, kind: string): { dx: number; dy: number; right: boolean } {
  const a = t / 1400 + kindHash(kind, 2) * 6.283;
  return { dx: Math.cos(a), dy: Math.sin(a) * 0.35, right: Math.sin(a) < 0 };
}

/* ------------------------------------------------------------ stage 4's paintings (which the page asks for) */

/** RAVENS stage 4's paintings the Heroes page draws from, by the part each plays: a strip of square frames, side by side. */
export const RAVEN_ART = { perch: 'raven-perch', fly: 'raven-fly' } as const;
export type RavenPart = keyof typeof RAVEN_ART;

/** FIX-FIRST-HOUR: the paintings to fetch, of those the build found (`have`: names in `src/art/ravens/`, `__RAVEN_ART__`): each part's
 *  served path, and none for a painting not in yet (its stand-in stays). Asking for a file that is not there cost every start four failed
 *  requests, and offline four that could only hang or fail. */
export function ravenArtToLoad(have: readonly string[]): Partial<Record<RavenPart, string>> {
  const out: Partial<Record<RavenPart, string>> = {};
  for (const part of Object.keys(RAVEN_ART) as RavenPart[]) if (have.includes(RAVEN_ART[part])) out[part] = `ravens/${RAVEN_ART[part]}.webp`;
  return out;
}
