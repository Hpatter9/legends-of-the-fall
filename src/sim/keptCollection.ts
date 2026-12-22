// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's relic collection, kept between runs like the heroes. A relic is unlocked by its
// shards and ranked up from I to V by more of them (on their own, as they come in); past rank V a shard turns into crowns. The three Uniques
// come whole, each from its feat. Three of the unlocked relics are set in the War Council's sockets, and a run carries them with their ranks
// (`loadoutOf`, snapshotted as it starts).
//
// Where the shards come from: the army chests and the Daily's chest (`chestRelics`), Hester's Relic shelf (`relicShelf`), the caravan
// (`traderRelic`), an army's first clears (`firstClearRelic`), and the Relic Altar in the Sanctum (`altarPull`, a stone for two
// shards, with its own pity). Every draw is from its own side stream of the save's seed (or the chest's), so no other draw anywhere moves.
//
// A save from before has no collection: the first read gives it the three starting Commons, set in its sockets (`reliquaryOf`), so no one
// opens the War Council to an empty row. No save version changes.
//
// Pure: no Pixi, no DOM.

import type { Meta } from './meta';
import { mixSeed, Rng } from './rng';
import { featureOpen } from './castleGates';
import { KEPT, KEPT_IDS, KEPT_RELICS, isKeptId, RANK_MAX, ranksOf, SOCKETS, type KeptId, type KeptLoadout, type KeptRarity } from './keptRelics';

/** The collection in a save. */
export interface Reliquary {
  /** Each relic's rank: 1 to 5 once unlocked; missing is locked. */
  ranks: Partial<Record<KeptId, number>>;
  /** Shards held towards a relic's unlock or its next rank. */
  shards: Partial<Record<KeptId, number>>;
  /** The relics set in the sockets, by the socket (three places, an empty one null; all unlocked). */
  set: (KeptId | null)[];
  /** Pulls made at the Relic Altar (its stream's step, and its pity's count). */
  pulls: number;
  /** Draws made from the save's relic stream (chests, the shelf, the traders, the first clears). */
  draws: number;
  /** The relics whose unlock (or rank-up) the page has shown (its reveal plays once). */
  seen: Partial<Record<KeptId, number>>;
}

/** The relics every save starts with, unlocked and set. */
export const STARTER_RELICS: readonly KeptId[] = ['squireSignet', 'barracksQuilt', 'scribeInkwell'];

/** Shards to unlock a relic, by its rarity. */
export const UNLOCK_SHARDS: Readonly<Record<Exclude<KeptRarity, 'unique'>, number>> = { common: 3, rare: 6, epic: 10, legendary: 16 };
/** Shards to reach rank II, III, IV and V. */
export const RANK_SHARDS: Readonly<Record<Exclude<KeptRarity, 'unique'>, readonly number[]>> = {
  common: [3, 5, 8, 12],
  rare: [5, 8, 12, 18],
  epic: [8, 12, 18, 26],
  legendary: [12, 18, 26, 36],
};
/** What a shard past rank V is worth in crowns. */
export const OVER_CROWNS: Readonly<Record<Exclude<KeptRarity, 'unique'>, number>> = { common: 25, rare: 60, epic: 150, legendary: 400 };

/** The relic stream's salt, and the altar's. */
export const RELIC_SALT = 0x4e11c;
export const ALTAR_SALT = 0xa17a2;
const CHEST_SALT = 0xc4e11;
const SHELF_SALT = 0x5e1f2;

const fresh = (): Reliquary => ({ ranks: Object.fromEntries(STARTER_RELICS.map((id) => [id, 1])), shards: {}, set: [...STARTER_RELICS], pulls: 0, draws: 0, seen: Object.fromEntries(STARTER_RELICS.map((id) => [id, 1])) });

/** A save's collection, made (the three starting Commons) the first time it is asked for. */
export function reliquaryOf(m: Meta): Reliquary {
  return (m.reliquary ??= fresh());
}

/** A saved collection read with care: known relics, ranks and shards in bounds, the sockets only unlocked relics. */
export function readReliquary(raw: unknown): Reliquary | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<Reliquary>;
  const num = (x: unknown, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.floor(x))) : undefined);
  const out: Reliquary = { ranks: {}, shards: {}, set: [], pulls: num(r.pulls, 0, 1e9) ?? 0, draws: num(r.draws, 0, 1e9) ?? 0, seen: {} };
  for (const id of KEPT_IDS) {
    const rank = num(r.ranks?.[id], 1, ranksOf(id));
    if (rank) out.ranks[id] = rank;
    const sh = num(r.shards?.[id], 0, 1e6);
    if (sh) out.shards[id] = sh;
    const seen = num(r.seen?.[id], 1, ranksOf(id));
    if (seen) out.seen[id] = seen;
  }
  if (Array.isArray(r.set))
    for (const id of r.set.slice(0, SOCKETS)) out.set.push(typeof id === 'string' && isKeptId(id) && out.ranks[id] && !out.set.includes(id) ? id : null);
  return out;
}

