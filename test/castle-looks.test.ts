// BUILDING-LOOKS (docs/notes/building-looks.md, `src/sim/castleLooks.ts`): a building shown in a look it has had, bought once with crowns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { newMeta, type Meta } from '../src/sim/meta';
import { siteTop } from '../src/sim/castle';
import { castleRank, castleTopRank, wallRings } from '../src/sim/keepMap';
import { DRESS_IDS, buyLook, latestLook, lookPrice, looksIn, looksTotal, ownsLook, readLooks, shownLook, wearLook } from '../src/sim/castleLooks';

const save = (over: Partial<Meta['castle']> = {}, crowns = 5_000_000): Meta => {
  const m = newMeta(1);
  m.crowns = crowns;
  Object.assign(m.castle, { library: 5, treasury: 3 }, over);
  return m;
};
const full = (): Meta => {
  const m = save();
  for (const id of DRESS_IDS) if (id !== 'keep') (m.castle as unknown as Record<string, number>)[id] = siteTop(id);
  m.castle.sanctum = siteTop('sanctum');
  m.castle.heroHall = siteTop('heroHall');
  return m;
};

test('the latest look is free and shown; an old save owns nothing and looks as it did', () => {
  const m = save();
  assert.equal(shownLook(m, 'library'), 4);
  assert.equal(shownLook(m, 'treasury'), 2);
  assert.ok(ownsLook(m, 'library', 4) && !ownsLook(m, 'library', 3));
  assert.equal(shownLook(m, 'barracks'), -1, 'a building that does not stand has no look');
  assert.equal(m.looks, undefined);
  assert.equal(shownLook(full(), 'keep'), 5);
});

test('an earlier look is bought once, kept, and shown at once; the crowns go once', () => {
  const m = save();
  assert.ok(buyLook(m, 'library', 1));
  assert.equal(m.crowns, 5_000_000 - lookPrice('library', 1));
  assert.equal(shownLook(m, 'library'), 1);
  assert.ok(!buyLook(m, 'library', 1), 'not twice');
  assert.equal(m.crowns, 5_000_000 - lookPrice('library', 1));
  assert.ok(wearLook(m, 'library', 4));
  assert.equal(shownLook(m, 'library'), 4);
  assert.ok(wearLook(m, 'library', 1), 'free to choose again');
  assert.equal(shownLook(m, 'library'), 1);
});

test('nothing not had yet, not owned or not afforded can be shown or bought', () => {
  const m = save({}, lookPrice('library', 0) - 1);
  const was = JSON.stringify(m);
  assert.ok(!buyLook(m, 'library', 0), 'a crown short');
  assert.ok(!buyLook(m, 'library', 4), 'the latest is free: there is nothing to buy');
  assert.ok(!buyLook(m, 'treasury', 3), 'a level not reached');
  assert.ok(!buyLook(m, 'library', -1) && !buyLook(m, 'library', 0.5) && !buyLook(m, 'barracks', 0));
  assert.ok(!wearLook(m, 'library', 0) && !wearLook(m, 'treasury', 4));
  assert.equal(JSON.stringify(m), was, 'nothing changed');
});

test('an upgrade shows the new look; the old ones stay owned and can be chosen again', () => {
  const m = save();
  buyLook(m, 'treasury', 0);
  m.castle.treasury = 4;
  assert.equal(shownLook(m, 'treasury'), 3);
  assert.ok(ownsLook(m, 'treasury', 0) && !ownsLook(m, 'treasury', 2), 'the look just left is one to buy, as any earlier one is');
  assert.ok(wearLook(m, 'treasury', 0));
  assert.equal(shownLook(m, 'treasury'), 0);
});

test('looks only: the rank, the wall and the levels never change', () => {
  const m = full();
  const before = JSON.stringify([castleRank(m), castleTopRank(), wallRings(m.keep ?? { plots: {} }), m.castle]);
  for (const id of DRESS_IDS) for (let i = 0; i < looksIn(id) - 1; i++) assert.ok(buyLook(m, id, i), `${id} ${i}`);
  assert.equal(JSON.stringify([castleRank(m), castleTopRank(), wallRings(m.keep ?? { plots: {} }), m.castle]), before);
  assert.equal(latestLook(m, 'keep'), 5);
});

test('all of them cost about six or seven weeks of a year-old save’s crowns', () => {
  const t = looksTotal();
  // (42 before the Watchtower was retired, WATCHTOWER-GONE: its two looks went with it)
  assert.equal(t.n, 40);
  const days = t.crowns / 22_350;
  assert.ok(days > 35 && days < 50, `${days.toFixed(1)} days`);
  for (const id of DRESS_IDS) for (let i = 1; i < looksIn(id) - 1; i++) assert.ok(lookPrice(id, i) > lookPrice(id, i - 1));
});

test('the record is read from a save as it was written, and a broken one is mended', () => {
  const m = save();
  buyLook(m, 'library', 2);
  buyLook(m, 'treasury', 0);
  wearLook(m, 'treasury', 2);
  assert.deepEqual(readLooks(JSON.parse(JSON.stringify(m.looks))), m.looks);
  assert.equal(readLooks(undefined), undefined);
  assert.equal(readLooks({ own: 3, on: 'x' }), undefined);
  assert.deepEqual(readLooks({ own: { library: [2, 2, 9, -1, '1'], nowhere: [0] }, on: { library: { look: 1, at: 4 }, keep: { look: 0, at: 5 } } }), { own: { library: [2] }, on: {} });
});

test('every look has its picture, by day and at dusk, and the map draws the look on show', () => {
  for (const id of DRESS_IDS) for (let i = 0; i < looksIn(id); i++) for (const d of ['', '-dusk']) {
    const f = `src/art/keep-map/${id === 'keep' ? 'keep' : `b-${id}`}-${i}${d}.webp`;
    assert.ok(existsSync(f), f);
  }
  const view = readFileSync('src/keepMapView.ts', 'utf8');
  assert.match(view, /shownLook\(m, 'keep'\)/);
  assert.match(view, /shownLook\(m, id\)/);
});
