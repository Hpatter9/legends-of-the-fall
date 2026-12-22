// BUILDING-LOOKS (docs/notes/building-looks.md, the owner's ask): a building on the Castle map can be shown in any look it has had, each of
// its earlier levels' pictures, and the keep in any of the stages it has stood at. An earlier look is bought once with crowns and kept for
// ever; the latest is always free. Looks only: levels, rooms, the castle's rank and the wall never read any of this.
// Pure rules: no DOM, no randomness.

import { chapelLevel, siteLevel, siteTop, type SiteId } from './castle';
import { FIXED_SITES, KEEP_STAGES, MAP_SITES, castleRank, castleTopRank, keepLookOf, lookOf, type KeepMeta } from './keepMap';

/** What can be dressed: the buildings on the plots, and the keep itself. */
export type DressId = SiteId | 'keep';
export const DRESS_IDS: readonly DressId[] = ['keep', ...MAP_SITES.filter((id) => !FIXED_SITES.includes(id))];

/** A look chosen in place of the latest: which, and the latest there was when it was chosen. */
interface Worn {
  look: number;
  at: number;
}
/** The save's record: the earlier looks bought, and the ones on show. Nothing bought and nothing chosen is no record at all. */
export interface CastleLooks {
  own: Partial<Record<DressId, number[]>>;
  on: Partial<Record<DressId, Worn>>;
}

/** The slice of the save these rules read and change. */
export interface LooksMeta extends KeepMeta {
  crowns: number;
  looks?: CastleLooks;
}

/** How many looks a thing has in all. */
export const looksIn = (id: DressId): number => (id === 'keep' ? KEEP_STAGES : siteTop(id));

/** The look its level gives now (0 its first), or -1 for a building that does not stand. */
export function latestLook(m: KeepMeta, id: DressId): number {
  if (id === 'keep') return keepLookOf(castleRank(m), castleTopRank());
  const level = id === 'chapel' ? chapelLevel(m) : siteLevel(m.castle, id);
  return level > 0 ? lookOf(level, siteTop(id)) : -1;
}

/** Whether a look is the player's to show: the latest always, an earlier one once bought. */
export const ownsLook = (m: LooksMeta, id: DressId, look: number): boolean => {
  const latest = latestLook(m, id);
  return look >= 0 && (look === latest || (look < latest && !!m.looks?.own[id]?.includes(look)));
};

/** The look a thing is shown in. A chosen look stands until its building's next one comes: an upgrade shows the new look, as it always
 *  has, and the old choice is there to be chosen again. */
export function shownLook(m: LooksMeta, id: DressId): number {
  const latest = latestLook(m, id);
  const w = m.looks?.on[id];
  return w && w.at === latest && w.look < latest && ownsLook(m, id, w.look) ? w.look : latest;
}

/** What an earlier look costs, once: a building's first 8,000 crowns and 4,000 more for each after it; the keep's 40,000 and 20,000. All of
 *  them are about a million, which a year-old save earns in six or seven weeks (docs/notes/building-looks.md). */
export const lookPrice = (id: DressId, look: number): number => (id === 'keep' ? 40_000 + 20_000 * look : 8_000 + 4_000 * look);

/** Every earlier look there is to buy, and what they cost together (for the note and its test). */
export const looksTotal = (): { n: number; crowns: number } =>
  DRESS_IDS.reduce((t, id) => {
    for (let i = 0; i < looksIn(id) - 1; i++) { t.n++; t.crowns += lookPrice(id, i); }
    return t;
  }, { n: 0, crowns: 0 });

/** Show a look the player has. False (and nothing changed) for one that is not theirs. */
export function wearLook(m: LooksMeta, id: DressId, look: number): boolean {
  if (!ownsLook(m, id, look)) return false;
  const latest = latestLook(m, id);
  if (look === latest) {
    if (m.looks) delete m.looks.on[id];
  } else (m.looks ??= { own: {}, on: {} }).on[id] = { look, at: latest };
  return true;
}

/** Buy an earlier look and show it. False (and nothing changed) for one not had yet, one already owned, or too few crowns. */
export function buyLook(m: LooksMeta, id: DressId, look: number): boolean {
  if (!Number.isInteger(look) || look < 0 || look >= latestLook(m, id) || ownsLook(m, id, look)) return false;
  const price = lookPrice(id, look);
  if (!(m.crowns >= price)) return false;
  m.crowns -= price;
  const own = (m.looks ??= { own: {}, on: {} }).own;
  own[id] = [...(own[id] ?? []), look].sort((a, b) => a - b);
  return wearLook(m, id, look);
}

/** The record read from a save: unknown names and looks that are none are dropped; a save from before, or one with nothing in it, has none. */
export function readLooks(raw: unknown): CastleLooks | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { own, on } = raw as { own?: Record<string, unknown>; on?: Record<string, unknown> };
  const out: CastleLooks = { own: {}, on: {} };
  for (const id of DRESS_IDS) {
    const good = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < looksIn(id);
    const list = own?.[id];
    if (Array.isArray(list)) {
      const have = [...new Set(list.filter(good))].sort((a, b) => a - b);
      if (have.length) out.own[id] = have;
    }
    const w = on?.[id] as Partial<Worn> | undefined;
    if (w && typeof w === 'object' && good(w.look) && good(w.at) && out.own[id]?.includes(w.look)) out.on[id] = { look: w.look, at: w.at };
  }
  return Object.keys(out.own).length ? out : undefined;
}
