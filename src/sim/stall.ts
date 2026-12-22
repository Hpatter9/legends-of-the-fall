// Hester's Stall (docs/notes/shop-books-gear.md): the camp's shop. A merchant, Hester Vane, with shelves of skill books, relic shards,
// XP tomes and remedies, and the chest shop moved in (its own rules and stock, `chestShop.ts`). (Her gear, and the counters where spare
// gear and books were sold and worn gear mended, went with the gear: KEPT-RELICS 4 and 5.) The shelves' stock is drawn once a day from a
// side stream of the save's seed and the day (the page passes the day in, as for the daily and the chest shop), so a reload never rerolls
// it; each ware has a number of copies. Standing, the crowns spent here, opens the better shelves. Pure rules: no Pixi, no DOM; the
// stock draws only from its own stream.

import { BOOKS, BOOK_PRICE, type BookDef } from './bookData';
import { grantBook, readersOf } from './books';
import { shopArmyIndex } from './chestShop';
import type { Meta } from './meta';
import { featureOpen } from './castleGates';
import { mixSeed, Rng } from './rng';
import { grantTomes, type TomeSize } from './tomes';
import { readTrade } from './traders';
import { REMEDY_LIST, grantRemedy, type RemedyId } from './remedies';
import { addShards, relicFull, RELIC_FULL, relicShelf, type ShardGain } from './keptCollection';
import { count } from './numWords';
import type { KeptId } from './keptRelics';

const STALL_SALT = 0x57a11;
const LINE_SALT = 0x57a12;

/** Standing with Hester: 1 a known face, 2 a valued customer, 3 a trusted friend, by the crowns spent at the stall. */
export const STANDINGS = [
  { n: 1, name: 'A known face', spent: 0 },
  { n: 2, name: 'A valued customer', spent: 4000 },
  { n: 3, name: 'A trusted friend', spent: 20000 },
] as const;
export const spentAt = (m: Meta): number => m.stall?.spent ?? 0;
export const standingOf = (m: Meta): 1 | 2 | 3 => (spentAt(m) >= STANDINGS[2].spent ? 3 : spentAt(m) >= STANDINGS[1].spent ? 2 : 1);
/** The crowns still to spend to reach the next standing (undefined at the top). */
export function toNextStanding(m: Meta): number | undefined {
  const s = standingOf(m);
  return s >= 3 ? undefined : STANDINGS[s === 1 ? 1 : 2].spent - spentAt(m);
}

/** The XP tomes on the shelf: price, copies a day, and the standing that opens each. */
export const TOME_WARES: Readonly<Record<TomeSize, { price: number; copies: number; standing: 1 | 2 | 3 }>> = {
  small: { price: 150, copies: 3, standing: 1 },
  medium: { price: 2000, copies: 1, standing: 2 },
  large: { price: 7000, copies: 1, standing: 3 },
};

/** A ware on a shelf: a key unique for the day, what it is, its price, copies, and the standing it needs. */
export type Ware =
  | { key: string; type: 'book'; book: string; price: number; copies: number; standing: 1 | 2 | 3 }
  | { key: string; type: 'tome'; size: TomeSize; price: number; copies: number; standing: 1 | 2 | 3 }
  // (SEVEN-SLOT GEAR batch 6: the remedies, on the tomes' shelf: `remedies.ts`)
  | { key: string; type: 'remedy'; remedy: RemedyId; price: number; copies: number; standing: 1 | 2 | 3 }
  // (KEPT-RELICS: the Relic shelf's bundles: `relicShelf` in `keptCollection.ts`)
  | { key: string; type: 'relic'; relic: KeptId; n: number; price: number; copies: number; standing: 1 | 2 | 3 };

/** A day's shelves. */
export interface Stock {
  books: Ware[];
  tomes: Ware[];
  /** KEPT-RELICS: the Relic shelf (its own side stream of the day, so the other shelves are as they were). */
  relics: Ware[];
}

/** What a book costs on the shelf: its base price, a quarter more for each army on (crowns come in far faster late), to 10. */
export const bookPrice = (m: Meta, book: BookDef): number => Math.round(((BOOK_PRICE[book.rarity] ?? 0) * (1 + 0.25 * shopArmyIndex(m))) / 10) * 10;

