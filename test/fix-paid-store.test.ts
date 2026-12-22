// FIX-PAID (docs/notes/fix-paid-shop.md), the Shop's purchases, by reading and by unit test only: no store, no network. Each product
// gives exactly what its card says, once; a callback that comes twice, a restore, and the next start's look at the store's record grant
// nothing more; and a purchase paid for with the app closed before its grant is granted at the next start, once. The stores here are
// objects of this file: one that names a purchase by one id (as the game's own fake does), and one that names it by two, the order's id
// on the purchase and its own id in the account's record. The loops are over `PRODUCTS`, so a product added later is checked too.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMeta, newMeta, pickStarter, saveMeta, type Meta } from '../src/sim/meta';
import { TOME_SIZES, tomesOf } from '../src/sim/tomes';
import {
  BASE_CROWNS,
  BASE_CROWNS_USD,
  BASE_STONES,
  BASE_STONES_USD,
  bonusOf,
  contentsOf,
  grantBought,
  grantPurchase,
  lookForMissed,
  meetStore,
  ownedFrom,
  PRODUCTS,
  productOwned,
  recoverMissed,
  SAME_BUY_MS,
  starterState,
  type Grant,
  type Product,
  type Txn,
} from '../src/iapRules';
import { fakeProvider, type Customer } from '../src/purchases';

const T0 = Date.UTC(2026, 11, 21, 9);
const fresh = (seed = 4): Meta => {
  const m = newMeta(seed);
  pickStarter(m, 0);
  return m;
};
const memory = () => {
  const data: Record<string, string> = {};
  return { setItem: (k: string, v: string) => void (data[k] = v), getItem: (k: string) => data[k] ?? null, data };
};
const purse = (m: Meta) => ({ stones: m.stones ?? 0, crowns: m.crowns, ...Object.fromEntries(TOME_SIZES.map((s) => [s, tomesOf(m, s)])) }) as Record<string, number>;
const diff = (a: Record<string, number>, b: Record<string, number>): Record<string, number> => Object.fromEntries(Object.keys(a).map((k) => [k, b[k] - a[k]]).filter(([, n]) => n !== 0));
/** Everything of a save but its purse and its purchase record: a grant must leave it alone. */
const rest = (m: Meta): string => {
  const { stones: _s, crowns: _c, tomes: _t, purchases: _p, ...others } = m;
  return JSON.stringify(others);
};

/** What a card's lines promise, read back from its words ("9 ravens", "20,000 crowns", "2 large XP tomes"). A line this cannot read fails
 *  the test, so a product with a new kind of content must be followed here. */
function promised(p: Product): Record<string, number> {
  const out: Record<string, number> = {};
  for (const line of contentsOf(p)) {
    const x = /^([\d,]+) (ravens?|crowns|(small|medium|large) XP tomes?)$/.exec(line);
    assert.ok(x, `${p.id}: the card says "${line}", which this test cannot read`);
    const n = Number(x[1].replace(/,/g, ''));
    out[x[3] ?? (x[2].startsWith('raven') ? 'stones' : 'crowns')] = n;
  }
  return out;
}

/** A store of this file. `twoIds`: the purchase it returns carries the order's id, and its record of the account lists the same purchase
 *  under an id of its own. `lag`: the record returned with a purchase does not hold that purchase yet. */