export const rankOf = (m: Meta, id: KeptId): number => reliquaryOf(m).ranks[id] ?? 0;
export const owned = (m: Meta, id: KeptId): boolean => rankOf(m, id) > 0;

/** The shards a relic needs for its next step: to unlock, or to its next rank (none: a Unique, or at rank V). */
export function shardsNeed(id: KeptId, rank: number): number | undefined {
  const r = KEPT[id].rarity;
  if (r === 'unique') return undefined;
  if (rank <= 0) return UNLOCK_SHARDS[r];
  return rank >= RANK_MAX ? undefined : RANK_SHARDS[r][rank - 1];
}

/** FIX-PAID: a relic with no rank left to reach: its shards would all be paid back as crowns (`OVER_CROWNS`, less than any shelf's price), so
 *  no shelf sells them (`whyNotBuy`, `whyNotBuyFrom`). Read only: a save with no collection yet is not given one. */
export const relicFull = (m: Meta, id: KeptId): boolean => KEPT[id].rarity !== 'unique' && shardsNeed(id, m.reliquary?.ranks[id] ?? 0) === undefined;
/** Why such a bundle cannot be bought. */
export const RELIC_FULL = 'Already at its last rank';

/** What shards gave: the relic unlocked, the rank it reached, and crowns for the shards past rank V. */
export interface ShardGain {
  id: KeptId;
  n: number;
  /** The rank before and after (0 is locked). */
  from: number;
  to: number;
  crowns: number;
}

/** Add shards of a relic: they unlock it and rank it up on their own, as far as they reach; past rank V they become crowns. */
export function addShards(m: Meta, id: KeptId, n: number): ShardGain {
  const r = reliquaryOf(m);
  const from = r.ranks[id] ?? 0;
  const out: ShardGain = { id, n, from, to: from, crowns: 0 };
  const rarity = KEPT[id].rarity;
  if (rarity === 'unique' || n <= 0) return out;
  let have = (r.shards[id] ?? 0) + n;
  let rank = from;
  for (let need = shardsNeed(id, rank); need !== undefined && have >= need; need = shardsNeed(id, rank)) {
    have -= need;
    rank++;
  }
  if (rank >= RANK_MAX && have > 0) {
    out.crowns = have * OVER_CROWNS[rarity];
    m.crowns += out.crowns;
    have = 0;
  }
  if (have) r.shards[id] = have;
  else delete r.shards[id];
  if (rank) r.ranks[id] = rank;
  out.to = rank;
  return out;
}

/** What `n` more shards would do, nothing changed (a chest's peek shows what its open will): the rank they would take the relic to, and
 *  the crowns the shards past its highest rank would come to (`addShards`' own sums). */
export function shardsPeek(m: Meta, id: KeptId, n: number): { to: number; crowns: number } {
  // (read only: a save with no collection yet is not given one by a peek)
  const r = m.reliquary ?? fresh();
  let rank = r.ranks[id] ?? 0;
  const rarity = KEPT[id].rarity;
  if (rarity === 'unique' || n <= 0) return { to: rank, crowns: 0 };
  let have = (r.shards[id] ?? 0) + n;
  for (let need = shardsNeed(id, rank); need !== undefined && have >= need; need = shardsNeed(id, rank)) {
    have -= need;
    rank++;
  }
  return { to: rank, crowns: rank >= RANK_MAX ? have * OVER_CROWNS[rarity] : 0 };
}
/** The rank `n` more shards would take a relic to, nothing changed. */
export const rankAfter = (m: Meta, id: KeptId, n: number): number => shardsPeek(m, id, n).to;

/** FIX-PAID: the words that go after a line naming a bundle of shards when some of them were past the relic's highest rank and came as
 *  crowns instead (a chest's line, the Found row, the altar's card); nothing when every shard counted. Before, the crowns were paid and
 *  nothing said so: the line still read "8 relic shards". */
