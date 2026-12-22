// KEPT-RELICS (docs/notes/kept-relics-2.md): how a relic looks, as data (pure: no DOM). Every relic on every page is drawn by one function
// (`relicIcon` in `relicLook.ts`) from what this says, so the animated look a second builder is making (its frames, glows and particles,
// `src/render/relicFx*.ts`) is swapped in at one place.
//
// Each relic wears its own painting and glow (ART-WIRE-6b), the three folded in their run relic's; a relic with none shows its letter on the
// rarity's colour.

import { KEPT, rankValue, shareWord, waitWord, type KeptId, type KeptRarity } from './sim/keptRelics';
import { LONG_ROAD } from './sim/roadSave';
import { ARMY_RELIC, FIRST_CLEAR_SHARDS, LEGEND_CLEAR_SHARDS } from './sim/keptCollection';

/** The gear grade frame each rarity borrows (`paintGradeFrame`): Common to Legendary their own, a Unique the Mythic's until its own lands. */
export const RARITY_GRADE: Readonly<Record<KeptRarity, number>> = { common: 1, rare: 2, epic: 3, legendary: 4, unique: 5 };
/** Each rarity's colour (the stand-in's letter and glow, the picker's edge). */
export const RARITY_COLOUR: Readonly<Record<KeptRarity, string>> = { common: '#cfc6b4', rare: '#5aa0ff', epic: '#b06bff', legendary: '#ffbf3a', unique: '#ff5a6e' };

/** The relics painted for themselves (ART-WIRE-6b, `art-source/kept-relics/`, packed by `tools/art-wire-6b/pack.py` into `src/art/relics/<id>.webp`),
 *  each with its glow (`<id>-glow.webp`), laid behind the painting and breathing. The three folded in wear their run relic's (`KeptDef.art`). */
export const PAINTED: ReadonlySet<KeptId> = new Set<KeptId>([
  'squireSignet', 'barracksQuilt', 'scribeInkwell', 'scoutLedger', 'mourningBell', 'runeLoupe', 'astroLens', 'graveBell', 'heraldHorn',
  'lastLantern', 'bloodWhetstone', 'kinshipCord', 'spellCrown', 'weakCodex', 'marrowChalice', 'karnokHourglass', 'lichPhylactery',
  // (LONG-ROAD 3: its legend painting, fitted by tools/long-road/gravesong-relic.py)
  'gravesong',
]);

/** A relic still waiting for its own painting borrows the nearest painted run relic's (`src/art/relics/`); none does now, but a relic added
 *  later goes here until it is painted. A relic with neither shows its letter. */
export const STAND_IN: Readonly<Partial<Record<KeptId, string>>> = {};

/** The painted art a relic shows: its own, else the run relic it was folded from, else its stand-in, else none (its letter stands in). */
export const relicArt = (id: KeptId): string | null => {
  const art = PAINTED.has(id) ? id : KEPT[id].art ?? STAND_IN[id];
  return art ? `relics/${art}.webp` : null;
};

/** Its glow, painted with it (160 px to the painting's 128: 16 px of halo a side), or none. */
export const relicGlow = (id: KeptId): string | null => (PAINTED.has(id) ? `relics/${id}-glow.webp` : null);

