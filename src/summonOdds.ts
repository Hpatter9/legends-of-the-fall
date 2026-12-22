// IAP (docs/notes/iap.md): the summoning's odds, as Google Play asks of random items bought with real money, directly or through a
// currency that can be bought. Every chance here is worked out from the sim's own tables and the very functions the draw uses
// (`pullOnce` in `sim/meta.ts`, `drawKind`, `drawPool`, `pityDue` and `closestTied` in `sim/unlock.ts`), never typed in, so the table
// cannot drift from the draw. The chest shop's chests are listed too (crowns can be bought). Pure: no Pixi, no DOM.

import type { Meta } from './sim/meta';
import { closest, closestTied, drawPool, haveOf, needOf, ownedCount, owns, pityDue, toCollect } from './sim/unlock';
import { LUCKY_ODDS, LUCKY_RANK_SHARDS, pityAt } from './sim/unlockRules';
import { heroClassLabel } from './sim/heroNames';
import { SHOP, type ShopKind } from './sim/chestShop';
import { TOME_DROPS, TOME_SIZES, type TomeSize } from './sim/tomes';
import { CHEST_BOOK_ODDS } from './sim/books';
import { CHEST_BUNDLES, OVER_CROWNS, reliquaryShards } from './sim/keptCollection';
import { RARITY_NAME } from './sim/keptRelics';
import { RELIC_SWAP_CROWNS } from './sim/armyStars';
import { featureOpen } from './sim/castleGates';
import { OVERFLOW_CROWNS } from './sim/awakenRules';
import { firstPullHero, WHOLE_UNTIL } from './sim/firstSummon';
import { oaths, ravens } from './ravenWords';

/** One outcome of a stone, with its chance (0 to 1). */
export interface StoneOutcome {
  /** The hero it lands on. */
  kind: string;
  /** 'whole': a lucky summon of a hero not owned (it joins at once). 'shard': one shard (an unlock shard if not owned, a rank shard if owned).
   *  'rank10': the lucky summon once every pullable hero is owned (`LUCKY_RANK_SHARDS` rank shards). */
  what: 'whole' | 'shard' | 'rank10';
  chance: number;
}

/** What the next stone can give this save, every outcome and its chance (they sum to 1). */
export interface StoneOdds {
  /** The lucky summon's chance (1 in `LUCKY_ODDS`; 1 while a new save's first ravens each bring a whole hero, `firstPullHero`). */
  lucky: number;
  /** FIX-PAID: a new save's first ravens: each brings a whole hero, as `pullOnce` has it, so the table says so and not 1 in `LUCKY_ODDS`. */
  whole?: boolean;
  /** The heroes a shard is drawn from now (the pool, or the pity's heroes when it is due). */
  shardFrom: string[];
  /** The pity is due: the next stone's shard is the hero closest to joining. */
  pity: boolean;
  outcomes: StoneOutcome[];
}

/** The odds of the next stone for `m`, from the draw's own rules. */
export function stoneOdds(m: Meta): StoneOdds {
  // (FIX-PAID: a guided new save's ravens each bring a whole hero until it has `WHOLE_UNTIL`; the sheet said 1 in 100 of a draw that is sure)
  const whole = firstPullHero(m) && toCollect(m).length > 0;
  const lucky = whole ? 1 : 1 / LUCKY_ODDS;
  const pity = pityDue(m);
  // (a shard, and the lucky roll with every hero owned, are both `drawKind`: the pity's tied heroes when it is due, else the even pool)
  const shardFrom = pity ? closestTied(m) : drawPool(m);
  const left = toCollect(m);
  const outcomes: StoneOutcome[] = [];
  if (left.length) for (const kind of left) outcomes.push({ kind, what: 'whole', chance: lucky / left.length });
  else for (const kind of shardFrom) outcomes.push({ kind, what: 'rank10', chance: lucky / shardFrom.length });
  if (lucky < 1) for (const kind of shardFrom) outcomes.push({ kind, what: 'shard', chance: (1 - lucky) / shardFrom.length });
  return { lucky, shardFrom, pity, outcomes, ...(whole ? { whole } : {}) };
}