export const overWords = (crowns: number): string => (crowns > 0 ? ` (past its highest rank: ${crowns} crowns instead)` : '');
/** FIX-PAID: what a bundle on sale would give of a relic already at its highest rank, for the stall's sheet (none below it). */
export function overWarning(m: Meta, id: KeptId, n: number): string {
  const at = m.reliquary?.ranks[id] ?? 0;
  const { crowns } = shardsPeek(m, id, n);
  if (!crowns) return '';
  return at >= RANK_MAX ? `It is at its highest rank: these shards would come to ${crowns} crowns instead.` : `Some of these shards are past its highest rank: they would come to ${crowns} crowns instead.`;
}

/** Give a Unique whole (its feat). False when it was already held. */
export function grantUnique(m: Meta, id: KeptId): boolean {
  const r = reliquaryOf(m);
  if (KEPT[id].rarity !== 'unique' || r.ranks[id]) return false;
  r.ranks[id] = 1;
  return true;
}

/** Set a relic in a socket (0 to 2); it leaves any other socket it was in. False when it is not unlocked. Null clears the socket. */
export function setRelic(m: Meta, slot: number, id: KeptId | null): boolean {
  const r = reliquaryOf(m);
  if (slot < 0 || slot >= SOCKETS) return false;
  if (id && !r.ranks[id]) return false;
  const set: (KeptId | null)[] = [0, 1, 2].map((i) => r.set[i] ?? null);
  if (id) for (let i = 0; i < SOCKETS; i++) if (set[i] === id) set[i] = null;
  set[slot] = id;
  r.set = set;
  return true;
}

/** The sockets as the page lays them: three places, each a relic or empty. */
export function socketsOf(m: Meta): (KeptId | null)[] {
  const set = reliquaryOf(m).set;
  return [0, 1, 2].map((i) => set[i] ?? null);
}

/** What a run carries: the set relics, at their ranks. None with the switch off. */
export function loadoutOf(m: Meta): KeptLoadout | undefined {
  // (CASTLE-GATES: the king carries none before the Reliquary stands)
  if (!KEPT_RELICS.on || !featureOpen(m, 'relics')) return undefined;
  const r = reliquaryOf(m);
  const load = r.set.filter((id): id is KeptId => !!id && !!r.ranks[id]).map((id) => ({ id, rank: r.ranks[id]! }));
  return load.length ? load : undefined;
}

// ---- drawing a relic -----------------------------------------------------------------------------------------------------

/** The odds of each rarity, as weights. */
export type Odds = Partial<Record<Exclude<KeptRarity, 'unique'>, number>>;

/** A relic of a rarity drawn by the odds. */
function drawOne(rng: Rng, odds: Odds): KeptId {
  const list = (Object.entries(odds) as [Exclude<KeptRarity, 'unique'>, number][]).filter(([, w]) => w > 0);
  const total = list.reduce((s, [, w]) => s + w, 0);
  let roll = rng.next() * total;
  let rarity = list[list.length - 1][0];
  for (const [r, w] of list) {
    if (roll < w) {
      rarity = r;
      break;
    }
    roll -= w;
  }
  const pool = KEPT_IDS.filter((id) => KEPT[id].rarity === rarity);
  return pool[rng.int(0, pool.length - 1)];
}

/** A bundle: `n` shards of one relic, drawn by the odds. */
export interface Bundle {
  id: KeptId;
  n: number;
}

/** The chests' bundles: how many shards, and the odds of the relic's rarity. */
export const CHEST_BUNDLES: Readonly<Record<'bronze' | 'silver' | 'gold' | 'mythic' | 'daily', { n: number; odds: Odds }>> = {
  bronze: { n: 3, odds: { common: 70, rare: 30 } },
  silver: { n: 5, odds: { rare: 70, epic: 25, legendary: 5 } },
  gold: { n: 8, odds: { rare: 50, epic: 40, legendary: 10 } },
  mythic: { n: 12, odds: { epic: 75, legendary: 25 } },
  daily: { n: 3, odds: { common: 70, rare: 30 } },
};

/** The Reliquary (the Armoury's plot and levels): a shard more in each chest's bundle at levels 2, 4 and 6, and a fifth bundle on Hester's
 *  Relic shelf from level 5. */
export const reliquaryShards = (level: number): number => (level >= 6 ? 3 : level >= 4 ? 2 : level >= 2 ? 1 : 0);
export const SHELF_EXTRA_LEVEL = 5;

/** What a chest holds of relics: a bundle (the Daily's a shard more for each bonus star, every chest's more by the Reliquary's level), from a
 *  side stream of its own seed, so its other rewards are as they were. None with the switch off. */
