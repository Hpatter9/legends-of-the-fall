// The rules behind the combat effects, kept free of Pixi and the DOM so the tests can check them: which missile a shot
// draws, the element of each skill and spell, how a fighter dies, which statuses show as loops, and how many bits a
// burst throws. The art is the Pixel Effects pack's strips (`src/art/fx/pack`, packed by `tools/fx-atlas.py`); a
// `PackKey` is '<element>-<family>' and the tests check that every one named here is in the atlas.

import type { Unit } from '../sim/battle';
import type { SpellId } from '../sim/spells';
import { withLooks } from '../sim/spellSounds';
import type { Shot } from '../sim/units';
import { kitElement } from './kitLooks';

export type Element = 'fire' | 'ice' | 'lightning' | 'light' | 'dark' | 'forest' | 'poison' | 'earth' | 'wind' | 'blood';
export const ELEMENTS: readonly Element[] = ['fire', 'ice', 'lightning', 'light', 'dark', 'forest', 'poison', 'earth', 'wind', 'blood'];
/** The families every full element has in the atlas. */
export type Family = 'orb' | 'hit' | 'explosion' | 'slash' | 'circle' | 'rune' | 'shield' | 'status' | 'gather' | 'nova' | 'cross' | 'puff' | 'smoke' | 'sparkle' | 'aura' | 'vortex' | 'pillar' | 'strike' | 'spikes' | 'wave' | 'flame';
export type PackKey = `${Element}-${Family}`;
export const packKey = (el: Element, fam: Family): PackKey => `${el}-${fam}`;

/** The colour of an element's glow (a tint for the bits that are not from the pack, and for light and flashes). */
export const GLOW: Record<Element, number> = {
  fire: 0xff9a3a,
  ice: 0x9fe4ff,
  lightning: 0xbfe6ff,
  light: 0xfff2a0,
  dark: 0xb06aff,
  forest: 0x8aff5a,
  poison: 0x9be07a,
  earth: 0xc89a5a,
  wind: 0xd8f4ff,
  blood: 0xff5a5a,
};

/* ------------------------------------------------------------------ missiles */

/** How a shot is drawn: a sprite (an arrow, a bone), a glowing orb, or a bullet's tracer. */
export interface Missile {
  look: 'arrow' | 'bone' | 'orb' | 'tracer';
  el: Element;
  /** Size on screen (an orb's frames are 32px). */
  scale: number;
  /** How high it arcs over a flight of any length: a share of the distance, plus a floor (px). */
  arc: { share: number; min: number };
  /** Ms between trail puffs. */
  trailMs: number;
  /** The orb turns as it flies (a leaf, a bone). */
  spin: boolean;
  /** A flash and smoke where it leaves (a gun, a staff). */
  muzzle: boolean;
}

/** The missile of a shot, from its kind and the shooter's name (a gorgon spits poison whatever its shot, a lightning mage
 *  flings lightning, a shaman king shadow). */
export function missileOf(shot: Shot, shooter: string): Missile {
  const orb = (el: Element, scale = 1, spin = false): Missile => ({ look: 'orb', el, scale, arc: { share: 0.03, min: 6 }, trailMs: 40, spin, muzzle: true });
  if (/gorgon/i.test(shooter)) return orb('poison', 0.9);
  if (/lightning/i.test(shooter)) return orb('lightning', 1);
  if (/shaman/i.test(shooter)) return orb('dark', 1.1);
  switch (shot) {
    case 'arrow':
      return { look: 'arrow', el: 'wind', scale: 0.55, arc: { share: 0.15, min: 18 }, trailMs: 45, spin: false, muzzle: false };
    case 'bone':
      return { look: 'bone', el: 'dark', scale: 0.6, arc: { share: 0.15, min: 18 }, trailMs: 60, spin: true, muzzle: false };
    case 'bullet':
      return { look: 'tracer', el: 'fire', scale: 1, arc: { share: 0, min: 2 }, trailMs: 30, spin: false, muzzle: true };
    case 'fire':
      return orb('fire', 1);
    case 'bolt':
      return orb('lightning', 1);
    case 'holy':
      return orb('light', 1);
    case 'leaf':
      return orb('forest', 0.9, true);
    case 'curse':
      return orb('dark', 1);
  }
  // (a shot with no missile of its own: the Kitsune wearing the shape of a foe that reaches but throws nothing; a plain orb, so nothing breaks)
  return orb('wind', 0.8);
}

