// KING-FIRST 2 (docs/design/king-first.md section 6; docs/notes/king-first-2.md): the king's level. The save's crown levels up, one level for
// every king (the owner's yes: the level is shared, each king has its own tree), from waves won, the king's own casts that hit or helped, first
// clears and the Daily. Each level from the second gives a skill point, and each army's first Normal clear one more (the
// design's Renown); the tree that spends them is phase 3.
//
// Pure rules: no Pixi, no DOM, no randomness.

import { ARMIES, armyCleared } from './armies';
import type { Meta } from './meta';
import type { KingTree } from './kingTree';
import { SCHOOLS } from './schools';
import { SPELLS, TREE_RANK_MAX, type SpellId } from './spells';

/** The king's top level (the design: 30 at launch, 40 when the spells' splits come). */
export const KING_CAP = 30;

/** The XP from level `n` to `n + 1`: 30 n + 3 n^2.4 (33 at the first, about 1,050 at the tenth, 10,600 at the 29th; 100,700 to the cap). Fitted so a
 *  typical player (three runs by hand and ten auto-replays a day) is level 4 on day 1, 10 in a week and the cap in about four months. */
export const kingNeed = (n: number): number => Math.round(30 * n + 3 * n ** 2.4);

/** The XP that reaches each level: `KING_AT[n]` is the total for level n (1 at 0). */
export const KING_AT: readonly number[] = (() => {
  const out = [0, 0];
  for (let n = 1; n < KING_CAP; n++) out.push(out[n] + kingNeed(n));
  return out;
})();

/** The level this much XP reaches. */
export function levelOfXp(xp: number): number {
  let n = 1;
  while (n < KING_CAP && xp >= KING_AT[n + 1]) n++;
  return n;
}

/** The king's record in the save (`Meta.king`). */
export interface KingRecord {
  /** All the XP the crown has earned. */
  xp: number;
  /** The highest level whose rise has been told (the level-up's toast). */
  told?: number;
  /** KING-FIRST 3: each king's tree, by school (`kingTree.ts`). */
  trees?: Partial<Record<string, KingTree>>;
  /** KING-FIRST 3: points over the crown's own: an old save's spell marks, refunded. */
  bonus?: number;
  /** KING-FIRST 3: the week whose free full respec has been used. */
  freeWeek?: string;
  /** KING-FIRST 3: an old save's spellbook has been turned into its king's tree (`convertOld`). */
  converted?: true;
  /** FIX-PAID 2: what the old spellbook brought is marked free in the tree (`kingTree.ts` `healOld`: a save turned under the old rule, which
   *  counted it as points spent, is put right once). */
  freed?: true;
  /** KING-FIRST 4: the kings this save may rule as (`kingsOwned.ts`); empty while a new save has yet to choose its first. */
  owned?: string[];
  /** KING-FIRST 7: the save is settled under the king quests (`kingsOwned.ts`): an army cleared from now on opens its king's quest, which wins
   *  the king; a save from before owns every king whose army it had cleared already. */
  quests?: true;
  /** KING-FIRST 8: the spells whose learning has had its moment (the first time each is learnt; a respec and a learning again is quiet). */
  shown?: string[];
  /** KING-FIRST 9: each spell's casts by hand, counted as each wave settles (`spellPassives.ts`: they open its passives). */
  casts?: Partial<Record<string, number>>;
  /** KING-FIRST 9: the save has been settled for the passives (an old save credited the first passive's casts once). */
  pcasts?: true;
}

export const kingOf = (m: Pick<Meta, 'king'>): KingRecord => m.king ?? { xp: 0 };
export const kingLevel = (m: Pick<Meta, 'king'>): number => levelOfXp(kingOf(m).xp);

/** The XP within the level the king stands at, and what the next costs (none at the cap). */
export function kingProgress(m: Pick<Meta, 'king'>): { level: number; into: number; need: number } {
  const xp = kingOf(m).xp;
  const level = levelOfXp(xp);
  if (level >= KING_CAP) return { level, into: 0, need: 0 };
  return { level, into: xp - KING_AT[level], need: kingNeed(level) };
}

/** The skill points the crown holds in all: one a level from the second, and one for each army's first Normal clear. */
export const kingPoints = (m: Pick<Meta, 'king' | 'armies'>): number => kingLevel(m) - 1 + ARMIES.filter((a) => armyCleared(m as Meta, a.id)).length;

/* -------------------------------------------------------------- what pays XP */

