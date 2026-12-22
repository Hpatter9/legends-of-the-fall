// FIX-PAID (docs/notes/fix-paid-shop.md): everything bought with crowns or ravens at the chest shop, Hester's Stall, the caravan, the
// Rookery and the Relic Altar gives what it says, at the price it shows, and every chance the game states is the chance the draw has.
// Each check runs the sim's own buy or draw on a real save and reads the purse before and after; the loops are over the catalogues
// (`SHOP`, the day's shelves, the caravan's stock, the odds tables), so a new chest, ware or outcome is checked as it is added.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMeta, newMeta, pickStarter, pullOnce, saveMeta, startedMeta, stoneCost, useStones, type Meta, type Pull } from '../src/sim/meta';
import { buyChest, canBuy, peekShopChest, SHOP, shopPrice, stockLeft } from '../src/sim/chestShop';
import { buyWare, copiesLeft, STANDINGS, standingOf, stockOf, whyNotBuy, type Ware } from '../src/sim/stall';
import { buyFromTrader, caravanIn, caravanStock, tradeLeft, whyNotBuyFrom } from '../src/sim/traders';
import { altarPull, altarSpent, altarSpentCrowns, altarSpentLine, ALTAR_COST, ALTAR_ODDS, ALTAR_PITY, ALTAR_SHARDS, CHEST_BUNDLES, OVER_CROWNS, pityIn, rankAfter, RELIC_FULL, relicFull, reliquaryOf, reliquaryShards } from '../src/sim/keptCollection';
import { KEPT, KEPT_IDS, RANK_MAX, RARITY_NAME, type KeptId } from '../src/sim/keptRelics';
import { RELIC_SWAP_CROWNS } from '../src/sim/armyStars';
import { TOME_SIZES, tomesOf } from '../src/sim/tomes';
import { copiesOf } from '../src/sim/books';
import { oresOf } from '../src/sim/awakenMats';
import { closest, drawPool, giveShards, haveOf, needOf, ownedCount, pityDue, toCollect } from '../src/sim/unlock';
import { LUCKY_ODDS, LUCKY_RANK_SHARDS, pityAt, PULL_HEROES } from '../src/sim/unlockRules';
import { OVERFLOW_CROWNS, SHARD_CAP } from '../src/sim/awakenRules';
import { WHOLE_UNTIL } from '../src/sim/firstSummon';
import { CAP_WORDS, CHEST_RELIC_WORDS, chestCardLine, chestOdds, luckyWords, pityLine, pleaWithin, stoneOdds } from '../src/summonOdds';

const DAY = 20261221;
const fresh = (seed: number): Meta => {
  const m = newMeta(seed);
  pickStarter(m, 0);
  return m;
};
const copy = (m: Meta): Meta => JSON.parse(JSON.stringify(m)) as Meta;
/** A save with `n` pullable heroes owned. */
const withOwned = (seed: number, n: number): Meta => {
  const m = fresh(seed);
  for (const k of PULL_HEROES) if (ownedCount(m) < n && !m.unlocked.includes(k)) m.unlocked.push(k);
  return m;
};
/** Every relic at its last rank. */
const fullRelics = (m: Meta): Meta => {
  for (const id of KEPT_IDS) if (KEPT[id].rarity !== 'unique') reliquaryOf(m).ranks[id] = RANK_MAX;
  return m;
};
/** The whole purse, to set a buy's before against its after. */
const purse = (m: Meta) => ({
  crowns: m.crowns,
  stones: m.stones ?? 0,
  tomes: Object.fromEntries(TOME_SIZES.map((s) => [s, tomesOf(m, s)])),
  books: { ...(m.books ?? {}) },
  satchel: { ...(m.satchel ?? {}) },
  ores: { ...(m.ores ?? {}) },
  relics: JSON.stringify([m.reliquary?.ranks ?? {}, m.reliquary?.shards ?? {}]),
});
const sumOf = (o: Record<string, number | undefined>): number => Object.values(o).reduce((a: number, b) => a + (b ?? 0), 0);
/** `got` of `n` tries is within five standard deviations of the chance `p` (a sure or impossible thing must be exactly so). */
function holds(got: number, n: number, p: number, what: string): void {
  if (p <= 0) return assert.equal(got, 0, `${what}: never, but it came ${got} times`);
  if (p >= 1) return assert.equal(got, n, `${what}: always, but it came ${got} of ${n}`);
  const sd = Math.sqrt(n * p * (1 - p));
  assert.ok(Math.abs(got - n * p) <= 5 * sd, `${what}: stated ${(100 * p).toFixed(3)}%, measured ${((100 * got) / n).toFixed(3)}% of ${n}`);
}

// ---------------------------------------------------------------------------------------------------------------- the chest shop