/** The day's shelves (the same all day for a save). Everything is drawn whatever the standing, so a new standing opens wares that
 *  were already there; the books are drawn from those at least one owned hero could read. */
export function stockOf(m: Meta, day: number): Stock {
  const rng = new Rng(mixSeed(m.seed, STALL_SALT, day));
  // (books: two Common, then two Uncommon for standings 2 and 3; never one no owned hero could read)
  const books: Ware[] = [];
  const shelf = (rarity: 'common' | 'uncommon', n: number, gates: (1 | 2 | 3)[]): void => {
    const pool = BOOKS.filter((b) => b.rarity === rarity && readersOf(m, b).length > 0);
    for (let i = 0; i < n && pool.length; i++) {
      const b = pool.splice(rng.int(0, pool.length - 1), 1)[0];
      const copies = rarity === 'common' && rng.chance(0.3) ? 2 : 1;
      books.push({ key: `book:${b.id}`, type: 'book', book: b.id, price: bookPrice(m, b), copies, standing: gates[i] });
    }
  };
  shelf('common', 2, [1, 1]);
  shelf('uncommon', 2, [2, 3]);
  // (KEPT-RELICS 5: the gear shelf's four pieces were drawn last from this stream: nothing below draws from it)
  const tomes: Ware[] = (Object.entries(TOME_WARES) as [TomeSize, (typeof TOME_WARES)[TomeSize]][]).map(([size, t]) => ({ key: `tome:${size}`, type: 'tome', size, price: t.price, copies: t.copies, standing: t.standing }));
  for (const r of REMEDY_LIST) tomes.push({ key: `remedy:${r.id}`, type: 'remedy', remedy: r.id, price: r.price, copies: r.stock, standing: r.standing });
  // (CASTLE-GATES: no Relic shelf before the Reliquary stands)
  const relics: Ware[] = !featureOpen(m, 'relics') ? [] : relicShelf(m.seed, day, m.castle?.armoury ?? 0).map((x) => ({ key: x.key, type: 'relic', relic: x.id, n: x.n, price: x.price, copies: 1, standing: x.standing }));
  return { books, tomes, relics };
}

/** Copies of a ware bought on `day`. */
export const boughtOn = (m: Meta, key: string, day: number): number => (m.stall?.day === day ? m.stall.sold[key] ?? 0 : 0);
export const copiesLeft = (m: Meta, w: Ware, day: number): number => Math.max(0, w.copies - boughtOn(m, w.key, day));

/** Why a ware cannot be bought now (null when it can). */
export function whyNotBuy(m: Meta, w: Ware, day: number): string | null {
  if (standingOf(m) < w.standing) return `Standing ${w.standing}`;
  if (copiesLeft(m, w, day) <= 0) return 'Sold out';
  // (FIX-PAID: shards of a relic at its last rank only came back as crowns, fewer than the price: a bundle bought for nothing)
  if (w.type === 'relic' && relicFull(m, w.relic)) return RELIC_FULL;
  if (m.crowns < w.price) return `Needs ${count(w.price - m.crowns, 'more crown')}`;
  return null;
}

/** The stall's record for `day` (a new day starts its sales afresh). */
function today(m: Meta, day: number): NonNullable<Meta['stall']> {
  const s = (m.stall ??= { day, sold: {}, spent: 0 });
  if (s.day !== day) {
    s.day = day;
    s.sold = {};
  }
  return s;
}

/** What buying gave: the book, tomes, remedy or relic shards. */
export type Bought = { type: 'book'; book: string } | { type: 'tome'; size: TomeSize } | { type: 'remedy'; remedy: RemedyId } | { type: 'relic'; gain: ShardGain };

/** Buy a ware on `day` (by its key on the day's shelves): the crowns are paid and count for standing. Null (nothing changes) when it
 *  cannot be bought. */
