// KEPT-RELICS (docs/notes/kept-relics-2.md): the relic collection (`keptCollection.ts`): the three starting Commons, shards that unlock and
// rank a relic up, crowns past rank V, the sockets and the loadout a run carries, every source (chests, Hester's shelf, the traders, the first
// clears, the Relic Altar and its pity, the feats), each from a side stream of its own so nothing else moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMeta, startedMeta } from '../src/sim/meta';
import {
  addShards,
  ALTAR_PITY,
  altarPull,
  chestRelics,
  firstClearRelic,
  FIRST_CLEAR_SHARDS,
  loadoutOf,
  OVER_CROWNS,
  pityIn,
  rankOf,
  readReliquary,
  relicShelf,
  reliquaryOf,
  reliquaryShards,
  setRelic,
  settleFeats,
  shardsNeed,
  socketsOf,
  STARTER_RELICS,
  traderRelic,
  unseen,
  markSeen,
} from '../src/sim/keptCollection';
import { KEPT, KEPT_RELICS } from '../src/sim/keptRelics';
import { rollChest } from '../src/sim/armyStars';
import { armyById } from '../src/sim/armies';
import { stockOf } from '../src/sim/stall';
import { caravanStock } from '../src/sim/traders';
import { featsOf, keptMode } from '../src/sim/keptFeats';

test('every save starts with the three starting Commons, unlocked and set, the first time its collection is read', () => {
  const m = newMeta(3);
  assert.equal(m.reliquary, undefined, 'a fresh save has none written until it is read');
  assert.deepEqual(socketsOf(m), [...STARTER_RELICS]);
  for (const id of STARTER_RELICS) {
    assert.equal(KEPT[id].rarity, 'common');
    assert.equal(rankOf(m, id), 1);
  }
  // (CASTLE-GATES: the king carries them only once the Reliquary stands)
  assert.equal(loadoutOf(m), undefined, 'none carried before the Reliquary');
  m.castle.armoury = 1;
  assert.deepEqual(loadoutOf(m), STARTER_RELICS.map((id) => ({ id, rank: 1 })));
  assert.deepEqual(unseen(m), [], 'the starters need no reveal');
  // (with the switch off a run carries none)
  KEPT_RELICS.on = false;
  assert.equal(loadoutOf(m), undefined);
  KEPT_RELICS.on = true;
});

test('shards unlock a relic and rank it up on their own; past rank V they are crowns', () => {
  const m = newMeta(4);
  assert.equal(shardsNeed('astroLens', 0), 6);
  let g = addShards(m, 'astroLens', 5);
  assert.deepEqual([g.from, g.to], [0, 0]);
  g = addShards(m, 'astroLens', 1);
  assert.deepEqual([g.from, g.to], [0, 1], 'six shards unlock a Rare');
  g = addShards(m, 'astroLens', 5 + 8);
  assert.equal(g.to, 3, 'five to rank II, eight to rank III');
  assert.deepEqual(unseen(m), [{ id: 'astroLens', rank: 3, from: 0 }]);
  markSeen(m, 'astroLens');
  assert.deepEqual(unseen(m), []);
  const crowns = m.crowns;
  g = addShards(m, 'astroLens', 12 + 18 + 4);
  assert.equal(g.to, 5);
  assert.equal(g.crowns, 4 * OVER_CROWNS.rare);
  assert.equal(m.crowns, crowns + g.crowns);
  assert.equal(reliquaryOf(m).shards.astroLens, undefined);
  // (a Unique takes no shards)
  assert.equal(addShards(m, 'firstCrown', 50).to, 0);
});

test('the sockets: a relic set leaves any other socket, only held relics can be set, a socket can be cleared', () => {
  const m = newMeta(5);
  addShards(m, 'heraldHorn', 6);
  assert.equal(setRelic(m, 0, 'weakCodex'), false, 'not held');
  assert.ok(setRelic(m, 0, 'heraldHorn'));
  assert.deepEqual(socketsOf(m), ['heraldHorn', 'barracksQuilt', 'scribeInkwell']);
  assert.ok(setRelic(m, 2, 'heraldHorn'));
  assert.deepEqual(socketsOf(m), [null, 'barracksQuilt', 'heraldHorn'], 'each socket keeps its place');
  assert.ok(setRelic(m, 1, null));
  assert.deepEqual(socketsOf(m), [null, null, 'heraldHorn']);
  // (a saved collection is read with care)
  const back = readReliquary(JSON.parse(JSON.stringify({ ...reliquaryOf(m), set: ['heraldHorn', 'nope', 'weakCodex', 'heraldHorn'] })))!;
  assert.deepEqual(back.set, ['heraldHorn', null, null]);
  assert.equal(back.ranks.heraldHorn, 1);
});

