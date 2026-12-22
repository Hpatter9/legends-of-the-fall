// The visiting trader (docs/notes/shop-traders.md): Rustam Saffar's weekly caravan. Which day each save meets it, its stock (same all
// week, a new one each week, Rare book / ore / relic shards, on its own stream; KEPT-RELICS 5 took its two Epic pieces, their draws still
// thrown away), buying and its reasons, standing gates, lines, and saves. (CALAMITY-GONE: the Gloaming Dealer came after a Calamity's
// guardian fell, and went with it; an old save's record of him is dropped as the stall is read.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookById } from '../src/sim/bookData';
import { copiesOf } from '../src/sim/books';
import { oresOf } from '../src/sim/awakenMats';
import { startedMeta, type Meta } from '../src/sim/meta';
import { readStall, stockOf } from '../src/sim/stall';
import { mixSeed, Rng } from '../src/sim/rng';
import { ORE_TRAITS, oreOf } from '../src/sim/awakenMats';
import {
  buyFromTrader, caravanDay, caravanHere, caravanIn, caravanStock, readTrade, traderLine, weekOf, weekdayOf, whyNotBuyFrom,
} from '../src/sim/traders';

const meta = (seed = 21): Meta => {
  const m = startedMeta(seed);
  m.crowns = 1_000_000;
  return m;
};
/** The first day (yyyymmdd) from `from` on that falls on a weekday. */
const dayKey = (d: Date): number => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
const days = (n: number, from = Date.UTC(2026, 10, 2)): number[] => Array.from({ length: n }, (_, i) => dayKey(new Date(from + i * 86400000)));

test('weekdays and weeks: 2 November 2026 is a Monday and a week runs Monday to Sunday', () => {
  assert.equal(weekdayOf(20261102), 0);
  assert.equal(weekdayOf(20261108), 6);
  assert.equal(weekOf(20261108), weekOf(20261102));
  assert.equal(weekOf(20261109), weekOf(20261102) + 1);
});

test('the caravan comes one day in seven, the save’s own weekday, and different saves meet it on different days', () => {
  const m = meta();
  const week = days(7);
  assert.equal(week.filter((d) => caravanHere(m, d)).length, 1);
  assert.equal(weekdayOf(week.find((d) => caravanHere(m, d))!), caravanDay(m));
  assert.equal(caravanIn(m, week.find((d) => caravanHere(m, d))!), 0);
  const seen = new Set<number>();
  for (let s = 1; s <= 60; s++) seen.add(caravanDay(meta(s)));
  assert.ok(seen.size >= 5, 'saves spread over the week');
  // (days to the next visit counts down to 0)
  const d = days(1)[0];
  assert.equal((weekdayOf(d) + caravanIn(m, d)) % 7, caravanDay(m));
});

test('the caravan sells one Rare book, a bundle of ore and a bundle of relic shards, the same all week and new each week', () => {
  const m = meta();
  const st = caravanStock(m, 20261102);
  assert.deepEqual(st, caravanStock(m, 20261108));
  assert.notDeepEqual(st, caravanStock(m, 20261109));
  // (KEPT-RELICS: and an Epic relic's bundle, last, so the rest is as it was)
  assert.deepEqual(st.map((w) => w.type), ['book', 'ore', 'relic']);
  for (const w of st) assert.equal(w.copies, 1);
  const [book, ore] = st;
  assert.ok(book.type === 'book' && bookById(book.book)!.rarity === 'rare' && book.standing === 2);
  assert.ok(ore.type === 'ore' && ore.n > 0 && ore.standing === 1);
});

test('the ore is the one the caravan brought when it carried two Epic pieces: their four draws are still made, then thrown away', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const m = meta(seed);
    for (const day of [20261102, 20261109, 20261116]) {
      // (the stream as it ran: the book's draw, the two pieces' slots and bases, then the ore's class)
      const rng = new Rng(mixSeed(m.seed, 0xca7a1, weekOf(day)));
      rng.next();
      for (let i = 0; i < 4; i++) rng.next();
      const classes = ORE_TRAITS.filter((t) => m.unlocked.some((k) => oreOf(k)?.trait === t));
      const pool = classes.length ? classes : ORE_TRAITS;
      const ore = caravanStock(m, day)[1];
      assert.ok(ore.type === 'ore');
      assert.equal(ore.trait, pool[rng.int(0, pool.length - 1)], `${seed} ${day}`);
    }
  }
});

test('the caravan draws on its own stream (the stall’s stock is untouched)', () => {
  const m = meta();
  const before = JSON.stringify(stockOf(m, 20261102));
  caravanStock(m, 20261102);
  assert.equal(JSON.stringify(stockOf(m, 20261102)), before);
});