/** A wave won by hand: 4, times the tier (Normal 1, Hard 1.5, Elite 2, Legendary 2.5, Mythic 3), and a boss's wave five times that. */
export const WAVE_XP = 4;
export const TIER_XP: readonly number[] = [1, 1.5, 2, 2.5, 3];
export const BOSS_XP = 5;
/** An auto-replayed wave pays a third, and no cast XP: since AUTO-PLAY-CASTS it casts the king's spells, but they are the game's casts, not
 *  the player's, and casting well by hand stays the way to level the king (docs/notes/auto-play-casts.md). */
export const AUTO_SHARE = 1 / 3;
/** A cast of the king's that hit a foe or helped a hero pays this, at most `CASTS_PAID` a wave. */
export const CAST_XP = 1;
export const CASTS_PAID = 4;
/** The lumps: an army's first clear on Normal and on Hard, and the Daily's first clear of a date. */
export const FIRST_CLEAR_XP = 100;
export const HARD_CLEAR_XP = 150;
export const DAILY_XP = 50;

export interface WaveXp {
  won: boolean;
  /** The army tier (0 Normal to 4 Mythic); other modes count as Normal. */
  tier?: number;
  boss?: boolean;
  /** An auto-replay. */
  auto?: boolean;
  /** The king's casts in the wave that hit a foe or helped a hero. */
  casts?: number;
  /** The army's first clear on this tier came with this wave. */
  firstClear?: boolean;
}

/** The XP a fought wave pays the king. Nothing for a lost wave. */
export function waveXp(w: WaveXp): number {
  if (!w.won) return 0;
  const tier = TIER_XP[Math.max(0, Math.min(TIER_XP.length - 1, w.tier ?? 0))];
  let xp = WAVE_XP * tier * (w.boss ? BOSS_XP : 1);
  if (w.auto) xp *= AUTO_SHARE;
  else xp += CAST_XP * Math.min(CASTS_PAID, Math.max(0, w.casts ?? 0));
  if (w.firstClear) xp += (w.tier ?? 0) >= 1 ? HARD_CLEAR_XP : FIRST_CLEAR_XP;
  return Math.round(xp);
}

/** Add XP to the crown (up to the cap's total). Returns the levels it rose through (none when it did not rise). Changes `m`. */
export function gainKingXp(m: Pick<Meta, 'king'>, xp: number): number[] {
  if (!(xp > 0)) return [];
  const k = (m.king ??= { xp: 0 });
  const before = levelOfXp(k.xp);
  k.xp = Math.min(KING_AT[KING_CAP], Math.round(k.xp + xp));
  const after = levelOfXp(k.xp);
  const rose: number[] = [];
  for (let n = before + 1; n <= after; n++) rose.push(n);
  return rose;
}

/** The level-ups not yet told, told once: their lines ("King level 5 · a skill point earned"). Changes `m`. */
export function tellKing(m: Pick<Meta, 'king' | 'armies'>): string[] {
  const k = m.king;
  if (!k) return [];
  const level = levelOfXp(k.xp);
  const told = Math.max(1, k.told ?? 1);
  if (level <= told) return [];
  k.told = level;
  const n = level - told;
  // ("earned": the tree that spends them comes in phase 3; they are kept till then)
  return [`King level ${level} · ${n === 1 ? 'a skill point' : `${n} skill points`} earned`];
}

/** A saved king record made sane (a save from before has none: it starts at nothing, and `grantOldKing` gives it its due once). */
export function readKing(raw: unknown): KingRecord | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<KingRecord>;
  const xp = typeof r.xp === 'number' && Number.isFinite(r.xp) ? Math.max(0, Math.min(KING_AT[KING_CAP], Math.round(r.xp))) : 0;
  const told = typeof r.told === 'number' && Number.isFinite(r.told) ? Math.max(1, Math.min(KING_CAP, Math.floor(r.told))) : undefined;
  const trees = readTrees(r.trees);
  const bonus = typeof r.bonus === 'number' && r.bonus > 0 ? Math.min(99, Math.floor(r.bonus)) : 0;
  return { xp, ...(told ? { told } : {}), ...(trees ? { trees } : {}), ...(bonus ? { bonus } : {}), ...(typeof r.freeWeek === 'string' ? { freeWeek: r.freeWeek } : {}), ...(r.converted ? { converted: true as const } : {}), ...(r.freed ? { freed: true as const } : {}), ...(Array.isArray(r.owned) ? { owned: [...new Set(r.owned.filter((x): x is string => typeof x === 'string' && x in SCHOOLS))] } : {}), ...(r.quests ? { quests: true as const } : {}), ...(Array.isArray(r.shown) ? { shown: [...new Set(r.shown.filter((x): x is string => typeof x === 'string'))].slice(0, 200) } : {}), ...readCasts(r.casts), ...(r.pcasts ? { pcasts: true as const } : {}) };
}

