// Equipment: the permanent gear the hero kinds wore (KEPT-RELICS 4 switched it off and KEPT-RELICS 5 took its rules away, docs/notes/
// kept-relics-4.md; the king's relics take its place, `keptRelics.ts`). What is kept here:
//
// - **What a fight reads.** The numbers a hero brings to a fight beyond its stats (`EquipStats`: its talents', awakening's, books' and
//   runes' shares and abilities, through `Boost.equip`, read by `addUnit` in battle.ts), how they add up and their caps, and the words for
//   an ability (`describeAbility`). The abilities themselves are in the old catalogue (`equipBases.ts`) and run by `equipFx.ts`.
// - **A save's gear, read as it loads.** Its pieces, what each hero wore and the cart (`readEquipment`, `readEquipped`, `readCart`),
//   kept untouched, and what a piece sold for (`sellPrice`): the pay-back reads them once (`gearGone.ts`).
//
// Pure rules: no Pixi, no DOM, no randomness.

import type { Meta } from './meta';
import { ALL_HEROES, UNITS } from './units';
import type { Scores } from './stats';
import { GLYPHS, MAX_GLYPHS } from './glyphs';

import { ABILITIES, EQUIP_BASES, EQUIP_BASE_IDS, EQUIP_LIST, type Ability, type Calling, type EquipSlot, type Kind, type MainKey } from './equipBases';
export { ABILITIES, EQUIP_BASES, EQUIP_BASE_IDS, EQUIP_LIST };
export type { Ability, Calling, EquipSlot, MainKey };

export const EQUIP_SLOTS: readonly EquipSlot[] = ['head', 'torso', 'main', 'off', 'feet', 'belt', 'acc'];

