// Collecting heroes by shards. A hero not yet owned is gathered shard by shard (`Meta.unlock`, apart from the rank shards in
// `Meta.shards`) and joins, at rank 0, once it has `unlockNeed` of them; a hero owned takes rank shards as before. Using a
// summoning stone is the only way to a shard (`pullOnce` in `meta.ts`, through `giveShards`); the pull's draw is `drawKind`. Pure rules: no Pixi, no DOM.

import { Rng } from './rng';
import { OVERFLOW_CROWNS, SHARD_CAP } from './awakenRules';
import type { Meta } from './meta';
import { DUPLICATE_SHARDS, isContent, pityAt, PULL_HEROES, unlockNeed } from './unlockRules';
import { isMythic } from './mythicRules';

export { DUPLICATE_SHARDS };

const PITY_SALT = 0x9a17e;

export const owns = (m: Meta, kind: string): boolean => m.unlocked.includes(kind);
/** How many pullable heroes the save owns (the number the shards needed rise with). */
export const ownedCount = (m: Meta): number => PULL_HEROES.filter((k) => owns(m, k)).length;
/** The shards a hero not owned needs to join now. */
export const needOf = (m: Meta): number => unlockNeed(ownedCount(m));
/** Unlock shards held towards a hero not yet owned (none once it has joined: they are spent on joining, and a hero owned never shows a bar). */
export const haveOf = (m: Meta, kind: string): number => (owns(m, kind) ? 0 : m.unlock?.[kind] ?? 0);
/** The heroes still to collect by shards. */
export const toCollect = (m: Meta): string[] => PULL_HEROES.filter((k) => !owns(m, k));

/** The hero not owned that is closest to joining (most shards; the first of equals in roster order, or `rng`'s pick among them). Undefined when all are owned. */
export function closest(m: Meta, rng?: Rng): string | undefined {
  const best = closestTied(m);
  return rng ? rng.pick(best) : best[0];
}

/** IAP (the odds table, docs/notes/iap.md): every hero not owned tied for the most shards, in roster order (empty when all are owned). */
export function closestTied(m: Meta): string[] {
  const left = toCollect(m);
  const top = Math.max(0, ...left.map((k) => haveOf(m, k)));
  return left.filter((k) => haveOf(m, k) === top);
}

/** BATTLE-POLISH (docs/notes/battle-polish.md): the heroes begun (some shards, not yet joined), the nearest to joining first (equals in
 *  roster order), at most `n`: the Summoning screen's short row above the collection. */
export function nearestBegun(m: Meta, n = 5): string[] {
  return toCollect(m)
    .filter((k) => haveOf(m, k) > 0)
    .map((k, i) => ({ k, i, have: haveOf(m, k) }))
    .sort((a, b) => b.have - a.have || a.i - b.i)
    .slice(0, n)
    .map((x) => x.k);
}

/** What a gift of shards did. */
export interface Given {
  kind: string;
  /** Unlock shards added (the hero was not owned), and rank shards added (it was). */
  unlock: number;
  rank: number;
  /** The hero joined with this gift. */
  joined: boolean;
  /** Crowns instead, once a hero owned has nothing left to buy with shards. */
  crowns: number;
  /** The unlock bar after the gift (have of need), when the hero was not owned. */
  have: number;
  need: number;
}

/** Give `n` shards of a hero: unlock shards if it is not owned (it joins at its threshold, rank 0), rank shards if it is. A content hero not owned gets nothing (it joins on its milestone). */
export function giveShards(m: Meta, kind: string, n: number): Given {
  const out: Given = { kind, unlock: 0, rank: 0, joined: false, crowns: 0, have: 0, need: 0 };
  if (owns(m, kind)) {
    for (let i = 0; i < n; i++) {
      if ((m.shards[kind] ?? 0) >= SHARD_CAP) {
        m.crowns += OVERFLOW_CROWNS;
        out.crowns += OVERFLOW_CROWNS;
      } else {
        m.shards[kind] = (m.shards[kind] ?? 0) + 1;
        out.rank++;
      }
    }
    return out;
  }
  if (isContent(kind)) return out;
  const need = needOf(m);
  const have = Math.min(need, haveOf(m, kind) + n);
  out.unlock = have - haveOf(m, kind);
  out.need = need;
  if (have >= need) {
    out.joined = true;
    out.have = need;
    m.unlocked.push(kind);
    delete m.unlock?.[kind];
  } else {
    out.have = have;
    (m.unlock ??= {})[kind] = have;
  }
  return out;
}

/** IAP (the odds table): whether the next pull is the pity's (its count of pulls without unlock shards has reached `pityAt`). With every hero owned there is none to steer to, and the even draw stands. */
export const pityDue = (m: Meta): boolean => (m.unlockDry ?? 0) + 1 >= pityAt(ownedCount(m)) && toCollect(m).length > 0;
/** IAP (the odds table): the heroes an even pull draws from, each as likely as any other: every pullable hero, and the content heroes owned (never a Mythic). */
export const drawPool = (m: Meta): string[] => [...PULL_HEROES, ...m.unlocked.filter((k) => isContent(k) && !isMythic(k))];

/** FIX-LATE-GAME: whether a raven can still bring something a hero uses: a plea from a hero not yet owned, or a renewed oath for one whose
 *  oaths still buy a rank, an awakening or a talent point (under `SHARD_CAP`). With neither, every raven comes home with crowns in tribute. */
export const ravensHelp = (m: Meta): boolean => drawPool(m).some((k) => !owns(m, k) || (m.shards[k] ?? 0) < SHARD_CAP);

/** The kind a pull draws: any pullable hero or owned content hero, each as likely as any other (FAIR-SUMMONS); every `PITY_PULLS` pulls without unlock shards, the hero closest to joining.
 *  A Mythic never comes from a pull, owned or not (docs/notes/mythic-heroes.md). */
export function drawKind(m: Meta, rng: Rng): { kind: string; pity: boolean } {
  const near = pityDue(m) ? closest(m, Rng.from(m.seed, PITY_SALT, m.pulls)) : undefined;
  if (near) return { kind: near, pity: true };
  const pool = drawPool(m);
  return { kind: pool[Math.min(pool.length - 1, Math.floor(rng.next() * pool.length))], pity: false };
}
