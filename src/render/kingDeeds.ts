// BATTLE-FX step C, part 2 (docs/notes/battle-fx.md): the king's older spells, painted in the one hand of the battle's other effects: what is
// laid on each fighter a spell touches, one painted clip or two in the spell's own colour. Pure data: no Pixi, no DOM.
//
// A spell drawn some other way is named in `KING_APART` with how, so none goes without a picture by accident (`test/king-deeds.test.ts`).
// The 45 royal spells and Meteor keep their own paintings, and so do the four whose older painting is a picture of its own that hides nobody:
// Haste's wings, Foresight's eye, Charm's butterfly and Resurrect's wings.

import type { SpellId } from '../sim/spells';
import type { BrushClip } from './brushFxRules';

export interface KingLayer {
  clip: BrushClip;
  /** At its feet, round its middle, before its body below the face, on its own tile alone, or flat over the ground under all who stand there. */
  at: 'feet' | 'chest' | 'low' | 'tile' | 'ground';
  size: number;
  tint?: number;
  /** `soft`: never whole over a body; `whole`: whole for all its time (its middle is open). Neither: whole for a flash, then thin over the body. */
  lay?: 'soft' | 'whole';
  delay?: number;
}

const GOLD = 0xffd879;
const ICE = 0xbfeaff;
const GRAVE = 0xa6f0b4;

/** What each touch lays on the fighter. (A piece on the `ground` is laid on every row of tiles it covers, several ms a frame while it lies there: kept to
 *  the Earthquake.) */
export const KING_TOUCH: Partial<Record<SpellId, readonly KingLayer[]>> = {
  // what mends and lifts
  heal: [{ clip: 'heal', at: 'feet', size: 1 }],
  renewal: [{ clip: 'rune', at: 'tile', size: 0.55, tint: 0x9dff9a }, { clip: 'heal', at: 'feet', size: 1.1, delay: 60 }],
  cleanse: [{ clip: 'light', at: 'chest', size: 0.8 }, { clip: 'rise', at: 'feet', size: 1.5, tint: 0xfff3cf, lay: 'soft', delay: 60 }],
  rally: [{ clip: 'rise', at: 'feet', size: 1.5, tint: 0xffa24a, lay: 'soft', delay: 40 }],
  warcry: [{ clip: 'wave', at: 'feet', size: 0.95, tint: GOLD, lay: 'soft' }, { clip: 'rise', at: 'feet', size: 1.3, tint: GOLD, lay: 'soft', delay: 60 }],
  shield: [{ clip: 'guard', at: 'low', size: 0.52, tint: 0xa9d4ff, lay: 'whole' }],
  bulwark: [{ clip: 'guard', at: 'low', size: 0.58, tint: 0xf0b860, lay: 'whole' }],
  // what strikes
  smite: [{ clip: 'strike', at: 'feet', size: 1.35, tint: 0xffe9a0 }, { clip: 'light', at: 'chest', size: 1.25, delay: 60 }],
  thunderclap: [{ clip: 'strike', at: 'feet', size: 0.8 }, { clip: 'spark', at: 'chest', size: 0.8, delay: 60 }],
  chain: [{ clip: 'spark', at: 'chest', size: 1 }],
  hex: [{ clip: 'smoke', at: 'chest', size: 0.95, tint: 0x9d4fe0 }, { clip: 'mark', at: 'chest', size: 1.2, tint: 0xd070ff, lay: 'soft', delay: 60 }],
  venom: [{ clip: 'smoke', at: 'chest', size: 0.9, tint: 0x5fc04a }, { clip: 'poison', at: 'chest', size: 1.2, delay: 40 }],
  deepfreeze: [{ clip: 'frost', at: 'feet', size: 1 }],
  shatter: [{ clip: 'frost', at: 'feet', size: 0.9 }, { clip: 'bite', at: 'chest', size: 1.4, tint: ICE }],
  drain: [{ clip: 'blood', at: 'chest', size: 0.95 }],
  snare: [{ clip: 'forest', at: 'feet', size: 0.75 }, { clip: 'bind', at: 'chest', size: 1.05, tint: 0x6fae4c, lay: 'soft', delay: 60 }],
  quake: [{ clip: 'wave', at: 'ground', size: 0.6, tint: 0xe0b070 }, { clip: 'earth', at: 'feet', size: 0.9 }],
  gale: [{ clip: 'wind', at: 'chest', size: 0.9 }],
  lance: [{ clip: 'light', at: 'chest', size: 0.8 }],
  sunbeam: [{ clip: 'light', at: 'chest', size: 0.8, tint: 0xffc070 }],
  // who comes when called
  wolves: [{ clip: 'rune', at: 'tile', size: 0.55, tint: ICE }, { clip: 'smoke', at: 'feet', size: 0.65, tint: 0xd6ecff, lay: 'soft', delay: 40 }],
  mirage: [{ clip: 'rune', at: 'tile', size: 0.55, tint: 0xc79bff }, { clip: 'smoke', at: 'feet', size: 0.75, tint: 0xc9b0ff, lay: 'soft', delay: 40 }],
  raisedead: [{ clip: 'rune', at: 'tile', size: 0.55, tint: GRAVE }, { clip: 'grasp', at: 'feet', size: 0.85, tint: GRAVE, delay: 80 }],
};

/** How each of the rest is drawn, by its own ground, its fall or its wall. */
export const KING_APART: Partial<Record<SpellId, string>> = {
  frost: 'ice breaking out of each tile in reach, from the middle out (`brushIce`)',
  poison: 'its painted mist on its tiles for as long as it hangs there',
  haste: 'its painted wings, behind the body (`paintedEmblem`)',
  foresight: 'its painted eye, over the head (`paintedEmblem`)',
  charm: 'its painted butterfly, over the head (`paintedEmblem`)',
  resurrect: 'its painted wings, behind the hero getting up (`paintedWings`)',
  firewall: 'the fire of every burning tile, on its wall',
  icewall: 'its painted wall',
  bonewall: 'its painted wall',
  starfall: 'the painted meteors, one after another',
  meteor: 'its painted meteor',
  blink: "the smoke of any hero's blink, at both ends",
};

/** The two that run down a line: what runs, how thick (1: a hero's shot) and how long a tail it draws behind it, as a share of the way come. */
export const KING_RAY: Readonly<Record<'lance' | 'sunbeam', { clip: BrushClip; size: number; tail: number }>> = {
  lance: { clip: 'ray', size: 2.1, tail: 0.7 },
  sunbeam: { clip: 'ball', size: 1.7, tail: 0.6 },
};

/** How much later the next fighter a spell touches has its picture: a helping spell goes along the party. */
export const kingStagger = (id: SpellId, index: number, still: boolean): number =>
  still ? 0 : Math.min(index, 5) * (['wolves', 'mirage', 'raisedead'].includes(id) ? 100 : id === 'chain' ? 80 : 45);

/** The rope of life drawn out of the one Drain Life strikes. */
export const DRAIN_ROPE = 0xff4a5e;

/** How many fighters one spell lays its picture on (a crowd past these has its numbers and its lit tiles). */
export const kingMost = (saver: boolean): number => (saver ? 5 : 14);