test('a chest holds a bundle of relic shards from its own side stream: the rest of the chest rolls as it did', () => {
  const a = armyById('orcs')!;
  const before = rollChest(12345, a, 5, 0);
  const bundle = chestRelics(12345, 'silver');
  assert.ok(bundle && bundle.n === 5 && KEPT[bundle.id].rarity !== 'common');
  assert.deepEqual(rollChest(12345, a, 5, 0), before);
  assert.deepEqual(chestRelics(12345, 'silver'), bundle, 'the same chest, the same bundle');
  assert.equal(chestRelics(999, 'daily', 2)!.n, 5, "the Daily's: three, and one a bonus star");
  assert.equal(chestRelics(999, 'bronze', 0, 6)!.n, 3 + reliquaryShards(6), 'the Reliquary adds to every bundle');
  KEPT_RELICS.on = false;
  assert.equal(chestRelics(12345, 'silver'), null);
  KEPT_RELICS.on = true;
});

test("an army's first clear pays its own relic's shards; on Legendary a Legendary's too", () => {
  assert.deepEqual(firstClearRelic(7, 'infernal', 0, 3), [{ id: 'weakCodex', n: FIRST_CLEAR_SHARDS }]);
  const legend = firstClearRelic(7, 'undead', 3, 3);
  assert.equal(legend.length, 2);
  assert.equal(KEPT[legend[1].id].rarity, 'legendary');
});

test("Hester's Relic shelf and the traders: bundles by the day or the visit, and the other wares as they were", () => {
  const m = startedMeta(8);
  const shelf = relicShelf(m.seed, 20261206);
  assert.deepEqual(shelf.map((s) => KEPT[s.id].rarity), ['common', 'rare', 'epic', 'legendary']);
  assert.deepEqual(shelf.map((s) => s.standing), [1, 1, 2, 3]);
  assert.deepEqual(relicShelf(m.seed, 20261206, 5).slice(0, 4), shelf, 'the Reliquary at level 5 adds a bundle after the rest');
  assert.equal(relicShelf(m.seed, 20261206, 5).length, 5);
  const st = stockOf(m, 20261206);
  assert.equal(st.relics.length, 4);
  KEPT_RELICS.on = false;
  const without = stockOf(m, 20261206);
  const caravanOff = caravanStock(m, 20261206);
  KEPT_RELICS.on = true;
  assert.deepEqual({ ...st, relics: [] }, { ...without, relics: [] }, 'the other shelves are as they were');
  assert.deepEqual(caravanStock(m, 20261206).slice(0, caravanOff.length), caravanOff);
  assert.equal(KEPT[traderRelic(m.seed, 'caravan', 3)!.id].rarity, 'epic');
  assert.equal(KEPT[traderRelic(m.seed, 'gloaming', 1)!.id].rarity, 'legendary');
});

test('the Relic Altar: a stone for two shards, from its own stream; every thirtieth pull a Legendary', () => {
  const m = newMeta(11);
  m.stones = 60;
  assert.equal(pityIn(m), ALTAR_PITY);
  const got = altarPull(m, 29);
  assert.equal(got.length, 29);
  assert.equal(m.stones, 31);
  assert.ok(got.every((g) => g.n === 2 && !g.pity));
  assert.equal(pityIn(m), 1);
  const [p] = altarPull(m, 1);
  assert.ok(p.pity);
  assert.equal(KEPT[p.id].rarity, 'legendary');
  // (the same save pulls the same)
  const twin = newMeta(11);
  twin.stones = 60;
  assert.deepEqual(altarPull(twin, 30).map((g) => g.id), [...got, p].map((g) => g.id));
  // (no stone, no pull)
  m.stones = 0;
  assert.deepEqual(altarPull(m, 1), []);
  // (the odds, over many pulls: Commons the most, Legendaries the fewest)
  const many = newMeta(12);
  many.stones = 3000;
  const tally: Record<string, number> = {};
  for (const g of altarPull(many, 3000)) if (!g.pity) tally[KEPT[g.id].rarity] = (tally[KEPT[g.id].rarity] ?? 0) + 1;
  assert.ok(tally.common > tally.rare && tally.rare > tally.epic && tally.epic > tally.legendary);
  assert.ok(Math.abs(tally.common / 2900 - 0.55) < 0.05);
});