/** The element an arrow's or bullet's landing spark is drawn in (wind for arrows reads as a white scatter). */
export const impactElement = (m: Missile): Element => (m.look === 'orb' ? m.el : m.look === 'tracer' ? 'fire' : m.look === 'bone' ? 'earth' : 'wind');

/* ------------------------------------------------------------------ skills and spells */

/** The element of each skill (the glow under the caster as it winds up, and an extra burst where it lands). */
export const SKILL_ELEMENT: Record<string, Element> = {
  'Eclipse Cleave': 'dark', Starbreath: 'fire', 'Saint’s Spear': 'light', Rootquake: 'earth', 'Fate Shard': 'dark',
  'Kneel Before Night': 'dark', Heavenfall: 'light', 'Death Denied': 'light', 'The World Stands': 'forest', 'Rewrite Fate': 'lightning',
  'Shield Wall': 'earth',
  Iaido: 'wind',
  'Shadow Step': 'dark',
  Volley: 'wind',
  Meteor: 'fire',
  'Thousand Fists': 'light',
  'Hold the Line': 'earth',
  'Chain Lightning': 'lightning',
  Sanctuary: 'light',
  'Fox Charm': 'dark',
  'Nine-Tailed Dream': 'dark',
  Dive: 'wind',
  'Feather Storm': 'blood',
  'Wind Gust': 'wind',
  Tempest: 'wind',
  'Holy Challenge': 'light',
  Benediction: 'light',
  'Call Treant': 'forest',
  Whirlwind: 'blood',
  'Snare Trap': 'earth',
  Hex: 'dark',
  'Mirror Image': 'dark',
  'Dead Eye': 'fire',
  'Ground Slam': 'earth',
  'Horned Shove': 'earth',
  'Summon Imps': 'fire',
  Hellfire: 'fire',
  'Spirit Ward': 'light',
  Ravage: 'blood',
  'Gore Charge': 'earth',
  'Pipes of Pan': 'forest',
  'Petrifying Gaze': 'poison',
  'Stone Curse': 'poison',
  'War Banner': 'light',
  'Rally Cry': 'light',
  'Tusk Flurry': 'blood',
  'Raise Dead': 'dark',
  'Soul Nova': 'ice',
  Possession: 'dark',
  Foxfire: 'fire',
  'Kanabo Smash': 'earth',
  'Thunder Drum': 'lightning',
  'Crushing Slam': 'earth',
  'Shard Burst': 'ice',
  'Shard Storm': 'ice',
  'Magma Burst': 'fire',
  'Forge Hammer': 'earth',
  'Furnace Blast': 'fire',
  // the second wave of heroes
  'Rotting Touch': 'poison',
  'Burst Fire': 'fire',
  'Bounty Hunt': 'blood',
  'Binding Wraps': 'earth',
  'Grappling Hook': 'blood',
  Dirge: 'ice',
  'Call of the Wild': 'forest',
  Undertow: 'ice',
  'Lance Charge': 'earth',
  Reap: 'dark',
  'Temporal Surge': 'light',
  'Voltage Blink': 'lightning',
  Broadside: 'fire',
  'Shell Barrage': 'fire',
  'Holy Light': 'light',
  'Dragon Breath': 'fire',
  Earthquake: 'earth',
  Starfall: 'light',
  'Hellblade Sweep': 'blood',
  Judgement: 'dark',
  'Astral Convergence': 'light',
  'Demon Form': 'blood',
  'Reign of Terror': 'dark',
  // the other heroes' ultimates
  'Last Bastion': 'earth',
  'Mass Muster': 'earth',
  'Divine Aegis': 'light',
  Cataclysm: 'earth',
  Stampede: 'earth',
  Maelstrom: 'ice',
  'Curse of the Pharaoh': 'dark',
  'Plague Tide': 'poison',
  'Heaven-Splitting Cut': 'wind',
  'Shadow Dance': 'dark',
  'Contract Killer': 'blood',
  'Hundred Fists': 'light',
  Bloodlust: 'blood',
  'Full Moon': 'dark',
  'Charge of the Knights': 'earth',
  'Harvest of Souls': 'dark',
  'Inferno Breath': 'fire',
  'Thunder Cascade': 'lightning',
  Keelhaul: 'blood',
  'Hall of Mirrors': 'dark',
  'Soul Harvest': 'dark',
  'Arrow Storm': 'wind',
  Armageddon: 'fire',
  Thunderstorm: 'lightning',
  "Hunter's Net": 'forest',
  'High Noon': 'fire',
  Overclock: 'lightning',
  'Orbital Strike': 'fire',
  'Ghost Fleet': 'fire',
  'Time Stop': 'light',
  'Divine Intervention': 'light',
  'Dawn Light': 'light',
  Resurrection: 'light',
  'Battle Hymn': 'ice',
  Bacchanal: 'forest',
  'Hunt of the Pack': 'forest',
  'Heart of the Grove': 'forest',
  // ---- the nine heroes that joined from the twenty: skill 1 and ultimate (docs/notes/heroes-join.md)
  'Crimson Lunge': 'blood',
  'Banquet of Blood': 'blood',
  'Sanguine Lash': 'blood',
  'Blood Tithe': 'blood',
  'Dusk Dive': 'dark',
  'Belfry Swoop': 'dark',
  'Gargoyle Crash': 'earth',
  'Cathedral Perch': 'earth',
  'Silver Stake': 'light',
  'Silver Requiem': 'light',
  'Thunder Beat': 'lightning',
  'Ten Thousand Drums': 'lightning',
  'Tectonic Shove': 'earth',
  "Mountain's Embrace": 'earth',
  'Bronze Peal': 'light',
  'Midnight Knell': 'dark',
  'Falcon Stoop': 'wind',
  'Sky Hunt': 'wind',
  // ---- the other eleven of the twenty: skill 1 and ultimate (docs/notes/heroes-join-2.md)
  'Standard Charge': 'light',
  'Oriflamme of the Keep': 'fire',
  'Rift Pounce': 'dark',
  'The Last Riddle': 'dark',
  'Whirling Veils': 'wind',
  'Dance of Seven Mirages': 'wind',
  'Censer Swing': 'poison',
  'Black Miasma': 'poison',
  'Concussion Mortar': 'fire',
  'Shell Storm': 'fire',
  'Gravity Well': 'dark',
  'Supernova Alignment': 'light',
  'Chains of Judgement': 'light',
  'Solar Tribunal': 'light',
  'Halo Dive': 'light',
  'Descent of the Host': 'light',
  'Boarding Swing': 'fire',
  'Rum Ration': 'forest',
  'Barbed Harpoon': 'ice',
  'Leviathan Line': 'ice',
  'Breaker Rush': 'ice',
  'Wrath of the Reef': 'ice',
};