/** A row of the odds sheet's hero list: a hero, the chance a stone gives it a shard, and the chance it is a whole hero (or ten rank shards). */
export interface HeroOddsRow {
  kind: string;
  name: string;
  owned: boolean;
  shard: number;
  lucky: number;
}

/** The stone's odds as one row a hero, in roster order of the outcomes (heroes with no chance left out). */
export function heroRows(m: Meta, o: StoneOdds = stoneOdds(m)): HeroOddsRow[] {
  const rows = new Map<string, HeroOddsRow>();
  for (const x of o.outcomes) {
    const r = rows.get(x.kind) ?? { kind: x.kind, name: heroClassLabel(x.kind), owned: owns(m, x.kind), shard: 0, lucky: 0 };
    if (x.what === 'shard') r.shard += x.chance;
    else r.lucky += x.chance;
    rows.set(x.kind, r);
  }
  return [...rows.values()];
}

/** A chance as a percentage for the sheet: up to three places, trailing noughts dropped ("1%", "1.8%", "0.02%"); a chance under 0.001% shows as "<0.001%". */
export function pct(p: number): string {
  if (p > 0 && p < 0.000_01) return '<0.001%';
  const s = (Math.round(p * 100_000) / 1000).toFixed(3).replace(/\.?0+$/, '');
  return `${s}%`;
}

/** One line of a chest's contents: what, and its chance (1 for certain). */
export interface ChestLine {
  what: string;
  chance: number;
}

/** A chest of the chest shop, its contents and their chances. */
export interface ChestOdds {
  kind: ShopKind;
  name: string;
  lines: ChestLine[];
}

const TOME_WORD: Record<TomeSize, string> = { small: 'small XP tome', medium: 'medium XP tome', large: 'large XP tome' };

/** The chest shop's three chests, from `SHOP`, `TOME_DROPS` and `CHEST_BOOK_ODDS`. */
export function chestOdds(): ChestOdds[] {
  return SHOP.map((c) => {
    const lines: ChestLine[] = [{ what: ravens(c.stones), chance: 1 }];
    for (const size of TOME_SIZES) {
      const d = TOME_DROPS[c.kind][size];
      if (d.n > 0) lines.push({ what: `${d.n} ${TOME_WORD[size]}${d.n === 1 ? '' : 's'}`, chance: 1 });
      if (d.extra > 0) lines.push({ what: `${d.n > 0 ? 'one more' : 'a'} ${TOME_WORD[size]}`, chance: d.extra });
    }
    const book = CHEST_BOOK_ODDS[c.kind] ?? 0;
    if (book > 0) lines.push({ what: 'a Rare skill book', chance: book });
    // (FIX-PAID: every chest's bundle of relic shards, and the chance of each rarity it is drawn at, from the draw's own table: the sheet
    //  left the one random prize of a chest out)
    const bundle = CHEST_BUNDLES[c.kind];
    const weights = Object.entries(bundle.odds) as [keyof typeof RARITY_NAME, number][];
    const total = weights.reduce((a, [, w]) => a + w, 0);
    lines.push({ what: `${bundle.n} relic shards of one relic`, chance: 1 });
    for (const [rarity, w] of weights) if (w > 0) lines.push({ what: `that relic ${RARITY_NAME[rarity]}`, chance: w / total });
    return { kind: c.kind, name: c.name, lines };
  });
}

/** FIX-PAID: a chest card's line for what it holds beside its ravens and tomes: this save's bundle of relic shards (the chest's own
 *  count and the Reliquary's extra, or the crowns they are paid as before the Reliquary stands, when no line names a relic) and the Rare
 *  skill book it may hold. Every number is the draw's own (`CHEST_BUNDLES`, `reliquaryShards`, `RELIC_SWAP_CROWNS`, `CHEST_BOOK_ODDS`). */
export function chestCardLine(m: Pick<Meta, 'castle' | 'gatesOpen'>, kind: ShopKind): string {
  const shards = CHEST_BUNDLES[kind].n + reliquaryShards(m.castle?.armoury ?? 0);
  const first = featureOpen(m, 'relics') ? `${shards} relic shards` : `${shards * RELIC_SWAP_CROWNS} crowns`;
  return (CHEST_BOOK_ODDS[kind] ?? 0) > 0 ? `${first}, perhaps a Rare skill book` : first;
}