test('a chest costs the price shown, holds the ravens its card says, and everything its opening lists reaches the purse', () => {
  for (const make of [() => fresh(3), () => startedMeta(3), () => withOwned(4, 30), () => fullRelics(startedMeta(5))]) {
    for (const c of SHOP) {
      for (let buys = 0; buys < 12; buys++) {
        const m = make();
        m.shopBuys = buys;
        m.crowns = 1_000_000;
        const price = shopPrice(m, c.kind);
        const peek = peekShopChest(m, c.kind);
        const was = purse(m);
        const relicWas = (id: KeptId) => rankAfter(m, id, 0);
        const ranks0 = Object.fromEntries(KEPT_IDS.map((id) => [id, relicWas(id)]));
        const loot = buyChest(m, c.kind, DAY);
        assert.ok(loot, `${c.name} is on sale`);
        // (the peek is the buy: reloading cannot change what a chest holds)
        assert.deepEqual(loot.items.map((x) => [x.type, x.n, x.text]), peek.items.map((x) => [x.type, x.n, x.text]));
        const now = purse(m);
        const n = (type: string): number => loot.items.filter((x) => x.type === type).reduce((a, x) => a + (x.n ?? 0), 0);
        assert.equal(now.stones - was.stones, c.stones, `${c.name}: its ravens`);
        assert.equal(n('stones'), c.stones, `${c.name}: the ravens its opening shows`);
        assert.equal(sumOf(now.tomes) - sumOf(was.tomes), n('tomes'), `${c.name}: its tomes`);
        assert.equal(sumOf(now.books) - sumOf(was.books), loot.items.filter((x) => x.type === 'book').length, `${c.name}: its book`);
        // (the crowns: the price off, the crowns the opening lists back on, and a relic's shards past its last rank as crowns)
        const relic = loot.items.find((x) => x.type === 'relic') as { relic: KeptId; n: number } | undefined;
        let over = 0;
        if (relic) {
          assert.ok(now.relics !== was.relics || ranks0[relic.relic] >= RANK_MAX, `${c.name}: its relic shards reach the Reliquary`);
          if (ranks0[relic.relic] >= RANK_MAX) over = relic.n * OVER_CROWNS[KEPT[relic.relic].rarity as keyof typeof OVER_CROWNS];
        } else assert.equal(now.relics, was.relics);
        assert.equal(now.crowns, was.crowns - price + n('crowns') + over, `${c.name}: ${price} crowns, no more and no less`);
        // (nothing in the opening that is not one of these)
        for (const x of loot.items) assert.ok(['stones', 'tomes', 'book', 'relic', 'crowns'].includes(x.type), `${c.name}: an item of a kind this test does not follow (${x.type})`);
        // (a relic bundle or its crowns is always there: the bundle's own count, more by the Reliquary, 15 crowns a shard before it stands)
        const bundle = CHEST_BUNDLES[c.kind].n + reliquaryShards(m.castle?.armoury ?? 0);
        assert.equal(relic ? relic.n : n('crowns') / RELIC_SWAP_CROWNS, bundle, `${c.name}: its relic shards`);
      }
    }
  }
});

test('the shop sells its stock a day and no more, never to a purse too light, and a refusal changes nothing', () => {
  for (const c of SHOP) {
    const m = startedMeta(7);
    m.crowns = 10_000_000;
    for (let i = 0; i < c.stock; i++) assert.ok(buyChest(m, c.kind, DAY), `${c.name} ${i + 1} of ${c.stock}`);
    assert.equal(stockLeft(m, c.kind, DAY), 0);
    const was = JSON.stringify(m);
    assert.equal(buyChest(m, c.kind, DAY), null);
    assert.equal(JSON.stringify(m), was, 'a sold-out chest takes nothing');
    // (the stock is back the next day, and survives a save and a load on the day)
    const st = { data: {} as Record<string, string>, setItem(k: string, v: string) { this.data[k] = v; }, getItem(k: string) { return this.data[k] ?? null; } };
    assert.ok(saveMeta(m, st));
    assert.equal(stockLeft(loadMeta(1, st), c.kind, DAY), 0, 'a reload does not restock');
    assert.equal(stockLeft(m, c.kind, DAY + 1), c.stock);
    const poor = startedMeta(8);
    poor.crowns = shopPrice(poor, c.kind) - 1;
    const p0 = JSON.stringify(poor);
    assert.ok(!canBuy(poor, c.kind, DAY));
    assert.equal(buyChest(poor, c.kind, DAY), null);
    assert.equal(JSON.stringify(poor), p0);
    poor.crowns++;
    assert.ok(buyChest(poor, c.kind, DAY), 'the exact price buys it');
    assert.equal(poor.crowns, 0);
  }
});

/** What a line of the odds sheet's chest table means, read from a chest's opening. A line this does not know fails the test: a new prize
 *  must be written here as it is added to the sheet. */
