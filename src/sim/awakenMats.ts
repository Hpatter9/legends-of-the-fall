// Awakening materials (AWAKEN-MATS): each class trait (`traitsOf(kind)[1]`) has a rift ore of its own, in its aura's colour
// (`render/auraStyles.ts`), and awakening a hero asks for ores of its class on top of the shards (`AWAKEN_ORES`, read by
// `awaken.ts`). Ores come from where they are found: each army drops its own two or three kinds (its boss waves and first
// clears, more on a harder tier), a first Mythic clear pays a Rift Cache the player opens on any hero's awakening panel for
// that hero's class, and now and then a gold or Mythic chest holds a few of its army's.
//
// Kept in `Meta.ores` (class trait -> count) and `Meta.caches` (Rift Caches waiting), both optional. Pure rules: no Pixi, no
// DOM; every draw comes from a side stream of its own seed, so no existing fight, chest or reward rolls differently.
// The tables and their reasons are in `docs/notes/awaken-mats.md`.

import type { Meta } from './meta';
import { mixSeed, Rng } from './rng';
import { traitsOf } from './traits';

export interface Ore {
  /** The class trait it awakens. */
  trait: string;
  name: string;
  /** One line on it, for the panel and the pouch. */
  line: string;
  /** The class's aura colour (`auraStyles.ts`), which the icon is tinted to. */
  colour: number;
  /** The icon's file in `src/art/ui/ore/` (a pack icon tinted to the colour). */
  icon: string;
}

const o = (trait: string, name: string, colour: number, line: string): Ore => ({ trait, name, colour, line, icon: `ore-${trait}.png` });

/** Every class's ore. */
export const ORES: Readonly<Record<string, Ore>> = {
  guardian: o('guardian', 'Oathgold', 0xffd24a, 'Melted down from promises kept. There has never been much of it.'),
  bulwark: o('bulwark', 'Bastion Bronze', 0xf0b860, 'Chipped from a wall that refused to fall.'),
  blade: o('blade', 'Whetblood Ore', 0xe0304a, 'It was found under a battlefield. It is still sharp enough to cut.'),
  marksman: o('marksman', 'Windglass', 0xdbe8f4, 'A gust of wind, struck by lightning and turned to glass.'),
  gunner: o('gunner', 'Saltpetre Cake', 0xf2d35a, 'It smells of old sieges. Keep it away from the lamps.'),
  caster: o('caster', 'Hexquartz', 0xb06cff, 'Hold it to your ear, and it repeats the last spell spoken near it.'),
  arcanist: o('arcanist', 'Starseed', 0x7a86ff, 'Pebbles of night sky. Each one remembers the star it fell from.'),
  support: o('support', 'Hearthsalt', 0xfff0b8, 'Warm to the touch, like a stone taken out of the hearth.'),
  beast: o('beast', 'Fang Amber', 0xff6a2a, 'Something with teeth lies inside it. It has been asleep a long time.'),
  assassin: o('assassin', 'Nightglass', 0x6a46a8, 'It takes the light and gives none back. You find it by touch.'),
  trickster: o('trickster', 'Moonmilk Pearls', 0xc6d2ff, 'They show the moon, even on nights when there is none.'),
  warden: o('warden', 'Mossjade', 0x6cd060, 'Break a piece off, and by spring it has grown back.'),
  vanguard: o('vanguard', 'Charge Cinders', 0xffa040, 'Still warm, from the last charge that broke a line.'),
};
export const ORE_TRAITS: readonly string[] = Object.keys(ORES);

/** The ore a hero kind's awakening asks for (its class trait's), or undefined for a kind without a class. */
export const oreOf = (kind: string): Ore | undefined => ORES[traitsOf(kind)[1] ?? ''];

/** Ores of its class each awakening step asks for (I, II), besides the shards `AWAKEN_COSTS` uses. */
export const AWAKEN_ORES: readonly number[] = [10, 20];

/** A drop of ores of one class. */
export interface OreDrop { trait: string; n: number }

/* ------------------------------------------------------------------ where each kind is found */

/** The ore kinds each army drops: two or three that fit its troops, and between them all thirteen. */
export const ARMY_ORES: Readonly<Record<string, readonly string[]>> = {
  orcs: ['blade', 'vanguard', 'marksman'],
  undead: ['arcanist', 'assassin'],
  beasts: ['beast', 'marksman'],
  wildwood: ['warden', 'support', 'trickster'],
  labyrinth: ['beast', 'bulwark', 'trickster'],
  ogres: ['guardian', 'blade', 'support'],
  infernal: ['caster', 'assassin', 'vanguard'],
  yokai: ['trickster', 'arcanist', 'caster'],
  golems: ['gunner', 'bulwark', 'guardian'],
};

/** Ores a Rift Cache gives when opened, all of the class of the hero whose panel it is opened on. */
export const CACHE_ORES = 8;

/* ------------------------------------------------------------------ the armies */

/** The chance a won boss wave drops an ore, by tier (Normal to Mythic): a mid boss, and the army's last. */
export const MID_CHANCE: readonly number[] = [0.01, 0.015, 0.02, 0.025, 0.03];
export const FINAL_CHANCE: readonly number[] = [0.025, 0.035, 0.045, 0.055, 0.065];
/** Ores such a drop holds, by tier. */
export const BOSS_DROP: readonly number[] = [1, 1, 1, 2, 2];
/** Ores a tier's first clear pays (Normal to Legendary); a first Mythic clear pays a Rift Cache instead. */
export const FIRST_CLEAR_ORES: readonly number[] = [2, 3, 4, 6];
export const MYTHIC_TIER = 4;