/** LOOSE-ENDS: the "Each hero" heading's count, set against the whole roster the other counts use ("18 of 70 heroes"): "55 of the 70
 *  heroes come from stones; the other 15 join on a milestone". */
export const fromStonesWords = (fromStones: number, all: number): string =>
  fromStones >= all ? `all ${all} heroes` : `${fromStones} of the ${all} heroes; the other ${all - fromStones} join on a milestone`;

/** The sheet's opening words. */
export const ODDS_LEAD = `Each raven brings back one of the replies below. The chances are for your next raven, worked out from your own collection.`;
export const luckyWords = (all: boolean, whole = false): string =>
  whole
    ? `Your first heroes come at once: every raven brings a whole hero you do not have, each of them equally likely, until you have ${WHOLE_UNTIL}. After that one raven in ${LUCKY_ODDS} is a lucky one.`
    : all
    ? `A lucky raven (1 in ${LUCKY_ODDS}): every hero is yours, so it brings ${LUCKY_RANK_SHARDS} renewed oaths from one hero instead.`
    : `A lucky raven (1 in ${LUCKY_ODDS}): a whole hero you do not have answers at once, each of them equally likely.`;
export const shardWords = (o: StoneOdds): string =>
  o.pity
    ? `One plea: your luck is due, so this raven flies to the hero closest to answering.`
    : `One reply from one hero, ${o.shardFrom.length === 1 ? 'the one hero below' : `each of the ${o.shardFrom.length} heroes below equally likely`}: a plea received from a hero not yet with you, a renewed oath from one who is (it counts towards its rank).`;

/** FIX-PAID: what a renewed oath becomes once its hero has nothing left to rank or awaken with it, said where the odds are. */
export const CAP_WORDS = `A hero whose ranks and awakenings are all earned sends ${OVERFLOW_CROWNS} crowns in tribute in place of each renewed oath (a lucky raven's ${oaths(LUCKY_RANK_SHARDS)}: ${OVERFLOW_CROWNS * LUCKY_RANK_SHARDS} crowns).`;
/** FIX-PAID: the chests' relic shards in words: the relics of a rarity are equally likely, the Reliquary's extra shards, crowns before it stands and past a relic's last rank. */
export const CHEST_RELIC_WORDS = `Relic shards: every relic of the rarity drawn is equally likely. The Reliquary adds up to ${reliquaryShards(99)} shards a chest; before it stands each shard is paid as ${RELIC_SWAP_CROWNS} crowns instead. Shards past a relic's last rank are paid in crowns (${Object.entries(OVER_CROWNS).map(([r, c]) => `${RARITY_NAME[r as keyof typeof RARITY_NAME]} ${c}`).join(', ')} a shard).`;

/** The ravens until a plea from a hero not yet with you is sure (1 is the next): the pity's wait less the ravens since the last such plea. */
export const pleaWithin = (m: Meta): number => Math.max(1, pityAt(ownedCount(m)) - (m.unlockDry ?? 0));

/** The Rookery's line above the cards: the hero nearest to joining, and when the next sure plea comes.
 *  FIX-PAID: it said "its pleas are sure within N ravens", of the nearest hero. The count is of ravens with no plea from ANY hero not yet
 *  with you, and a plea from another hero starts it again: over a new save's first sixty ravens the nearest hero's plea did not come in the
 *  time promised more than half the times the line was read. What is sure is a new plea, and it flies to the nearest only if none came sooner. */
export function pityLine(m: Meta): string {
  const near = closest(m);
  // (FIX-PAID: and what a raven brings then, which the line left unsaid)
  if (!near) return `You have every hero you can recruit · each raven now brings a renewed oath, or ${OVERFLOW_CROWNS} crowns from a hero with nothing left to earn`;
  return `Nearest: ${heroClassLabel(near)} ${haveOf(m, near)}/${needOf(m)} · a new plea is sure within ${ravens(pleaWithin(m))}, from this hero if no other sends one first`;
}
