// HEAVY-SHOTS (docs/notes/heavy-shots.md): the heroes' shots, each with a weight of its own: what leaves the muzzle or the staff, what
// flies, what it breaks into, how far the shooter is driven back and the struck thrown. Looks only: the fight's own times and blows are not
// touched. The pictures are the battle effects' own hand (`tools/battle-fx/heavy.py`, `paint.py`). Pure rules: no Pixi, no DOM.

import { UNITS, type Shot } from '../sim/units';
import { GATHER_TINT, type BrushClip } from './brushFxRules';
import type { Element } from './fxRules';
import type { Cue } from './soundRules';

type At = 'feet' | 'middle' | 'through';
interface Piece {
  clip: BrushClip;
  size: number;
  /** The colour a pale piece is painted in. */
  tint?: number;
}
export interface HeavyShot {
  /** The burst where it leaves, turned to its way. */
  cast?: Piece;
  fly: Piece;
  /** How high it goes over, as a share of the way. */
  arc: number;
  /** What it leaves behind it as it flies, one every so many ms. */
  shed?: Piece & { every: number };
  /** It draws a line through the air from the muzzle, which hangs there a moment after; or it runs out on a rope. */
  line?: 'longLine' | 'rope';
  /** It turns end over end as it flies (turns a second). */
  spin?: number;
  /** What it breaks into: on the ground at the struck's feet, round its middle, or through it along the shot's way. */
  land: Piece & { at: At };
  also?: Piece & { at: At };
  /** How far the shooter is driven back and the struck thrown (board px), and the stop as it lands (ms). */
  kick: number;
  knock: number;
  stop: number;
  /** What is heard as it leaves and as it lands (none: its kind's own). */
  leaves?: readonly { cue: Cue; gain?: number; delay?: number }[];
  lands?: readonly { cue: Cue; gain?: number; delay?: number }[];
}

/** A spell thrown by a caster: its element's own missile and burst, larger than anyone else's, with a ring struck out over the ground. */
const magic = (fly: BrushClip, size: number, land: BrushClip, big: number, at: At, ring: Element): HeavyShot => ({
  fly: { clip: fly, size }, arc: 0.05, land: { clip: land, size: big, at }, also: { clip: 'wave', size: 0.42, at: 'feet', tint: GATHER_TINT[ring] }, kick: 3, knock: 5, stop: 0,
});

/** An arrow or a bolt: the string's clap of air, the missile nearly flat over its way, driven home and on. */
const bow = (fly: BrushClip, size: number, land: BrushClip, big: number): HeavyShot => ({
  cast: { clip: 'bowCast', size: 0.5 }, fly: { clip: fly, size }, arc: 0.07, land: { clip: land, size: big, at: 'through' }, kick: 3, knock: 5, stop: 0,
});

