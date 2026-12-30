// HEAVY-SHOTS (docs/notes/heavy-shots.md): the heroes whose shots have a weight of their own: what leaves the muzzle or the staff, what
// flies, what it breaks into, how far the shooter is driven back and the struck thrown. Looks only: the fight's own times and blows are not
// touched. The pictures are the battle effects' own hand (`tools/battle-fx/heavy.py`, `paint.py`). Pure rules: no Pixi, no DOM.

import { UNITS, type Shot } from '../sim/units';
import type { BrushClip } from './brushFxRules';
import type { Cue } from './soundRules';

type At = 'feet' | 'middle' | 'through';
interface Piece {
  clip: BrushClip;
  size: number;
}
export interface HeavyShot {
  /** The burst where it leaves, turned to its way. */
  cast?: Piece;
  fly: Piece;
  /** How high it goes over, as a share of the way. */
  arc: number;
  /** What it leaves behind it as it flies, one every so many ms. */
  shed?: Piece & { every: number };
  /** It draws a line through the air from the muzzle, which hangs there a moment after. */
  line?: boolean;
  /** What it breaks into: on the ground at the struck's feet, round its middle, or through it along the shot's way. */
  land: Piece & { at: At };
  also?: Piece & { at: At };
  /** How far the shooter is driven back and the struck thrown (board px), and the stop as it lands (ms). */
  kick: number;
  knock: number;
  stop: number;
  /** What is heard as it leaves and as it lands. */
  leaves: readonly { cue: Cue; gain?: number; delay?: number }[];
  lands: readonly { cue: Cue; gain?: number; delay?: number }[];
}

const HEAVY: Readonly<Record<string, HeavyShot>> = {
  // a real cannon: fire and powder smoke at the barrel, an iron ball as large as a head, the ground thrown up where it lands
  siegeBot: {
    cast: { clip: 'cannonFlash', size: 0.85 }, fly: { clip: 'cannonball', size: 0.8 }, arc: 0.1, shed: { clip: 'smoke', size: 0.24, every: 85 }, land: { clip: 'cannonHit', size: 0.78, at: 'feet' },
    kick: 8, knock: 9, stop: 34, leaves: [{ cue: 'gun', gain: 1.1 }, { cue: 'boom', gain: 0.45 }], lands: [{ cue: 'boom', gain: 0.7 }],
  },
  // one great rifle shot: a needle of light at the muzzle, a line drawn straight through the air, in one side and out of the other
  gunslinger: {
    cast: { clip: 'longFlash', size: 0.85 }, fly: { clip: 'longBall', size: 0.9 }, arc: 0, line: true, land: { clip: 'longHit', size: 0.8, at: 'through' },
    kick: 6, knock: 8, stop: 34, leaves: [{ cue: 'gun', gain: 1.25 }, { cue: 'shell', delay: 260 }], lands: [{ cue: 'bulletHit', gain: 1.2 }, { cue: 'hitHeavy', gain: 0.5 }],
  },
  // a comet: a wheel of fire thrown open at the staff, a head of white fire as large as the wizard's own, a crown of flame where it lands
  wizard: {
    cast: { clip: 'cometCast', size: 0.62 }, fly: { clip: 'comet', size: 0.72 }, arc: 0.06, shed: { clip: 'tickBurn', size: 0.8, every: 75 }, land: { clip: 'cometHit', size: 0.68, at: 'feet' },
    kick: 4, knock: 7, stop: 34, leaves: [{ cue: 'fireWhoosh', gain: 1.1 }], lands: [{ cue: 'fireBoom', gain: 0.85 }],
  },
};

/** The great shot a hero's own shot is drawn as, or none: a shot of another kind (a borrowed one, an ultimate's) keeps its own look. */
export const heavyShot = (def: string, shot: Shot | undefined): HeavyShot | undefined => (shot && UNITS[def as keyof typeof UNITS]?.shot === shot ? HEAVY[def] : undefined);
export const HEAVY_SHOOTERS: readonly string[] = Object.keys(HEAVY);
