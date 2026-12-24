// KEPT-RELICS (docs/notes/kept-relics-design.md, docs/notes/kept-relics-2.md): the king's relics, a collection kept between runs, three of
// them carried into every fight of the modes that take the party (armies, the Daily, quests and the Muster). Twenty to
// begin with, in five rarities: Common, Rare, Epic, Legendary and Unique. Each but the Uniques ranks up from I to V by its shards, and its
// numbers step evenly from rank I's to rank V's (`rankValue`).
//
// This file is the relics' data and the loadout a run carries; their rules in a fight are `keptFight.ts`, the collection (shards, ranks, the
// sources, the Relic Altar) `keptCollection.ts`. Behind one switch (`KEPT_RELICS`): off, no run carries relics and no fight changes. A fight
// with no relics plays exactly as it did, so every recorded fight is the same.
//
// Pure: no Pixi, no DOM.

/** The switch. The recorded fights (`ailments-identical`, `spells-identity`, the balance tables) turn it off. */
export const KEPT_RELICS = { on: true };

export type KeptRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'unique';
export const RARITIES: readonly KeptRarity[] = ['common', 'rare', 'epic', 'legendary', 'unique'];
export const RARITY_NAME: Readonly<Record<KeptRarity, string>> = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', unique: 'Unique' };

export type KeptId =
  | 'squireSignet'
  | 'barracksQuilt'
  | 'scribeInkwell'
  | 'scoutLedger'
  | 'mourningBell'
  | 'runeLoupe'
  | 'astroLens'
  | 'graveBell'
  | 'heraldHorn'
  | 'lastLantern'
  | 'bloodWhetstone'
  | 'kinshipCord'
  | 'spellCrown'
  | 'weakCodex'
  | 'marrowChalice'
  | 'greatEmber'
  | 'phoenixFeather'
  | 'karnokHourglass'
  | 'lichPhylactery'
  | 'firstCrown'
  | 'gravesong';

/** A number at rank I and at rank V (the ranks between step evenly). */
export type Span = readonly [number, number];

export interface KeptDef {
  id: KeptId;
  name: string;
  rarity: KeptRarity;
  /** A line of lore, in the relic's own voice. */
  lore: string;
  /** What it plays with, in a few words (the picker's combo mark reads `combo` below; this is for the reader). */
  plays: string;
  /** Its numbers, by name, at rank I and rank V. A Unique has one rank: its rank I is its all. */
  n: Readonly<Record<string, Span>>;
  /** For a Unique: the feat that wins it (none for Karnok's Hourglass: its feat went with the old Calamity, and only a save that had done it
   *  is given it, `calamityGone.ts`). */
  feat?: string;
  /** A letter for the stand-in icon until its painting lands (`relicLook.ts`; no emoji stands in for an icon, ART-SWEEP). */
  glyph: string;
  /** The run relic whose painting it reuses (a relic folded in from the Boons), if any. */
  art?: string;
}

