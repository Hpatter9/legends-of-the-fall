// BATTLE-FX (docs/notes/battle-fx.md): the everyday battle effects, painted in one hand (`tools/battle-fx/paint.py`): what each is, how long
// it runs, how large, and which blow, shot, skill, fall, hazard or trap shows it. Pure rules: no Pixi, no DOM.

import { BRUSH_CELLS } from './brushFxData';
import type { DeathKind, Element, Missile } from './fxRules';

export type BrushClip = keyof typeof BRUSH_CELLS;

/** Board px to a pixel of the sheet (it is drawn at twice the board's). */
export const BRUSH_SCALE = 0.5;

/** How long each clip runs (ms), and the frame that stands for it in reduced motion. */
export const BRUSH_TIME: Record<BrushClip, { ms: number; hold: number }> = {
  slash: { ms: 250, hold: 1 },
  crit: { ms: 420, hold: 2 },
  bite: { ms: 220, hold: 1 },
  fire: { ms: 560, hold: 3 },
  frost: { ms: 640, hold: 2 },
  spark: { ms: 260, hold: 1 },
  bolt: { ms: 300, hold: 1 },
  heal: { ms: 760, hold: 5 },
  death: { ms: 780, hold: 3 },
  ball: { ms: 280, hold: 0 },
  dart: { ms: 180, hold: 0 },
  arrow: { ms: 100, hold: 0 },
  rock: { ms: 720, hold: 4 },
  dust: { ms: 760, hold: 3 },
  geyser: { ms: 860, hold: 3 },
  spikes: { ms: 640, hold: 2 },
  grasp: { ms: 900, hold: 3 },
  splash: { ms: 420, hold: 1 },
  strike: { ms: 340, hold: 1 },
  gather: { ms: 600, hold: 3 },
  snare: { ms: 700, hold: 3 },
};

/** Which frame a clip shows `t` ms in (null once it is over). */
export function brushFrame(clip: BrushClip, t: number, still: boolean): number | null {
  const { ms, hold } = BRUSH_TIME[clip];
  if (t >= ms) return null;
  return still ? hold : Math.min(BRUSH_CELLS[clip].n - 1, Math.floor((t / ms) * BRUSH_CELLS[clip].n));
}

/** The missile a shot flies as, or none where it keeps its older look. */
export const brushMissile = (m: Pick<Missile, 'look' | 'el'>): BrushClip | undefined =>
  m.look === 'arrow' ? 'arrow' : m.look !== 'orb' ? undefined : m.el === 'fire' ? 'ball' : m.el === 'lightning' ? 'dart' : undefined;

/** What an element's skill breaks into on whom it strikes. */
export const brushBurst = (el: Element): BrushClip | undefined => (el === 'fire' ? 'fire' : el === 'ice' ? 'frost' : el === 'lightning' ? 'spark' : undefined);

/** A shot's landing: smaller than a skill's. */
export const brushLanding = (m: Pick<Missile, 'look' | 'el'>): { clip: BrushClip; size: number } | undefined => {
  const on = brushMissile(m);
  return on === 'arrow' ? { clip: 'bite', size: 1.05 } : on === 'ball' ? { clip: 'fire', size: 0.68 } : on === 'dart' ? { clip: 'spark', size: 0.8 } : undefined;
};

/** Whether a fall is painted so (flesh); bones, a burning away, stone and a hero's light keep their own. */
export const brushFall = (kind: DeathKind): boolean => kind === 'blood' || kind === 'thud';

/** A blow's size: from a scratch to a heavy one. */
export const brushBlow = (share: number, heavy: boolean): number => Math.min(1.15, (heavy ? 0.95 : 0.72) + share * 0.5);

/** The bolt's strip is cut to a length near the one it has to run, so its forks keep their shape: the px of the sheet to use. */
export const BOLT_CUTS = [96, 160, 256, 384] as const;
export function boltCut(len: number): number {
  const want = len / BRUSH_SCALE;
  return BOLT_CUTS.reduce((best, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(best / want)) ? c : best));
}

/** Fire that stands on the ground: the frames it goes round, and how long each is up. */
export const BRUSH_BURN = { frames: [2, 3, 4, 3], ms: 120, size: 0.42 } as const;

/** Frost on a 3x3: each tile's ice a moment after the last, out from the middle; the middle the tallest. The battery saver leaves the far
 *  corners out, and reduced motion stands the middle's alone. */
export const brushIce = (steps: number, still: boolean, saver: boolean): { delay: number; size: number } | null => (steps > (still ? 0 : saver ? 1 : 9) ? null : { delay: steps * 55, size: steps ? 0.5 : 0.72 });

/** One of the ground's dangers, going off on a tile: the clip, its size, and its colour where it is lent to another stuff. */
export interface GroundBrush {
  clip: BrushClip;
  size: number;
  tint?: number;
  /** How far over the tile it goes off (board px): a blade swung at a body's height. */
  lift?: number;
}

/** The colour a caster's gathering is painted in, by the element it casts (`gather` is painted pale). */
export const GATHER_TINT: Record<Element, number> = {
  fire: 0xffa24a,
  ice: 0xa6e8ff,
  lightning: 0xb4c4ff,
  light: 0xffe9a0,
  dark: 0xb48aff,
  forest: 0x9ae06c,
  poison: 0xb8e04a,
  earth: 0xe0bc88,
  wind: 0xd4f4ec,
  blood: 0xff7a72,
};

/** A caster's gathering: it plays once over the whole of its cast (never so fast it is a blink, nor so slow it is still), behind the body,
 *  larger for an ultimate or a boss. */
export const gatherOf = (ms: number, grand: boolean): { ms: number; size: number; alpha: number } => ({ ms: Math.max(320, Math.min(1400, ms)), size: grand ? 1.3 : 0.85, alpha: grand ? 0.95 : 0.8 });