const HEAVY: Readonly<Record<string, HeavyShot>> = {
  // a real cannon: fire and powder smoke at the barrel, an iron ball as large as a head, the ground thrown up where it lands
  siegeBot: {
    cast: { clip: 'cannonFlash', size: 0.85 }, fly: { clip: 'cannonball', size: 0.8 }, arc: 0.1, shed: { clip: 'smoke', size: 0.24, every: 85 }, land: { clip: 'cannonHit', size: 0.78, at: 'feet' },
    kick: 8, knock: 9, stop: 34, leaves: [{ cue: 'gun', gain: 1.1 }, { cue: 'boom', gain: 0.45 }], lands: [{ cue: 'boom', gain: 0.7 }],
  },
  // one great rifle shot: a needle of light at the muzzle, a line drawn straight through the air, in one side and out of the other
  gunslinger: {
    cast: { clip: 'longFlash', size: 0.85 }, fly: { clip: 'longBall', size: 0.9 }, arc: 0, line: 'longLine', land: { clip: 'longHit', size: 0.8, at: 'through' },
    kick: 6, knock: 8, stop: 34, leaves: [{ cue: 'gun', gain: 1.25 }, { cue: 'shell', delay: 260 }], lands: [{ cue: 'bulletHit', gain: 1.2 }, { cue: 'hitHeavy', gain: 0.5 }],
  },
  // a comet: a wheel of fire thrown open at the staff, a head of white fire as large as the wizard's own, a crown of flame where it lands
  wizard: {
    cast: { clip: 'cometCast', size: 0.62 }, fly: { clip: 'comet', size: 0.72 }, arc: 0.06, shed: { clip: 'tickBurn', size: 0.8, every: 75 }, land: { clip: 'cometHit', size: 0.68, at: 'feet' },
    kick: 4, knock: 7, stop: 34, leaves: [{ cue: 'fireWhoosh', gain: 1.1 }], lands: [{ cue: 'fireBoom', gain: 0.85 }],
  },
  // ---- the other guns, each its own size: a lobbed bomb, a pistol, a rifle's quick rounds
  bombardier: { cast: { clip: 'cannonFlash', size: 0.55 }, fly: { clip: 'shell', size: 1.2 }, arc: 0.42, land: { clip: 'blast', size: 0.72, at: 'feet' }, kick: 5, knock: 7, stop: 0, leaves: [{ cue: 'gun' }], lands: [{ cue: 'boom', gain: 0.5 }] },
  corsairSurgeon: { cast: { clip: 'cannonFlash', size: 0.4 }, fly: { clip: 'longBall', size: 0.6 }, arc: 0, land: { clip: 'longHit', size: 0.5, at: 'through' }, kick: 4, knock: 5, stop: 0 },
  rifleBot: { cast: { clip: 'longFlash', size: 0.45 }, fly: { clip: 'longBall', size: 0.65 }, arc: 0, land: { clip: 'longHit', size: 0.45, at: 'through' }, kick: 2, knock: 3, stop: 0 },
  // (the Machines' turret: small and quick, and blue, so its fire is told from the heroes')
  sentry: { cast: { clip: 'longFlash', size: 0.3 }, fly: { clip: 'turretShot', size: 0.6 }, arc: 0, land: { clip: 'spark', size: 0.6, at: 'middle' }, kick: 2, knock: 2, stop: 0 },
  // ---- the bows, each its own arrow; the crossbow's silver; the harpoon on its rope; the risen's bone
  archer: bow('warArrow', 0.68, 'arrowHit', 0.62),
  ranger: { ...bow('thornArrow', 0.7, 'arrowHit', 0.58), also: { clip: 'forest', size: 0.42, at: 'feet' } },
  falconer: bow('hawkArrow', 0.74, 'arrowHit', 0.66),
  dhampir: { ...bow('silverBolt', 0.72, 'silverHit', 0.62), arc: 0.02 },
  harpooner: { fly: { clip: 'harpoon', size: 0.8 }, arc: 0.05, line: 'rope', land: { clip: 'silverHit', size: 0.7, at: 'through' }, kick: 5, knock: 7, stop: 0 },
  graveArcher: { fly: { clip: 'boneShot', size: 0.55 }, arc: 0.14, spin: 2.6, land: { clip: 'boneHit', size: 0.55, at: 'middle' }, kick: 2, knock: 4, stop: 0 },
  // ---- the other casters
  astrax: { ...magic('comet', 0.62, 'cometHit', 0.55, 'feet', 'fire'), shed: { clip: 'tickBurn', size: 0.7, every: 90 } },
  sage: magic('comet', 0.55, 'cometHit', 0.48, 'feet', 'fire'),
  wanderer: magic('ball', 1.05, 'fire', 0.85, 'feet', 'fire'),
  astrologer: magic('ball', 1.1, 'light', 0.85, 'middle', 'light'),
  // (the sky answers him: a bolt comes down where his lands)
  lightningMage: { ...magic('dart', 1.25, 'spark', 1.1, 'middle', 'lightning'), also: { clip: 'strike', size: 0.42, at: 'feet' } },
  timeWitch: magic('dart', 1.15, 'spark', 1, 'middle', 'lightning'),
  gorgon: magic('spit', 1.5, 'poison', 0.8, 'middle', 'poison'),
  druid: magic('leaf', 1.55, 'forest', 0.85, 'feet', 'forest'),
  warlock: magic('shade', 1.05, 'dark', 0.88, 'middle', 'dark'),
  nyxara: magic('shade', 1.1, 'dark', 0.92, 'middle', 'dark'),
  hemomancer: magic('shade', 1, 'blood', 0.95, 'middle', 'blood'),
  plagueDoctor: magic('spit', 1.4, 'poison', 0.85, 'middle', 'poison'),
  priestess: magic('ray', 1.3, 'light', 0.82, 'middle', 'light'),
  inquisitor: magic('ray', 1.45, 'light', 0.88, 'middle', 'light'),
  astralSphinx: magic('ray', 1.45, 'light', 0.88, 'middle', 'light'),
  wolfBard: magic('ray', 1.15, 'light', 0.75, 'middle', 'light'),
};

/** The great shot a hero's own shot is drawn as, or none: a shot of another kind (a borrowed one, an ultimate's) keeps its own look. */
export const heavyShot = (def: string, shot: Shot | undefined): HeavyShot | undefined => (shot && UNITS[def as keyof typeof UNITS]?.shot === shot ? HEAVY[def] : undefined);
export const HEAVY_SHOOTERS: readonly string[] = Object.keys(HEAVY);