export const skillElement = (name: string): Element => SKILL_ELEMENT[name] ?? kitElement(name) ?? 'light';

/** The element of each king's spell. */
export const SPELL_ELEMENT: Record<SpellId, Element> = withLooks({
  // (KING-FIRST 1: the Fire school's new spells are fire, whatever look they borrow)
  ember: 'fire', cinders: 'fire', inferno: 'fire', flameLeap: 'fire', phoenix: 'fire', hearthfire: 'fire', heatHaze: 'fire',
  heal: 'light',
  meteor: 'fire',
  haste: 'wind',
  shield: 'light',
  chain: 'lightning',
  frost: 'ice',
  rally: 'fire',
  quake: 'earth',
  smite: 'light',
  resurrect: 'light',
  poison: 'poison',
  cleanse: 'light',
  blink: 'dark',
  hex: 'dark',
  lance: 'light',
  renewal: 'forest',
  deepfreeze: 'ice',
  warcry: 'fire',
  bulwark: 'earth',
  wolves: 'forest',
  starfall: 'fire',
  // (KING-SPELLS batch 5: the schools' fourteen spells' own looks)
  firewall: 'fire',
  icewall: 'ice',
  shatter: 'ice',
  gale: 'wind',
  thunderclap: 'lightning',
  snare: 'forest',
  charm: 'light',
  foresight: 'light',
  sunbeam: 'light',
  venom: 'poison',
  mirage: 'wind',
  drain: 'blood',
  bonewall: 'dark',
  raisedead: 'dark',
});

