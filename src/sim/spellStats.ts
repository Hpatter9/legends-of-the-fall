// KING-FIRST 10, the spell card's numbers (docs/notes/king-first-10.md): each spell's stats as the fight reads them (its blow, its heal or
// shield as a share of health, how long it lasts, how many it strikes, its cost and cooldown), and what a Rank up changes, "current → next".
// Every number is the sim's own constant (`spells.ts`), grown by the tree's own sum (`treeGrade`: the rank's strength and cooldown and the
// passives' shares), so the card can never say other than the spell does; `test/king-first-10.test.ts` casts each against its card.
// What a rank grows is the spell's strength (blows, heals, shields, bites) and its cooldown; durations and counts stay (the Enhancement's
// rider, its own line on the card, is what lengthens them). A blow is shown raw, before the foe's armour and the king's might.
//
// Pure rules: no Pixi, no DOM.

import {
  ARMY_WRAITHS, BASH_POWER, BASH_STUN_MS, BASIC_MANA, BLINK_HIDE_MS, BULWARK_MS, BULWARK_SHARE, BURST_POWER, CHAIN_JUMPS, CHAIN_POWER, CHARM_MS,
  CLEANSE_HEAL, DAWN_SHARE, DECOYS, DEEPFREEZE_MS, DRAIN_POWER, DRAIN_RISE, ECLIPSE_MS, EMBER_POWER, EYE_COUNT, FORESIGHT_MS, FREEZE_MS, FROST_ARMOUR_SHARE,
  GALE_TILES, GARDEN_POWER, HASTE_MS, HASTE_MULT, HAZE_MS, HEAL_SHARE, HEARTH_SHARE, HEX_MS, HEX_MULT, INFERNO_MS, INFERNO_POWER, IRON_SKIN_MS,
  LANCE_POWER, LEAP_POWER, MANTLE_SHARE, MEND_SHARE, METEOR_POWER, PHOENIX_SHARE, PHOENIX_SHIELD, PIKE_POWER, POISON_DMG, POISON_MS, QUAKE_POWER,
  RADIANCE_MS, RADIANCE_SHARE, SHATTER_BRITTLE, WALL_HALF, RAISE_COUNT, RALLY_MS, RALLY_MULT, RENEWAL_FREEZE_MS, RENEWAL_MS, RENEWAL_SHARE, RESURRECT_SHARE, ROSE_SHARE, SHATTER_POWER,
  SHIELD_MS, SHIELD_SHARE, SHOWER_POWER, SHOWER_SPOTS, SLIP_CHARGE, SLIP_COOL_MS, SLOW_MS, SMITE_POWER, SNARE_MS, SPARK_POWER, SPEAR_POWER,
  SPELLS, SPRAY_HASTE_MS, SPRAY_SHARE, SQUALL_MS, SQUALL_SHARE, STAR_POWER, STORM_POWER, STRIKES, SUNBEAM_POWER, THUNDER_POWER, THUNDER_STUN_MS,
  TREE_RANK_MAX, treeGrade, UNBROKEN_MS, VENOM_POWER, VENOM_STACKS, VIPER_POWER, VIPER_STACKS, WALLS, WARCRY_CHARGE, WELL_REACH, WOLVES, ZERO_MS,
  type KingFx, type SpellId,
} from './spells';
import { GUARD_SHARE } from './abilities';
import { reachOf, reachScale, REACH_WORDS } from './spellShapes';

/** OWNER-LIST C: a reshaped spell's base by its shape's share (`spellShapes.ts`), as the cast scales it. */
const sc = (id: SpellId, n: number): number => n * reachScale(id);