function chestLineHit(what: string, fixedTomes: Record<string, number>, loot: NonNullable<ReturnType<typeof buyChest>>): boolean {
  const tome = /(small|medium|large) XP tome/.exec(what);
  const count = (size: string): number => loot.items.filter((x) => x.type === 'tomes' && x.size === size).reduce((a, x) => a + (x.n ?? 0), 0);
  if (/raven/.test(what)) return loot.items.some((x) => x.type === 'stones' && what.startsWith(`${x.n} `));
  if (tome && /^\d+ /.test(what)) return count(tome[1]) >= Number(what.split(' ')[0]);
  if (tome) return count(tome[1]) > (fixedTomes[tome[1]] ?? 0);
  if (/skill book/.test(what)) return loot.items.some((x) => x.type === 'book');
  const shards = /^(\d+) relic shards/.exec(what);
  if (shards) return loot.items.some((x) => x.type === 'relic' && x.n === Number(shards[1]));
  const rarity = /^that relic (\w+)$/.exec(what);
  if (rarity) return loot.items.some((x) => x.type === 'relic' && RARITY_NAME[KEPT[(x as { relic: KeptId }).relic].rarity] === rarity[1]);
  throw new Error(`the odds sheet lists "${what}", which this test cannot read from a chest`);
}

test('the odds sheet lists every prize of a shop chest, and each chance it states is the chance the chest has (60,000 chests of each)', () => {
  const N = 60_000;
  const sheet = chestOdds();
  assert.deepEqual(sheet.map((c) => c.kind), SHOP.map((c) => c.kind));
  for (const c of sheet) {
    const fixed: Record<string, number> = {};
    for (const l of c.lines) {
      const t = /^(\d+) (small|medium|large) XP tome/.exec(l.what);
      if (t) fixed[t[2]] = Number(t[1]);
    }
    const hits = c.lines.map(() => 0);
    const m = startedMeta(11);
    const kinds = new Set<string>();
    for (let i = 0; i < N; i++) {
      m.crowns = 1e9;
      m.shop = undefined;
      const loot = buyChest(m, c.kind, DAY)!;
      for (const x of loot.items) kinds.add(x.type);
      c.lines.forEach((l, j) => chestLineHit(l.what, fixed, loot) && hits[j]++);
    }
    c.lines.forEach((l, j) => holds(hits[j], N, l.chance, `${c.name}, "${l.what}"`));
    // (every kind of thing a chest gave has a line: nothing random is left off the sheet)
    const said = (type: string): boolean => c.lines.some((l) => ({ stones: /raven/, tomes: /tome/, book: /book/, relic: /relic/ } as Record<string, RegExp>)[type]?.test(l.what));
    for (const k of kinds) assert.ok(said(k), `${c.name} gave a ${k}, which the odds sheet does not list`);
    // (the rarities of its relic add up to the whole)
    const rar = c.lines.filter((l) => /^that relic/.test(l.what));
    assert.ok(Math.abs(rar.reduce((a, l) => a + l.chance, 0) - 1) < 1e-9);
  }
  // (and the words under the tables say what the Reliquary and a full relic change)
  assert.match(CHEST_RELIC_WORDS, new RegExp(`${RELIC_SWAP_CROWNS} crowns`));
  for (const [r, c] of Object.entries(OVER_CROWNS)) assert.match(CHEST_RELIC_WORDS, new RegExp(`${RARITY_NAME[r as keyof typeof RARITY_NAME]} ${c}`));
});

test("a chest's card says the relic shards it holds (or their crowns before the Reliquary stands) and the book it may: read from 300 chests of each at every Reliquary level", () => {
  const N = 300;
  for (const c of SHOP) {
    // (the Reliquary not built, then at each of its levels: a level past the last is as the last)
    for (let level = 0; level <= 7; level++) {
      const m = fresh(21 + level);
      (m.castle as Record<string, number>).armoury = level;
      const line = chestCardLine(m, c.kind);
      assert.ok(line.length <= 44, `${c.name}: "${line}" is short enough for a card`);
      const said = /^(\d+) (relic shards|crowns)(, perhaps a Rare skill book)?$/.exec(line);
      assert.ok(said, `${c.name}: "${line}"`);
      assert.equal(said[2], level > 0 ? 'relic shards' : 'crowns', `${c.name}, Reliquary ${level}: "${line}"`);
      let books = 0;
      for (let i = 0; i < N; i++) {
        m.crowns = 1e9;
        m.shop = undefined;
        const loot = buyChest(m, c.kind, DAY)!;
        // (every chest holds exactly the count its card gives, of the thing its card names)
        const got = loot.items.filter((x) => x.type === (level > 0 ? 'relic' : 'crowns'));
        assert.equal(got.length, 1, `${c.name}, Reliquary ${level}: one ${said[2]} line in its opening`);
        assert.equal(got[0].n, Number(said[1]), `${c.name}, Reliquary ${level}: the card says ${said[1]} ${said[2]}`);
        if (loot.items.some((x) => x.type === 'book')) books++;
      }
      // (the book is on the card when a chest of this kind can hold one, and only then)
      assert.equal(!!said[3], books > 0, `${c.name}: ${books} of ${N} held a book, the card says "${line}"`);
    }
  }
  // (a save from before the gates has its relics whatever its castle: the card speaks of shards)
  const old = fresh(31);
  old.gatesOpen = true;
  assert.match(chestCardLine(old, SHOP[0].kind), /relic shards/);
});

