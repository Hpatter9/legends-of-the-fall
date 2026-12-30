// THE DARK CHAPEL (docs/notes/dark-chapel.md): the first pick's page, its pure rules (no DOM, no clock): how nine windows are laid on one screen,
// how a window's light rises and falls, and what the page says.

import { roleAndClass } from './classWordsRules';
import { ARCH, ARCH_OFF } from './heroWindowRules';
import { heroName } from './sim/heroNames';
import { CHAPEL_ROWS } from './sim/starter';
import { UNITS } from './sim/units';

/** A row's heading, a window's two lines of words, and the least room between two windows (CSS px). */
export const ROW_HEAD = 19;
export const WIN_WORDS = 35;
const GAP = 4;

export interface ChapelLay {
  /** A window's cell across, a row's height, the arch's scale down and how much it is widened, and the arch's width as drawn. */
  cell: number;
  row: number;
  s: number;
  kx: number;
  w: number;
  /** From a row's top to its sill, where the words begin. */
  sill: number;
}

/** Three rows of three in `vw` by `h`: as large as both ways allow, so nothing scrolls on any phone. */
export function chapelLay(vw: number, h: number): ChapelLay {
  const n = CHAPEL_ROWS[0].heroes.length;
  const cell = vw / n;
  const row = h / CHAPEL_ROWS.length;
  const s = Math.max(0.05, Math.min((cell - GAP) / ARCH.w, (row - ROW_HEAD - WIN_WORDS) / (ARCH.foot - ARCH_OFF)));
  const kx = Math.min(1.06, (cell - GAP) / (ARCH.w * s));
  return { cell, row, s, kx, w: ARCH.w * s * kx, sill: ROW_HEAD + (ARCH.foot - ARCH_OFF) * s };
}

/** How long a window takes to fill with light, and to go dark (ms; with motion reduced, both one short fade). */
export const FILL_MS = 1100;
export const DARKEN_MS = 380;
export const REDUCED_MS = 260;

/** A window's light `ms` on, moving toward lit or dark. */
export function lightStep(k: number, lit: boolean, ms: number, reduced: boolean): number {
  const over = reduced ? REDUCED_MS : lit ? FILL_MS : DARKEN_MS;
  return lit ? Math.min(1, k + ms / over) : Math.max(0, k - ms / over);
}

const NUM = ['No', 'One', 'Two', 'Three'];

/** The foot's button: how many are left, then the call. */
export function callWords(lit: readonly (string | null)[]): string {
  const left = CHAPEL_ROWS.length - lit.filter(Boolean).length;
  return left ? `${NUM[left]} still to light` : 'Call these three';
}

/** The two lines under the title: how the pick works in short, then the hero just lit. */
export function chapelWords(lit: readonly (string | null)[], last: string | null): [string, string] {
  const three = lit.filter((k): k is string => !!k);
  if (last && three.includes(last)) return [`${heroName(last)}: ${roleAndClass(last)}`, UNITS[last].role];
  return ['One hero in each row will answer.', 'Tap a window to light it.'];
}
