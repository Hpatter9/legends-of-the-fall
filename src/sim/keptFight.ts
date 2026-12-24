// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's relics' rules in a fight. Each function is a small hook the battle calls at one place:
// the fight's start (`keptStart`), a blow (`keptDamage`), a hero that would fall (`keptSpare`), a foe felled (`keptFell`), a spell cast
// (`keptCast`), each tick (`keptTick`), a summon made (`keptSummon`), and the numbers other rules read (the spells', the runes', the king's mana).
// Every hook does nothing unless the fight carries relics (`Battle.keptRelics`, set from the run's loadout, `Stage.keptRelics`), so a fight
// with none plays exactly as it did. No randomness at all: no stream is drawn, so nothing else of a fight moves.
//
// Each relic that acts tells the page (`{ kind: 'kept', id }`), which pulses its medallion by the king's disc.
//
// Pure rules: no Pixi, no DOM.

import type { Battle, BattleEvent, Unit } from './battle';
import { carries, keptValue, KEPT_RELICS, type KeptId, type KeptLoadout } from './keptRelics';
import { countTraits, kindsOf, traitsOf } from './traits';
import { matchMult, type Match } from './armyWeakness';
import { UNITS } from './units';
import { standable, tileAt } from './board';

/** What the relics count through a fight. */
export interface KeptState {
  /** Foes felled this fight (the Blooded Whetstone). */
  kills: number;
  /** When each of the Spellwoven Crown's stacks runs out (at most three). */
  woven: number[];
  /** Spent: the Phoenix Feather's rise, the Hourglass's turn. */
  phoenix?: boolean;
  hourglass?: boolean;
  /** The Hourglass's look back: every fighter's health and place, every half second, the last 6.5 s of them. */
  hist?: { t: number; snap: { id: number; hp: number; u: number; v: number; alive: boolean }[] }[];
  /** The Phylactery with Undead 4 placed: a shade lasts until the wave ends. */
  undead4?: boolean;
  /** The traits the Kinship Cord counts one hero more (for the deploy chips and the card). */
  kin?: string[];
  /** LONG-ROAD 3, Gravesong: each hero's kills this fight (by its id), each a stack of its attack. */
  song?: Record<number, number>;
  /** The Crown of the First King: how many of its free spells the king has cast this fight. */
  crown?: number;
}

/** The Spellwoven Crown: how long a stack lasts, and how many stack. */
export const WOVEN_MS = 6000;
export const WOVEN_MAX = 3;
/** The Last Light Lantern lights with this many lives left or fewer. */
export const LANTERN_LIVES = 3;
/** The Ember of the Great Hall's price: heroes start each wave at this share of their health at most. */
export const EMBER_START = 0.9;
/** The Hourglass: how far it turns the fight back, and how often it looks. */
export const HOURGLASS_MS = 6000;
export const HOURGLASS_STEP = 500;
/** The Phylactery's shade: undead heroes placed for it to last the wave. */
export const SHADE_UNDEAD = 4;

const load = (b: Battle): KeptLoadout | undefined => b.keptRelics;
const val = (b: Battle, id: KeptId, key: string): number => keptValue(load(b), id, key);
const has = (b: Battle, id: KeptId): boolean => carries(load(b), id);
const ping = (out: BattleEvent[], id: KeptId, to?: number): void => {
  out.push({ kind: 'kept', id, ...(to !== undefined ? { to } : {}) });
};

/** A hero of the party (not a summon, nor a decoy a skill called up). */
const partyHero = (u: Unit): boolean => u.side === 'hero' && u.owner === undefined && !UNITS[u.def]?.summon && u.id !== 0;

/**
 * The Kinship Cord's traits: the party's strongest (its two strongest from rank IV), each to count one hero more. The strongest is the one
 * with the most heroes, then the one nearest its next tier, then the first in the traits' order. None without the Cord.
 */
export function kinTraits(b: Pick<Battle, 'keptRelics' | 'units'>): string[] {
  const r = b.keptRelics?.find((x) => x.id === 'kinshipCord');
  if (!r) return [];
  const kinds = kindsOf(b.units);
  const ranked = countTraits(kinds)
    .map((c, i) => ({ id: c.trait.id, count: c.count, near: c.count / c.goal, i }))
    .sort((x, y) => y.count - x.count || y.near - x.near || x.i - y.i);
  return ranked.slice(0, r.rank >= 4 ? 2 : 1).map((x) => x.id);
}