// ---------------------------------------------------------------------------------------------------------------- Hester's Stall and the caravan

/** What a ware of either seller should add to the purse. */
function wareGave(w: Ware | ReturnType<typeof caravanStock>[number], was: ReturnType<typeof purse>, now: ReturnType<typeof purse>, m0: Meta, m: Meta, name: string): number {
  let back = 0;
  if (w.type === 'book') assert.equal(copiesOf(m, w.book) - copiesOf(m0, w.book), 1, `${name}: one copy`);
  else if (w.type === 'tome') assert.equal(tomesOf(m, w.size) - tomesOf(m0, w.size), 1, `${name}: one tome`);
  else if (w.type === 'remedy') assert.equal((m.satchel?.[w.remedy] ?? 0) - (m0.satchel?.[w.remedy] ?? 0), 1, `${name}: one remedy`);
  else if (w.type === 'ore') assert.equal(oresOf(m, w.trait) - oresOf(m0, w.trait), w.n, `${name}: its ${w.n} ore`);
  else {
    // (relic shards: every one of the bundle reaches the Reliquary, as a rank or as shards towards the next)
    assert.notEqual(now.relics, was.relics, `${name}: its shards reach the Reliquary`);
    assert.equal(rankAfter(m, w.relic, 0), rankAfter(m0, w.relic, w.n), `${name}: the rank ${w.n} shards reach`);
    // (shards past the last rank come back as crowns)
    const need = (mm: Meta): number => {
      let n = 0;
      while (rankAfter(mm, w.relic, n) < RANK_MAX) n++;
      return n;
    };
    back = Math.max(0, w.n - need(m0)) * OVER_CROWNS[KEPT[w.relic].rarity as keyof typeof OVER_CROWNS];
  }
  // (and nothing else moved)
  const other = (p: ReturnType<typeof purse>) => JSON.stringify([p.stones, w.type === 'tome' ? 0 : p.tomes, w.type === 'book' ? 0 : p.books, w.type === 'remedy' ? 0 : p.satchel, w.type === 'ore' ? 0 : p.ores, w.type === 'relic' ? 0 : p.relics]);
  assert.equal(other(now), other(was), `${name}: nothing else changed`);
  return back;
}

test('every ware on Hester\'s shelves, a fortnight of days at every standing: the price shown is the price paid, and the ware arrives', () => {
  let seen = 0;
  const types = new Set<string>();
  for (const standing of STANDINGS) {
    for (let d = 0; d < 14; d++) {
      const day = 20261201 + d;
      const base = startedMeta(20 + d);
      base.castle.armoury = d % 7; // (the Reliquary's level: its fifth adds a bundle to the Relic shelf)
      base.crowns = 1_000_000;
      base.stall = { day, sold: {}, spent: standing.spent };
      assert.equal(standingOf(base), standing.n);
      const st = stockOf(base, day);
      for (const w of [...st.books, ...st.tomes, ...st.relics]) {
        const m = copy(base);
        const why = whyNotBuy(m, w, day);
        if (w.standing > standing.n) {
          assert.equal(why, `Standing ${w.standing}`);
          assert.equal(buyWare(m, w.key, day), null);
          assert.deepEqual(m, base, 'a ware of a higher standing takes nothing');
          continue;
        }
        assert.equal(why, null, `${w.key} can be bought`);
        const was = purse(m);
        assert.ok(buyWare(m, w.key, day), w.key);
        const now = purse(m);
        const back = wareGave(w, was, now, base, m, `${w.key} on ${day}`);
        assert.equal(now.crowns, was.crowns - w.price + back, `${w.key}: ${w.price} crowns`);
        assert.equal(m.stall!.spent, standing.spent + w.price, 'the crowns count towards her standing');
        assert.equal(copiesLeft(m, w, day), w.copies - 1);
        // (its copies, and no more)
        for (let i = 1; i < w.copies; i++) assert.ok(buyWare(m, w.key, day));
        const end = JSON.stringify(m);
        assert.equal(whyNotBuy(m, w, day), 'Sold out');
        assert.equal(buyWare(m, w.key, day), null);
        assert.equal(JSON.stringify(m), end, 'a sold-out ware takes nothing');
        seen++;
        types.add(w.type);
      }
    }
  }
  assert.ok(seen > 200, `${seen} wares bought`);
  assert.deepEqual([...types].sort(), ['book', 'relic', 'remedy', 'tome']);
});