/** The twenty-one, in their rarities' order. Their rule's words are `keptRule` (they read the numbers here, so the card never disagrees). */
export const KEPT: Readonly<Record<KeptId, KeptDef>> = {
  // ---- Common
  squireSignet: { id: 'squireSignet', name: "Squire's Signet", rarity: 'common', lore: "Every knight's first ring, and every king's.", plays: 'anything', n: { atk: [0.06, 0.14] }, glyph: 'S' },
  barracksQuilt: { id: 'barracksQuilt', name: 'Barracks Quilt', rarity: 'common', lore: "Stitched by the keep's widows, warm as a promise.", plays: 'anything', n: { hp: [0.08, 0.16] }, glyph: 'Q' },
  scribeInkwell: { id: 'scribeInkwell', name: "Royal Scribe's Inkwell", rarity: 'common', lore: 'The first letter of every reign is written in this ink.', plays: "the king's spells", n: { mana: [1, 3] }, glyph: 'I' },
  scoutLedger: { id: 'scoutLedger', name: "Scout's Ledger", rarity: 'common', lore: "Every army's weakness, written small.", plays: 'army weakness', n: { weak: [0.08, 0.2] }, glyph: 'L' },
  mourningBell: { id: 'mourningBell', name: 'Mourning Bell', rarity: 'common', lore: 'It rings once for each who rises.', plays: 'ten lives', n: { hp: [0.6, 0.8] }, glyph: 'B' },
  // ---- Rare
  runeLoupe: { id: 'runeLoupe', name: "Rune-Setter's Loupe", rarity: 'rare', lore: 'See the rune truly, and it gives more.', plays: 'runes', n: { rune: [0.1, 0.3] }, glyph: 'R' },
  astroLens: { id: 'astroLens', name: "Astrologer's Lens", rarity: 'rare', lore: "Through it, the stars stand closer.", plays: "the king's spells, Mystic", n: { spell: [0.1, 0.25] }, glyph: 'A' },
  graveBell: { id: 'graveBell', name: "Gravecaller's Bell", rarity: 'rare', lore: 'The dead and the tamed answer it alike.', plays: 'summoners: Undead, Beast, Machine', n: { summon: [0.15, 0.35] }, glyph: 'G' },
  heraldHorn: { id: 'heraldHorn', name: "Herald's Horn", rarity: 'rare', lore: "When it sounds, the king's word comes sooner.", plays: "the king's spells", n: { rate: [0.1, 0.25] }, glyph: 'H' },
  lastLantern: { id: 'lastLantern', name: 'Last Light Lantern', rarity: 'rare', lore: 'It burns brightest in the last watch.', plays: 'ten lives', n: { atk: [0.12, 0.25], guard: [0.08, 0.15] }, glyph: 'L' },
  bloodWhetstone: { id: 'bloodWhetstone', name: 'Blooded Whetstone', rarity: 'rare', lore: 'Each foe felled sharpens it.', plays: 'fast killers, Assassins', n: { per: [0.02, 0.04], max: [0.12, 0.24] }, glyph: 'W' },
  // ---- Epic
  kinshipCord: { id: 'kinshipCord', name: 'Kinship Cord', rarity: 'epic', lore: 'Kin fight as one more than they are.', plays: 'traits', n: { atk: [0.04, 0.08] }, glyph: 'K' },
  spellCrown: { id: 'spellCrown', name: 'Spellwoven Crown', rarity: 'epic', lore: 'Each spell the king speaks becomes a war cry.', plays: "the king's spells, Mystic", n: { atk: [0.04, 0.08] }, glyph: 'C' },
  weakCodex: { id: 'weakCodex', name: 'Codex of Weakness', rarity: 'epic', lore: 'Every foe has a page; this book has them all.', plays: 'army weakness', n: { weak: [1.4, 1.5] }, glyph: 'X' },
  marrowChalice: { id: 'marrowChalice', name: 'Marrow Chalice', rarity: 'epic', lore: 'Drink, and come back sooner.', plays: 'ten lives', n: { lives: [1, 3], ms: [4000, 2500] }, glyph: 'M' },
  // ---- Legendary (folded in from the Boons, with their paintings)
  greatEmber: { id: 'greatEmber', name: 'Ember of the Great Hall', rarity: 'legendary', lore: "The hall's last coal, carried out of the fire.", plays: 'healers, Holy', n: { atk: [0.2, 0.3] }, glyph: 'E', art: 'emberRuby' },
  phoenixFeather: { id: 'phoenixFeather', name: 'Phoenix Feather', rarity: 'legendary', lore: 'It has burned before. It will burn again.', plays: 'ten lives', n: { hp: [0.5, 1] }, glyph: 'P', art: 'phoenix' },
  // ---- Unique (one of each, won whole by a feat)
  karnokHourglass: { id: 'karnokHourglass', name: "Karnok's Hourglass", rarity: 'unique', lore: 'Karnok ended every road. This is the one he could not.', plays: 'anything', n: { ms: [6000, 6000] }, feat: "Reach the Long Road's tenth waystone (stage 100).", glyph: 'K' },
  lichPhylactery: { id: 'lichPhylactery', name: "The Lich King's Phylactery", rarity: 'unique', lore: 'He hid his death where no one would find it. The keep has it now.', plays: 'Undead', n: { ms: [8000, 8000], atk: [0.6, 0.6] }, feat: 'Clear the Undead Legion on Legendary.', glyph: 'L' },
  firstCrown: { id: 'firstCrown', name: 'Crown of the First King', rarity: 'unique', lore: 'Two voices spoke from the first throne.', plays: "the king's spells", n: {}, feat: 'Clear all nine armies.', glyph: 'C', art: 'sunCrown' },
  // (LONG-ROAD 3: the named Legendary of the old gear, a relic now, won only at the Long Road's sixth waystone)
  gravesong: { id: 'gravesong', name: 'Gravesong', rarity: 'unique', lore: 'A scythe that hums the names of everyone it has cut.', plays: 'fast killers, Assassins', n: { heal: [0.08, 0.08], all: [0.04, 0.04], per: [0.03, 0.03], max: [0.3, 0.3] }, feat: "Reach the Long Road's sixth waystone (stage 60).", glyph: 'G' },
};

