// RAVENS stage 3 (docs/design/ravens.md, docs/notes/ravens-3.md): the Hero Field's horizon. The statues are gone (the owner's call): each
// hero still to answer the keep's pleas is a distant silhouette by a far campfire behind the rows, a raven perched by it and "Pleas 7/14"
// under it; a secret hero is a raven circling over a fire with "???". A tap opens the hero's card, with its Letters. When a hero answers,
// the next time the field opens it rises from its fire and walks in along the road holding its letter, to its place in the rows, once.
// These are the rules, pure for the tests (no DOM, no clock): the order on the horizon, the words, which arrivals are due, where an
// arrival is at a moment, the road it walks, and the fire's and the ravens' motion.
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

/** The heroes on the horizon, nearest to answering first: those some pleas have reached, the most first (all need the same count at a
 *  time), then those none has reached, each group in the game's own order; the secret heroes last, in the game's order (they show no
 *  progress). The nearest stand nearest, in the middle. */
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

/** What a hero on the horizon says: its name (or "???"), the words under its fire, its bar (none for a secret), and its card's class, how
 *  it answers, its progress and its letters. */
export interface HorizonWords {
  kind: string;
  secret: boolean;
  name: string;
  /** The words under its fire: "Pleas 7/14", "???" for a secret, "Answered!" once it has. */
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

/** The words for a hero on the horizon, and its card. */
export function horizonWords(m: Meta, kind: string): HorizonWords {
  // (a hero who has answered, about to walk in)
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

/** The heroes on the horizon last shown who have answered since: the arrivals due, in the order they stood. None on a first look (nothing
 *  was shown yet: the field simply notes what it shows). The list is kept under `ARRIVALS_KEY`, the statues' own key, so an old save's
 *  reveals are not played again. The Rookery never writes it (the hand-off, docs/design/ravens.md). */
export function revealsDue(shown: readonly string[] | null | undefined, owned: ReadonlySet<string>): string[] {
  return shown ? shown.filter((k) => owned.has(k)) : [];
}

/** An arrival's beats (ms): the camera glides to the hero's far fire; the hero rises from it, coming out of shadow into its colours, its
 *  raven taking wing and the letter in its hand (`RISE_MS`); it walks in along the road to its place in the rows at `WALK_PX` world px a
 *  second, the camera following; and the horizon closes up. With motion reduced it is one fade (`FADE_MS`). */
export const GLIDE_MS = 700;
export const RISE_MS = 1100;
export const WALK_PX = 150;
export const CLOSE_MS = 600;
export const FADE_MS = 900;
/** The longest walk an arrival makes, so a hero from the far horizon does not keep the player waiting (it walks faster). */
export const WALK_MOST_MS = 3600;

export type ArrivalPhase = 'glide' | 'rise' | 'walk' | 'close' | 'fade' | 'done';

/** How long an arrival's walk takes for a road's length (world px). */
export const walkMs = (dist: number): number => Math.min(WALK_MOST_MS, Math.max(400, (Math.abs(dist) / WALK_PX) * 1000));

/** Where an arrival is `ms` after it began: its phase and how far through it (0 to 1). `dist` is the road's length. */
export function revealAt(ms: number, dist: number, reduced: boolean): { phase: ArrivalPhase; k: number } {
  if (reduced) return ms < FADE_MS ? { phase: 'fade', k: Math.max(0, ms) / FADE_MS } : { phase: 'done', k: 1 };
  const beats: [ArrivalPhase, number][] = [['glide', GLIDE_MS], ['rise', RISE_MS], ['walk', walkMs(dist)], ['close', CLOSE_MS]];
  let t = Math.max(0, ms);
  for (const [phase, len] of beats) {
    if (t < len) return { phase, k: t / len };
    t -= len;
  }
  return { phase: 'done', k: 1 };
}

/** An arrival's whole length (ms). */
export const revealMs = (dist: number, reduced: boolean): number => (reduced ? FADE_MS : GLIDE_MS + RISE_MS + walkMs(dist) + CLOSE_MS);

/** The road in: from the far fire (`from`) down the plain to the hero's place (`to`), bending once to the side (a quadratic curve whose
 *  bend is a fixed share of the way, away from the field's middle `mid`), so the walk winds in rather than crossing straight. */
export function roadBend(from: readonly [number, number], to: readonly [number, number], mid: number): [number, number] {
  const side = from[0] < mid ? -1 : 1;
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [(from[0] + to[0]) / 2 + side * len * 0.22, from[1] + (to[1] - from[1]) * 0.35];
}

/** A point on the road at `k` (0 at the fire, 1 at the hero's place). */
export function roadAt(from: readonly [number, number], to: readonly [number, number], bend: readonly [number, number], k: number): [number, number] {
  const u = 1 - k;
  return [u * u * from[0] + 2 * u * k * bend[0] + k * k * to[0], u * u * from[1] + 2 * u * k * bend[1] + k * k * to[1]];
}

/** The road's length (world px), measured in a few straight pieces. */
export function roadLength(from: readonly [number, number], to: readonly [number, number], bend: readonly [number, number]): number {
  let len = 0;
  let [px, py] = from;
  for (let i = 1; i <= 12; i++) {
    const [x, y] = roadAt(from, to, bend, i / 12);
    len += Math.hypot(x - px, y - py);
    [px, py] = [x, y];
  }
  return len;
}

/* ------------------------------------------------------------ the fires and the ravens (motion only) */

/** A small fixed number from a hero's kind (the same every time), 0 to 1. */
export function kindHash(kind: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < kind.length; i++) h = Math.imul(h ^ kind.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return (h % 10000) / 10000;
}

/** A far fire's flicker at time `t` (ms): its brightness, 0.7 to 1, each fire out of step with the others. */
export function flicker(t: number, kind: string): number {
  const p = kindHash(kind, 1) * 6.283;
  return 0.85 + 0.09 * Math.sin(t / 130 + p) + 0.06 * Math.sin(t / 53 + p * 2.3);
}

/** A secret hero's raven circling over its fire at time `t` (ms): its place from the circle's middle as shares of the circle's size
 *  (`dx` across, `dy` up and down, flattened as seen from afar), and whether it flies to the right (its sheet faces that way). */
export function circling(t: number, kind: string): { dx: number; dy: number; right: boolean } {
  const a = t / 1400 + kindHash(kind, 2) * 6.283;
  return { dx: Math.cos(a), dy: Math.sin(a) * 0.35, right: Math.sin(a) < 0 };
}

/* ------------------------------------------------------------ stage 4's paintings (which the page asks for) */

/** RAVENS stage 4's paintings the Heroes page draws from, by the part each plays, wired in by file name before they exist
 *  (docs/design/ravens.md): a raven sheet is a strip of square frames, side by side; the figures a strip of thirteen, a class each
 *  (`RAVEN_CLASSES`); the hills a wide band laid along the field's far edge. */
export const RAVEN_ART = { perch: 'raven-perch', fly: 'raven-fly', letter: 'letter-sealed', fire: 'campfire-far', figures: 'silhouettes', hills: 'horizon' } as const;
export type RavenPart = keyof typeof RAVEN_ART;

/** FIX-FIRST-HOUR: the paintings to fetch, of those the build found (`have`: names in `src/art/ravens/`, `__RAVEN_ART__`): each part's
 *  served path, and none for a painting not in yet (its stand-in stays). Asking for a file that is not there cost every start four failed
 *  requests, and offline four that could only hang or fail. */
export function ravenArtToLoad(have: readonly string[]): Partial<Record<RavenPart, string>> {
  const out: Partial<Record<RavenPart, string>> = {};
  for (const part of Object.keys(RAVEN_ART) as RavenPart[]) if (have.includes(RAVEN_ART[part])) out[part] = `ravens/${RAVEN_ART[part]}.webp`;
  return out;
}
