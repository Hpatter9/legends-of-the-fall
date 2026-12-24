// QUIET-NOTICES (the owner: "when new spells are unlocked by upgrading the spell tower, it shouldn't have a popup for each spell, maybe just
// one saying new tier unlocked or something. also i dont want those popups or the construction popup to happen during a run, only when
// getting back to the main menu"; docs/notes/quiet-notices.md). The notices owed to the player for things that came about on their own:
// spells learnt (one card for all of them, by the Mage Tower's tier), a building finished, a gate building's first stand. Each is owed
// here first, kept in a small queue on the device (`legends.notices`, so a notice owed when the app is closed mid-run is not lost), and
// shown only on the main menus, one at a time, a beat after the page settles, never over a card, a film or the coach. Pure: no Pixi, no
// DOM; the storage is handed in.

import type { BuildSite } from './sim/castle';
import type { GateFeature } from './sim/castleGates';
import type { SpellId } from './sim/spells';
import { TOWER_SPELLS } from './sim/spellSources';
import type { WaystonePay } from './sim/road';

/** The spells one tier of the Mage Tower taught (`tier` 0: spells taught some other way, a milestone). */
export interface SpellTier {
  tier: number;
  spells: SpellId[];
}

/** A notice owed. */
export type Notice =
  | { kind: 'spells'; tiers: SpellTier[] }
  | { kind: 'built'; site: BuildSite; level: number }
  | { kind: 'gate'; feature: GateFeature }
  // (LONG-ROAD: the Long Road has opened, at 15 army stars: told once, on the main menus)
  | { kind: 'road' }
  // (LONG-ROAD 3: a relic given as the camp opened, a Unique's feat (Gravesong for an old save): its reveal, one card at a time)
  | { kind: 'relics' }
  // (LONG-ROAD 5: the waystones a run passed without stopping, and what each paid: one card at the camp for them all)
  | { kind: 'waystones'; pays: WaystonePay[] }
  // (FILM-WIRE-2: the keep rose a stage: its film, then the Castle's map where the film ends, before the building's card)
  | { kind: 'keepFilm'; stage: number }
  // (FILM-WIRE-2: a save already past all nine armies when the ending came: its card, with Watch, once)
  | { kind: 'ending' }
  // (LIVES-KEPT: a run whose last fight was lost as the page closed: that it has ended, once)
  | { kind: 'fallen'; label: string }
  // (a piece of an Eidolon's chain found while an auto-replay ran, which stops for no card: its cards, once the replay is over)
  | { kind: 'found'; chain: string; part: number };

/** Where the notices are kept on the device. */
export const NOTICE_KEY = 'legends.notices';
/** The beat after the main menus settle (or a notice closes) before the next one shows (ms). */
export const NOTICE_BEAT_MS = 650;
/** How often a notice waiting on the main menus looks again for a clear moment (ms). */
export const NOTICE_POLL_MS = 400;

/** What the page is doing, as the hold rule needs it. */
export interface NoticeScreen {
  /** The main menus (the camp, the Castle and their pages) are showing: no run's screen (its march, deploy, fight or result). */
  menus: boolean;
  /** A card, sheet, film, reveal or Settings is up. */
  cardUp: boolean;
  /** The coach's card or pointer is up. */
  coachUp: boolean;
}

/** QUIET-NOTICES' rule: a notice shows only on the main menus with nothing over them. In a run (from its march to its last card closing)
 *  it is held. */
export const mayShowNotice = (s: NoticeScreen): boolean => s.menus && !s.cardUp && !s.coachUp;

/** The Mage Tower tier that teaches a spell (0 when no tier does). */
export const tierOf = (id: SpellId): number => TOWER_SPELLS[id] ?? 0;

/** Spells learnt, sorted into their tiers (lowest first; each tier's spells in the order given). */
export function tiersOf(ids: readonly SpellId[]): SpellTier[] {
  const out: SpellTier[] = [];
  for (const id of ids) {
    const t = tierOf(id);
    let row = out.find((r) => r.tier === t);
    if (!row) out.push((row = { tier: t, spells: [] }));
    if (!row.spells.includes(id)) row.spells.push(id);
  }
  return out.sort((a, b) => a.tier - b.tier);
}

/** Owe spells learnt: they join the one spells notice already owed (its tiers merged), or start one. Never a notice a spell.
 *  Returns the queue (changed in place). */
export function oweSpells(q: Notice[], ids: readonly SpellId[]): Notice[] {
  // (FIRST-HOUR-4: the Mage Tower's own card is owed, as it first stands: it says the king can learn spells and leads to them, so the first
  //  tier has no second card behind it)
  if (!ids.length || q.some((n) => n.kind === 'gate' && n.feature === 'spells')) return q;
  const have = q.find((n): n is Extract<Notice, { kind: 'spells' }> => n.kind === 'spells');
  if (!have) {
    q.push({ kind: 'spells', tiers: tiersOf(ids) });
    return q;
  }
  have.tiers = tiersOf([...have.tiers.flatMap((t) => t.spells), ...ids]);
  return q;
}

