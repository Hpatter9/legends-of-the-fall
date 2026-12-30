// BATTLE-FX (docs/notes/battle-fx.md): the everyday battle effects, painted in one hand (`tools/battle-fx/paint.py`): what each is, how long
// it runs, how large, and which blow, shot, skill, fall, hazard or trap shows it. Pure rules: no Pixi, no DOM.

import { BRUSH_CELLS, type BrushCell } from './brushFxData';
import { HEAVY_CELLS } from './heavyFxData';
import type { DeathKind, Element, Missile } from './fxRules';

/** The clips of the great shots' own sheet (HEAVY-SHOTS: `heavyShotRules.ts`). */
export type HeavyClip = keyof typeof HEAVY_CELLS;
export type BrushClip = keyof typeof BRUSH_CELLS | HeavyClip;
/** Where a clip's frames lie, whichever of the two sheets it is on. */
export const CLIP_CELLS: Readonly<Record<BrushClip, BrushCell>> = { ...BRUSH_CELLS, ...HEAVY_CELLS };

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
  snare: { ms: 760, hold: 3 },
  rune: { ms: 820, hold: 2 },
  light: { ms: 460, hold: 1 },
  dark: { ms: 440, hold: 1 },
  earth: { ms: 620, hold: 2 },
  wind: { ms: 420, hold: 2 },
  forest: { ms: 660, hold: 3 },
  poison: { ms: 560, hold: 2 },
  blood: { ms: 360, hold: 1 },
  ray: { ms: 180, hold: 0 },
  shade: { ms: 260, hold: 0 },
  leaf: { ms: 260, hold: 1 },
  spit: { ms: 240, hold: 0 },
  gust: { ms: 200, hold: 0 },
  bones: { ms: 900, hold: 5 },
  wave: { ms: 520, hold: 3 },
  whirl: { ms: 360, hold: 2 },
  streak: { ms: 260, hold: 1 },
  smoke: { ms: 620, hold: 2 },
  beam: { ms: 360, hold: 0 },
  rope: { ms: 460, hold: 0 },
  hook: { ms: 460, hold: 0 },
  sun: { ms: 320, hold: 0 },
  fallBurn: { ms: 760, hold: 2 },
  fallStone: { ms: 700, hold: 4 },
  fallLight: { ms: 900, hold: 3 },
  tickBurn: { ms: 260, hold: 1 },
  tickPoison: { ms: 300, hold: 2 },
  tickBleed: { ms: 260, hold: 1 },
  tickCurse: { ms: 280, hold: 2 },
  parry: { ms: 220, hold: 1 },
  dodge: { ms: 220, hold: 1 },
  wardBreak: { ms: 320, hold: 1 },
  guard: { ms: 620, hold: 2 },
  rise: { ms: 720, hold: 4 },
  mark: { ms: 680, hold: 2 },
  song: { ms: 760, hold: 3 },
  bind: { ms: 640, hold: 2 },
  shell: { ms: 160, hold: 0 },
  blast: { ms: 620, hold: 2 },
  auraFrenzy: { ms: 720, hold: 2 },
  auraRally: { ms: 800, hold: 2 },
  auraRegen: { ms: 1200, hold: 2 },
  auraSlow: { ms: 2080, hold: 2 },
  auraBanner: { ms: 960, hold: 2 },
  auraHaste: { ms: 440, hold: 2 },
  auraShield: { ms: 1200, hold: 2 },
  auraTrail: { ms: 480, hold: 2 },
  // (HEAVY-SHOTS)
  cannonFlash: { ms: 460, hold: 1 },
  cannonball: { ms: 150, hold: 0 },
  cannonHit: { ms: 680, hold: 2 },
  longFlash: { ms: 300, hold: 1 },
  longBall: { ms: 90, hold: 0 },
  longLine: { ms: 420, hold: 1 },
  longHit: { ms: 420, hold: 2 },
  warArrow: { ms: 120, hold: 0 },
  thornArrow: { ms: 160, hold: 0 },
  hawkArrow: { ms: 220, hold: 0 },
  silverBolt: { ms: 100, hold: 0 },
  harpoon: { ms: 100, hold: 0 },
  boneShot: { ms: 100, hold: 0 },
  turretShot: { ms: 90, hold: 0 },
  bowCast: { ms: 220, hold: 1 },
  arrowHit: { ms: 340, hold: 1 },
  silverHit: { ms: 360, hold: 1 },
  boneHit: { ms: 460, hold: 2 },
  comet: { ms: 240, hold: 0 },
  cometCast: { ms: 340, hold: 1 },
  cometHit: { ms: 720, hold: 3 },
};