test('the caravan, eight weeks of it: the price shown is the price paid, the ware arrives, one of each a visit', () => {
  const types = new Set<string>();
  for (let wk = 0; wk < 8; wk++) {
    const base = startedMeta(40 + wk);
    base.crowns = 1_000_000;
    base.stall = { day: DAY, sold: {}, spent: STANDINGS[2].spent };
    // (the save's own day of this week and the next seven)
    let day = 20261005 + wk;
    while (caravanIn(base, day) !== 0) day++;
    for (const w of caravanStock(base, day)) {
      const m = copy(base);
      assert.equal(whyNotBuyFrom(m, 'caravan', w, day), null, w.key);
      const was = purse(m);
      assert.ok(buyFromTrader(m, 'caravan', w.key, day), w.key);
      const now = purse(m);
      const back = wareGave(w, was, now, base, m, `the caravan's ${w.key}`);
      assert.equal(now.crowns, was.crowns - w.price + back, `${w.key}: ${w.price} crowns`);
      assert.equal(tradeLeft(m, 'caravan', w, day), 0);
      const end = JSON.stringify(m);
      assert.equal(buyFromTrader(m, 'caravan', w.key, day), null, 'one of each');
      assert.equal(JSON.stringify(m), end);
      // (and not on a day he is away)
      const away = copy(base);
      assert.equal(buyFromTrader(away, 'caravan', w.key, day + 1), null);
      assert.deepEqual(away, base);
      types.add(w.type);
    }
  }
  assert.deepEqual([...types].sort(), ['book', 'ore', 'relic']);
});

test('no shelf sells shards of a relic with no rank left: they would only come back as fewer crowns than the price', () => {
  const day = 20261203;
  const m = fullRelics(startedMeta(51));
  m.crowns = 1_000_000;
  m.stall = { day, sold: {}, spent: STANDINGS[2].spent };
  const relics = stockOf(m, day).relics;
  assert.ok(relics.length >= 4);
  for (const w of relics) {
    assert.ok(w.type === 'relic' && relicFull(m, w.relic));
    // (what the buy would have been: fewer crowns back than paid, and no shard kept)
    assert.ok(w.type === 'relic' && w.n * OVER_CROWNS[KEPT[w.relic].rarity as keyof typeof OVER_CROWNS] < w.price);
    const was = JSON.stringify(m);
    assert.equal(whyNotBuy(m, w, day), RELIC_FULL);
    assert.equal(buyWare(m, w.key, day), null);
    assert.equal(JSON.stringify(m), was);
  }
  let d = day;
  while (caravanIn(m, d) !== 0) d++;
  const r = caravanStock(m, d).find((w) => w.type === 'relic')!;
  assert.equal(whyNotBuyFrom(m, 'caravan', r, d), RELIC_FULL);
  const was = JSON.stringify(m);
  assert.equal(buyFromTrader(m, 'caravan', r.key, d), null);
  assert.equal(JSON.stringify(m), was);
  // (a relic one rank short is still sold: its shards rank it up)
  const near = startedMeta(52);
  near.crowns = 1_000_000;
  near.stall = { day, sold: {}, spent: STANDINGS[2].spent };
  for (const id of KEPT_IDS) if (KEPT[id].rarity !== 'unique') reliquaryOf(near).ranks[id] = RANK_MAX - 1;
  for (const w of stockOf(near, day).relics) assert.equal(whyNotBuy(near, w, day), null);
});

// ---------------------------------------------------------------------------------------------------------------- the Rookery's ravens

/** The saves the stated chances are held on: a new save, a roster half full, the last hero to find, every hero found, the pity due, an
 *  old save with the earned heroes, and a guided new save whose first ravens each bring a whole hero. */
const STATES: [string, () => Meta][] = [
  ['a new save', () => fresh(61)],
  ['thirty heroes', () => withOwned(62, 30)],
  ['one hero left', () => withOwned(63, PULL_HEROES.length - 1)],
  ['every hero', () => withOwned(64, PULL_HEROES.length)],
  ['the pity due', () => {
    const m = withOwned(65, 12);
    (m.unlock ??= {})[toCollect(m)[4]] = 1;
    m.unlockDry = pityAt(ownedCount(m)) - 1;
    return m;
  }],
  ['an old save', () => startedMeta(66)],
  ['a guided new save', () => {
    const m = fresh(67);
    m.firstSteps = { ...(m.firstSteps ?? {}), ran: true } as Meta['firstSteps'];
    return m;
  }],
];

test('the odds sheet against the draw: 200,000 ravens through pullOnce, every outcome at the chance the sheet states and none it does not list', () => {
  const N = 200_000;
  const per = Math.ceil(N / STATES.length);
  for (const [name, make] of STATES) {
    const base = make();
    const o = stoneOdds(base);
    const want = new Map<string, number>();
    for (const x of o.outcomes) want.set(`${x.what}:${x.kind}`, (want.get(`${x.what}:${x.kind}`) ?? 0) + x.chance);
    assert.ok(Math.abs([...want.values()].reduce((a, b) => a + b, 0) - 1) < 1e-9, `${name}: the sheet adds up to 100%`);
    const got = new Map<string, number>();
    const snap = JSON.stringify(base);
    let lucky = 0;
    for (let i = 0; i < per; i++) {
      // (the same save each time, the draw's own stream a step on: `pulls` is its step)
      const m = JSON.parse(snap) as Meta;
      m.pulls = i;
      const p = pullOnce(m);
      if (p.lucky) lucky++;
      const k = `${p.lucky ? (p.isNew ? 'whole' : 'rank10') : 'shard'}:${p.kind}`;
      got.set(k, (got.get(k) ?? 0) + 1);
      // (and what the outcome is said to be is what arrived)
      if (p.lucky && p.isNew) assert.ok(m.unlocked.includes(p.kind) && !base.unlocked.includes(p.kind));
      else if (p.lucky) assert.equal(p.shards, LUCKY_RANK_SHARDS);
      else assert.equal((p.unlock ?? 0) + p.shards + (p.crowns ?? 0) / OVERFLOW_CROWNS, 1, 'one reply, a plea or an oath');
    }
    for (const k of got.keys()) assert.ok(want.has(k), `${name}: the draw gave ${k}, which the sheet does not list`);
    for (const [k, p] of want) holds(got.get(k) ?? 0, per, p, `${name}, ${k}`);
    holds(lucky, per, o.lucky, `${name}, the lucky raven`);
    if (!o.whole) assert.equal(o.lucky, 1 / LUCKY_ODDS);
  }
});