/** The rank's pips: filled up to the rank, of five (a Unique has none). */
export function rankPips(id: KeptId, rank: number): boolean[] {
  if (KEPT[id].rarity === 'unique') return [];
  return [1, 2, 3, 4, 5].map((r) => r <= rank);
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const rankWord = (id: KeptId, rank: number): string => (KEPT[id].rarity === 'unique' ? 'Unique' : rank <= 0 ? 'Locked' : `Rank ${ROMAN[Math.min(5, rank)]}`);

/** The shimmer a rarity plays (a class on the icon; none for a Common). */
export const shimmerOf = (r: KeptRarity): string | null => (r === 'common' ? null : `krShim-${r}`);

/** What the icon shows, in one place. */
export interface RelicLook {
  rarity: KeptRarity;
  grade: number;
  colour: string;
  art: string | null;
  /** Its glow, behind the painting (none on a relic without one). */
  glow: string | null;
  glyph: string;
  pips: boolean[];
  shimmer: string | null;
  /** Locked: a dim silhouette (its art darkened, or its letter hidden behind a "?"). */
  locked: boolean;
}
export function lookOf(id: KeptId, rank: number): RelicLook {
  const d = KEPT[id];
  return { rarity: d.rarity, grade: RARITY_GRADE[d.rarity], colour: RARITY_COLOUR[d.rarity], art: relicArt(id), glow: relicGlow(id), glyph: d.glyph, pips: rankPips(id, rank), shimmer: rank > 0 ? shimmerOf(d.rarity) : null, locked: rank <= 0 };
}

/** The numbers a rank-up raised, as the rise plate's lines ("Attack +6% → +8%"). */
const KEY_WORD: Readonly<Record<string, string>> = { atk: 'Attack', hp: 'Health', mana: 'Mana', weak: 'Weakness', rune: 'Runes', spell: 'Spells', summon: 'Summons', decree: 'Decree', guard: 'Guard', per: 'A foe', max: 'Most', lives: 'Lives', ms: 'Rise after' };
export function rankDiff(id: KeptId, from: number, to: number): string[] {
  const out: string[] = [];
  // (FIX-PAID: the fight's own numbers, `rankValue`, in the card's own words: whole lives, exact shares, the rise as the fight steps it;
  // this had its own sum and rounding, so it told "Lives +1 → +1.5" and "A foe +3% → +3%")
  const fmt = (key: string, v: number): string => (key === 'ms' ? waitWord(v) : key === 'mana' || key === 'lives' ? `+${v}` : key === 'weak' && id === 'weakCodex' ? `×${v}` : `+${shareWord(v)}`);
  for (const key of Object.keys(KEPT[id].n)) {
    const a = fmt(key, rankValue(id, key, Math.max(1, from)));
    const b = fmt(key, rankValue(id, key, to));
    if (a !== b) out.push(`${KEY_WORD[key] ?? key} ${a} → ${b}`);
  }
  return out;
}

/** Where a relic is found, in words (its card's last line). */
export function whereFound(id: KeptId): string {
  const d = KEPT[id];
  // (a Unique is won by its feat; the Hourglass's was the old Calamity's, and is the Long Road's tenth waystone now (LONG-ROAD 4) while the
  // road is on, `featShut`)
  if (d.rarity === 'unique') return featShut(id) ? FEAT_GONE : d.feat ?? FEAT_GONE;
  const parts = ['chests', 'the Relic Altar'];
  if (d.rarity === 'common' || d.rarity === 'rare') parts.push('Hester’s Relic shelf');
  if (d.rarity === 'epic') parts.push('Hester’s shelf (standing 2)', 'Rustam’s caravan');
  if (d.rarity === 'legendary') parts.push('Hester’s shelf (standing 3)', 'an army’s Legendary first clear');
  const army = Object.entries(ARMY_RELIC_NAMES).find(([, r]) => r === id)?.[0];
  if (army) parts.unshift(`the first clears of ${army}`);
  return `Found in ${parts.join(', ')}.`;
}
/** Each army's own relic, by the army's name (for its card). */
const ARMY_RELIC_NAMES: Readonly<Record<string, KeptId>> = { 'the Orc Warband': 'bloodWhetstone', 'the Undead Legion': 'graveBell', 'the Beast Packs': 'kinshipCord', 'the Wildwood': 'lastLantern', 'the Labyrinth': 'runeLoupe', 'the Ogre Clans': 'heraldHorn', 'the Infernal Host': 'weakCodex', 'the Yokai Night Parade': 'astroLens', 'the Golem Forge': 'spellCrown' };

/** The Uniques whose feat can no longer be done: Karnok's Hourglass, whose feat was the old Calamity's (CALAMITY-GONE), with the Long Road
 *  off (LONG-ROAD 4: its tenth waystone gives it). */
export const featShut = (id: KeptId): boolean => id === 'karnokHourglass' && !LONG_ROAD.on;
/** What such a Unique's card and cell say in place of its feat. */
export const FEAT_GONE = 'No longer found: the feat that won it has gone from the game.';

/** CASTLE-GATES: what an army's first clear on a tier pays in relics, for its page (Tiers & rewards): its own relic's shards, and on
 *  Legendary a Legendary relic's too. Null for an army with no relic of its own. */
export function armyRelicWords(army: string, tier: number, legendTier: number): { id: KeptId; line: string } | null {
  const id = ARMY_RELIC[army];
  if (!id) return null;
  return { id, line: `Relic: ${FIRST_CLEAR_SHARDS} ${KEPT[id].name} shards${tier === legendTier ? ` + ${LEGEND_CLEAR_SHARDS} of a Legendary` : ''}` };
}