/** Owe a building finished: a later level of the same building replaces the earlier one owed (one card says where it stands now).
 *  A Mage Tower level that taught spells is told by the spells' card, which names the tier, so it owes no card of its own. */
export function oweBuilt(q: Notice[], site: BuildSite, level: number, taught = false): Notice[] {
  if (site === 'mageTower' && taught) return q;
  const have = q.find((n): n is Extract<Notice, { kind: 'built' }> => n.kind === 'built' && n.site === site);
  if (have) have.level = Math.max(have.level, level);
  else q.push({ kind: 'built', site, level });
  return q;
}

/** Owe a gate building's first stand (its own card, `gateCard.ts`), once. */
export function oweGate(q: Notice[], feature: GateFeature): Notice[] {
  if (!q.some((n) => n.kind === 'gate' && n.feature === feature)) q.push({ kind: 'gate', feature });
  return q;
}

/** Owe the Long Road's opening (`roadView.ts` `showRoadOpen`), once. */
export function oweRoad(q: Notice[]): Notice[] {
  if (!q.some((n) => n.kind === 'road')) q.push({ kind: 'road' });
  return q;
}

/** FILM-WIRE-2: owe the keep's film for the stage it rose to (a later stage owed replaces an earlier one not yet shown). */
export function oweKeepFilm(q: Notice[], stage: number): Notice[] {
  const i = q.findIndex((n) => n.kind === 'keepFilm');
  if (i >= 0) q.splice(i, 1);
  q.push({ kind: 'keepFilm', stage });
  return q;
}

/** FILM-WIRE-2: owe the ending's card to a save already past all nine armies, once. */
export function oweEnding(q: Notice[]): Notice[] {
  if (!q.some((n) => n.kind === 'ending')) q.push({ kind: 'ending' });
  return q;
}

/** LIVES-KEPT: owe the word that a run ended with its page closed (`label`: the run and its wave). */
export function oweFallen(q: Notice[], label: string): Notice[] {
  if (!q.some((n) => n.kind === 'fallen' && n.label === label)) q.push({ kind: 'fallen', label });
  return q;
}

/** LONG-ROAD 3: owe the reveal of the relics given as the camp opened (`reliquaryView.ts` `revealRelics` shows every one unseen), once. */
export function oweRelics(q: Notice[]): Notice[] {
  if (!q.some((n) => n.kind === 'relics')) q.push({ kind: 'relics' });
  return q;
}

/** LONG-ROAD 5: owe a waystone passed mid-run (the run walks straight on: `roadView.ts` `showWaystones` tells them at the camp). A waystone
 *  owed already is told once, with its latest pay. */
export function oweWaystone(q: Notice[], pay: WaystonePay): Notice[] {
  const have = q.find((n): n is Extract<Notice, { kind: 'waystones' }> => n.kind === 'waystones');
  if (!have) q.push({ kind: 'waystones', pays: [pay] });
  else have.pays = [...have.pays.filter((p) => p.n !== pay.n), pay].sort((a, b) => a.n - b.n);
  return q;
}

/** A chain's pieces were found under an auto-replay: each owed once, in the order they were found. */
export function oweFound(q: Notice[], found: readonly { chain: string; part: number }[]): Notice[] {
  for (const f of found) if (!q.some((n) => n.kind === 'found' && n.chain === f.chain && n.part === f.part)) q.push({ kind: 'found', chain: f.chain, part: f.part });
  return q;
}

/** The order they are shown in: a run that ended unseen before any (LIVES-KEPT), the keep's film first (FILM-WIRE-2: the building's card follows it over the map), the ending's card, a gate's card (what a building opened), then the road's opening, the waystones passed, a relic's
 *  reveal, the spells, then the buildings finished. */
const RANK: Readonly<Record<Notice['kind'], number>> = { fallen: -3, keepFilm: -2, ending: -1, gate: 0, road: 1, waystones: 2, relics: 3, found: 3.5, spells: 4, built: 5 };
/** The next notice to show, or undefined. */
export const nextNotice = (q: readonly Notice[]): Notice | undefined => [...q].sort((a, b) => RANK[a.kind] - RANK[b.kind])[0];

/** The same notice (for taking one shown off the queue). */
export const sameNotice = (a: Notice, b: Notice): boolean =>
  a.kind === b.kind && (a.kind === 'spells' || a.kind === 'road' || a.kind === 'relics' || a.kind === 'waystones' || a.kind === 'keepFilm' || a.kind === 'ending' || (a.kind === 'found' ? a.chain === (b as typeof a).chain && a.part === (b as typeof a).part : a.kind === 'fallen' ? a.label === (b as typeof a).label : a.kind === 'built' ? a.site === (b as typeof a).site : a.feature === (b as Extract<Notice, { kind: 'gate' }>).feature));

/** The queue less one notice. */
export const dropNotice = (q: readonly Notice[], n: Notice): Notice[] => q.filter((x) => !sameNotice(x, n));