/* ------------------------------------------------------------------ deaths */

/** How a fighter falls apart. */
export type DeathKind = 'bones' | 'burn' | 'thud' | 'stone' | 'blood' | 'light';

/** From the kind's name and side: skeletons into bones, imps and demons burn away, ogres and the other big brutes thud
 *  with dust, a gorgon turns to stone chips, a hero fades in motes of light, the rest bleed. */
export function deathKind(name: string, side: 'hero' | 'foe'): DeathKind {
  if (/skeleton/i.test(name)) return 'bones';
  if (/^(imp|demon|devil)/i.test(name)) return 'burn';
  if (/ogre|minotaur|warlord|boar|brute|forest boss|juggernaut/i.test(name)) return 'thud';
  if (/gorgon/i.test(name)) return 'stone';
  return side === 'hero' ? 'light' : 'blood';
}

/* ------------------------------------------------------------------ statuses */

/** The buffs a fighter wears as loops. The ailments (burning, frozen, stunned...) are drawn by `ailmentLayer.ts` (STATUS-FX). */
export type StatusKey = 'shield' | 'haste' | 'rally' | 'banner' | 'frenzy' | 'regen';

/** A looping overlay that stays on a fighter while its status lasts. */
export interface StatusLook {
  sheet: PackKey;
  /** Size relative to the fighter's height (1 = as tall as it is). */
  size: number;
  /** Where its centre sits up the body: 0 at the feet, 1 at the head. */
  at: number;
  alpha: number;
  frameMs: number;
  tint?: number;
}

export const STATUS_LOOKS: Record<StatusKey, StatusLook> = {
  shield: { sheet: 'light-shield', size: 1.15, at: 0.5, alpha: 0.4, frameMs: 120, tint: 0x9ad0ff },
  haste: { sheet: 'wind-status', size: 1.3, at: 0.5, alpha: 0.9, frameMs: 100 },
  rally: { sheet: 'fire-aura', size: 1.2, at: 0.3, alpha: 0.85, frameMs: 120 },
  banner: { sheet: 'light-aura', size: 1.2, at: 0.3, alpha: 0.8, frameMs: 120, tint: 0xffe27a },
  frenzy: { sheet: 'blood-aura', size: 1.3, at: 0.3, alpha: 0.9, frameMs: 90 },
  regen: { sheet: 'forest-status', size: 1.3, at: 0.5, alpha: 0.9, frameMs: 130 },
};

/** The fields of a fighter the statuses read (a `Unit` has them all). */
export type StatusSource = Pick<Unit, 'alive' | 'hasteUntil' | 'rallyUntil' | 'banner' | 'frenzy' | 'form' | 'hot' | 'shield'>;

/** The buffs holding on a fighter at time `t`, most telling first (its ailments: `shownAilments` in `statusStyles.ts`). */
export function statusesOf(u: StatusSource, t: number): StatusKey[] {
  if (!u.alive) return [];
  const out: StatusKey[] = [];
  if (u.shield && t < u.shield.until && u.shield.hp > 0) out.push('shield');
  if (u.hasteUntil !== undefined && t < u.hasteUntil) out.push('haste');
  if (u.rallyUntil !== undefined && t < u.rallyUntil) out.push('rally');
  if (u.banner && t < u.banner.until) out.push('banner');
  // (a demon form burns with the same red aura as a frenzy)
  if ((u.frenzy && t < u.frenzy.until) || (u.form && t < u.form.until)) out.push('frenzy');
  if (u.hot && t < u.hot.until) out.push('regen');
  return out;
}

/** The most statuses drawn on one fighter at once (the saver draws fewer). */
export const maxStatuses = (saver: boolean) => (saver ? 2 : 3);

/* ------------------------------------------------------------------ amounts */

/** How many bits of a burst to throw: the usual count scaled by the particle density, never fewer than one. */
export const bits = (n: number, density: number) => Math.max(1, Math.round(n * density));

/** Whether a blow strikes from behind the target: attacker facing matches target facing, or strike vector matches. */
export function isBackstab(fromFacing: number, toFacing: number, way?: number): boolean {
  if (way !== undefined && way === toFacing) return true;
  return fromFacing === toFacing;
}

