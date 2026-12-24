// BATTLE-FX step C, part 2 (docs/notes/battle-fx.md): the king's older spells, painted in the one hand of the battle's other effects: what is
// laid on each fighter a spell touches, one painted clip or two in the spell's own colour. Pure data: no Pixi, no DOM.
//
// A spell drawn some other way is named in `KING_APART` with how, so none goes without a picture by accident (`test/king-deeds.test.ts`).
// The 45 royal spells and Meteor keep their own paintings.

import type { SpellId } from '../sim/spells';
import type { BrushClip } from './brushFxRules';

export interface KingLayer {
  clip: BrushClip;
  /** At its feet, round its middle, before its body below the face, or flat on the ground under all who stand there. */
  at: 'feet' | 'chest' | 'low' | 'ground';
  size: number;
  tint?: number;
  /** `soft`: never whole over a body; `whole`: whole for all its time (its middle is open). Neither: whole for a flash, then thin over the body. */
  lay?: 'soft' | 'whole';
  delay?: number;
}

const GOLD = 0xffd879;
const ICE = 0xbfeaff;
const GRAVE = 0xa6f0b4;

/** What each touch lays on the fighter. */
export const KING_TOUCH: Partial<Record<SpellId, readonly KingLayer[]>> = {
  // what mends and lifts
  heal: [{ clip: 'heal', at: 'feet', size: 1 }],
  renewal: [{ clip: 'rune', at: 'ground', size: 0.85, tint: 0x9dff9a }, { clip: 'heal', at: 'feet', size: 1.1, delay: 60 }],
  cleanse: [{ clip: 'wave', at: 'ground', size: 0.6, tint: 0xfff3cf }, { clip: 'light', at: 'chest', size: 0.8 }, { clip: 'rise', at: 'feet', size: 1.5, tint: 0xfff3cf, lay: 'soft', delay: 60 }],
  haste: [{ clip: 'wave', at: 'ground', size: 0.5, tint: 0x8ff0ff }, { clip: 'whirl', at: 'low', size: 1.2, tint: 0x8ff0ff, lay: 'soft', delay: 40 }],
  rally: [{ clip: 'wave', at: 'ground', size: 0.6, tint: 0xffa24a }, { clip: 'rise', at: 'feet', size: 1.5, tint: 0xffa24a, lay: 'soft', delay: 40 }],
  warcry: [{ clip: 'wave', at: 'ground', size: 0.95, tint: GOLD }, { clip: 'rise', at: 'feet', size: 1.3, tint: GOLD, lay: 'soft', delay: 60 }],
  shield: [{ clip: 'guard', at: 'low', size: 0.52, tint: 0xa9d4ff, lay: 'whole' }],
  bulwark: [{ clip: 'guard', at: 'low', size: 0.58, tint: 0xf0b860, lay: 'whole' }],
  foresight: [{ clip: 'mark', at: 'chest', size: 1.05, tint: 0x86b8ff, lay: 'soft' }, { clip: 'smoke', at: 'feet', size: 0.6, tint: 0xc4d6ff, lay: 'soft', delay: 80 }],
  // what strikes
  smite: [{ clip: 'strike', at: 'feet', size: 1.35, tint: 0xffe9a0 }, { clip: 'light', at: 'chest', size: 1.25, delay: 60 }],
  thunderclap: [{ clip: 'strike', at: 'feet', size: 0.8 }, { clip: 'spark', at: 'chest', size: 0.8, delay: 60 }],
  chain: [{ clip: 'spark', at: 'chest', size: 1 }],
  hex: [{ clip: 'dark', at: 'chest', size: 1 }, { clip: 'mark', at: 'chest', size: 1.15, tint: 0xd070ff, lay: 'soft', delay: 60 }],
  venom: [{ clip: 'poison', at: 'chest', size: 1.2 }],
  deepfreeze: [{ clip: 'frost', at: 'feet', size: 1 }],
  shatter: [{ clip: 'frost', at: 'feet', size: 0.9 }, { clip: 'bite', at: 'chest', size: 1.4, tint: ICE }],
  drain: [{ clip: 'blood', at: 'chest', size: 0.95 }],
  snare: [{ clip: 'forest', at: 'feet', size: 0.75 }, { clip: 'bind', at: 'chest', size: 1.05, tint: 0x6fae4c, lay: 'soft', delay: 60 }],
  charm: [{ clip: 'mark', at: 'chest', size: 1.35, tint: 0xff7cc0, lay: 'soft' }, { clip: 'song', at: 'chest', size: 1.1, tint: 0xff9ad0, lay: 'soft', delay: 80 }],
  quake: [{ clip: 'wave', at: 'ground', size: 0.6, tint: 0xe0b070 }, { clip: 'earth', at: 'feet', size: 0.9 }],
  gale: [{ clip: 'wind', at: 'chest', size: 0.9 }],
  lance: [{ clip: 'light', at: 'chest', size: 0.8 }],
  sunbeam: [{ clip: 'light', at: 'chest', size: 0.8, tint: 0xffc070 }],
  // who comes when called
  wolves: [{ clip: 'rune', at: 'ground', size: 0.9, tint: ICE }, { clip: 'smoke', at: 'feet', size: 0.65, tint: 0xd6ecff, lay: 'soft', delay: 40 }],
  mirage: [{ clip: 'rune', at: 'ground', size: 0.9, tint: 0xc79bff }, { clip: 'smoke', at: 'feet', size: 0.75, tint: 0xc9b0ff, lay: 'soft', delay: 40 }],
  raisedead: [{ clip: 'rune', at: 'ground', size: 0.9, tint: GRAVE }, { clip: 'grasp', at: 'feet', size: 0.85, tint: GRAVE, delay: 80 }],
  resurrect: [{ clip: 'rune', at: 'ground', size: 1, tint: GOLD }, { clip: 'light', at: 'chest', size: 1, delay: 60 }, { clip: 'rise', at: 'feet', size: 1.2, tint: GOLD, lay: 'soft', delay: 160 }],
};

/** How each of the rest is drawn, by its own ground, its fall or its wall. */
export const KING_APART: Partial<Record<SpellId, string>> = {
  frost: 'ice breaking out of each tile in reach, from the middle out (`brushIce`)',
  poison: 'its painted mist on its tiles for as long as it hangs there',
  firewall: 'the fire of every burning tile, on its wall',
  icewall: 'its painted wall',
  bonewall: 'its painted wall',
  starfall: 'the painted meteors, one after another',
  meteor: 'its painted meteor',
  blink: "the smoke of any hero's blink, at both ends",
};

/** The two that run down a line: the colour of the ray and how thick it is (1: a hero's shot). */
export const KING_RAY: Readonly<Record<'lance' | 'sunbeam', { tint: number; size: number }>> = {
  lance: { tint: 0xffffff, size: 2.1 },
  sunbeam: { tint: 0xffa63a, size: 1.8 },
};

/** How long a tail of light either draws behind it, as a share of the way it has come. */
export const RAY_TAIL = 0.7;

/** How much later the next fighter a spell touches has its picture: a helping spell goes along the party. */
export const kingStagger = (id: SpellId, index: number, still: boolean): number =>
  still ? 0 : Math.min(index, 5) * (id === 'wolves' || id === 'mirage' || id === 'raisedead' ? 100 : id === 'chain' ? 80 : 45);

/** The rope of life drawn out of the one Drain Life strikes. */
export const DRAIN_ROPE = 0xff4a5e;

/** How many fighters one spell lays its picture on (a crowd past these has its numbers and its lit tiles). */
export const kingMost = (saver: boolean): number => (saver ? 5 : 14);