/** The traits counted one hero more in this fight: the daily's featured trait and the Kinship Cord's (each once more for each). */
export function featuredOf(b: Pick<Battle, 'featured' | 'kr'>): string | readonly string[] | undefined {
  const kin = b.kr?.kin;
  if (!kin?.length) return b.featured;
  return b.featured ? [b.featured, ...kin] : kin;
}

/** Before the traits are fixed (the fight's start): the Kinship Cord's traits, so they count. */
export function keptTraits(b: Battle): void {
  if (!b.keptRelics?.length) return;
  b.kr = { kills: 0, woven: [] };
  const kin = kinTraits(b);
  if (kin.length) b.kr.kin = kin;
}

/** The fight begins: the plain numbers on the heroes, the king's first mana, the lives' rules, the Ember's price. */
export function keptStart(b: Battle, out: BattleEvent[] = []): void {
  if (!b.keptRelics?.length) return;
  b.kr ??= { kills: 0, woven: [] };
  const heroes = b.units.filter((u) => u.alive && partyHero(u));
  const atk = 1 + val(b, 'squireSignet', 'atk') + val(b, 'greatEmber', 'atk');
  const hp = 1 + val(b, 'barracksQuilt', 'hp');
  const kinAtk = val(b, 'kinshipCord', 'atk');
  const kin = b.kr.kin ?? [];
  for (const x of heroes) {
    let a = atk;
    if (kinAtk && kin.some((t) => traitsHas(x.def, t))) a += kinAtk;
    if (a !== 1) x.power = (x.power ?? 1) * a;
    if (hp !== 1) {
      const was = x.maxHp;
      x.maxHp = Math.round(x.maxHp * hp);
      x.hp = Math.max(1, Math.round((x.hp * x.maxHp) / was));
    }
    if (has(b, 'greatEmber')) x.hp = Math.max(1, Math.min(x.hp, Math.round(x.maxHp * EMBER_START)));
  }
  const mana = val(b, 'scribeInkwell', 'mana');
  if (mana) b.spells.mana = Math.min(10, b.spells.mana + mana);
  // (the lives: the Mourning Bell's health on rising, the Chalice's sooner rise; a Rallying Cry's sooner still is kept)
  const rise = val(b, 'mourningBell', 'hp');
  if (rise) b.reviveHp = rise;
  const ms = val(b, 'marrowChalice', 'ms');
  if (ms) b.reviveMs = Math.min(b.reviveMs ?? ms, ms);
  if (has(b, 'lichPhylactery')) {
    const undead = heroes.filter((x) => traitsHas(x.def, 'undead')).length;
    if (undead >= SHADE_UNDEAD) b.kr.undead4 = true;
  }
  for (const r of b.keptRelics) if (r.id === 'squireSignet' || r.id === 'barracksQuilt' || r.id === 'greatEmber' || (r.id === 'scribeInkwell' && mana) || (r.id === 'kinshipCord' && kin.length)) ping(out, r.id);
}

const traitsHas = (def: string, trait: string): boolean => traitsOf(def).includes(trait);

/**
 * A blow lands (`hurt`, after the army's weakness): the relics' share of it. `credit` is the hero the blow is credited to (a summon's owner);
 * `match` the army's weakness or resistance it struck. A blow on a hero: the Lantern's guard. Returns the blow.
 */
export function keptDamage(b: Battle, by: Unit, credit: Unit, to: Unit, dmg: number, match: Match | undefined): number {
  if (!b.kr || by === to) return dmg;
  let m = 1;
  if (by.side === 'hero' && to.side === 'foe') {
    if (match === 'weak') {
      m *= 1 + val(b, 'scoutLedger', 'weak');
      const codex = val(b, 'weakCodex', 'weak');
      if (codex) m *= codex / matchMult('weak');
    }
    if (match === 'resist' && (b.keptRelics?.find((x) => x.id === 'weakCodex')?.rank ?? 0) >= 3) m /= matchMult('resist');
    if (lanternLit(b)) m *= 1 + val(b, 'lastLantern', 'atk');
    const per = val(b, 'bloodWhetstone', 'per');
    if (per && b.kr.kills) m *= 1 + Math.min(val(b, 'bloodWhetstone', 'max'), per * b.kr.kills);
    const woven = b.kr.woven.filter((t) => t > b.t).length;
    if (woven) m *= 1 + val(b, 'spellCrown', 'atk') * woven;
    if (credit.shadeUntil !== undefined) m *= val(b, 'lichPhylactery', 'atk') || 1;
    // (Gravesong: the hero the blow is credited to, its own stacks)
    const sung = b.kr.song?.[credit.id];
    if (sung) m *= 1 + Math.min(val(b, 'gravesong', 'max'), val(b, 'gravesong', 'per') * sung);
  } else if (to.side === 'hero' && by.side === 'foe' && lanternLit(b)) m *= 1 - val(b, 'lastLantern', 'guard');
  return m === 1 ? dmg : Math.max(1, Math.round(dmg * m));
}