/** FIX-FIRST-HOUR: the spells' notice as this save may read it: only the spells its own kings can learn (`mine`: the spells of the schools
 *  of the rulers it holds). A Mage Tower level opens a tier of every school at once, and the card told a new player with one king of
 *  "15 new spells to learn on the Spells page", where that king's tree held two of them. Null when none of them is this save's. */
export function spellsOfMine(n: Extract<Notice, { kind: 'spells' }>, mine: ReadonlySet<string>): Extract<Notice, { kind: 'spells' }> | null {
  const tiers = n.tiers.map((t) => ({ tier: t.tier, spells: t.spells.filter((id) => mine.has(id)) })).filter((t) => t.spells.length);
  return tiers.length ? { kind: 'spells', tiers } : null;
}

/** What the save has done with what a notice tells of. */
export interface NewsUse {
  /** A spell has been cast by hand. */
  cast: boolean;
  /** Whether a spell has been learnt in the king's tree. */
  learnt: (id: SpellId) => boolean;
}

/**
 * SECOND-HOUR (docs/notes/second-hour.md): a notice as it is still news, or null once it is not: what it tells of has been used. "The Mage
 * Tower stands: the king can learn spells and cast them" came two runs after the spells were first cast; the card of a spell tier leaves out
 * the spells learnt since, and is dropped when none is left.
 */
export function stillNews(n: Notice, use: NewsUse): Notice | null {
  if (n.kind === 'gate') return n.feature === 'spells' && use.cast ? null : n;
  if (n.kind !== 'spells') return n;
  const tiers = n.tiers.map((t) => ({ tier: t.tier, spells: t.spells.filter((id) => !use.learnt(id)) })).filter((t) => t.spells.length);
  return tiers.length ? { kind: 'spells', tiers } : null;
}

/** The one line said as a building is finished in the middle of a run, where the run's news is said (its card waits for the camp). `taught`:
 *  how many spells the Mage Tower's level opened for this king. */
export function builtLine(name: string, site: BuildSite, level: number, taught: number): string {
  if (site === 'mageTower' && level === 1) return 'The Mage Tower stands. The king can cast his spells.';
  const stands = level > 1 ? `${name} raised to level ${level}.` : `The ${name} stands.`;
  return taught > 0 ? `${stands} ${taught === 1 ? 'A new spell waits' : `${taught} new spells wait`} on the Spells tab.` : stands;
}

/** The words of the spells' card: its title, and a tier's label. */
export function spellsWords(n: Extract<Notice, { kind: 'spells' }>): { title: string; sub: string; count: number } {
  const count = n.tiers.reduce((s, t) => s + t.spells.length, 0);
  const tiers = n.tiers.filter((t) => t.tier > 0);
  const title = tiers.length > 1 ? 'New spell tiers unlocked' : tiers.length ? 'New spell tier unlocked' : count === 1 ? 'New spell learnt' : 'New spells learnt';
  const sub = `${count} new spell${count === 1 ? '' : 's'} to learn on the Spells page`;
  return { title, sub, count };
}
/** A tier's label on the card ("Tier 3 · Mage Tower level 3"; "Other spells" for those no tier taught). */
export const tierLabel = (t: SpellTier): string => (t.tier > 0 ? `Tier ${t.tier} · Mage Tower level ${t.tier}` : 'Other spells');

/** Read the queue kept on the device (empty when missing or not sane). */
export function readNotices(store: Pick<Storage, 'getItem'> | undefined): Notice[] {
  try {
    const raw = store?.getItem(NOTICE_KEY);
    if (!raw) return [];
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(saneNotice) : [];
  } catch {
    return [];
  }
}
/** Keep the queue on the device (removed when empty). */
export function writeNotices(store: Pick<Storage, 'setItem' | 'removeItem'> | undefined, q: readonly Notice[]): void {
  try {
    if (q.length) store?.setItem(NOTICE_KEY, JSON.stringify(q));
    else store?.removeItem(NOTICE_KEY);
  } catch {
    // (a full or blocked storage: the notices still show this session)
  }
}

function saneNotice(v: unknown): v is Notice {
  if (!v || typeof v !== 'object') return false;
  const n = v as Record<string, unknown>;
  if (n.kind === 'spells') return Array.isArray(n.tiers) && n.tiers.every((t) => t && typeof t.tier === 'number' && Array.isArray(t.spells) && t.spells.every((s: unknown) => typeof s === 'string'));
  if (n.kind === 'built') return typeof n.site === 'string' && typeof n.level === 'number';
  if (n.kind === 'gate') return typeof n.feature === 'string';
  if (n.kind === 'keepFilm') return typeof n.stage === 'number';
  if (n.kind === 'ending') return true;
  if (n.kind === 'found') return typeof n.chain === 'string' && typeof n.part === 'number';
  if (n.kind === 'fallen') return typeof n.label === 'string';
  if (n.kind === 'road' || n.kind === 'relics') return true;
  if (n.kind === 'waystones') return Array.isArray(n.pays) && n.pays.length > 0 && n.pays.every((p: unknown) => !!p && typeof p === 'object' && typeof (p as WaystonePay).n === 'number' && !!(p as WaystonePay).reward && typeof (p as WaystonePay).reward === 'object');
  return false;
}