test("the Uniques come whole from their feats: Karnok beaten, the Undead Legion on Legendary, all nine armies cleared", () => {
  const m = startedMeta(13);
  assert.deepEqual(featsOf(m), { karnok: false, lichKing: false, allArmies: false, gravesong: false });
  m.calamity = { best: 6, clears: 1 };
  assert.deepEqual(settleFeats(m, featsOf(m)), ['karnokHourglass']);
  assert.equal(rankOf(m, 'karnokHourglass'), 1);
  assert.deepEqual(settleFeats(m, featsOf(m)), [], 'given once');
  assert.deepEqual(settleFeats(m, { karnok: true, lichKing: true, allArmies: true }), ['lichPhylactery', 'firstCrown']);
});

test('LONG-ROAD 3: Gravesong comes whole with its legend, once: from the Long Road\'s sixth waystone, or an old save\'s find; never from a chest or the Altar', async () => {
  const { passWaystone } = await import('../src/sim/road');
  const { settleKept } = await import('../src/sim/keptFeats');
  const { altarPull, chestRelics, CHEST_BUNDLES } = await import('../src/sim/keptCollection');
  // (the road: waystone 6 records the legend, and the feat gives the relic)
  const m = startedMeta(21);
  for (let n = 1; n <= 5; n++) passWaystone(m, n);
  assert.equal(settleKept(m).includes('gravesong'), false);
  passWaystone(m, 6);
  assert.deepEqual(settleKept(m), ['gravesong']);
  assert.equal(rankOf(m, 'gravesong'), 1);
  assert.deepEqual(settleKept(m), [], 'given once');
  passWaystone(m, 6);
  assert.deepEqual(settleKept(m), []);
  // (an old save: its legend found while the gear was kept, or won at waystone 6 on 0.757.0: given on its next settle, once)
  const old = startedMeta(22);
  old.legends = { gravesong: 12 };
  assert.deepEqual(settleKept(old), ['gravesong']);
  assert.deepEqual(settleKept(old), []);
  const won = startedMeta(23);
  won.longRoad = { best: 64, paid: 6, got: ['book:longDawn', 'legend:gravesong'] };
  won.legends = { gravesong: 0 };
  assert.deepEqual(settleKept(won), ['gravesong']);
  // (and the road does not give it again: the save holds it)
  assert.equal(passWaystone(won, 7).given, undefined);
  // (a Unique: in no chest, no Altar pull, no shelf)
  for (const kind of Object.keys(CHEST_BUNDLES) as (keyof typeof CHEST_BUNDLES)[])
    for (let seed = 1; seed <= 200; seed++) assert.notEqual(chestRelics(seed, kind, 0, 6)?.id, 'gravesong');
  const altar = startedMeta(24);
  altar.reliquary = { ...(altar.reliquary ?? { ranks: {}, shards: {}, seen: {}, sockets: [] }), pulls: 0 } as never;
  altar.stones = 999;
  assert.ok(altarPull(altar, 60).every((p) => p.id !== 'gravesong'));
  assert.equal(KEPT.gravesong.rarity, 'unique');
  assert.match(KEPT.gravesong.feat!, /Long Road's sixth waystone/);
});

test('the modes that take the party carry the relics; the tower and the Calamity have their Boons', () => {
  for (const kind of ['army', 'daily', 'trial', 'quest', 'muster']) assert.ok(keptMode({ mode: { kind } as never }), kind);
  for (const kind of ['tower', 'calamity']) assert.equal(keptMode({ mode: { kind } as never }), false, kind);
});