export function chestRelics(seed: number, kind: keyof typeof CHEST_BUNDLES, bonus = 0, reliquary = 0): Bundle | null {
  if (!KEPT_RELICS.on) return null;
  const b = CHEST_BUNDLES[kind];
  const rng = new Rng(mixSeed(seed, CHEST_SALT));
  return { id: drawOne(rng, b.odds), n: b.n + (kind === 'daily' ? bonus : 0) + reliquaryShards(reliquary) };
}

/** Each army's own relic: its first clear on each tier pays its shards. */
export const ARMY_RELIC: Readonly<Record<string, KeptId>> = {
  orcs: 'bloodWhetstone',
  undead: 'graveBell',
  beasts: 'kinshipCord',
  wildwood: 'lastLantern',
  labyrinth: 'runeLoupe',
  ogres: 'heraldHorn',
  infernal: 'weakCodex',
  yokai: 'astroLens',
  golems: 'spellCrown',
};
/** An army's first clear on a tier: its own relic's shards; on Legendary a Legendary's shards too (drawn from the chest's seed). */
export const FIRST_CLEAR_SHARDS = 6;
export const LEGEND_CLEAR_SHARDS = 8;
export function firstClearRelic(seed: number, army: string, tier: number, legendTier: number): Bundle[] {
  if (!KEPT_RELICS.on) return [];
  const own = ARMY_RELIC[army];
  const out: Bundle[] = own ? [{ id: own, n: FIRST_CLEAR_SHARDS }] : [];
  if (tier === legendTier) out.push({ id: drawOne(new Rng(mixSeed(seed, CHEST_SALT, 1)), { legendary: 1 }), n: LEGEND_CLEAR_SHARDS });
  return out;
}

/** Hester's Relic shelf: a bundle of each, the day's relic drawn from the day; the Epic at standing 2, the Legendary at 3. */
export const SHELF: readonly { rarity: Exclude<KeptRarity, 'unique'>; n: number; price: number; standing: 1 | 2 | 3 }[] = [
  { rarity: 'common', n: 3, price: 150, standing: 1 },
  { rarity: 'rare', n: 3, price: 400, standing: 1 },
  { rarity: 'epic', n: 3, price: 1200, standing: 2 },
  { rarity: 'legendary', n: 2, price: 3000, standing: 3 },
];
export function relicShelf(seed: number, day: number, reliquary = 0): (Bundle & { price: number; standing: 1 | 2 | 3; key: string })[] {
  if (!KEPT_RELICS.on) return [];
  const rng = new Rng(mixSeed(seed, SHELF_SALT, day));
  const out = SHELF.map((s) => ({ id: drawOne(rng, { [s.rarity]: 1 }), n: s.n, price: s.price, standing: s.standing, key: `relic:${s.rarity}` }));
  // (the Reliquary at level 5: a second Rare bundle, drawn after the rest so they are as they were)
  if (reliquary >= SHELF_EXTRA_LEVEL) out.push({ id: drawOne(rng, { rare: 1 }), n: SHELF[1].n, price: SHELF[1].price, standing: 1, key: 'relic:rare2' });
  return out;
}

/** The trader's relics: the caravan an Epic bundle a week. */
export const CARAVAN_RELIC = { n: 6, price: 2600 } as const;
export function traderRelic(seed: number, _trader: 'caravan', visit: number): (Bundle & { price: number }) | null {
  if (!KEPT_RELICS.on) return null;
  // (the 1 is the caravan's salt, as it was when the old Calamity's Gloaming Dealer, 2, sold here too)
  const rng = new Rng(mixSeed(seed, SHELF_SALT, 1, visit));
  return { id: drawOne(rng, { epic: 1 }), n: CARAVAN_RELIC.n, price: CARAVAN_RELIC.price };
}

// ---- the Relic Altar ----------------------------------------------------------------------------------------------------------

/** A pull: one summoning stone for two shards of a relic drawn by these odds; every `ALTAR_PITY`-th pull is a Legendary's. */
export const ALTAR_COST = 1;
export const ALTAR_SHARDS = 2;
export const ALTAR_ODDS: Odds = { common: 55, rare: 30, epic: 12, legendary: 3 };
export const ALTAR_PITY = 30;

/** Pulls until the altar's pity gives a Legendary's shards (1 is the next). */
export const pityIn = (m: Meta): number => ALTAR_PITY - (reliquaryOf(m).pulls % ALTAR_PITY);