test('buying from the caravan: only on its day, once a ware, with reasons, standing gates, and the week’s sales reset next week', () => {
  const m = meta();
  const day = days(7).find((d) => caravanHere(m, d))!;
  const off = days(7).find((d) => !caravanHere(m, d))!;
  const st = caravanStock(m, day);
  assert.ok(whyNotBuyFrom(m, 'caravan', st[1], off)!.includes('has gone'));
  assert.equal(buyFromTrader(m, 'caravan', st[1].key, off), null);
  // (standing 1: the ore; the Rare book needs standing 2)
  assert.equal(whyNotBuyFrom(m, 'caravan', st[0], day), 'Standing 2');
  assert.equal(whyNotBuyFrom(m, 'caravan', st[1], day), null);
  // (the ore goes into the pouch, once)
  const ore = st[1];
  assert.ok(ore.type === 'ore');
  const crowns = m.crowns;
  const had = oresOf(m, ore.type === 'ore' ? ore.trait : '');
  assert.equal(buyFromTrader(m, 'caravan', ore.key, day)!.type, 'ore');
  assert.equal(oresOf(m, ore.type === 'ore' ? ore.trait : ''), had + (ore.type === 'ore' ? ore.n : 0));
  assert.equal(m.crowns, crowns - ore.price);
  assert.equal(whyNotBuyFrom(m, 'caravan', ore, day), 'Sold out');
  assert.equal(buyFromTrader(m, 'caravan', ore.key, day), null);
  assert.equal(m.crowns, crowns - ore.price);
  // (standing 2 opens the rest, and the sale does not count towards standing)
  assert.equal(m.stall?.spent ?? 0, 0);
  m.stall!.spent = 4000;
  const book = st[0];
  assert.ok(book.type === 'book');
  buyFromTrader(m, 'caravan', book.key, day);
  assert.equal(copiesOf(m, book.type === 'book' ? book.book : ''), 1);
  assert.equal(m.stall!.spent, 4000);
  // (a poor save is told how much it needs)
  const poor = meta();
  poor.crowns = 10;
  const ware = caravanStock(poor, day)[1];
  assert.equal(whyNotBuyFrom(poor, 'caravan', ware, day), `Needs ${(ware.price - 10).toLocaleString('en-GB')} more crowns`);
  poor.crowns = ware.price - 1;
  assert.equal(whyNotBuyFrom(poor, 'caravan', ware, day), 'Needs 1 more crown');
  // (next week the caravan has new wares and none sold)
  const next = day + 7 <= 0 ? day : dayKey(new Date(Date.UTC(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100) + 7 * 86400000));
  assert.ok(caravanHere(m, next));
  const st2 = caravanStock(m, next);
  assert.equal(whyNotBuyFrom(m, 'caravan', st2[1], next), null);
});

test('the traders’ lines are in the game’s voice and the same on a reload', () => {
  const m = meta();
  for (const t of ['caravan'] as const) {
    assert.equal(traderLine(m, t, 20261102), traderLine(m, t, 20261102));
    assert.equal(traderLine(m, t, 20261102, true), traderLine(m, t, 20261102, true));
    assert.ok(traderLine(m, t, 20261102).length > 10);
  }
  const lines = new Set(days(40).map((d) => traderLine(m, 'caravan', d)));
  assert.ok(lines.size > 1);
});

test('saves: the trade record is kept, nonsense and the Gloaming Dealer\'s old record dropped, and an old stall record loads as before', () => {
  const m = meta();
  const day = days(7).find((d) => caravanHere(m, d))!;
  buyFromTrader(m, 'caravan', caravanStock(m, day)[1].key, day);
  const back = readStall(JSON.parse(JSON.stringify(m.stall)))!;
  assert.deepEqual(back.trade, m.stall!.trade);
  assert.deepEqual(readTrade({ caravan: { visit: 3, sold: { a: 1 } }, gloaming: { visit: 3, sold: { c: 2 } } }), { caravan: { visit: 3, sold: { a: 1 } } });
  assert.equal(readTrade({ caravan: { visit: 'x', sold: {} }, gloaming: { visit: 3, sold: { a: 'b', c: 2 } } }), undefined);
  assert.equal(readTrade(7), undefined);
  const old = readStall({ day: 20261031, sold: {}, spent: 100, guardians: 2, gloaming: 20261030, dealerDue: 20261031 })!;
  assert.equal(old.trade, undefined);
  assert.ok(!('guardians' in old) && !('gloaming' in old) && !('dealerDue' in old), 'the Dealer\'s days are dropped');
});