/** What a stat is: a raw blow (grown by the rank), a share of health (grown), a share a second (grown), a time, a count, a share that stays. */
export type StatKind = 'blow' | 'share' | 'perSec' | 'ms' | 'count' | 'flat';
/** One of a spell's stats: its label, what it is and its number at rank 1 (a blow's raw power, a share as 0.4, a time in ms). */
export interface StatDef {
  label: string;
  kind: StatKind;
  base: number;
  /** Words after the number ("tiles"), or "×" before it; a share is shown as a percentage. */
  unit?: string;
  /** A share or count shown with its plus ("+50%", "+40"). */
  plus?: true;
  /** Less of it is better (the share of harm a hero takes). */
  lowerBetter?: true;
}
const blow = (base: number, label = 'Blow'): StatDef => ({ label, kind: 'blow', base });
const share = (label: string, base: number): StatDef => ({ label, kind: 'share', base });
const perSec = (label: string, base: number): StatDef => ({ label, kind: 'perSec', base });
const ms = (label: string, base: number): StatDef => ({ label, kind: 'ms', base });
const count = (label: string, base: number, unit?: string, plus?: true): StatDef => ({ label, kind: 'count', base, ...(unit ? { unit } : {}), ...(plus ? { plus } : {}) });
const flat = (label: string, base: number, plus?: true): StatDef => ({ label, kind: 'flat', base, ...(plus ? { plus } : {}) });
const wallMs = (id: keyof typeof WALLS) => ms('Stands', WALLS[id].ms);

