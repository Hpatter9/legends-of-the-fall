// BATTLE-FX step C, part 2 (docs/notes/battle-fx.md): the king's older spells, painted in the one hand of the battle's other effects: what is
// laid on each fighter a spell touches, one painted clip or two in the spell's own colour. Pure data: no Pixi, no DOM.
//
// A spell drawn some other way is named in `KING_APART` with how, so none goes without a picture by accident (`test/king-deeds.test.ts`).
// The 45 royal spells and Meteor keep their own paintings, and so do the older ones that are a picture of their own, known at a glance: a king's
// spell is to be the grandest thing on the field as it goes off, where a hero's is small and quick (the owner's measure).

import type { SpellId } from '../sim/spells';
import type { BrushClip } from './brushFxRules';

export interface KingLayer {
  clip: BrushClip;
  /** At its feet, round its middle, low before its body, behind its body on the side it faces (a shield stood towards the foe), on its own tile alone, or flat over the ground under all who stand there. */
  at: 'feet' | 'chest' | 'low' | 'fore' | 'tile' | 'ground';
  size: number;
  tint?: number;
  /** `soft`: never whole over a body; `whole`: whole for all its time (its middle is open). Neither: whole for a flash, then thin over the body. */
  lay?: 'soft' | 'whole';
  delay?: number;
}

const ICE = 0xbfeaff;
const GRAVE = 0xa6f0b4;

/** What each touch lays on the fighter. (A piece on the `ground` is laid on every row of tiles it covers, several ms a frame while it lies there: kept to
 *  the Earthquake.) */
export const KING_TOUCH: Partial<Record<SpellId, readonly KingLayer[]>> = {
  // what mends and lifts
  heal: [{ clip: 'heal', at: 'feet', size: 1 }],
  renewal: [{ clip: 'rune', at: 'tile', size: 0.55, tint: 0x9dff9a }, { clip: 'heal', at: 'feet', size: 1.1, delay: 60 }],
  cleanse: [{ clip: 'light', at: 'chest', size: 0.8 }, { clip: 'rise', at: 'feet', size: 1.5, tint: 0xfff3cf, lay: 'soft', delay: 60 }],
  shield: [{ clip: 'guard', at: 'fore', size: 0.68, tint: 0xa9d4ff }],
  bulwark: [{ clip: 'guard', at: 'fore', size: 0.76, tint: 0xf0b860 }],
  // what strikes
  thunderclap: [{ clip: 'strike', at: 'feet', size: 0.8 }, { clip: 'spark', at: 'chest', size: 0.8, delay: 60 }],
  chain: [{ clip: 'spark', at: 'chest', size: 1 }],
  venom: [{ clip: 'smoke', at: 'chest', size: 0.9, tint: 0x5fc04a }, { clip: 'poison', at: 'chest', size: 1.2, delay: 40 }],
  deepfreeze: [{ clip: 'frost', at: 'feet', size: 1 }],
  shatter: [{ clip: 'frost', at: 'feet', size: 0.9 }, { clip: 'bite', at: 'chest', size: 1.4, tint: ICE }],
  drain: [{ clip: 'blood', at: 'chest', size: 0.95 }],
  snare: [{ clip: 'forest', at: 'feet', size: 0.75 }, { clip: 'bind', at: 'chest', size: 1.05, tint: 0x6fae4c, lay: 'soft', delay: 60 }],
  quake: [{ clip: 'wave', at: 'ground', size: 0.6, tint: 0xe0b070 }, { clip: 'earth', at: 'feet', size: 0.9 }],
  gale: [{ clip: 'wind', at: 'chest', size: 0.9 }],
  lance: [{ clip: 'light', at: 'chest', size: 0.8 }],
  // who comes when called
  wolves: [{ clip: 'rune', at: 'tile', size: 0.55, tint: ICE }, { clip: 'smoke', at: 'feet', size: 0.65, tint: 0xd6ecff, lay: 'soft', delay: 40 }],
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
  rally: 'its painted banner (`paintedEmblem`)',
  warcry: 'its painted horn and its rings of sound (`paintedEmblem`)',
  hex: 'its painted rift, behind the hexed (`magicHit`)',
  smite: 'its painted pillar out of the sky (`magicHit`)',
  mirage: 'its painted mirror, breaking (`paintedMirage`)',
  sunbeam: 'a shaft of sun coming down, swept along its row (`kingSun`)',
  firewall: 'the fire of every burning tile, on its wall',
  icewall: 'its painted wall',
  bonewall: 'its painted wall',
  starfall: 'the painted meteors, one after another',
  meteor: 'its painted meteor',
  blink: 'its painted vortex and gate (`paintedBlink`)',
};

/** The Lance of Dawn's ray: how thick (1: a hero's shot) and how long a tail it draws behind it, as a share of the way come. */
export const KING_LANCE = { size: 2.1, tail: 0.7 } as const;
/** The Sunbeam's shaft: its size, how long it takes to come down and to go, and how long it stands past the end of its row. */
export const KING_SUN = { size: 1.05, IN_MS: 140, OUT_MS: 260, STAND_MS: 180, FRAME_MS: 80 } as const;

/** How much later the next fighter a spell touches has its picture: a helping spell goes along the party. */
export const kingStagger = (id: SpellId, index: number, still: boolean): number =>
  still ? 0 : Math.min(index, 5) * (['wolves', 'mirage', 'raisedead'].includes(id) ? 100 : id === 'chain' ? 80 : 45);

/** The rope of life drawn out of the one Drain Life strikes. */
export const DRAIN_ROPE = 0xff4a5e;

/** How many fighters one spell lays its picture on (a crowd past these has its numbers and its lit tiles). */
export const kingMost = (saver: boolean): number => (saver ? 5 : 14);
