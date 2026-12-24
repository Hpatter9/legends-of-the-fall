// BATTLE-FX's trial (docs/notes/battle-fx-trial.md): the everyday battle effects drawn over again in two looks for the owner to choose
// from, behind one switch. `now` is the game as it is: nothing here is asked for, and nothing is loaded. The other two lay the same
// moments the same way from a sheet each (`tools/battle-fx/paint.py`), so what differs between them is only the drawing.
// Pure rules: no Pixi, no DOM.

import { TRIAL_CELLS } from './trialFxData';
import type { DeathKind, Element, Missile } from './fxRules';

export type TrialStyle = 'now' | 'glass' | 'painted';
export type TrialClip = keyof typeof TRIAL_CELLS;

/** Board px to a pixel of the sheets (they are drawn at twice the board's). */
export const TRIAL_SCALE = 0.5;

/** How long each clip runs (ms), and the frame that stands for it in reduced motion. */
export const TRIAL_TIME: Record<TrialClip, { ms: number; hold: number }> = {
  slash: { ms: 250, hold: 1 },
  crit: { ms: 420, hold: 2 },
  bite: { ms: 220, hold: 1 },
  fire: { ms: 560, hold: 3 },
  frost: { ms: 640, hold: 2 },
  spark: { ms: 260, hold: 1 },
  bolt: { ms: 260, hold: 1 },
  heal: { ms: 760, hold: 5 },
  death: { ms: 620, hold: 3 },
  ball: { ms: 280, hold: 0 },
  dart: { ms: 180, hold: 0 },
  arrow: { ms: 100, hold: 0 },
};

/** Which frame a clip shows `t` ms in (null once it is over). */
export function trialFrame(clip: TrialClip, t: number, still: boolean): number | null {
  const { ms, hold } = TRIAL_TIME[clip];
  if (t >= ms) return null;
  return still ? hold : Math.min(TRIAL_CELLS[clip].n - 1, Math.floor((t / ms) * TRIAL_CELLS[clip].n));
}

/** The missile a shot flies as, or none where the trial leaves it as it is. */
export const trialMissile = (m: Pick<Missile, 'look' | 'el'>): TrialClip | undefined =>
  m.look === 'arrow' ? 'arrow' : m.look !== 'orb' ? undefined : m.el === 'fire' ? 'ball' : m.el === 'lightning' ? 'dart' : undefined;

/** What an element's skill breaks into on whom it strikes. */
export const trialBurst = (el: Element): TrialClip | undefined => (el === 'fire' ? 'fire' : el === 'ice' ? 'frost' : el === 'lightning' ? 'spark' : undefined);

/** A shot's landing: smaller than a skill's. */
export const trialLanding = (m: Pick<Missile, 'look' | 'el'>): { clip: TrialClip; size: number } | undefined => {
  const on = trialMissile(m);
  return on === 'arrow' ? { clip: 'bite', size: 1.05 } : on === 'ball' ? { clip: 'fire', size: 0.68 } : on === 'dart' ? { clip: 'spark', size: 0.8 } : undefined;
};

/** Whether a fall is the trial's (flesh); bones, a burning away, stone and a hero's light keep their own. */
export const trialFall = (kind: DeathKind): boolean => kind === 'blood' || kind === 'thud';

/** A blow's size: from a scratch to a heavy one. */
export const trialBlow = (share: number, heavy: boolean): number => Math.min(1.15, (heavy ? 0.95 : 0.72) + share * 0.5);

/** The bolt's strip is cut to a length near the one it has to run, so its forks keep their shape: the px of the sheet to use. */
export const BOLT_CUTS = [96, 160, 256, 384] as const;
export function boltCut(len: number): number {
  const want = len / TRIAL_SCALE;
  return BOLT_CUTS.reduce((best, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(best / want)) ? c : best));
}

/** Fire that stands on the ground: the frames it goes round, and how long each is up. */
export const TRIAL_BURN = { frames: [2, 3, 4, 3], ms: 120, size: 0.42 } as const;

/** Frost on a 3x3: each tile's ice a moment after the last, out from the middle; the middle the tallest. */
export const trialIce = (steps: number, still: boolean): { delay: number; size: number } => ({ delay: still ? 0 : steps * 55, size: steps ? 0.5 : 0.72 });