test('a guided new save\'s sheet says its first ravens each bring a whole hero, as the draw does', () => {
  const m = STATES.find(([n]) => n === 'a guided new save')![1]();
  const o = stoneOdds(m);
  assert.equal(o.whole, true);
  assert.equal(o.lucky, 1);
  assert.ok(o.outcomes.every((x) => x.what === 'whole'));
  assert.match(luckyWords(false, true), new RegExp(`until you have ${WHOLE_UNTIL}`));
  while (m.unlocked.length < WHOLE_UNTIL) assert.ok(pullOnce(m).isNew, 'a whole hero');
  // (then the ordinary sheet)
  assert.equal(stoneOdds(m).whole, undefined);
  assert.equal(stoneOdds(m).lucky, 1 / LUCKY_ODDS);
});

test('the pity at every size of roster: not a raven early, not a raven late, to the hero nearest to joining, and its count kept by a save and a load', () => {
  const store = () => ({ data: {} as Record<string, string>, setItem(k: string, v: string) { this.data[k] = v; }, getItem(k: string) { return this.data[k] ?? null; } });
  for (let owned = 3; owned < PULL_HEROES.length; owned++) {
    const base = withOwned(70 + owned, owned);
    const at = pityAt(owned);
    const near = toCollect(base)[toCollect(base).length - 1];
    if (needOf(base) > 1) (base.unlock ??= {})[near] = 1;
    // (one raven short of the wait: the next is not the pity's)
    const early = copy(base);
    early.unlockDry = at - 2;
    assert.ok(!pityDue(early), `${owned} owned: not due at ${at - 1}`);
    // (the count is carried through a save and a load, and the raven after is the pity's)
    const m = copy(base);
    m.unlockDry = at - 1;
    assert.equal(pleaWithin(m), 1);
    const st = store();
    assert.ok(saveMeta(m, st));
    const back = loadMeta(1, st);
    assert.equal(back.unlockDry, at - 1, 'the count survives the save');
    assert.ok(pityDue(back), `${owned} owned: due at ${at}`);
    const had = haveOf(back, near);
    const p = pullOnce(back, { lucky: false });
    // (with no hero begun, the nearest is any of those still to find, the pity's own pick among equals)
    assert.ok(p.pity && (needOf(base) > 1 ? p.kind === near : toCollect(base).includes(p.kind)), `${owned} owned: the pity's raven flies to the nearest`);
    assert.ok(p.unlock === 1 || p.isNew);
    assert.ok(back.unlocked.includes(p.kind) || (p.kind === near && haveOf(back, near) === had + 1));
    assert.equal(back.unlockDry, 0, 'and the count starts again');
  }
  // (with every hero found there is none to steer to: the count runs on and no raven is the pity's)
  const all = withOwned(99, PULL_HEROES.length);
  all.unlockDry = 10_000;
  assert.ok(!pityDue(all));
  assert.ok(!pullOnce(all, { lucky: false }).pity);
});

test('the Rookery\'s line keeps its word: whenever it says a new plea is sure within N ravens, one comes within N (300 saves, sixty ravens each, saved and loaded on the way)', () => {
  let read = 0;
  let pities = 0;
  for (let s = 0; s < 300; s++) {
    // (most saves begin at a roster where the wait matters: a few heroes left to find)
    let m = withOwned(1000 + s, 3 + (s % 53));
    let watch: number | null = null;
    for (let i = 0; i < 60 && toCollect(m).length; i++) {
      if (watch === null) {
        const said = /sure within ([\d,]+) raven/.exec(pityLine(m));
        assert.ok(said, pityLine(m));
        watch = Number(said[1].replace(/,/g, ''));
        assert.equal(watch, pleaWithin(m));
        read++;
      }
      if (i % 7 === 3) {
        const st = { data: {} as Record<string, string>, setItem(k: string, v: string) { this.data[k] = v; }, getItem(k: string) { return this.data[k] ?? null; } };
        saveMeta(m, st);
        m = loadMeta(1, st);
      }
      const near = closest(m);
      const p = pullOnce(m);
      if (p.pity) {
        pities++;
        assert.equal(p.kind, near);
      }
      if (p.unlock || p.isNew) watch = null;
      else {
        watch--;
        assert.ok(watch > 0, `save ${s}, raven ${i}: the line's ravens are spent and no new plea came`);
      }
    }
  }
  assert.ok(read > 1000);
  // (the last hero of a full roster: the wait run to its end, the pity's own raven)
  const last = withOwned(2000, PULL_HEROES.length - 1);
  const n = pleaWithin(last);
  assert.equal(n, pityAt(PULL_HEROES.length - 1));
  let came = 0;
  for (let i = 1; i <= n && !came; i++) {
    const p = pullOnce(last, { lucky: false });
    if (p.unlock || p.isNew) came = i;
  }
  assert.ok(came >= 1 && came <= n, `a plea by raven ${came} of ${n}`);
  assert.ok(pities >= 0);
});

