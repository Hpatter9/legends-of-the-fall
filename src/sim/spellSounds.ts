// Whose sound each of the king's spells plays (KING-SPELLS batch 4, docs/notes/king-spells-b4.md). The schools' fourteen new spells borrow one
// of the first 21 spells' sounds until their own are rendered; their art is their own since batch 5 (docs/notes/king-spells-b5.md). Kept apart
// from `spells.ts` with no imports but a type, so the sound's tables can read it at load time without pulling in the fight's modules.
//
// Pure data: no Pixi, no DOM.

import type { SpellId } from './spells';

/** The first 21 spells: the ones with sounds of their own. */
export type BaseSpellId = 'heal' | 'meteor' | 'haste' | 'shield' | 'chain' | 'frost' | 'rally' | 'quake' | 'smite' | 'resurrect' | 'poison'
  | 'cleanse' | 'blink' | 'hex' | 'lance' | 'renewal' | 'deepfreeze' | 'warcry' | 'bulwark' | 'wolves' | 'starfall';
/** Whose sound each of the schools' new spells borrows until its own is rendered. */
export const SPELL_SOUND: Record<Exclude<SpellId, BaseSpellId>, BaseSpellId> = {
  firewall: 'meteor', icewall: 'frost', shatter: 'deepfreeze', gale: 'haste', thunderclap: 'chain', snare: 'poison', charm: 'hex',
  foresight: 'blink', sunbeam: 'lance', venom: 'poison', mirage: 'cleanse', drain: 'smite', bonewall: 'bulwark', raisedead: 'resurrect',
  // (KING-FIRST 1: the starting schools' new spells, until their own sounds are rendered)
  shieldBash: 'smite', spearThrow: 'lance', pikeWall: 'bulwark', ironSkin: 'shield', unbroken: 'bulwark', ember: 'meteor', hearthfire: 'heal',
  cinders: 'meteor', flameLeap: 'blink', phoenix: 'resurrect', inferno: 'meteor', heatHaze: 'blink', sunspark: 'smite', viperStrike: 'poison',
  radiance: 'renewal', dawn: 'resurrect',
  // (KING-FIRST 5: the other schools' new spells)
  iceShard: 'frost', frostArmour: 'shield', hail: 'frost', mendingFrost: 'heal', glacier: 'frost', absoluteZero: 'frost', spark: 'chain', squall: 'renewal', staticShock: 'chain', seaSpray: 'bulwark', ballLightning: 'chain', eyeOfStorm: 'chain', thornDart: 'poison', rosewater: 'heal', briarLash: 'poison', thornMantle: 'shield', wilt: 'hex', gardensDue: 'poison', moonbeam: 'smite', fallingStar: 'starfall', gravityWell: 'haste', comet: 'lance', timeSlip: 'haste', eclipse: 'hex', graveBolt: 'smite', boneSpear: 'lance', deathMark: 'smite', corpseBurst: 'resurrect', armyOfDead: 'resurrect',
};
/** The spells with a look of their own: the first 35 (KING-SPELLS batch 5 gave the schools' fourteen theirs). */
export type LookSpellId = Exclude<SpellId, LentSpellId>;
/** KING-FIRST 1: the spells still waiting for their art, and whose look each borrows meanwhile (its strips, sheets, glow and signature). */
export type LentSpellId = 'shieldBash' | 'spearThrow' | 'pikeWall' | 'ironSkin' | 'unbroken' | 'ember' | 'hearthfire' | 'cinders' | 'flameLeap' | 'phoenix' | 'inferno' | 'heatHaze' | 'sunspark' | 'viperStrike' | 'radiance' | 'dawn'
  | 'iceShard' | 'frostArmour' | 'hail' | 'mendingFrost' | 'glacier' | 'absoluteZero' | 'spark' | 'squall' | 'staticShock' | 'seaSpray' | 'ballLightning' | 'eyeOfStorm' | 'thornDart' | 'rosewater' | 'briarLash' | 'thornMantle' | 'wilt' | 'gardensDue' | 'moonbeam' | 'fallingStar' | 'gravityWell' | 'comet' | 'timeSlip' | 'eclipse' | 'graveBolt' | 'boneSpear' | 'deathMark' | 'corpseBurst' | 'armyOfDead';
export const SPELL_LOOK: Record<LentSpellId, Exclude<LookSpellId, 'meteor'>> = {
  shieldBash: 'smite', spearThrow: 'lance', pikeWall: 'bonewall', ironSkin: 'shield', unbroken: 'bulwark', ember: 'smite', hearthfire: 'heal',
  cinders: 'starfall', flameLeap: 'blink', phoenix: 'resurrect', inferno: 'shatter', heatHaze: 'foresight', sunspark: 'smite', viperStrike: 'venom',
  radiance: 'renewal', dawn: 'resurrect',
  iceShard: 'deepfreeze', frostArmour: 'shield', hail: 'frost', mendingFrost: 'heal', glacier: 'frost', absoluteZero: 'frost', spark: 'chain', squall: 'renewal', staticShock: 'chain', seaSpray: 'bulwark', ballLightning: 'lance', eyeOfStorm: 'thunderclap', thornDart: 'venom', rosewater: 'heal', briarLash: 'snare', thornMantle: 'shield', wilt: 'hex', gardensDue: 'poison', moonbeam: 'smite', fallingStar: 'starfall', gravityWell: 'gale', comet: 'sunbeam', timeSlip: 'haste', eclipse: 'hex', graveBolt: 'drain', boneSpear: 'lance', deathMark: 'drain', corpseBurst: 'raisedead', armyOfDead: 'raisedead',
};
/** The spell whose look a spell wears (itself, unless its art is still to come). */
export const lookOf = (id: SpellId): LookSpellId => (id in SPELL_LOOK ? SPELL_LOOK[id as LentSpellId] : (id as LookSpellId));
/** A map over the spells with looks, filled out for the lent ones with the spell each borrows from (the looks' tables). An entry the base
 *  gives a lent spell itself is kept. */
export function withLooks<K extends LookSpellId, T>(base: Record<K, T> & Partial<Record<LentSpellId, T>>): Record<K | LentSpellId, T> {
  const out = { ...base } as Record<string, T>;
  for (const [id, from] of Object.entries(SPELL_LOOK)) if (!(id in out) && from in base) out[id] = (base as Record<string, T>)[from];
  return out as Record<K | LentSpellId, T>;
}

/** The spell whose sound a spell plays (itself, for the first 21). */
export const soundOf = (id: SpellId): BaseSpellId => (id in SPELL_SOUND ? SPELL_SOUND[id as keyof typeof SPELL_SOUND] : (id as BaseSpellId));
/** A map over the first 21 spells, filled out for the new ones with the spell each borrows from (the sound's tables). */
export function withSounds<K extends BaseSpellId, T>(base: Record<K, T>): Record<K | Exclude<SpellId, BaseSpellId>, T> {
  const out = { ...base } as Record<string, T>;
  for (const [id, from] of Object.entries(SPELL_SOUND)) if (from in base) out[id] = base[from as K];
  return out as Record<K | Exclude<SpellId, BaseSpellId>, T>;
}