export const KEPT_IDS = Object.keys(KEPT) as KeptId[];
export const isKeptId = (id: string): id is KeptId => id in KEPT;

/** The ranks: I to V (a Unique has only I). */
export const RANK_MAX = 5;
export const ranksOf = (id: KeptId): number => (KEPT[id].rarity === 'unique' ? 1 : RANK_MAX);

/** A number at a rank: rank I's, rank V's, and the ranks between stepping evenly. */
export function rankValue(id: KeptId, key: string, rank: number): number {
  const s = KEPT[id].n[key];
  if (!s) return 0;
  const r = Math.max(1, Math.min(ranksOf(id), Math.round(rank)));
  const top = ranksOf(id) - 1;
  const v = top ? s[0] + ((s[1] - s[0]) * (r - 1)) / top : s[0];
  // (FIX-RULES: lives are whole: the Marrow Chalice's 1.5 and 2.5 at ranks II and IV are 2 and 3, rounded as the ranks and the health
  // here are, the half going up; a fight already gave the half life whole, so no run has fewer than it had)
  if (key === 'lives') return Math.round(v);
  return Math.round(v * 10000) / 10000;
}

/** The relics a run (and its fights) carry: each set relic with its rank, in the sockets' order. */
export type KeptLoadout = readonly { id: KeptId; rank: number }[];

/** How many relics the king carries. */
export const SOCKETS = 3;

/** A relic's value in a loadout (0 when not carried). */
export function keptValue(load: KeptLoadout | undefined, id: KeptId, key: string): number {
  const r = load?.find((x) => x.id === id);
  return r ? rankValue(id, key, r.rank) : 0;
}
export const carries = (load: KeptLoadout | undefined, id: KeptId): boolean => !!load?.some((x) => x.id === id);

/** A loadout read from anything saved: known ids, ranks kept in bounds, no repeats, at most three. */
export function readLoadout(raw: unknown): KeptLoadout | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: { id: KeptId; rank: number }[] = [];
  for (const x of raw) {
    const id = (x as { id?: unknown })?.id;
    if (typeof id !== 'string' || !isKeptId(id) || out.some((o) => o.id === id)) continue;
    const rank = Math.max(1, Math.min(ranksOf(id), Math.round(Number((x as { rank?: unknown }).rank) || 1)));
    out.push({ id, rank });
    if (out.length >= SOCKETS) break;
  }
  return out.length ? out : undefined;
}

/** A share in words, exact: the ranks between I and V step by halves and quarters of a point ("+2.5%", "+15.25%"), and a card that rounded
 *  them said a rank gave more, or less, than the fight gives (FIX-PAID: the Whetstone's "+3%" a foe at rank II was 2.5%). */