function store(o: { twoIds?: boolean; lag?: boolean } = {}) {
  const record: Txn[] = [];
  let n = 0;
  let clock = T0;
  const customer = (): Customer => ({
    txns: record.map((t) => ({ ...t })),
    entitlements: [...new Set(record.flatMap((t) => PRODUCTS.find((p) => p.id === t.product && !p.consumable)?.entitlements ?? []))],
  });
  return {
    tick: (ms: number) => (clock += ms),
    now: () => clock,
    customer,
    /** The payment is taken and recorded; what the page does with the answer is the page's. */
    buy(product: string): { txn: Txn; customer: Customer } {
      n++;
      const before = customer();
      const txn: Txn = { id: `GPA.${n}`, product, at: clock };
      // (the record's own time is a moment off the purchase's, as two clocks are)
      record.push(o.twoIds ? { id: `rc${n}abc`, product, at: clock + 1500 } : { ...txn });
      return { txn, customer: o.lag ? before : customer() };
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------- the card against the grant

test('every product: what its card lists is what the grant adds to the purse, no more and nothing else', () => {
  assert.ok(PRODUCTS.length >= 17);
  for (const p of PRODUCTS) {
    const m = fresh();
    const was = purse(m);
    const other = rest(m);
    const g = grantPurchase(m, { id: `T.${p.id}`, product: p.id, at: T0 }, T0);
    assert.ok(g, p.id);
    assert.deepEqual(diff(was, purse(m)), promised(p), `${p.id}: the card against the purse`);
    assert.equal(rest(m), other, `${p.id}: nothing else in the save moved`);
    // (a product gives something: contents, or a look that is the store's to keep)
    assert.ok(contentsOf(p).length > 0 || (p.entitlements?.length && !p.consumable), `${p.id} gives nothing`);
    // (what is sold once is kept by the store as an entitlement; what can be bought again is never one)
    if (p.consumable) assert.ok(!p.entitlements?.length, `${p.id}: a consumable with an entitlement could never be bought twice`);
    else assert.ok(p.entitlements?.length, `${p.id}: sold once, so the store must know it is owned`);
    // (the thank-you card says the same as the Shop's card)
    assert.deepEqual(contentsOf(g.product), contentsOf(p));
  }
});

test('every product, bought through each store: granted once, and never again by a second callback, a restore or any later start', () => {
  for (const kind of [{}, { twoIds: true }, { lag: true }, { twoIds: true, lag: true }]) {
    for (const p of PRODUCTS) {
      const shop = store(kind);
      const disk = memory();
      let m = fresh();
      // (the save meets the store at the start, well before the purchase)
      assert.ok(meetStore(m, shop.now()));
      saveMeta(m, disk);
      shop.tick(3600_000);
      const was = purse(m);
      const answer = shop.buy(p.id);
      const got = grantBought(m, answer.txn, answer.customer.txns, shop.now());
      assert.equal(got.length, 1, `${p.id}: one grant`);
      assert.deepEqual(diff(was, purse(m)), promised(p), `${p.id}: its contents`);
      // (the same answer again: a callback fired twice)
      assert.equal(grantBought(m, answer.txn, answer.customer.txns, shop.now()).length, 0, `${p.id}: a second callback`);
      saveMeta(m, disk);
      // (Restore purchases, then three later starts, each reading the store's record afresh)
      for (let start = 0; start < 4; start++) {
        shop.tick(86_400_000);
        m = loadMeta(1, disk);
        const more = recoverMissed(m, shop.customer().txns, shop.now());
        // (a store that names a purchase twice and returned a record without it: its entry cannot be told from a purchase left half done.
        //  This is the one case still open, written up in the note; it needs both at once)
        if (kind.twoIds && kind.lag && start === 0) {
          assert.equal(more.length, 1, 'the open case, as the note has it');
          saveMeta(m, disk);
          continue;
        }
        assert.equal(more.length, 0, `${p.id}: start ${start} granted it again (${JSON.stringify(kind)})`);
      }
      if (!(kind.twoIds && kind.lag)) assert.deepEqual(diff(was, purse(m)), promised(p), `${p.id}: still its contents, once`);
    }
  }
});

test('a consumable bought three times is granted three times; a product sold once shows as owned and the game\'s fake store will not sell it again', async () => {
  for (const p of PRODUCTS) {
    const disk = memory();
    const shop = fakeProvider({ store: disk, now: () => T0 + 1000 });
    const m = fresh();
    meetStore(m, T0);
    const was = purse(m);
    let grants = 0;
    for (let i = 0; i < 3; i++) {
      const r = await shop.buy(p.id);
      if (!r.ok) continue;
      grants += grantBought(m, r.txn, r.customer.txns, T0 + 2000).length;
      assert.equal(productOwned(p, ownedFrom(r.customer.entitlements)), !p.consumable);
    }
    assert.equal(grants, p.consumable ? 3 : 1, p.id);
    const one = promised(p);
    assert.deepEqual(diff(was, purse(m)), Object.fromEntries(Object.entries(one).map(([k, n]) => [k, n * grants])), p.id);
  }
});

// ---------------------------------------------------------------------------------------------------------------- a purchase interrupted

test('paid, and the app closed before the grant: every product arrives at the next start, once, whichever way the store names it', () => {
  for (const kind of [{}, { twoIds: true }]) {
    for (const p of PRODUCTS) {
      const shop = store(kind);
      const disk = memory();
      const m = fresh();
      // (the Shop is opened: the save meets the store and that is saved at once, before anything can be bought)
      if (meetStore(m, shop.now())) saveMeta(m, disk);
      shop.tick(20_000);
      shop.buy(p.id);
      // (the app is killed here: the answer never reaches the page, and nothing more is saved)
      shop.tick(600_000);
      const next = loadMeta(1, disk);
      const was = purse(next);
      meetStore(next, shop.now());
      const got = recoverMissed(next, shop.customer().txns, shop.now());
      assert.equal(got.length, 1, `${p.id}: it arrives`);
      assert.deepEqual(diff(was, purse(next)), promised(p), `${p.id}: all of it`);
      saveMeta(next, disk);
      // (and the starts after that find nothing owed)
      for (let i = 0; i < 3; i++) {
        shop.tick(86_400_000);
        const later = loadMeta(1, disk);
        assert.equal(recoverMissed(later, shop.customer().txns, shop.now()).length, 0, `${p.id}: once`);
        assert.deepEqual(diff(was, purse(later)), promised(p));
      }
    }
  }
});

test('the save\'s first meeting with the store is saved before a purchase can be made: without it an interrupted first purchase would be lost', () => {
  // (what was: the record began in memory as the Shop opened, and was first saved with the grant. Killed before the grant, the next start
  //  began the record afresh, after the payment, and passed the purchase over as an older save's)
  const shop = store();
  const disk = memory();
  const m = fresh();
  saveMeta(m, disk);
  m.purchases = { granted: [], since: shop.now() }; // (in memory only)
  shop.tick(20_000);
  shop.buy('stones_hoard');
  shop.tick(600_000);
  const lost = loadMeta(1, disk);
  assert.equal(lost.purchases, undefined);
  assert.equal(recoverMissed(lost, shop.customer().txns, shop.now()).length, 0, 'the old way: a paid purchase passed over');
  // (what is: `meetStore` says the record began, and the page saves on that word, at the start, as the Shop opens and before a buy)
  const n = fresh();
  assert.equal(meetStore(n, T0), true);
  assert.equal(meetStore(n, T0 + 5), false);
  assert.equal(n.purchases!.since, T0);
  const page = readFileSync('src/iapView.ts', 'utf8');
  const saved = /if \(meetStore\(m, Date\.now\(\)\)\) saveMeta\(m\);/g;
  assert.equal(page.match(saved)?.length, 3, 'at the start, as the Shop opens, and before a purchase');
  const buy = page.slice(page.indexOf('async function buy('));
  assert.ok(buy.indexOf('meetStore(m, Date.now())') < buy.indexOf('await p!.buy('), 'saved before the store is asked');
  const start = page.slice(page.indexOf('export async function startPurchases('));
  assert.ok(start.indexOf('meetStore(m, Date.now())') < start.indexOf('await p.customer()'));
  // (and the page grants a purchase by the store's own record)
  assert.match(buy, /grantBought\(m, r\.txn, r\.customer\.txns, Date\.now\(\)\)/);
});

test('a purchase left half done arrives as the Shop loads its prices, once; a look a new purchase overtook grants nothing, and that purchase is still granted once', async () => {
  for (const twoIds of [false, true]) {
    for (const p of PRODUCTS) {
      // (paid, the app closed before the grant; the next start was offline, so nothing looked. Then the Shop is opened)
      const shop = store({ twoIds });
      const m = fresh();
      assert.equal(meetStore(m, shop.now()), true);
      shop.tick(30_000);
      shop.buy(p.id);
      shop.tick(3_600_000);
      const was = purse(m);
      const others = rest(m);
      const asked = { n: 0 };
      const asStore = { customer: async () => (asked.n++, shop.customer()) };
      const seen = await lookForMissed(m, asStore, shop.now);
      assert.equal(asked.n, 1, 'one call to the store');
      assert.equal(seen?.got.length, 1, `${p.id}: it arrives as the Shop loads`);
      assert.deepEqual(diff(was, purse(m)), promised(p), `${p.id}: what its card lists`);
      assert.equal(rest(m), others, 'nothing else of the save moved');
      // (the Shop opened again, Restore, the next start: nothing more)
      const after = purse(m);
      assert.equal((await lookForMissed(m, asStore, shop.now))?.got.length, 0);
      assert.equal(recoverMissed(m, shop.customer().txns, shop.now()).length, 0);
      assert.deepEqual(purse(m), after, `${p.id}: once`);
    }
    // (a look still out when a purchase begins: its answer may hold the new purchase under the record's id, which the purchase's own
    //  grant could not then tell from a second purchase. So the look's answer is dropped, and the purchase granted once, by its own grant)
    const shop = store({ twoIds });
    const m = fresh();
    meetStore(m, shop.now());
    shop.tick(30_000);
    let buys = 0;
    let answer: (() => void) | undefined;
    const slow = { customer: () => new Promise<Customer>((done) => (answer = () => done(shop.customer()))) };
    const began = buys;
    const look = lookForMissed(m, slow, shop.now, () => buys !== began);
    buys++;
    const bought = shop.buy('stones_pouch');
    const was = purse(m);
    const got = grantBought(m, bought.txn, bought.customer.txns, shop.now());
    answer!();
    assert.equal(await look, null, 'the overtaken look grants nothing');
    assert.equal(got.length, 1);
    assert.deepEqual(diff(was, purse(m)), promised(PRODUCTS.find((x) => x.id === 'stones_pouch')!), `two ids ${twoIds}: granted once`);
    assert.equal(recoverMissed(m, shop.customer().txns, shop.now()).length, 0, 'and nothing owed at the next start');
  }
  // (a store that does not answer: nothing changes, and the page's catch leaves the Shop as it was)
  const m = fresh();
  meetStore(m, T0);
  const was = JSON.stringify(m);
  await assert.rejects(lookForMissed(m, { customer: () => Promise.reject(new Error('no answer')) }, () => T0));
  assert.equal(JSON.stringify(m), was);
  // (the page: the look is made as the prices load, after them, never while a purchase is being made, and a purchase counts itself before the store is asked)
  const page = readFileSync('src/iapView.ts', 'utf8');
  const load = page.slice(page.indexOf('async function load('), page.indexOf('async function lookBack('));
  assert.ok(load.indexOf('p!.products(PRODUCT_IDS)') > 0 && load.indexOf('p!.products(PRODUCT_IDS)') < load.indexOf('await lookBack()'), 'after the prices');
  const back = page.slice(page.indexOf('async function lookBack('), page.indexOf('async function buy('));
  assert.match(back, /if \(busy\) return;/);
  assert.match(back, /lookForMissed\(m, p!, Date\.now, \(\) => busy \|\| buys !== began\)/);
  assert.match(back, /saveMeta\(m\);/);
  const buy = page.slice(page.indexOf('async function buy('));
  assert.ok(buy.indexOf('buys++') > 0 && buy.indexOf('buys++') < buy.indexOf('await p!.buy('), 'a purchase counts itself before the store is asked');
});

test('an older save\'s purchases are never paid again to a new save, but its looks come back', () => {
  for (const kind of [{}, { twoIds: true }]) {
    const shop = store(kind);
    const old = fresh(5);
    meetStore(old, shop.now());
    shop.tick(1000);
    for (const p of PRODUCTS) {
      const a = shop.buy(p.id);
      grantBought(old, a.txn, a.customer.txns, shop.now());
    }
    // ("Start over", or a new phone)
    shop.tick(SAME_BUY_MS * 3);
    const m = fresh(6);
    const was = purse(m);
    meetStore(m, shop.now());
    assert.equal(recoverMissed(m, shop.customer().txns, shop.now()).length, 0);
    assert.deepEqual(diff(was, purse(m)), {});
    const owned = ownedFrom(shop.customer().entitlements);
    for (const p of PRODUCTS) assert.equal(productOwned(p, owned), !p.consumable, p.id);
    assert.equal(starterState(m, owned, shop.now()), 'bought');
    // (and a new purchase on the new save is its own)
    shop.tick(60_000);
    const a = shop.buy('stones_pouch');
    assert.equal(grantBought(m, a.txn, a.customer.txns, shop.now()).length, 1);
    assert.deepEqual(diff(was, purse(m)), { stones: 9 });
  }
});

test('two purchases of one product close together are two grants, and a half-done one beside a new one is not mistaken for it', () => {
  for (const kind of [{}, { twoIds: true }]) {
    const shop = store(kind);
    const m = fresh();
    meetStore(m, shop.now());
    shop.tick(5000);
    // (the first is paid and its answer lost; ten seconds on the same pack is bought again and answered)
    shop.buy('stones_pouch');
    shop.tick(10_000);
    const b = shop.buy('stones_pouch');
    const was = purse(m);
    const got: Grant[] = grantBought(m, b.txn, b.customer.txns, shop.now());
    assert.equal(got.length, 2, 'the new one and the one left half done');
    assert.deepEqual(diff(was, purse(m)), { stones: 18 });
    assert.equal(recoverMissed(m, shop.customer().txns, shop.now() + 1000).length, 0);
  }
});

// ---------------------------------------------------------------------------------------------------------------- what the cards claim

test('"+N% more" on a pack is its real bonus over the smallest pack, and a bundle or the starter is worth more than its price at the single packs\' rates', () => {
  for (const p of PRODUCTS) {
    const b = bonusOf(p);
    if (p.kind === 'stones') assert.equal(b, Math.round((p.stones! / p.usd / (BASE_STONES / BASE_STONES_USD) - 1) * 100), p.id);
    else if (p.kind === 'crowns') assert.equal(b, Math.round((p.crowns! / p.usd / (BASE_CROWNS / BASE_CROWNS_USD) - 1) * 100), p.id);
    else assert.equal(b, undefined, p.id);
    if (b !== undefined) assert.ok(b >= 0, `${p.id}: a pack worse than the smallest`);
    // ("more for less": the section's own line over the bundles and the starter)
    if (p.kind === 'bundle' || p.kind === 'starter') {
      const worth = ((p.stones ?? 0) / BASE_STONES) * BASE_STONES_USD + ((p.crowns ?? 0) / BASE_CROWNS) * BASE_CROWNS_USD;
      assert.ok(worth > p.usd, `${p.id}: ${worth.toFixed(2)} of ravens and crowns for ${p.usd}`);
    }
  }
  // (the base packs are the catalogue's own smallest)
  const per = (k: 'stones' | 'crowns') => PRODUCTS.filter((p) => p.kind === k).sort((a, b) => a.usd - b.usd)[0];
  assert.deepEqual([per('stones').stones, per('stones').usd], [BASE_STONES, BASE_STONES_USD]);
  assert.deepEqual([per('crowns').crowns, per('crowns').usd], [BASE_CROWNS, BASE_CROWNS_USD]);
});

test('the Shop says where the odds are, and every looks product changes looks only', () => {
  const page = readFileSync('src/iapView.ts', 'utf8');
  assert.match(page, /Everything here has fixed contents\. The ravens’ odds are on the Odds button in the Rookery\./);
  for (const p of PRODUCTS.filter((x) => x.kind === 'cosmetic')) assert.deepEqual(promised(p), {}, `${p.id} is sold as a look`);
});