/** A hit-stop in ms for a blow: only a crit, a lethal backstab, meteor, or a big share of health, and none when reduced motion or no-shake is on. */
export function hitStopMs(heavy: boolean, share: number, killed: boolean, calm: boolean, backstab = false, crit = false, meteor = false): number {
  if (calm) return 0;
  // (BATTLE-FEEL: a killing blow that takes a big share holds longest, crit or backstab or not: it was cut to the 2-frame stop below)
  if (killed && share >= 0.3) return 90;
  if (meteor) return 34; // subtle 2-frame hit-stop at 60fps (~33.3ms)
  if (crit) return 34;
  if (backstab && killed) return 34;
  return heavy ? 60 : 0;
}

/** WAVE-DELAY (docs/notes/wave-delay.md): the slow moment for a fall, ms (the fight runs at about a third of its speed through it):
 *  a boss's fall alone. It was every foe of 400 health or more, which past the early stages is every ordinary foe, so it came about
 *  five times a wave and took a sixth of an Auto fight's time. None with the screen kept still. */
export const FALL_SLOW_MS = 700;
export const fallSlowMs = (boss: boolean, calm: boolean): number => (boss && !calm ? FALL_SLOW_MS : 0);

/** WAVE-DELAY: the beat an ultimate's nova lands in: a moment of slow motion and a freeze frame (ms). Only inside a full moment
 *  (fired by hand, the fight already held for its show). The short version, Auto's and a second ultimate's, has none: on Auto nothing
 *  slows or stops the fight (it keeps its flash, its shake, its dim and the camera's lean). */
export const ultCastBeat = (full: boolean): { slow: number; stop: number } => (full ? { slow: 450, stop: 70 } : { slow: 0, stop: 0 });

/** BATTLE-FEEL: a heal of this share of its fighter's health or more shows at once, with its ring and its healer's thread; a smaller one (an aura's
 *  tick, a drain, a regrowth) is pooled with the fighter's other small heals and shown as one quieter number at most once in `HEAL_POOL_MS`. */
export const HEAL_BIG = 0.05;
export const HEAL_POOL_MS = 1000;

/** The small heals waiting to be shown, by fighter (`HEAL_BIG`). Pure: the clock is the caller's (ms). */
export class HealPool {
  private pool = new Map<number, { sum: number; since: number }>();
  /** A heal of `amount` on a fighter of `maxHp`: true when it is big enough to show now; else it is pooled. */
  add(id: number, amount: number, maxHp: number, now: number): boolean {
    if (amount >= HEAL_BIG * maxHp) return true;
    const p = this.pool.get(id);
    if (p) p.sum += amount;
    else this.pool.set(id, { sum: amount, since: now });
    return false;
  }
  /** The pooled heals to show now (pooled `HEAL_POOL_MS` ago or more, or grown to a big heal), each fighter's sum, taken out of the pool. */
  due(now: number, maxHpOf: (id: number) => number | undefined): { id: number; sum: number }[] {
    const out: { id: number; sum: number }[] = [];
    for (const [id, p] of this.pool) {
      const max = maxHpOf(id);
      if (max === undefined || now - p.since >= HEAL_POOL_MS || p.sum >= HEAL_BIG * max) {
        if (max !== undefined) out.push({ id, sum: p.sum });
        this.pool.delete(id);
      }
    }
    return out;
  }
  clear(): void {
    this.pool.clear();
  }
}

/** BATTLE-FEEL round 3, the director's call: the utility skills whose blows are small by design (their kit carries little of the hero's attack, so
 *  the skill floor cannot lift them) show no number for a blow under `QUIET_UNDER`; the blow's spark, the shove or drag and the sound still show. */
export const QUIET_SKILLS: ReadonlySet<string> = new Set(['Undertow', 'Rift Pounce', 'Boarding Swing']);
export const QUIET_UNDER = 3;
/** Whether a hit's number shows: every hit's does, but a quiet skill's blow under `QUIET_UNDER`. `skill` is the skill the hit came from ('' for a blow). */
export const numberShown = (skill: string, dmg: number): boolean => !(QUIET_SKILLS.has(skill) && dmg < QUIET_UNDER);

/** BATTLE-FEEL round 2: how far a raised wall's loop (a Wall of Fire's flames) thins while a fighter stands in its tile, so the fighter shows. */
export const WALL_DIM = 0.45;