test('a raven costs one raven, ten cost ten, and none is lost: every reply is a plea, an oath, a hero or crowns', () => {
  const m = fresh(81);
  m.stones = 25;
  assert.equal(stoneCost(1), 1);
  assert.equal(stoneCost(10), 10);
  const tally = (got: Pull[]) => got.forEach((p) => assert.ok(p.isNew || p.unlock || p.shards || p.crowns, 'a reply that gave nothing'));
  tally(useStones(m, 10)!);
  assert.equal(m.stones, 15);
  tally(useStones(m, 1)!);
  assert.equal(m.stones, 14);
  tally(useStones(m, 10)!);
  assert.equal(m.stones, 4);
  const was = JSON.stringify(m);
  assert.equal(useStones(m, 10), null, 'four ravens do not send ten');
  assert.equal(JSON.stringify(m), was);
});

test('with every hero found, and then every hero with nothing left to earn, a raven still pays: an oath, then crowns, and the game says so', () => {
  const m = withOwned(82, PULL_HEROES.length);
  assert.match(pityLine(m), /every hero/);
  assert.match(pityLine(m), new RegExp(`${OVERFLOW_CROWNS} crowns`));
  // (every hero found: each raven a renewed oath, the lucky one ten)
  const shards = (): number => Object.values(m.shards).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 300; i++) {
    const s0 = shards();
    const c0 = m.crowns;
    const p = pullOnce(m);
    assert.equal(shards() - s0 + (m.crowns - c0) / OVERFLOW_CROWNS, p.lucky ? LUCKY_RANK_SHARDS : 1);
  }
  // (every hero at the cap: each raven its crowns, the lucky one ten times them; never nothing)
  for (const k of m.unlocked) m.shards[k] = SHARD_CAP;
  for (let i = 0; i < 300; i++) {
    const c0 = m.crowns;
    const p = pullOnce(m);
    assert.equal(p.shards, 0);
    assert.equal(m.crowns - c0, OVERFLOW_CROWNS * (p.lucky ? LUCKY_RANK_SHARDS : 1));
    assert.equal(p.crowns, m.crowns - c0, 'and the reply names them');
  }
  assert.match(CAP_WORDS, new RegExp(`${OVERFLOW_CROWNS} crowns`));
  assert.match(CAP_WORDS, new RegExp(`${OVERFLOW_CROWNS * LUCKY_RANK_SHARDS} crowns`));
  // (a gift of shards that crosses the cap pays the rest in crowns, not a shard lost)
  const g = withOwned(83, 5);
  const k = g.unlocked[0];
  g.shards[k] = SHARD_CAP - 2;
  const c0 = g.crowns;
  const out = giveShards(g, k, 5);
  assert.deepEqual([out.rank, out.crowns, g.crowns - c0, g.shards[k]], [2, 3 * OVERFLOW_CROWNS, 3 * OVERFLOW_CROWNS, SHARD_CAP]);
  // (the lucky summary names the tribute when that is what came: the page's own words)
  assert.match(readFileSync('src/gacha.ts', 'utf8'), /p\.lucky && !p\.shards && p\.crowns \? 'Lucky! A great tribute for your kingdom'/);
});

test('a hero\'s bar: its pleas fill it, it joins exactly as the last arrives, and a hero found by a lucky raven loses no one else\'s pleas', () => {
  for (let owned = 3; owned < PULL_HEROES.length; owned += 4) {
    const m = withOwned(84, owned);
    const k = toCollect(m)[0];
    const other = toCollect(m)[1];
    if (other) (m.unlock ??= {})[other] = 1;
    const need = needOf(m);
    for (let i = 1; i <= need; i++) {
      const g = giveShards(m, k, 1);
      assert.equal(g.joined, i === need, `${owned} owned: plea ${i} of ${need}`);
    }
    assert.ok(m.unlocked.includes(k));
    if (other) assert.equal(haveOf(m, other), 1);
  }
  assert.equal(drawPool(fresh(85)).length, PULL_HEROES.length);
});

// ---------------------------------------------------------------------------------------------------------------- the Relic Altar

