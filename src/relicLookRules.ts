// KEPT-RELICS (docs/notes/kept-relics-2.md): how a relic looks, as data (pure: no DOM). Every relic on every page is drawn by one function
// (`relicIcon` in `relicLook.ts`) from what this says, so the animated look a second builder is making (its frames, glows and particles,
// `src/render/relicFx*.ts`) is swapped in at one place.
//
// Until each painting lands a relic stands in: the gear's grade frame for its rarity (a Unique the Mythic's), the run relic's painting for
// the three folded in, otherwise its letter on the rarity's colour, and a plain shimmer by rarity.

import { KEPT, type KeptId, type KeptRarity } from './sim/keptRelics';

/** The gear grade frame each rarity borrows (`paintGradeFrame`): Common to Legendary their own, a Unique the Mythic's until its own lands. */
export const RARITY_GRADE: Readonly<Record<KeptRarity, number>> = { common: 1, rare: 2, epic: 3, legendary: 4, unique: 5 };
/** Each rarity's colour (the stand-in's letter and glow, the picker's edge). */
export const RARITY_COLOUR: Readonly<Record<KeptRarity, string>> = { common: '#cfc6b4', rare: '#5aa0ff', epic: '#b06bff', legendary: '#ffbf3a', unique: '#ff5a6e' };

/** Until each relic's own painting lands, the nearest painted run relic stands in (`src/art/relics/`). One map: a painting that lands
 *  replaces its line here and nothing else. A relic with no line shows its letter. The three folded in wear their own (`KeptDef.art`). */
export const STAND_IN: Readonly<Partial<Record<KeptId, string>>> = {
  squireSignet: 'oathRing',
  barracksQuilt: 'winterCloak',
  scribeInkwell: 'scholarScroll',
  scoutLedger: 'dawnChart',
  mourningBell: 'mossBell',
  runeLoupe: 'spyglass',
  astroLens: 'voidLens',
  graveBell: 'ashTooth',
  heraldHorn: 'thunderHorn',
  lastLantern: 'emberBrand',
  bloodWhetstone: 'whetstone',
  kinshipCord: 'maneThread',
  spellCrown: 'jewelCrown',
  weakCodex: 'bookOfNames',
  marrowChalice: 'holyChalice',
  karnokHourglass: 'hourglass',
  lichPhylactery: 'wyrmVial',
};

/** The painted art a relic shows: its own (the run relic it was folded from), else its stand-in, else none (its letter stands in). */
export const relicArt = (id: KeptId): string | null => {
  const art = KEPT[id].art ?? STAND_IN[id];
  return art ? `relics/${art}.webp` : null;
};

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
  glyph: string;
  pips: boolean[];
  shimmer: string | null;
  /** Locked: a dim silhouette (its art darkened, or its letter hidden behind a "?"). */
  locked: boolean;
}
export function lookOf(id: KeptId, rank: number): RelicLook {
  const d = KEPT[id];
  return { rarity: d.rarity, grade: RARITY_GRADE[d.rarity], colour: RARITY_COLOUR[d.rarity], art: relicArt(id), glyph: d.glyph, pips: rankPips(id, rank), shimmer: rank > 0 ? shimmerOf(d.rarity) : null, locked: rank <= 0 };
}

/** The numbers a rank-up raised, as the rise plate's lines ("Attack +6% → +8%"). */
const KEY_WORD: Readonly<Record<string, string>> = { atk: 'Attack', hp: 'Health', mana: 'Mana', weak: 'Weakness', rune: 'Runes', spell: 'Spells', summon: 'Summons', decree: 'Decree', guard: 'Guard', per: 'A foe', max: 'Most', lives: 'Lives', ms: 'Rise after' };
export function rankDiff(id: KeptId, from: number, to: number): string[] {
  const out: string[] = [];
  const fmt = (key: string, v: number): string => (key === 'ms' ? `${Math.round(v / 100) / 10} s` : key === 'mana' || key === 'lives' ? `+${v}` : key === 'weak' && id === 'weakCodex' ? `×${v}` : `+${Math.round(v * 100)}%`);
  for (const key of Object.keys(KEPT[id].n)) {
    const a = rankValueAt(id, key, Math.max(1, from));
    const b = rankValueAt(id, key, to);
    if (a !== b) out.push(`${KEY_WORD[key] ?? key} ${fmt(key, a)} → ${fmt(key, b)}`);
  }
  return out;
}
const rankValueAt = (id: KeptId, key: string, r: number): number => {
  const s = KEPT[id].n[key];
  const v = s[0] + ((s[1] - s[0]) * (Math.min(5, r) - 1)) / 4;
  return Math.round(v * 10000) / 10000;
};

/** Where a relic is found, in words (its card's last line). */
export function whereFound(id: KeptId): string {
  const d = KEPT[id];
  if (d.feat) return d.feat;
  const parts = ['chests', 'the Relic Altar'];
  if (d.rarity === 'common' || d.rarity === 'rare') parts.push('Hester’s Relic shelf');
  if (d.rarity === 'epic') parts.push('Hester’s shelf (standing 2)', 'Rustam’s caravan');
  if (d.rarity === 'legendary') parts.push('Hester’s shelf (standing 3)', 'the Gloaming Dealer', 'an army’s Legendary first clear');
  const army = Object.entries(ARMY_RELIC_NAMES).find(([, r]) => r === id)?.[0];
  if (army) parts.unshift(`the first clears of ${army}`);
  return `Found in ${parts.join(', ')}.`;
}
/** Each army's own relic, by the army's name (for its card). */
const ARMY_RELIC_NAMES: Readonly<Record<string, KeptId>> = { 'the Orc Warband': 'bloodWhetstone', 'the Undead Legion': 'graveBell', 'the Beast Packs': 'kinshipCord', 'the Wildwood': 'lastLantern', 'the Labyrinth': 'runeLoupe', 'the Ogre Clans': 'heraldHorn', 'the Infernal Host': 'weakCodex', 'the Yokai Night Parade': 'astroLens', 'the Golem Forge': 'spellCrown' };

// ---- the fight's flourish (`relicFlourish.ts`)

/** How long a relic's flourish stays on the screen (it pops, holds, then fades: `krFlourish` in keptRelics.css). */
export const FLOURISH_MS = 1400;
/** How far over the disc's feet a flourish pops up, its size, and the margin kept from the screen's edges (CSS px). */
export const FLOURISH_RISE = 64;
export const FLOURISH_PX = 30;
export const FLOURISH_EDGE = 8;
/** How far apart two flourishes at once stand (the second to the right, the third to the left...). */
export const FLOURISH_STEP = 38;

/** Where a flourish is centred: over the king's disc, the `nth` of those already up stepped aside, kept wholly inside the screen. */
export function flourishSpot(feet: { x: number; y: number }, nth: number, w: number, h: number): { x: number; y: number } {
  const side = nth === 0 ? 0 : (nth % 2 ? 1 : -1) * Math.ceil(nth / 2) * FLOURISH_STEP;
  const half = FLOURISH_PX / 2 + FLOURISH_EDGE;
  const x = Math.max(half, Math.min(w - half, feet.x + side));
  const y = Math.max(half, Math.min(h - half, feet.y - FLOURISH_RISE));
  return { x, y };
}