/** The Lantern burns: it is carried and the run has `LANTERN_LIVES` lives or fewer left. */
export const lanternLit = (b: Battle): boolean => !!b.lives && b.lives.left <= LANTERN_LIVES && has(b, 'lastLantern');

/** A shade cannot be hurt. */
export const isShade = (u: Unit, t: number): boolean => u.shadeUntil !== undefined && u.shadeUntil > t;

/**
 * A hero would fall: the Phoenix Feather (the first of the fight rises at once, no life), Karnok's Hourglass (the last standing: the fight
 * turns back), the Phylactery (a shade fights on). True when it does not fall.
 */
export function keptSpare(b: Battle, to: Unit, out: BattleEvent[]): boolean {
  const s = b.kr;
  if (!s || !partyHero(to)) return false;
  if (has(b, 'phoenixFeather') && !s.phoenix) {
    s.phoenix = true;
    to.hp = Math.max(1, Math.round(to.maxHp * val(b, 'phoenixFeather', 'hp')));
    out.push({ kind: 'heal', to: to.id, amount: to.hp });
    ping(out, 'phoenixFeather', to.id);
    return true;
  }
  const last = !b.units.some((u) => u !== to && u.alive && partyHero(u) && !isShade(u, b.t));
  if (last && has(b, 'karnokHourglass') && !s.hourglass && turnBack(b, out)) return true;
  if (has(b, 'lichPhylactery') && !to.shadeDone && !last) {
    to.shadeUntil = s.undead4 ? Infinity : b.t + val(b, 'lichPhylactery', 'ms');
    to.shadeDone = true;
    to.hp = 1;
    ping(out, 'lichPhylactery', to.id);
    return true;
  }
  return false;
}

/** The Hourglass turns the fight back `HOURGLASS_MS`: every fighter seen then back where it stood, with the health it had. */
function turnBack(b: Battle, out: BattleEvent[]): boolean {
  const s = b.kr!;
  const then = s.hist?.find((h) => b.t - h.t <= HOURGLASS_MS);
  if (!then) return false;
  s.hourglass = true;
  b.pending = [];
  const free = (u: Unit, at: { u: number; v: number }) => standable(tileAt(b.board, at.u, at.v)) && !b.units.some((o) => o !== u && o.alive && o.u === at.u && o.v === at.v);
  for (const was of then.snap) {
    const u = b.units.find((x) => x.id === was.id);
    if (!u || !was.alive) continue;
    u.alive = true;
    u.diedAt = undefined;
    u.hp = Math.max(1, Math.min(u.maxHp, was.hp));
    u.step = u.swing = u.cast = undefined;
    u.shadeUntil = undefined;
    if ((u.u !== was.u || u.v !== was.v) && free(u, was)) {
      out.push({ kind: 'blink', by: u.id, from: { u: u.u, v: u.v }, to: { u: was.u, v: was.v } });
      u.u = was.u;
      u.v = was.v;
    }
    if (u.side === 'hero') u.safeUntil = b.t + 500;
  }
  ping(out, 'karnokHourglass');
  return true;
}

/** A fighter fell (`hurt`): the Whetstone counts a foe; Gravesong heals the hero it is credited to (`by`, a summon's owner) and adds a
 *  stack of its attack. */