/** An alpha eased towards `top`: up over 150 ms, down over 300 ms (`dt` in ms). */
export const towards = (a: number, top: number, dt: number): number => (a < top ? Math.min(top, a + (top * dt) / 150) : Math.max(top, a - dt / 300));

/** The knock a blow gives its target, in px along the line from the attacker: bigger for a bigger share of health. */
export const nudgeOf = (share: number) => Math.min(7, 2 + share * 14);

/* ------------------------------------------------------------------ tethers */

/** What a line between two fighters is: lightning jumping between foes, the Kitsune's charm, the Warlock's hex. */
export type ArcStyle = 'lightning' | 'charm' | 'hex';

/** From the id of the fighter the line leaves (the sim sends one `arc` event for all three). */
export const arcStyle = (fromDef: string): ArcStyle => (fromDef === 'kitsune' ? 'charm' : fromDef === 'warlock' ? 'hex' : 'lightning');

/* ------------------------------------------------------------------ the king's spells */

/** What a spell throws where it lands (on the tapped tile's centre): strips and their size (1 = 32px). */
export const SPELL_CAST: Record<Exclude<SpellId, 'meteor'>, { key: PackKey; scale: number }[]> = withLooks({
  heal: [{ key: 'light-circle', scale: 2.8 }, { key: 'forest-aura', scale: 3 }],
  haste: [{ key: 'wind-circle', scale: 2.8 }, { key: 'wind-vortex', scale: 3 }],
  shield: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-nova', scale: 3 }],
  smite: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-pillar', scale: 3.5 }, { key: 'light-nova', scale: 3 }],
  chain: [{ key: 'lightning-circle', scale: 2.8 }, { key: 'lightning-nova', scale: 3 }],
  frost: [{ key: 'ice-circle', scale: 2.8 }, { key: 'ice-nova', scale: 4 }, { key: 'ice-wave', scale: 4 }],
  rally: [{ key: 'fire-nova', scale: 3 }],
  quake: [{ key: 'earth-wave', scale: 4 }],
  resurrect: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-pillar', scale: 3 }, { key: 'light-rune', scale: 2.8 }],
  poison: [{ key: 'poison-circle', scale: 2.8 }, { key: 'poison-explosion', scale: 3 }],
  cleanse: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-sparkle', scale: 3 }],
  blink: [{ key: 'dark-circle', scale: 2.2 }, { key: 'dark-nova', scale: 2.5 }],
  hex: [{ key: 'dark-circle', scale: 2.8 }, { key: 'dark-rune', scale: 3 }],
  lance: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-pillar', scale: 3.5 }],
  renewal: [{ key: 'forest-circle', scale: 2.8 }, { key: 'forest-aura', scale: 3 }],
  deepfreeze: [{ key: 'ice-circle', scale: 2.8 }, { key: 'ice-pillar', scale: 3.5 }],
  warcry: [{ key: 'fire-nova', scale: 3 }],
  bulwark: [{ key: 'earth-shield', scale: 3 }],
  wolves: [{ key: 'forest-circle', scale: 2.8 }, { key: 'forest-gather', scale: 3 }],
  starfall: [{ key: 'fire-circle', scale: 3.2 }],
  // (KING-SPELLS batch 5: the schools' fourteen spells' own looks)
  firewall: [{ key: 'fire-circle', scale: 2.8 }, { key: 'fire-flame', scale: 3 }],
  icewall: [{ key: 'ice-circle', scale: 2.8 }, { key: 'ice-spikes', scale: 3 }],
  shatter: [{ key: 'ice-circle', scale: 2.8 }, { key: 'ice-explosion', scale: 3 }],
  gale: [{ key: 'wind-circle', scale: 2.8 }, { key: 'wind-wave', scale: 3.2 }],
  thunderclap: [{ key: 'lightning-circle', scale: 2.8 }, { key: 'lightning-explosion', scale: 3.2 }],
  snare: [{ key: 'forest-circle', scale: 2.8 }, { key: 'forest-spikes', scale: 3 }],
  charm: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-gather', scale: 2.6 }],
  foresight: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-rune', scale: 2.6 }],
  sunbeam: [{ key: 'light-circle', scale: 2.8 }, { key: 'light-pillar', scale: 3.4 }],
  venom: [{ key: 'poison-circle', scale: 2.6 }, { key: 'poison-slash', scale: 2.6 }],
  mirage: [{ key: 'wind-circle', scale: 2.6 }, { key: 'wind-smoke', scale: 2.8 }],
  drain: [{ key: 'blood-circle', scale: 2.8 }, { key: 'blood-gather', scale: 2.6 }],
  bonewall: [{ key: 'dark-circle', scale: 2.8 }, { key: 'dark-spikes', scale: 3 }],
  raisedead: [{ key: 'dark-circle', scale: 3 }, { key: 'dark-rune', scale: 2.8 }],
});