/** The clips that go round for as long as a state lasts (`STATUS_AURAS` sets their pace), where every other plays once. */
export const brushLoops = (clip: BrushClip): boolean => clip.startsWith('aura');

/** Which frame a clip shows `t` ms in (null once it is over). */
export function brushFrame(clip: BrushClip, t: number, still: boolean): number | null {
  const { ms, hold } = BRUSH_TIME[clip];
  if (t >= ms) return null;
  return still ? hold : Math.min(CLIP_CELLS[clip].n - 1, Math.floor((t / ms) * CLIP_CELLS[clip].n));
}

/** What each element is thrown as. Nobody throws ice, earth or blood: those are only burst (a new shot of theirs keeps the older orb). */
const THROWN: Partial<Record<Element, BrushClip>> = { fire: 'ball', lightning: 'dart', light: 'ray', dark: 'shade', forest: 'leaf', poison: 'spit', wind: 'gust' };

/** How large each flies, where it is not 0.72: the slight ones are drawn larger, to be seen at arm's length. */
export const MISSILE_SIZE: Partial<Record<BrushClip, number>> = { arrow: 0.8, ray: 0.9, shade: 0.85, leaf: 1.1, spit: 1.05, gust: 0.9 };

/** What an element is thrown as by a skill: its missile, or an arrow's head where it has none. */
export const thrownOf = (el: Element): BrushClip => THROWN[el] ?? 'arrow';

/** The missile a shot flies as, or none where it keeps its older look. */
export const brushMissile = (m: Pick<Missile, 'look' | 'el'>): BrushClip | undefined =>
  m.look === 'arrow' ? 'arrow' : m.look !== 'orb' ? undefined : THROWN[m.el];

/** What an element's skill breaks into on whom it strikes. */
export const brushBurst = (el: Element): BrushClip => (el === 'ice' ? 'frost' : el === 'lightning' ? 'spark' : el);

/** The bursts that stand on the ground at the struck's feet; the others are round its middle. */
export const BURST_STANDS: ReadonlySet<BrushClip> = new Set<BrushClip>(['fire', 'frost', 'earth', 'forest']);

/** The elements a blade draws (blood and air): a skill of theirs from one who fights hand to hand keeps the weapon's stroke, and the
 *  burst is smaller over it. */
export const strokeWith = (el: Element): boolean => el === 'blood' || el === 'wind';

/** The elements whose cast keeps its own show where it strikes no one (fire's, ice's and lightning's are drawn by what they do alone). */
export const burstOver = (el: Element): boolean => el !== 'fire' && el !== 'ice' && el !== 'lightning';

/** A shot's landing: smaller than a skill's. */
export const brushLanding = (m: Pick<Missile, 'look' | 'el'>): { clip: BrushClip; size: number } | undefined => {
  const on = brushMissile(m);
  if (m.look === 'tracer' || m.look === 'bone') return { clip: 'bite', size: 0.85 };
  return on === 'arrow' ? { clip: 'bite', size: 1.05 } : on === 'dart' ? { clip: 'spark', size: 0.8 } : on ? { clip: brushBurst(m.el), size: m.el === 'fire' ? 0.68 : 0.62 } : undefined;
};

/** How a fall is painted: flesh and bulk in dust, a skeleton in its bones, a demon burnt away, stone in stones, a hero in light. */
const FALL: Readonly<Record<DeathKind, BrushClip>> = { blood: 'death', thud: 'death', bones: 'bones', burn: 'fallBurn', stone: 'fallStone', light: 'fallLight' };
export const brushFall = (kind: DeathKind): BrushClip => FALL[kind];

/** What an ailment's tick shows, small and quick at the side of the body (undefined: shock's is its own arc). A tick with no ailment named is
 *  burning ground. */
export const tickClip = (ail: string | undefined): BrushClip | undefined =>
  ail === undefined || ail === 'burn' ? 'tickBurn' : ail === 'poison' ? 'tickPoison' : ail === 'curse' ? 'tickCurse' : ail === 'bleed' ? 'tickBleed' : undefined;

/** The least time between two of a fighter's shield being struck, or raised, that are shown (ms): these come many times a second. */
export const SHIELD_SHOWN = { STRUCK_MS: 350, RAISED_MS: 1500 } as const;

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