/** What an army's fight paid in ores, and a Rift Cache for a first Mythic clear. */
export interface ArmyOres { drops: OreDrop[]; cache: number }

/**
 * The ores a won army wave pays (none for a loss or a field wave): its boss now and then (the army's last more often than a mid
 * boss, and more often on a harder tier), and the tier's first clear always. Drawn from side streams of the run's seed.
 */
export function armyOres(army: string, waveBoss: 'mid' | 'final' | undefined, tier: number, won: boolean, firstClear: boolean, seed: number, wave: number): ArmyOres {
  const kinds = ARMY_ORES[army];
  const out: ArmyOres = { drops: [], cache: 0 };
  if (!won || !kinds || !waveBoss) return out;
  const t = Math.max(0, Math.min(MYTHIC_TIER, tier | 0));
  const rng = new Rng(mixSeed(seed, 0x0e5a, wave, t));
  const chance = (waveBoss === 'final' ? FINAL_CHANCE : MID_CHANCE)[t];
  if (rng.chance(chance)) out.drops.push({ trait: kinds[rng.int(0, kinds.length - 1)], n: BOSS_DROP[t] });
  if (firstClear && waveBoss === 'final') {
    if (t === MYTHIC_TIER) out.cache = 1;
    else out.drops.push({ trait: kinds[rng.int(0, kinds.length - 1)], n: FIRST_CLEAR_ORES[t] });
  }
  return out;
}

/* ------------------------------------------------------------------ the trickles: chests */

/** The chance a gold (10-star) or Mythic (11-star) chest holds a few of its army's ores, and how many. Other chests hold none. */
export const CHEST_ORES: Readonly<Record<string, { chance: number; n: number }>> = { gold: { chance: 0.25, n: 2 }, mythic: { chance: 0.5, n: 3 } };

/** The ores a chest holds (none for most), from a side stream of its seed: of its army's kinds, any kind for a chest of no army. */
export function chestOres(seed: number, kind: string, army: string): OreDrop | null {
  const c = CHEST_ORES[kind];
  if (!c) return null;
  const rng = new Rng(mixSeed(seed, 0x0e5c));
  if (!rng.chance(c.chance)) return null;
  const kinds = ARMY_ORES[army] ?? ORE_TRAITS;
  return { trait: kinds[rng.int(0, kinds.length - 1)], n: c.n };
}

/* ------------------------------------------------------------------ the meta: held ores, caches */

/** The ores a save holds of a class. */
export const oresOf = (m: Pick<Meta, 'ores'>, trait: string): number => m.ores?.[trait] ?? 0;
/** The Rift Caches a save holds. */
export const cachesOf = (m: Pick<Meta, 'caches'>): number => m.caches ?? 0;

/** Add drops of ores to a save. */
export function grantOres(m: Pick<Meta, 'ores'>, drops: readonly OreDrop[]): void {
  for (const d of drops) if (ORES[d.trait] && d.n > 0) (m.ores ??= {})[d.trait] = oresOf(m, d.trait) + d.n;
}

/** Drops of the same kind added together, in the order of `ORE_TRAITS` (for the result screens). */
export function sumOres(drops: readonly OreDrop[]): OreDrop[] {
  const n: Record<string, number> = {};
  for (const d of drops) n[d.trait] = (n[d.trait] ?? 0) + d.n;
  return ORE_TRAITS.filter((t) => n[t]).map((t) => ({ trait: t, n: n[t] }));
}

/** Open a Rift Cache on a hero kind's panel: `CACHE_ORES` of its class. Returns the drop, or null when there is no cache or no class. */
export function openCache(m: Pick<Meta, 'ores' | 'caches'>, kind: string): OreDrop | null {
  const ore = oreOf(kind);
  if (!ore || cachesOf(m) < 1) return null;
  m.caches = cachesOf(m) - 1;
  const drop = { trait: ore.trait, n: CACHE_ORES };
  grantOres(m, [drop]);
  return drop;
}

/** Saved ores that are sane: a class trait and a whole count above none. Anything else is dropped; undefined when none are left. */
export function readOres(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const [t, n] of Object.entries(raw as Record<string, unknown>)) if (ORES[t] && typeof n === 'number' && n >= 1) out[t] = Math.floor(n);
  return Object.keys(out).length ? out : undefined;
}

/** The most Rift Caches a save from before the ores is paid back, one for each run of the old Calamity it had cleared. */
export const BACK_PAY_CACHES = 5;
/** Saved caches: a whole count, or, for a save from before the ores (none saved yet), one for each old Calamity run it cleared (`clears`,
 *  read from the save before CALAMITY-GONE dropped the record: `calamityGone.ts`), up to five. */
export function readCaches(raw: unknown, clears: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.floor(raw));
  return Math.max(0, Math.min(BACK_PAY_CACHES, Math.floor(clears || 0)));
}

/** Pay a won army wave's ores into a save (`armyOres`): the drops, and a first Mythic clear's Rift Cache. Returns what it paid. */
export function settleArmyOres(m: Pick<Meta, 'ores' | 'caches'>, army: string, waveBoss: 'mid' | 'final' | undefined, tier: number, won: boolean, firstClear: boolean, seed: number, wave: number): ArmyOres {
  const r = armyOres(army, waveBoss, tier, won, firstClear, seed, wave);
  grantOres(m, r.drops);
  if (r.cache) m.caches = cachesOf(m) + r.cache;
  return r;
}