/** The stats of each spell bar its cost and cooldown (every spell has those). A strike of `STRIKES` reads its own row. */
const DEFS: Readonly<Partial<Record<SpellId, readonly StatDef[]>>> = {
  heal: [share('Heal', HEAL_SHARE)],
  meteor: [blow(sc('meteor', METEOR_POWER))],
  haste: [flat('Faster', HASTE_MULT - 1, true), ms('Lasts', HASTE_MS)],
  shield: [share('Shield', SHIELD_SHARE), ms('Lasts', SHIELD_MS)],
  smite: [blow(sc('smite', SMITE_POWER))],
  chain: [blow(CHAIN_POWER), count('Foes', 1 + CHAIN_JUMPS)],
  poison: [blow(sc('poison', POISON_DMG), 'Bite'), ms('Lasts', POISON_MS)],
  frost: [ms('Freeze', FREEZE_MS), ms('Slow', SLOW_MS)],
  rally: [flat('Harder', RALLY_MULT - 1, true), ms('Lasts', RALLY_MS)],
  quake: [blow(QUAKE_POWER)],
  resurrect: [flat('Rises with', RESURRECT_SHARE)],
  cleanse: [share('Heal', CLEANSE_HEAL)],
  blink: [ms('Unseen', BLINK_HIDE_MS)],
  hex: [flat('Weaker', 1 - HEX_MULT), ms('Lasts', HEX_MS)],
  lance: [blow(LANCE_POWER)],
  renewal: [perSec('Heal', RENEWAL_SHARE), ms('Lasts', RENEWAL_MS), ms('First freezes', RENEWAL_FREEZE_MS)],
  deepfreeze: [ms('Freeze', DEEPFREEZE_MS)],
  warcry: [count('Meter', WARCRY_CHARGE, undefined, true)],
  bulwark: [share('Shield', BULWARK_SHARE), ms('Lasts', BULWARK_MS)],
  wolves: [count('Wolves', WOLVES)],
  starfall: [blow(SHOWER_POWER), count('Meteors', SHOWER_SPOTS.length)],
  firewall: [count('Wide', 1 + 2 * WALL_HALF, 'tiles'), wallMs('firewall')],
  icewall: [count('Wide', 1 + 2 * WALL_HALF, 'tiles'), wallMs('icewall')],
  bonewall: [count('Wide', 1 + 2 * WALL_HALF, 'tiles'), wallMs('bonewall')],
  pikeWall: [blow(PIKE_POWER), wallMs('pikeWall')],
  shatter: [blow(sc('shatter', SHATTER_POWER)), count('On the chilled', SHATTER_BRITTLE, '×')],
  gale: [count('Thrown', Math.round(sc('gale', GALE_TILES)), 'tiles')],
  thunderclap: [blow(THUNDER_POWER), ms('Stun', THUNDER_STUN_MS)],
  snare: [ms('Hold', sc('snare', SNARE_MS))],
  charm: [ms('Charm', CHARM_MS)],
  foresight: [ms('Unseen', FORESIGHT_MS)],
  sunbeam: [blow(SUNBEAM_POWER)],
  venom: [blow(VENOM_POWER), count('Poison', VENOM_STACKS, '×')],
  mirage: [count('Decoys', DECOYS)],
  drain: [blow(DRAIN_POWER), flat('Raises with', DRAIN_RISE)],
  raisedead: [count('Wraiths', RAISE_COUNT)],
  shieldBash: [blow(BASH_POWER), ms('Stun', BASH_STUN_MS)],
  spearThrow: [blow(SPEAR_POWER)],
  ironSkin: [{ ...flat('Harm taken', GUARD_SHARE - 1), lowerBetter: true }, ms('Lasts', IRON_SKIN_MS)],
  unbroken: [ms('Lasts', UNBROKEN_MS)],
  ember: [blow(EMBER_POWER)],
  hearthfire: [share('Heal', HEARTH_SHARE)],
  flameLeap: [blow(LEAP_POWER)],
  phoenix: [flat('Rises with', PHOENIX_SHARE), share('Shield', PHOENIX_SHIELD)],
  inferno: [blow(sc('inferno', INFERNO_POWER)), ms('Erupts', INFERNO_MS)],
  heatHaze: [{ ...flat('Harm taken', GUARD_SHARE - 1), lowerBetter: true }, ms('Lasts', HAZE_MS)],
  sunspark: [blow(SPARK_POWER)],
  viperStrike: [blow(VIPER_POWER), count('Poison', VIPER_STACKS, '×')],
  radiance: [perSec('Heal', RADIANCE_SHARE), ms('Lasts', RADIANCE_MS)],
  dawn: [share('Heal', DAWN_SHARE), flat('Rise with', DAWN_SHARE)],
  frostArmour: [share('Shield', FROST_ARMOUR_SHARE), ms('Lasts', SHIELD_MS)],
  thornMantle: [share('Shield', MANTLE_SHARE), ms('Lasts', SHIELD_MS)],
  mendingFrost: [share('Heal', MEND_SHARE)],
  rosewater: [share('Heal', ROSE_SHARE)],
  glacier: [ms('Slow', SLOW_MS)],
  absoluteZero: [ms('Freeze', ZERO_MS)],
  squall: [perSec('Heal', sc('squall', SQUALL_SHARE)), ms('Lasts', SQUALL_MS)],
  seaSpray: [share('Shield', SPRAY_SHARE), ms('Haste', SPRAY_HASTE_MS)],
  eyeOfStorm: [blow(STORM_POWER), count('Foes', EYE_COUNT)],
  gardensDue: [blow(GARDEN_POWER)],
  fallingStar: [blow(sc('fallingStar', STAR_POWER))],
  gravityWell: [count('Pulled', WELL_REACH, 'tiles')],
  timeSlip: [count('Meter', SLIP_CHARGE, undefined, true), ms('Cools sooner', SLIP_COOL_MS)],
  eclipse: [flat('Weaker', 1 - HEX_MULT), ms('Lasts', ECLIPSE_MS)],
  corpseBurst: [blow(BURST_POWER)],
  armyOfDead: [count('Wraiths', ARMY_WRAITHS)],
};
/** A simple strike's own stats: its blow (if it strikes) and its slow (a chill lasts the slow's time). */
function strikeDefs(id: SpellId): StatDef[] {
  const k = STRIKES[id];
  if (!k) return [];
  return [...(k.power > 0 ? [blow(k.shape === 'area' ? sc(id, k.power) : k.power)] : []), ...(k.ail === 'chill' ? [ms('Slow', SLOW_MS)] : [])];
}
/** Every stat a spell has, bar its cost and cooldown. */
export const statDefs = (id: SpellId): readonly StatDef[] => DEFS[id] ?? strikeDefs(id);

/** A stat's value at a strength: a blow's raw power rounded, a share as a fraction, a time in ms. */
export function statValue(d: StatDef, power: number): number {
  if (d.kind === 'blow') return Math.round(d.base * power);
  if (d.kind === 'share' || d.kind === 'perSec') return d.base * power;
  return d.base;
}
/** A stat's number as the card writes it. */
export function statText(d: StatDef, v: number): string {
  if (d.kind === 'share' || d.kind === 'perSec' || d.kind === 'flat') {
    const pc = Math.round(v * 1000) / 10;
    return `${d.plus ? '+' : ''}${pc}%${d.kind === 'perSec' ? '/s' : ''}`;
  }
  if (d.kind === 'ms') return `${secs(v)}s`;
  if (d.unit === '×') return `×${v}`;
  return `${d.plus ? '+' : ''}${v}${d.unit ? ` ${d.unit}` : ''}`;
}
const secs = (n: number) => String(Math.round(n / 100) / 10);