/** FIX-PAID: whether every relic the altar can draw is at its last rank, so each pull's shards are all paid as crowns. */
export const altarSpent = (m: Meta): boolean => {
  const drawn = KEPT_IDS.filter((id) => (ALTAR_ODDS[KEPT[id].rarity as keyof Odds] ?? 0) > 0);
  return drawn.length > 0 && drawn.every((id) => relicFull(m, id));
};
/** FIX-PAID: the crowns a pull pays on average once the altar is spent: its shards at each rarity's rate by the rarity's chance, the
 *  `ALTAR_PITY`-th pull a Legendary's. */
export function altarSpentCrowns(): number {
  const total = Object.values(ALTAR_ODDS).reduce((a, w) => a + (w ?? 0), 0);
  const plain = (Object.entries(ALTAR_ODDS) as [Exclude<KeptRarity, 'unique'>, number][]).reduce((a, [r, w]) => a + (w / total) * OVER_CROWNS[r], 0);
  return (ALTAR_SHARDS * (plain * (ALTAR_PITY - 1) + OVER_CROWNS.legendary)) / ALTAR_PITY;
}
/** FIX-PAID: the altar's warning before a raven is sent, once it is spent; none before. */
export const altarSpentLine = (m: Meta): string | undefined =>
  altarSpent(m) ? `Every relic is at its last rank: a raven here now pays crowns instead, about ${Math.round(altarSpentCrowns())} a pull.` : undefined;

/** What a pull gave. */
export interface AltarPull extends ShardGain {
  pity: boolean;
}

/** Pull at the Relic Altar `times` times (stones allowing): each from the altar's own stream, its step the pulls made. */
export function altarPull(m: Meta, times = 1): AltarPull[] {
  const r = reliquaryOf(m);
  const out: AltarPull[] = [];
  for (let i = 0; i < times && (m.stones ?? 0) >= ALTAR_COST; i++) {
    m.stones = (m.stones ?? 0) - ALTAR_COST;
    r.pulls++;
    const pity = r.pulls % ALTAR_PITY === 0;
    const rng = new Rng(mixSeed(m.seed, ALTAR_SALT, r.pulls));
    const id = drawOne(rng, pity ? { legendary: 1 } : ALTAR_ODDS);
    out.push({ ...addShards(m, id, ALTAR_SHARDS), pity });
  }
  return out;
}

// ---- the feats (the Uniques) --------------------------------------------------------------------------------------------------

/** Each Unique's feat, read from the save. */
export interface Feats {
  /** The Undead Legion cleared on Legendary. */
  lichKing: boolean;
  /** All nine armies cleared. */
  allArmies: boolean;
  /** LONG-ROAD 3: Gravesong's legend recorded (won at the Long Road's sixth waystone, or found while the gear was kept). */
  gravesong?: boolean;
}
export const FEAT_RELIC: Readonly<Record<keyof Feats, KeptId>> = { lichKing: 'lichPhylactery', allArmies: 'firstCrown', gravesong: 'gravesong' };

/** Give each Unique whose feat is done and that is not yet held. Returns those given (the page reveals each). */
export function settleFeats(m: Meta, feats: Feats): KeptId[] {
  // (CASTLE-GATES: a feat done before the Reliquary stands gives its Unique once it is built)
  if (!KEPT_RELICS.on || !featureOpen(m, 'relics')) return [];
  const out: KeptId[] = [];
  for (const [k, id] of Object.entries(FEAT_RELIC) as [keyof Feats, KeptId][]) if (feats[k] && grantUnique(m, id)) out.push(id);
  return out;
}

/** The relics whose unlock or rank-up the page has not shown yet (and the rank to show). */
export function unseen(m: Meta): { id: KeptId; rank: number; from: number }[] {
  const r = reliquaryOf(m);
  return KEPT_IDS.filter((id) => (r.ranks[id] ?? 0) > (r.seen[id] ?? 0)).map((id) => ({ id, rank: r.ranks[id]!, from: r.seen[id] ?? 0 }));
}
export function markSeen(m: Meta, id: KeptId): void {
  const r = reliquaryOf(m);
  if (r.ranks[id]) r.seen[id] = r.ranks[id];
}

/** The collection's tally: how many held, of how many. */
export const heldCount = (m: Meta): number => KEPT_IDS.filter((id) => owned(m, id)).length;

/** CASTLE-GATES: the relic shards a save earned before the Reliquary stood (a first clear's own relic, the bosses' trophies), paid as it is
 *  first built. Returns what was paid (the page reveals each relic it unlocked or ranked up). */
export function payOwed(m: Meta): ShardGain[] {
  if (!featureOpen(m, 'relics') || !m.relicOwed?.length) return [];
  const out = m.relicOwed.map((x) => addShards(m, x.id, x.n));
  delete m.relicOwed;
  return out;
}