export const shareWord = (v: number): string => `${Math.round(v * 10000) / 100}%`;
/** A wait in the fight's time, in words: a fight steps a tenth of a second at a time, so a wait is told as the step it ends on (3625 ms is
 *  3.7 s, as it is in the fight). */
export const waitWord = (ms: number): string => `${Math.ceil(Math.round(ms) / 100) / 10} s`;
const pct = shareWord;
const sec = waitWord;

/** The relic's rule in words, at a rank (its card and the picker read it). */
export function keptRule(id: KeptId, rank = 1): string {
  const v = (k: string) => rankValue(id, k, rank);
  switch (id) {
    case 'squireSignet':
      return `Every hero: +${pct(v('atk'))} attack.`;
    case 'barracksQuilt':
      return `Every hero: +${pct(v('hp'))} health.`;
    case 'scribeInkwell':
      return `The king starts each fight with +${v('mana')} mana.`;
    case 'scoutLedger':
      // (FIX-PAID: only an army run and the Long Road meet an army with a weakness, `Battle.foeArmy`; the card says so)
      return `In army runs and on the Long Road: heroes of a class the army is weak to deal +${pct(v('weak'))} more.`;
    case 'mourningBell':
      return `A hero a life raises rises at ${pct(v('hp'))} health (not 50%).`;
    case 'runeLoupe':
      return `Every worn rune's numbers are +${pct(v('rune'))} greater, up to each number's cap.`;
    case 'astroLens':
      return `The king's spells deal and heal +${pct(v('spell'))} more.`;
    case 'graveBell':
      return `Everything the heroes call up has +${pct(v('summon'))} health and attack.`;
    case 'heraldHorn':
      return `The king's mana fills ${pct(v('rate'))} faster.`;
    case 'lastLantern':
      return `With 3 lives or fewer left: +${pct(v('atk'))} attack, and blows on heroes land ${pct(v('guard'))} lighter.`;
    case 'bloodWhetstone':
      return `+${pct(v('per'))} attack for each foe felled this wave, up to +${pct(v('max'))}.`;
    case 'kinshipCord':
      return `The party's ${rank >= 4 ? 'two strongest traits each count' : 'strongest trait counts'} one hero more; ${rank >= 4 ? 'their' : 'its'} heroes +${pct(v('atk'))} attack.`;
    case 'spellCrown':
      return `Each spell the king casts: every hero +${pct(v('atk'))} attack for 6 s, stacking 3 times.`;
    case 'weakCodex':
      return `In army runs and on the Long Road: the army's weakness hits ×${v('weak')} (not ×1.3)${rank >= 3 ? '; its resistances are ignored' : ''}.`;
    case 'marrowChalice':
      return `A run starts with ${10 + v('lives')} lives (not 10); a hero a life raises rises after ${sec(v('ms'))} (not 5 s).`;
    case 'greatEmber':
      return `Every hero: +${pct(v('atk'))} attack. Price: heroes start each wave at 90% health.`;
    case 'phoenixFeather':
      return `Once a wave, the first hero to fall rises at once at ${pct(v('hp'))} health, without spending a life.`;
    case 'karnokHourglass':
      return 'Once a fight, when the last hero standing would fall, the battle turns back 6 seconds.';
    case 'lichPhylactery':
      return 'A hero that falls fights on as a shade for 8 s: it cannot be hurt and strikes at 60%. With Undead 4, until the wave ends or the last living hero falls.';
    case 'firstCrown':
      return 'The first two spells that cost mana each fight cost none, and are ready again at once.';
    case 'gravesong':
      return `A hero who fells a foe heals ${pct(v('heal'))} of its health (every other hero standing ${pct(v('all'))}) and gains +${pct(v('per'))} attack for the fight, up to +${pct(v('max'))}.`;
  }
}