export function keptFell(b: Battle, to: Unit, out: BattleEvent[], by?: Unit): void {
  if (!b.kr || to.side !== 'foe') return;
  b.kr.kills++;
  const per = val(b, 'bloodWhetstone', 'per');
  if (per && per * b.kr.kills <= val(b, 'bloodWhetstone', 'max') + 1e-9) ping(out, 'bloodWhetstone');
  if (by && has(b, 'gravesong')) {
    const k = by.owner !== undefined ? b.units.find((x) => x.id === by.owner) : by;
    if (!k || !k.alive || !partyHero(k)) return;
    const song = (b.kr.song ??= {});
    song[k.id] = (song[k.id] ?? 0) + 1;
    // (the song carries: the killer heals the most, every other hero standing a little)
    const all = val(b, 'gravesong', 'all');
    for (const x of b.units) {
      if (!x.alive || !partyHero(x) || (x !== k && !all)) continue;
      const heal = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * (x === k ? val(b, 'gravesong', 'heal') : all)));
      if (heal > 0) {
        x.hp += heal;
        out.push({ kind: 'heal', to: x.id, amount: heal });
      }
    }
    ping(out, 'gravesong', k.id);
  }
}

/** The king cast a spell (its cost paid; not an echo): the Spellwoven Crown's stack. */
export function keptCast(b: Battle, out: BattleEvent[]): void {
  if (!b.kr || !has(b, 'spellCrown')) return;
  b.kr.woven = [...b.kr.woven.filter((t) => t > b.t), b.t + WOVEN_MS].slice(-WOVEN_MAX);
  ping(out, 'spellCrown');
}

/** Each tick: a shade's time up (or no living hero left beside it), and the Hourglass's look back. */
export function keptTick(b: Battle, out: BattleEvent[]): void {
  const s = b.kr;
  if (!s) return;
  if (has(b, 'lichPhylactery')) {
    const living = b.units.some((u) => u.alive && partyHero(u) && u.shadeUntil === undefined);
    for (const u of b.units) {
      if (u.shadeUntil === undefined || !u.alive) continue;
      if (u.shadeUntil > b.t && living) continue;
      u.shadeUntil = undefined;
      u.alive = false;
      u.hp = 0;
      u.diedAt = b.t;
      u.step = u.swing = undefined;
      out.push({ kind: 'hit', by: u.id, to: u.id, dmg: 0, heavy: false, splash: false, killed: true, src: 'dot' });
    }
  }
  if (has(b, 'karnokHourglass') && !s.hourglass && b.t % HOURGLASS_STEP === 0) {
    (s.hist ??= []).push({ t: b.t, snap: b.units.map((u) => ({ id: u.id, hp: u.hp, u: u.u, v: u.v, alive: u.alive })) });
    while (s.hist.length && b.t - s.hist[0].t > HOURGLASS_MS + HOURGLASS_STEP) s.hist.shift();
  }
}

/** A summon is made for the heroes (`addUnit`): the Gravecaller's Bell's health and attack. */
export function keptSummon(b: Battle, u: Unit): void {
  const v = val(b, 'graveBell', 'summon');
  if (!v || u.side !== 'hero') return;
  u.maxHp = Math.round(u.maxHp * (1 + v));
  u.hp = Math.round(u.hp * (1 + v));
  u.power = (u.power ?? 1) * (1 + v);
}

/** The Astrologer's Lens: the king's spells' strength. */
export const keptSpellMult = (b: Battle): number => 1 + val(b, 'astroLens', 'spell');
/** The Herald's Horn: how fast the king's mana fills. */
export const keptManaMult = (b: Battle): number => 1 + val(b, 'heraldHorn', 'rate');
/** The Rune-Setter's Loupe: what a worn rune gives. */
export const keptRuneMult = (load: KeptLoadout | undefined): number => (KEPT_RELICS.on ? 1 + keptValue(load, 'runeLoupe', 'rune') : 1);
/** The Marrow Chalice: the lives a run starts with beyond its ten. */
export const keptLives = (load: KeptLoadout | undefined): number => (KEPT_RELICS.on ? keptValue(load, 'marrowChalice', 'lives') : 0);
/** The Crown of the First King: this many spells a fight cost no mana and are ready again at once (a Basic, which costs none, is never one). */
export const CROWN_SPELLS = 2;
export const crownFree = (b: Battle): boolean => !!b.kr && (b.kr.crown ?? 0) < CROWN_SPELLS && has(b, 'firstCrown');
/** A spell that costs mana is cast: whether it is one of the Crown's, which is then counted. */
export function crownSpend(b: Battle, out: BattleEvent[]): boolean {
  if (!crownFree(b)) return false;
  b.kr!.crown = (b.kr!.crown ?? 0) + 1;
  ping(out, 'firstCrown');
  return true;
}