/** A piece of equipment's tier, 1 (Common) to 5 (Mythic). Heroes have none: only gear is graded. */
export type Rarity = 1 | 2 | 3 | 4 | 5;
/** The tiers' names, by rarity (index 0 is unused). */
export const RARITY_NAMES: readonly string[] = ['', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export const MAX_ITEM_LEVEL = 20;
/** Crowns an unwanted item turned into, by rarity (index 0 is unused): what a piece sold for (`sellPrice`). */
export const SALVAGE_CROWNS: readonly number[] = [0, 5, 12, 30, 70, 150];
/** The most a hero's talents, awakening and runes add to the shares that could otherwise stack without end. */
export const CAPS: Partial<Record<MainKey, number>> = { dodge: 0.35, crit: 0.6, resist: 0.6, atkSpeed: 0.8, moveSpeed: 0.8, charge: 1, regen: 0.03, jump: 1 };

/** A signature ability switched on (by a talent, an awakening or a rune): its id, the name to show, and its strength. */
export interface ActiveAbility {
  id: string;
  name: string;
  s: number;
}

/** The numbers a hero brings to a fight beyond its stats (its talents, awakening, books and runes). Shares are 0.06 for +6%; `def` and
 *  `range` are flat. */
export interface EquipStats {
  /** Hp and attack as shares of the hero's. */
  hp: number;
  atk: number;
  def: number;
  /** Faster blows and steps, as shares. */
  atkSpeed: number;
  moveSpeed: number;
  /** Extra crit chance. */
  crit: number;
  /** Tiles of reach (whole). */
  range: number;
  /** The share of blows slipped. */
  dodge: number;
  /** A share faster skill charge. */
  charge: number;
  /** Hp mended a second, as a share of max hp. */
  regen: number;
  /** The share of burning and bleeding damage shrugged off. */
  resist: number;
  /** SEVEN-SLOT GEAR: whole steps higher a hero climbs (`canStep`, through `strikeDef`). */
  jump: number;
  /** The signature abilities switched on (a talent's, `talents.ts`; an awakening's; a rune's). */
  abilities: ActiveAbility[];
  /** The skill and passive modifiers the hero's talents add (`talents.ts` lists the keys; the skills in `abilities.ts` read them). */
  tal?: Record<string, number>;
  /** The two skills the hero kind has chosen for its slots, when not its own two in order (`books.ts`: 'own1', 'own2' or a learned
   *  book's id); `heroKitOf` builds its kit from them. */
  book?: string[];
  /** The kind's skill levels by use in slot order, when any is above 1 (`skillLevels.ts`, set by `heroStats`). */
  skillLv?: number[];
  /** Ability score points from the talents' stat nodes (STATS batch 2; `statPower.ts` reads them). */
  scores?: Partial<Scores>;
  /** FIX-PAID: how much of `atkSpeed` (after its cap) the hero's worn runes gave, so the fight can count a rune's faster blows evenly
   *  (`BLOW_EVEN` in `battle.ts`). Unset with no rune that quickens blows. */
  runeQuick?: number;
}
export type StatKey = Exclude<keyof EquipStats, 'abilities' | 'tal' | 'book' | 'skillLv' | 'scores' | 'runeQuick'>;
export const STAT_KEYS: readonly StatKey[] = ['atk', 'hp', 'def', 'atkSpeed', 'moveSpeed', 'crit', 'range', 'dodge', 'charge', 'regen', 'resist', 'jump'];
export const emptyStats = (): EquipStats => ({ hp: 0, atk: 0, def: 0, atkSpeed: 0, moveSpeed: 0, crit: 0, range: 0, dodge: 0, charge: 0, regen: 0, resist: 0, jump: 0, abilities: [] });

const pct = (v: number) => `${Math.round(v * 100)}%`;
const secs = (w: number) => `${Math.round(w * 10) / 10}s`;
const num = (v: number) => String(Math.round(v * 10) / 10);
/** "3rd", "4th", "22nd": a count as its place in a row. */
export const nth = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** What an ability does, in plain words, at strength `s`. */
export function describeAbility(a: Ability, s = 1): string {
  const v = (a.v ?? 0) * s;
  const w = (a.w ?? 0) * (1 + (s - 1) / 2);
  const p = Math.min(0.9, (a.p ?? 1) * s);
  const when: Record<string, string> = {
    hit: a.p ? `${pct(p)} of blows` : 'Each blow',
    nth: `Every ${nth(a.n ?? 1)} blow`,
    crit: 'On a crit',
    kill: 'On a kill',
    struck: a.n ? `Every ${nth(a.n)} blow taken` : a.p ? `${pct(p)} of blows taken` : 'When struck',
    start: 'At the start',
    tick: a.n && a.n > 1 ? `Every ${a.n} seconds` : 'Every second',
    low: 'Once, below 35% hp',
    death: 'Once, when it would fall',
  };
  const what: Record<Kind, string> = {
    leech: `heals ${pct(v)} of the damage dealt`,
    burn: `sets the foe alight (${pct(v)} of attack a second)`,
    bleed: `makes the foe bleed (${pct(v)} of attack a second)`,
    curse: `curses the foe: ${pct(v)} of attack a second, and it feeds the wielder`,
    slow: `slows the foe for ${secs(w)}`,
    stun: `stuns the foe for ${secs(w)}`,
    chain: `lightning leaps to a second foe for ${pct(v)} of the blow`,
    splash: `${pct(v)} of the blow hits the foes beside the target`,
    pierce: `${pct(v)} of the blow hits the foe behind`,
    smite: `deals ${pct(v)} more of the blow`,
    execute: `deals ${pct(v)} more to a foe below 30% hp`,
    burst: `the slain bursts for ${pct(v)} of attack on foes beside it`,
    charge: `adds ${num(v)} skill charge`,
    mana: `adds ${num(v)} mana to the king`,
    heal: `heals ${pct(v)} of max hp`,
    healAlly: `heals the weakest ally for ${pct(v)} of its hp`,
    shield: `a shield of ${pct(v)} of max hp for ${secs(w)}`,
    haste: `hastes the wielder for ${secs(w)}`,
    stealth: `cannot be targeted for ${secs(w)}`,
    guard: `takes half damage for ${secs(w)}`,
    reflect: `the attacker takes ${pct(v)} of the blow back`,
    counter: `strikes back for ${pct(v)} of attack`,
    taunt: `the attacker must go for the wielder for ${secs(w)}`,
    revive: `rises at ${pct(v)} hp`,
    regen: `mends ${pct(v)} of max hp`,
    aura: `heals allies beside it for ${pct(v)} of their hp`,
    banner: 'raises the attack of allies beside it (+25%)',
    rally: `raises the attack of allies near it (+25%) for ${secs(w)}`,
    berserk: `+${pct(v)} attack for the rest of the fight`,
    cleanse: `cleanses burns, bleeds and slows, and heals ${pct(v)}`,
  };
  return `${when[a.trig]}: ${what[a.kind]}`;
}

/** A piece of the lasting gear, as a save kept it (read as it loads, `readEquipment`, and paid back once, `gearGone.ts`). */
export interface Equipment {
  /** Stable for the life of the save; never reused. */
  id: number;
  base: string;
  rarity: Rarity;
  /** 1 to `MAX_ITEM_LEVEL`. */
  level: number;
  /** Durability points lost to wear; missing is a full piece (and every piece from before wear). */
  wear?: number;
  /** A named legend's renown: the waves it had fought. Missing is none. */
  renown?: number;
  /** SEVEN-SLOT GEAR batch 3: seasoning, the waves fought towards its next item level. */
  xp?: number;
  /** Points of maximum durability lost to patches for good. */
  scars?: number;
  /** The enchanting glyphs on it, up to three (`glyphs.ts`; what each cost, `enchant.ts`). */
  glyphs?: string[];
  /** RUN-GEAR: found in the run of this id (the run's seed) and not yet home. */
  found?: number;
}
export type NewEquipment = Omit<Equipment, 'id' | 'wear' | 'found' | 'renown' | 'xp' | 'scars' | 'glyphs'>;

/** Durability by grade before the item level is added (index 0 is unused): Common 30 to Mythic 90. */
export const DUR: readonly number[] = [0, 30, 40, 55, 70, 90];
/** A piece's full durability: its grade's and its item level. */
export const maxDurability = (it: Pick<Equipment, 'rarity' | 'level' | 'scars'>): number => DUR[it.rarity] + it.level - (it.scars ?? 0);

/** The calling of a hero kind: shooters (arrows, bullets), casters (the other shots), else melee. */
export function callingOf(kind: string): Calling {
  const shot = UNITS[kind]?.shot;
  if (!shot) return 'melee';
  return shot === 'arrow' || shot === 'bullet' || shot === 'bone' ? 'shooter' : 'caster';
}

export function addStats(a: EquipStats, b: EquipStats): EquipStats {
  for (const k of STAT_KEYS) a[k] += b[k] ?? 0;
  a.abilities.push(...b.abilities);
  if (b.scores) {
    const s: Partial<Scores> = { ...a.scores };
    for (const [k, v] of Object.entries(b.scores) as [keyof Scores, number][]) s[k] = (s[k] ?? 0) + v;
    a.scores = s;
  }
  return a;
}

/** Keep the shares that could stack without end under their caps (the talents, awakening and runes together). */
export function capStats(total: EquipStats): EquipStats {
  for (const [k, cap] of Object.entries(CAPS) as [MainKey, number][]) total[k] = Math.min(cap, total[k]);
  return total;
}

/** Add a new item to the inventory (the old-save move does, `gearMigrate.ts`). Gives it the next id and returns it. */
export function grantEquipment(m: Meta, item: NewEquipment): Equipment {
  const have = m.equipment ?? (m.equipment = []);
  const id = Math.max(m.nextItem ?? 1, ...have.map((x) => x.id + 1));
  m.nextItem = id + 1;
  const made: Equipment = { id, base: item.base, rarity: item.rarity, level: item.level };
  have.push(made);
  return made;
}

/** What a piece sold for at the stall: its grade's salvage crowns and its item level, times its condition (0.8 broken to 1 full), rounded
 *  down, at least 1. The pay-back reads it (`gearGone.ts`). */
export function sellPrice(it: Equipment): number {
  const max = maxDurability(it);
  const condition = 0.8 + (0.2 * Math.max(0, max - (it.wear ?? 0))) / max;
  return Math.max(1, Math.floor((SALVAGE_CROWNS[it.rarity] + it.level - 1) * condition + 1e-9));
}

/** Plain-English lines for a set of stats, the non-zero ones. */
export function statLines(s: EquipStats): { key: StatKey; label: string; value: number; text: string }[] {
  const label: Record<StatKey, [string, (v: number) => string]> = {
    atk: ['Attack', (v) => `+${pct(v)}`],
    hp: ['Hp', (v) => `+${pct(v)}`],
    def: ['Defence', (v) => `+${(Math.round(v * 10) / 10).toString()}`],
    atkSpeed: ['Attack speed', (v) => `+${pct(v)}`],
    moveSpeed: ['Move speed', (v) => `+${pct(v)}`],
    crit: ['Crit chance', (v) => `+${pct(v)}`],
    range: ['Range', (v) => `+${v}`],
    dodge: ['Dodge', (v) => `+${pct(v)}`],
    charge: ['Skill charge', (v) => `+${pct(v)}`],
    regen: ['Regen', (v) => `${Math.round(v * 1000) / 10}% hp/s`],
    resist: ['Resist', (v) => `+${pct(v)}`],
    jump: ['Jump', (v) => `+${v}`],
  };
  return STAT_KEYS.filter((k) => s[k] > 0).map((key) => ({ key, label: label[key][0], value: s[key], text: label[key][1](s[key]) }));
}

/** Saved equipment that is sane: known bases, rarity 1 to 5, a level in range, unique ids. Anything else is dropped. */
export function readEquipment(raw: unknown): Equipment[] {
  const out: Equipment[] = [];
  const seen = new Set<number>();
  if (Array.isArray(raw))
    for (const x of raw as Partial<Equipment>[]) {
      if (!x || typeof x.id !== 'number' || !Number.isInteger(x.id) || x.id < 1 || seen.has(x.id) || typeof x.base !== 'string' || !EQUIP_BASES[x.base]) continue;
      const rarity = Math.min(5, Math.max(1, Math.floor(Number(x.rarity)) || 1)) as Rarity;
      const level = Math.min(MAX_ITEM_LEVEL, Math.max(1, Math.floor(Number(x.level)) || 1));
      seen.add(x.id);
      const made: Equipment = { id: x.id, base: x.base, rarity, level };
      // (wear from `wear.ts`: points lost, in quarters (the quiet slots wear at half), never more than the piece's durability; missing is full)
      const wear = Number(x.wear);
      if (Number.isFinite(wear) && wear > 0) made.wear = Math.min(maxDurability(made), Math.round(wear * 4) / 4);
      const renown = Number(x.renown);
      if (Number.isFinite(renown) && renown > 0) made.renown = Math.round(renown * 2) / 2;
      // (SEVEN-SLOT GEAR batch 3: seasoning, scars and glyphs; a save from before has none)
      const xp = Number(x.xp);
      if (Number.isFinite(xp) && xp > 0) made.xp = Math.round(xp * 2) / 2;
      const scars = Math.floor(Number(x.scars));
      if (Number.isFinite(scars) && scars > 0) made.scars = Math.min(scars, Math.floor((DUR[rarity] + level) / 3));
      if (Array.isArray(x.glyphs)) {
        const glyphs = x.glyphs.filter((g): g is string => typeof g === 'string' && !!GLYPHS[g]).slice(0, MAX_GLYPHS);
        if (glyphs.length) made.glyphs = glyphs;
      }
      // (REMOVE-DYNASTY: an heirloom's marks from the Dynasties are not read; the piece is kept as an ordinary one)
      if (made.wear !== undefined) made.wear = Math.min(maxDurability(made), made.wear);
      out.push(made);
    }
  return out;
}

/** RUN-GEAR: a piece waiting on the camp's cart for room in the stash (no id until it moves in). */
export type CartPiece = NewEquipment & { wear?: number };

/** Saved cart pieces that are sane (as `readEquipment`, without ids). */
export function readCart(raw: unknown): CartPiece[] {
  if (!Array.isArray(raw)) return [];
  const withIds = readEquipment(raw.map((x, i) => (x && typeof x === 'object' ? { ...(x as object), id: i + 1 } : x)));
  return withIds.map(({ id: _id, ...rest }) => rest);
}

/** Saved wearing that is sane: a hero kind, a slot, an owned item of that slot, each item on one hero only. */
export function readEquipped(raw: unknown, items: readonly Equipment[]): Record<string, Partial<Record<EquipSlot, number>>> {
  const out: Record<string, Partial<Record<EquipSlot, number>>> = {};
  const used = new Set<number>();
  if (raw && typeof raw === 'object')
    for (const [kind, slots] of Object.entries(raw as Record<string, unknown>)) {
      if (!ALL_HEROES.includes(kind) || !slots || typeof slots !== 'object') continue;
      for (const slot of EQUIP_SLOTS) {
        const id = (slots as Record<string, unknown>)[slot];
        const it = typeof id === 'number' ? items.find((x) => x.id === id) : undefined;
        if (!it || used.has(it.id) || EQUIP_BASES[it.base].slot !== slot) continue;
        used.add(it.id);
        (out[kind] ??= {})[slot] = it.id;
      }
    }
  return out;
}

/** What a signature ability is worth, for each point of its strength (Auto talents weigh an ability node by it, `talentAuto.ts`). */
export const ABILITY_WORTH = 60;