test('the Relic Altar: a raven a pull, two shards a pull, the rarities at the chances its card states, a Legendary\'s every thirtieth, the count kept by a save (200,000 pulls)', () => {
  // (the card's line is built from the draw's own table)
  const src = readFileSync('src/relicAltar.ts', 'utf8');
  assert.match(src, /Common \$\{ALTAR_ODDS\.common\}%, Rare \$\{ALTAR_ODDS\.rare\}%, Epic \$\{ALTAR_ODDS\.epic\}%, Legendary \$\{ALTAR_ODDS\.legendary\}%/);
  assert.match(src, /\$\{ALTAR_SHARDS\} shards a raven/);
  assert.match(src, /every \$\{ALTAR_PITY\}th pull a Legendary's/);
  assert.equal(Object.values(ALTAR_ODDS).reduce((a, b) => a + (b ?? 0), 0), 100, 'the card states them as percentages');
  const N = 200_000;
  let m = startedMeta(91);
  m.stones = N + 5;
  const tally: Record<string, number> = {};
  let plain = 0;
  for (let done = 0; done < N; ) {
    if (done === 50_000) {
      // (a save and a load between two pulls: the wait for the Legendary goes on from where it was)
      altarPull(m, 17);
      done += 17;
      const left = pityIn(m);
      const st = { data: {} as Record<string, string>, setItem(k: string, v: string) { this.data[k] = v; }, getItem(k: string) { return this.data[k] ?? null; } };
      assert.ok(saveMeta(m, st));
      m = loadMeta(1, st);
      assert.equal(pityIn(m), left);
      const next = altarPull(m, left);
      done += left;
      assert.ok(next[left - 1].pity && next.slice(0, -1).every((g) => !g.pity), 'the Legendary comes on the pull the card counted to');
    }
    const s0 = m.stones!;
    const got = altarPull(m, 1000);
    assert.equal(s0 - m.stones!, got.length * ALTAR_COST);
    got.forEach((g, j) => {
      const nth = done + j + 1;
      assert.equal(g.n, ALTAR_SHARDS);
      assert.equal(g.pity, nth % ALTAR_PITY === 0, `pull ${nth}`);
      const r = KEPT[g.id].rarity;
      if (g.pity) assert.equal(r, 'legendary');
      else {
        plain++;
        tally[r] = (tally[r] ?? 0) + 1;
      }
    });
    done += got.length;
  }
  for (const [r, w] of Object.entries(ALTAR_ODDS)) holds(tally[r] ?? 0, plain, (w ?? 0) / 100, `the altar, ${r}`);
  // (no ravens, no pull)
  const none = startedMeta(92);
  none.stones = 0;
  const was = JSON.stringify([none.stones, none.crowns]);
  assert.equal(altarPull(none, 10).length, 0);
  assert.equal(JSON.stringify([none.stones, none.crowns]), was);
});

test('the Relic Altar with every relic at its last rank says, before a raven goes, that a pull pays crowns and about how many (60,000 pulls)', () => {
  // (not before: a save with relics still to rank is told nothing, and one relic short of full is not "spent")
  assert.equal(altarSpentLine(startedMeta(93)), undefined);
  const short = fullRelics(startedMeta(94));
  const one = KEPT_IDS.find((id) => KEPT[id].rarity === 'legendary')!;
  reliquaryOf(short).ranks[one] = RANK_MAX - 1;
  assert.ok(!altarSpent(short) && altarSpentLine(short) === undefined, 'one Legendary a rank short: not yet');
  const m = fullRelics(startedMeta(95));
  assert.ok(altarSpent(m));
  const line = altarSpentLine(m)!;
  const said = Number(/about (\d+) a pull/.exec(line)?.[1]);
  assert.ok(said > 0, line);
  // (the card shows it: the altar's page asks for the line and lays it above its odds)
  const src = readFileSync('src/relicAltar.ts', 'utf8');
  assert.ok(src.indexOf('altarSpentLine(m)') > 0 && src.indexOf('altarSpentLine(m)') < src.indexOf('menuFoot('), 'the line is laid before the Pull button');
  // (and the pulls pay it: crowns alone, nothing else in the purse moved but the ravens)
  const N = 60_000;
  m.stones = N;
  const was = purse(m);
  const got = altarPull(m, N);
  const now = purse(m);
  assert.equal(got.length, N);
  assert.equal(now.relics, was.relics, 'no relic moved');
  assert.equal(now.crowns - was.crowns, got.reduce((a, g) => a + g.crowns, 0));
  assert.ok(got.every((g) => g.crowns === ALTAR_SHARDS * OVER_CROWNS[KEPT[g.id].rarity as keyof typeof OVER_CROWNS]), 'every pull paid its rarity\'s rate');
  const mean = (now.crowns - was.crowns) / N;
  assert.ok(Math.abs(mean - altarSpentCrowns()) < 2, `stated about ${altarSpentCrowns().toFixed(2)} a pull, measured ${mean.toFixed(2)}`);
  assert.ok(Math.abs(mean - said) < 3, `the line says about ${said}, measured ${mean.toFixed(2)}`);
});
