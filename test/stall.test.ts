// Hester's Stall (docs/notes/shop-books-gear.md): the day's stock is the same all day and changes with the day, never a book no owned
// hero could read; copies, standing gates and prices; buying pays and counts for standing; her lines the same on a reload, each tab's
// as it was before the gear's tabs went (KEPT-RELICS 5); and what a piece sold for, which the gear's pay-back still reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS } from '../src/sim/bookData';
import { SALVAGE_CROWNS, maxDurability, sellPrice, type Rarity } from '../src/sim/equipment';
import { startedMeta, loadMeta, type Meta } from '../src/sim/meta';
import { STANDINGS, STALL_TABS, buyWare, hesterLine, readStall, standingOf, stockOf, whyNotBuy } from '../src/sim/stall';

const DAY = 20261031;
const meta = (): Meta => {
  const m = startedMeta(21);
  m.crowns = 100000;
  return m;
};

test('the stock is the same all day, changes with the day, and holds only books an owned hero could read', () => {
  const m = meta();
  assert.deepEqual(stockOf(m, DAY), stockOf(m, DAY));
  assert.notDeepEqual(stockOf(m, DAY), stockOf(m, DAY + 1));
  // (the starting five: knight, samurai, kunoichi, archer, wizard read manuals and grimoires)
  for (let d = 0; d < 20; d++)
    for (const w of stockOf(m, DAY + d).books) {
      const b = BOOKS.find((x) => w.type === 'book' && x.id === w.book)!;
      assert.ok(b.kind === 'manual' || b.kind === 'grimoire' || b.kind === 'universal', b.id);
      assert.ok(b.rarity === 'common' || b.rarity === 'uncommon');
    }
  // (KEPT-RELICS 5: no gear shelf)
  assert.deepEqual(Object.keys(stockOf(m, DAY)).sort(), ['books', 'relics', 'tomes']);
});

test('standing gates the better wares, and buying pays, counts the copies and the standing', () => {
  const m = meta();
  const st = stockOf(m, DAY);
  const medium = st.tomes.find((w) => w.key === 'tome:medium')!;
  assert.equal(whyNotBuy(m, medium, DAY), 'Standing 2');
  const small = st.tomes.find((w) => w.key === 'tome:small')!;
  for (let i = 0; i < 3; i++) assert.ok(buyWare(m, small.key, DAY));
  assert.equal(buyWare(m, small.key, DAY), null, 'sold out');
  assert.equal(m.tomes?.small, 3);
  assert.equal(m.crowns, 100000 - 450);
  assert.equal(m.stall?.spent, 450);
  const book = st.books[0];
  assert.ok(buyWare(m, book.key, DAY));
  assert.equal(m.books?.[book.type === 'book' ? book.book : ''], 1);
  m.stall!.spent = STANDINGS[1].spent;
  assert.equal(standingOf(m), 2);
  const got = buyWare(m, medium.key, DAY);
  assert.ok(got && got.type === 'tome' && got.size === 'medium');
  assert.equal(whyNotBuy(meta(), small, DAY), null, 'a new save can buy');
  // (a new day's sales start afresh, the standing stays)
  assert.ok(buyWare(m, small.key, DAY + 1));
  assert.ok(m.stall!.spent > STANDINGS[1].spent);
});

test('Hester says the same line on a reload, and on each tab what she said before the gear\'s tabs went', () => {
  assert.equal(hesterLine(meta(), DAY, 'books'), hesterLine(meta(), DAY, 'books'));
  assert.deepEqual(STALL_TABS, ['books', 'relics', 'tomes', 'chests']);
  // (her lines for saves 1 to 6 on one day, as 0.735 said them with its eight tabs: each tab's stream keeps its old salt)
  const said: Record<(typeof STALL_TABS)[number], string[]> = {
    books: [
      'Read it twice. Fight with it once.',
      'I got these out of a burning house. Somebody should read them.',
      'Every one of these was somebody’s whole life. Turn the pages gently.',
      'Read it twice. Fight with it once.',
      'I got these out of a burning house. Somebody should read them.',
      'Every one of these was somebody’s whole life. Turn the pages gently.'
    ],
    relics: [
      'They hum when a king walks past. That is how I know they are true.',
      'A shard is not much. Enough of them, and it wakes.',
      'Relics, Your Majesty. Every one of them was somebody’s last hope.',
      'Relics, Your Majesty. Every one of them was somebody’s last hope.',
      'Relics, Your Majesty. Every one of them was somebody’s last hope.',
      'A shard is not much. Enough of them, and it wakes.'
    ],
    tomes: [
      'Your heroes will learn from it. It will not be easy to read.',
      'Small books. They were written by people who had little time.',
      'Small books. They were written by people who had little time.',
      'Small books. They were written by people who had little time.',
      'Small books. They were written by people who had little time.',
      'Small books. They were written by people who had little time.'
    ],
    chests: [
      'The gold one was buried under a chapel. Take good care of it.',
      'The gold one was buried under a chapel. Take good care of it.',
      'Locked and sealed. I have not looked inside. I never do.',
      'Locked and sealed. I have not looked inside. I never do.',
      'The gold one was buried under a chapel. Take good care of it.',
      'Locked and sealed. I have not looked inside. I never do.'
    ]
  };
  for (const tab of STALL_TABS) assert.deepEqual([1, 2, 3, 4, 5, 6].map((seed) => hesterLine(startedMeta(seed), DAY, tab)), said[tab], tab);
});

test('what a piece sold for (the pay-back reads it): its grade\'s salvage and its item level, a broken one 80%', () => {
  for (let r = 1; r <= 5; r++) {
    const full = { id: 1, base: 'ironSword', rarity: r as Rarity, level: 7 };
    assert.equal(sellPrice(full), SALVAGE_CROWNS[r] + 6);
    assert.equal(sellPrice({ ...full, wear: maxDurability(full) }), Math.floor((SALVAGE_CROWNS[r] + 6) * 0.8));
  }
});

test('saves: the stall record reads back; nonsense is dropped', () => {
  const m = meta();
  buyWare(m, 'tome:small', DAY);
  const store = new Map([['legends.meta', JSON.stringify(m)]]);
  const back = loadMeta(1, { getItem: (k: string) => store.get(k) ?? null });
  assert.deepEqual(back.stall, m.stall);
  assert.equal(readStall({ day: 'x' }), undefined);
  // (a Sold today shelf an old save kept is no longer read: the gear it held is gone)
  assert.equal((readStall({ day: DAY, sold: {}, spent: 0, soldToday: [{ item: { id: 1, base: 'katana', rarity: 2, level: 3 }, price: 14 }] }) as Record<string, unknown>).soldToday, undefined);
});