export function buyWare(m: Meta, key: string, day: number): Bought | null {
  const st = stockOf(m, day);
  const w = [...st.books, ...st.tomes, ...st.relics].find((x) => x.key === key);
  if (!w || whyNotBuy(m, w, day)) return null;
  m.crowns -= w.price;
  const s = today(m, day);
  s.sold[key] = (s.sold[key] ?? 0) + 1;
  s.spent += w.price;
  if (w.type === 'book') {
    grantBook(m, w.book);
    return { type: 'book', book: w.book };
  }
  if (w.type === 'remedy') {
    grantRemedy(m, w.remedy);
    return { type: 'remedy', remedy: w.remedy };
  }
  if (w.type === 'relic') return { type: 'relic', gain: addShards(m, w.relic, w.n) };
  grantTomes(m, { [w.size]: 1 });
  return { type: 'tome', size: w.size };
}

// ---- Hester's lines ----

export type StallTab = 'books' | 'relics' | 'tomes' | 'chests';
/** Her tabs, in the stall's order. */
export const STALL_TABS: readonly StallTab[] = ['books', 'relics', 'tomes', 'chests'];
/** Each tab's place in her old list (books, gear, tomes, chests, sell, repair, enchant, relics), counted from 1: the salt of its line's
 *  stream, kept as it was when the gear's tabs went (KEPT-RELICS 5), so she says on each tab what she said before. */
const LINE_SLOT: Readonly<Record<StallTab, number>> = { books: 1, tomes: 3, chests: 4, relics: 8 };
const LINES: Readonly<Record<StallTab | 'open', readonly string[]>> = {
  open: ['Good morning, Your Majesty. Do not touch the ones that hum.', 'It all came from somewhere. I ask, and I remember.', 'You came back. Not all of my customers do.', 'Fresh off the cart, Your Majesty. The road was bad this week.'],
  books: ['Every one of these was somebody’s whole life. Turn the pages gently.', 'Read it twice. Fight with it once.', 'I got these out of a burning house. Somebody should read them.'],
  tomes: ['Small books. They were written by people who had little time.', 'Your heroes will learn from it. It will not be easy to read.'],
  chests: ['Locked and sealed. I have not looked inside. I never do.', 'The gold one was buried under a chapel. Take good care of it.'],
  relics: ['Relics, Your Majesty. Every one of them was somebody’s last hope.', 'A shard is not much. Enough of them, and it wakes.', 'They hum when a king walks past. That is how I know they are true.'],
};
/** What Hester says when the stall opens (`tab` undefined) or on a tab: drawn from a side stream of the day, so a reload says the same. */
export function hesterLine(m: Meta, day: number, tab?: StallTab): string {
  const list = LINES[tab ?? 'open'];
  const rng = new Rng(mixSeed(m.seed, LINE_SALT, day, tab ? LINE_SLOT[tab] : 0));
  return list[rng.int(0, list.length - 1)];
}
/** What she says on a new standing. */
export const STANDING_LINES: Readonly<Record<2 | 3, string>> = {
  2: 'I trust you now. Come and see the back shelf.',
  3: 'You are a friend of this stall. Come and see what I do not put out.',
};

/** Whether the day's stock is new and the stall has not been looked at today (the plate's gold dot). */
export const newStock = (m: Meta, day: number): boolean => m.stall?.seen !== day;
/** The stall has been opened today. */
export function markSeen(m: Meta, day: number): void {
  today(m, day).seen = day;
}

/** A saved stall record that is sane. Anything else is dropped. */
export function readStall(raw: unknown): Meta['stall'] {
  const r = raw as Partial<NonNullable<Meta['stall']>> | null;
  if (!r || typeof r !== 'object' || typeof r.day !== 'number') return undefined;
  const sold: Record<string, number> = {};
  if (r.sold && typeof r.sold === 'object') for (const [k, n] of Object.entries(r.sold)) if (typeof n === 'number' && n >= 1) sold[k] = Math.floor(n);
  const out: NonNullable<Meta['stall']> = { day: r.day | 0, sold, spent: Math.max(0, Math.floor(Number(r.spent) || 0)) };
  if (typeof r.seen === 'number') out.seen = r.seen | 0;
  const trade = readTrade(r.trade);
  if (trade) out.trade = trade;
  return out;
}

