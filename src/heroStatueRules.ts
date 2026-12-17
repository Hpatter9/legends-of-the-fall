// HERO-ROW part 2 (docs/notes/hero-row.md): the locked heroes as stone statues on plinths, standing on past the end of the owned row in
// the same line, nearest to joining first; each plinth says how far on it is, a tap on one opens a small card, and when one joins its
// statue cracks and the hero steps down and walks into its place in the row, once. These are its rules, pure for the tests (no DOM, no
// clock): the statues' order, the words on a plinth and on the card, which reveals are due, and where a reveal is at a moment.
//
// A secret hero (SECRET-HEROES, `sim/secretHeroes.ts`: the ten met at the end of a tale, and the mythics) keeps its secret here as on
// every screen: its statue is one veiled figure the same for all of them (never its own outline), its name "???", no class and no
// count, and only its vague hint.

import type { Meta } from './sim/meta';
import { haveOf, needOf } from './sim/unlock';
import { isSecret, SECRET_NAME, secretHint } from './sim/secretHeroes';
import { isMythic } from './sim/mythicRules';
import { classOf } from './sim/armyWeakness';
import { traitById } from './sim/traits';
import { heroName } from './sim/heroNames';

/** The statues past the end of the row, nearest to joining first: the heroes begun by shards, the most shards (of the same need) first,
 *  then those not begun, each group in the game's own order; the secret heroes last, in the game's order (they show no progress). */
export function statueOrder(m: Pick<Meta, 'unlocked' | 'unlock'>, all: readonly string[]): string[] {
  const locked = all.filter((k) => !m.unlocked.includes(k));
  const open = locked.filter((k) => !isSecret(m, k));
  const secret = locked.filter((k) => isSecret(m, k));
  const have = (k: string) => haveOf(m as Meta, k);
  return [...open.map((k, i) => ({ k, i, n: have(k) })).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.k), ...secret];
}

/** What a statue says: its name (or "???"), the words on its plinth, its bar (none for a secret), and its card's class and how it joins. */
export interface StatueWords {
  kind: string;
  secret: boolean;
  name: string;
  /** The plinth's words: "Shards 23/50", or a few words of a secret's hint. */
  plinth: string;
  /** The bar on the plinth: shards held of shards needed (`need` 0 for none). */
  now: number;
  need: number;
  /** The card's lines: the hero's class (none for a secret), how it joins, and its progress (none for a secret). */
  cls?: string;
  how: string;
  progress?: string;
}

/** The few words a secret's plinth carries: its hint, cut short (the card has the hint whole). */
export const secretPlinth = (kind: string): string => (isMythic(kind) ? 'An old legend' : 'A tavern tale');

export function statueWords(m: Meta, kind: string): StatueWords {
  // (a statue about to crack: its hero has joined)
  if (m.unlocked.includes(kind)) return { kind, secret: false, name: heroName(kind), plinth: 'Answered!', now: 0, need: 0, how: 'It has answered your call.' };
  if (isSecret(m, kind)) return { kind, secret: true, name: SECRET_NAME, plinth: secretPlinth(kind), now: 0, need: 0, how: secretHint(kind) };
  const now = haveOf(m, kind);
  const need = needOf(m);
  const cls = traitById(classOf(kind) ?? '')?.name;
  return {
    kind,
    secret: false,
    name: heroName(kind),
    plinth: `Pleas ${now}/${need}`,
    now,
    need,
    ...(cls ? { cls } : {}),
    how: now ? 'Your ravens carry the keep\'s pleas from the Rookery: when all are received, this hero answers your call.' : 'No raven has reached this hero yet: send them from the Rookery.',
    progress: `Pleas received ${now}/${need}`,
  };
}

/* ------------------------------------------------------------ the reveal, played once */

/** Where the field keeps the statues it last showed (the locked heroes, by kind), so each joining is revealed once. */
export const STATUES_KEY = 'legends.heroStatues';

/** The heroes whose statues were last shown and who have joined since: the reveals due, in the order they stood. None on a first look
 *  (nothing was shown yet: the field simply notes what it shows). */
export function revealsDue(shown: readonly string[] | null | undefined, owned: ReadonlySet<string>): string[] {
  return shown ? shown.filter((k) => owned.has(k)) : [];
}

/** A reveal's beats (ms): the camera glides to the statue, it cracks (and bursts at `BURST`), the hero steps down off the plinth, then
 *  walks to its place in the row at `WALK_PX` world px a second (the camera following), and the statues behind close the gap. With
 *  motion reduced it is one fade (`FADE_MS`). */
export const GLIDE_MS = 700;
export const CRACK_MS = 1300;
export const BURST = 0.62;
export const STEP_MS = 520;
export const WALK_PX = 150;
export const CLOSE_MS = 600;
export const FADE_MS = 900;

export type RevealPhase = 'glide' | 'crack' | 'step' | 'walk' | 'close' | 'fade' | 'done';

/** The longest walk a reveal makes, so a hero who stands far down the row does not keep the player waiting (it walks faster). */
export const WALK_MOST_MS = 3200;

/** How long a reveal's walk takes for a distance (world px). */
export const walkMs = (dist: number): number => Math.min(WALK_MOST_MS, Math.max(300, (Math.abs(dist) / WALK_PX) * 1000));

/** Where a reveal is `ms` after it began: its phase and how far through it (0 to 1). `dist` is the walk's length. */
export function revealAt(ms: number, dist: number, reduced: boolean): { phase: RevealPhase; k: number } {
  if (reduced) return ms < FADE_MS ? { phase: 'fade', k: Math.max(0, ms) / FADE_MS } : { phase: 'done', k: 1 };
  const beats: [RevealPhase, number][] = [['glide', GLIDE_MS], ['crack', CRACK_MS], ['step', STEP_MS], ['walk', walkMs(dist)], ['close', CLOSE_MS]];
  let t = Math.max(0, ms);
  for (const [phase, len] of beats) {
    if (t < len) return { phase, k: t / len };
    t -= len;
  }
  return { phase: 'done', k: 1 };
}

/** A reveal's whole length (ms). */
export const revealMs = (dist: number, reduced: boolean): number => (reduced ? FADE_MS : GLIDE_MS + CRACK_MS + STEP_MS + walkMs(dist) + CLOSE_MS);

/** The stone fragments a statue bursts into: a fixed scatter from its kind (no randomness: the same every time), each flying out from
 *  the body (`dx`, `dy` its velocity, world px a second at a figure of 100), turning (`spin`), and of its own size. */
export function fragmentsOf(kind: string, n = 18): { x: number; y: number; dx: number; dy: number; spin: number; size: number }[] {
  let h = 2166136261;
  for (let i = 0; i < kind.length; i++) h = Math.imul(h ^ kind.charCodeAt(i), 16777619);
  const r = () => {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    return (h % 10000) / 10000;
  };
  return Array.from({ length: n }, () => {
    const a = -Math.PI * (0.1 + 0.8 * r());
    const v = 60 + 120 * r();
    return { x: (r() - 0.5) * 0.5, y: -0.15 - 0.7 * r(), dx: Math.cos(a) * v, dy: Math.sin(a) * v, spin: (r() - 0.5) * 12, size: 0.04 + 0.06 * r() };
  });
}