/** What a spell plays on each fighter it touches: a strip, its size as a share of the fighter's height, and where up the body. */
export const SPELL_TOUCH: Record<Exclude<SpellId, 'meteor'>, { key: PackKey; size: number; at: number } | undefined> = withLooks({
  heal: { key: 'forest-sparkle', size: 1.3, at: 0.5 },
  haste: { key: 'wind-nova', size: 1.2, at: 0.5 },
  shield: { key: 'light-shield', size: 1.2, at: 0.5 },
  smite: { key: 'light-pillar', size: 3, at: 0.2 },
  chain: { key: 'lightning-hit', size: 1.2, at: 0.5 },
  frost: { key: 'ice-explosion', size: 1.3, at: 0.5 },
  rally: { key: 'fire-aura', size: 1.3, at: 0.2 },
  quake: { key: 'earth-hit', size: 1.2, at: 0.2 },
  resurrect: { key: 'light-pillar', size: 2.5, at: 0.2 },
  poison: undefined,
  cleanse: { key: 'light-sparkle', size: 1.3, at: 0.5 },
  blink: { key: 'dark-nova', size: 1.4, at: 0.5 },
  hex: { key: 'dark-status', size: 1.2, at: 0.5 },
  lance: { key: 'light-strike', size: 2.5, at: 0.2 },
  renewal: { key: 'forest-sparkle', size: 1.3, at: 0.5 },
  deepfreeze: { key: 'ice-explosion', size: 1.5, at: 0.5 },
  warcry: { key: 'fire-aura', size: 1.3, at: 0.2 },
  bulwark: { key: 'earth-shield', size: 1.3, at: 0.5 },
  wolves: { key: 'forest-nova', size: 1.4, at: 0.3 },
  starfall: undefined,
  // (KING-SPELLS batch 5: the schools' fourteen spells' own looks)
  firewall: { key: 'fire-hit', size: 1.2, at: 0.5 },
  icewall: { key: 'ice-hit', size: 1.2, at: 0.5 },
  shatter: { key: 'ice-explosion', size: 1.3, at: 0.5 },
  gale: { key: 'wind-hit', size: 1.2, at: 0.5 },
  thunderclap: { key: 'lightning-strike', size: 2, at: 0.3 },
  snare: { key: 'forest-spikes', size: 1.3, at: 0.8 },
  charm: { key: 'light-sparkle', size: 1.2, at: 0.4 },
  foresight: { key: 'light-aura', size: 1.3, at: 0.5 },
  sunbeam: { key: 'light-strike', size: 1.6, at: 0.3 },
  venom: { key: 'poison-hit', size: 1.2, at: 0.5 },
  mirage: { key: 'wind-puff', size: 1.2, at: 0.5 },
  drain: { key: 'blood-hit', size: 1.2, at: 0.5 },
  bonewall: { key: 'dark-hit', size: 1.2, at: 0.5 },
  raisedead: { key: 'dark-gather', size: 1.3, at: 0.6 },
});

/* ------------------------------------------------------------------ keeping big effects readable */

/** A screen flash is a blink: at most this bright (alpha) and this long (ms). Only ultimates and big crits use one. */
export const FLASH_MAX = 0.35;
export const FLASH_MS = 120;

/** The colour an ultimate's layers are drawn in, where the pack's own strip would clip to white (wind and lightning are
 *  near-white; a pale blue and cyan keeps them a storm). Fire, blood and the rest keep their own colours. */
export const ULT_TINT: Partial<Record<Element, number>> = { wind: 0x8fe0ff, lightning: 0x9fd8ff, light: 0xffe9a0 };