/** A spell's cooldown in ms at a rank (the fight's own sum: the tree's share and a Basic's cut, never under a second). */
export function coolAt(k: Pick<KingFx, 'ranks' | 'enh' | 'mods'>, id: SpellId, rank: number): number {
  const sp = SPELLS[id];
  const cut = sp.basic ? k.mods.basicCool * 1000 : 0;
  return Math.max(1000, Math.round(sp.cooldownMs * treeGrade(k, id, rank).cool - cut));
}

/** One line of the card: its label, the number now, and the number at the next rank if a Rank up changes it, marked by whether the change
 *  helps (▲, the green "better": more blow, a longer hold, a shorter cooldown, less mana) or hurts (▼, the red), never by up or down. */
export interface StatLine {
  label: string;
  now: string;
  next?: string;
  mark?: '▲' | '▼';
  /** Whether the change helps. */
  better?: boolean;
  /** The raw value now (a blow's power, a share, ms): what the test holds the fight to. */
  value: number;
}
export interface SpellCard {
  lines: StatLine[];
  /** The rank shown (1 when not yet learnt) and whether it is the top. */
  rank: number;
  max: boolean;
}

/** The card's numbers for a spell at its rank on the king's tree (rank 1 when it is not learnt): each stat, its cost and its cooldown,
 *  with what the next rank makes of them. */
export function spellCard(k: Pick<KingFx, 'ranks' | 'enh' | 'mods'>, id: SpellId): SpellCard {
  const rank = Math.max(1, Math.min(TREE_RANK_MAX, Math.floor(k.ranks[id] ?? 1)));
  const max = rank >= TREE_RANK_MAX;
  const now = treeGrade(k, id, rank).power;
  const up = treeGrade(k, id, rank + 1).power;
  const lines: StatLine[] = [];
  // (lower is better for a cooldown, a cost or a share of the harm taken; higher for the rest)
  const line = (label: string, a: number, b: number, text: (n: number) => string, lowerBetter = false) => {
    const l: StatLine = { label, now: text(a), value: a };
    if (!max && text(b) !== l.now) {
      const better = lowerBetter ? b < a : b > a;
      (l.next = text(b)), (l.better = better), (l.mark = better ? '▲' : '▼');
    }
    lines.push(l);
  };
  // (OWNER-LIST C: the shape it reaches, first)
  const reach = reachLine(id);
  if (reach) lines.push({ label: 'Reach', now: reach, value: 0 });
  for (const d of statDefs(id)) line(d.label, statValue(d, now), statValue(d, up), (n) => statText(d, n), d.lowerBetter);
  const sp = SPELLS[id];
  if (sp.basic) lines.push({ label: 'Mana', now: `free, +${BASIC_MANA + k.mods.basicMana} back`, value: 0 });
  else lines.push({ label: 'Mana', now: String(sp.cost), value: sp.cost });
  line('Cooldown', coolAt(k, id, rank), coolAt(k, id, rank + 1), (n) => `${secs(n)}s`, true);
  return { lines, rank, max };
}

/** OWNER-LIST C: the card's words for where a spell reaches (`spellShapes.ts`), or none for a wall (its "Wide" line says it). */
export function reachLine(id: SpellId): string | undefined {
  const sp = SPELLS[id];
  if (sp.target === 'all') return 'The whole field';
  if (WALLS[id as keyof typeof WALLS]) return undefined;
  if (id === 'blink' || id === 'flameLeap') return 'One tile';
  if (id === 'shieldBash' || id === 'spark' || id === 'sunspark') return 'The foe nearest the tapped tile';
  if (id === 'gravityWell') return 'Within two tiles';
  if (id === 'starfall') return 'Five 3x3s, in a cross';
  const w = REACH_WORDS[reachOf(id)];
  return w[0].toUpperCase() + w.slice(1);
}