/* -------------------------------------------------------------- an old save's due */

/** The level an old save is granted at most for what it did before the king had levels (the owner's yes: up to 20). */
export const OLD_CAP = 20;
/** What an old save's progress is worth: each army cleared pays its first clear and its fifteen waves by hand (as the pace model counts a
 *  clear), each harder tier cleared its lump and its waves, and each further clear (a replay, by hand or auto) `REPLAY_XP`. */
export const REPLAY_XP = 60;
export function oldKingXp(m: Pick<Meta, 'armies'>): number {
  let xp = 0;
  for (const a of ARMIES) {
    const rec = m.armies?.[a.id];
    if (!rec) continue;
    if (armyCleared(m as Meta, a.id)) xp += FIRST_CLEAR_XP + 14 * (WAVE_XP + 2) + WAVE_XP * BOSS_XP;
    for (const [tier, t] of Object.entries(rec.hard ?? {})) {
      const n = Number(tier);
      if (t.clears > 0) xp += HARD_CLEAR_XP + 15 * WAVE_XP * (TIER_XP[n] ?? 1) * 3 + (t.clears - 1) * REPLAY_XP;
    }
    if ((rec.clears ?? 0) > 1) xp += (rec.clears - 1) * REPLAY_XP;
  }
  return Math.min(KING_AT[OLD_CAP], Math.round(xp));
}

/** A save from before the king's levels: its record, granted once from its progress (told at once, so no toast floods the first load). */
export function grantOldKing(m: Pick<Meta, 'king' | 'armies'>): void {
  if (m.king) return;
  const xp = oldKingXp(m);
  m.king = { xp, told: levelOfXp(xp) };
}

/** Saved trees made sane: a school's own spells only, ranks 1 to 5, the slots learnt and three at most. */
/** KING-FIRST 9: the casts by spell, whole numbers on real spells. */
function readCasts(raw: unknown): { casts?: Partial<Record<string, number>> } {
  if (!raw || typeof raw !== 'object') return {};
  const casts: Partial<Record<string, number>> = {};
  for (const [id, n] of Object.entries(raw as Record<string, unknown>)) if (id in SPELLS && typeof n === 'number' && n > 0 && Number.isFinite(n)) casts[id] = Math.min(99999, Math.floor(n));
  return Object.keys(casts).length ? { casts } : {};
}

function readTrees(raw: unknown): Partial<Record<string, KingTree>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<Record<string, KingTree>> = {};
  for (const [school, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!(school in SCHOOLS) || !v || typeof v !== 'object') continue;
    const t = v as Partial<KingTree>;
    const own = SCHOOLS[school as keyof typeof SCHOOLS].spells;
    const nodes: KingTree['nodes'] = {};
    for (const [id, n] of Object.entries(t.nodes ?? {})) {
      if (!own.includes(id as SpellId) || !SPELLS[id as SpellId] || !n || typeof n !== 'object') continue;
      const r = Math.max(1, Math.min(TREE_RANK_MAX, Math.floor(Number((n as { r?: unknown }).r) || 1)));
      nodes[id as SpellId] = { r, ...((n as { e?: unknown }).e ? { e: true as const } : {}), ...((n as { s?: unknown }).s === 'a' || (n as { s?: unknown }).s === 'b' ? { s: (n as { s: 'a' | 'b' }).s } : {}), ...([1, 2, 3].includes((n as { p?: unknown }).p as number) ? { p: (n as { p: 1 | 2 | 3 }).p } : {}),
        // (FIX-PAID 2: what an old save brought free: the spell, and its Enhancement while it has one)
        ...((n as { f?: unknown }).f ? { f: true as const } : {}), ...((n as { fe?: unknown }).fe && (n as { e?: unknown }).e ? { fe: true as const } : {}) };
    }
    const passives: Record<string, number> = {};
    for (const [id, r] of Object.entries(t.passives ?? {})) if (typeof r === 'number' && r > 0) passives[id] = Math.min(3, Math.floor(r));
    const slots = [...new Set((Array.isArray(t.slots) ? t.slots : []).filter((id): id is SpellId => typeof id === 'string' && !!nodes[id as SpellId]))].slice(0, 3);
    out[school] = { nodes, passives, slots, ...(typeof t.key === 'string' ? { key: t.key } : {}) };
  }
  return Object.keys(out).length ? out : undefined;
}
