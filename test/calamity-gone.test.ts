// CALAMITY-GONE: the Calamity is gone. A save from its time loads cleanly and is settled once: its record and titles dropped (its clears
// read first, for the Rift Caches and Karnok's Hourglass they are owed), the modes it had open taken off the list, and a run left in its slot
// paid as giving it up paid (crowns a map, by its Ascension level, and the rift ores it had dropped) and the slot emptied. The old spire
// climb (`oldClimb.ts`), which ran on the same map engine, is still closed and paid on load. Nothing of it crashes a load, however damaged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMeta, saveMeta, startedMeta } from '../src/sim/meta';
import { calamityGoneLine, calamityPaid, OLD_CALAMITY_HINTS, OLD_CALAMITY_KEY, OLD_MAP_CROWNS, oldAscCrowns, settleCalamityMeta, settleCalamitySlot } from '../src/sim/calamityGone';
import { chestsFor, migrateOldClimb, OLD_CLIMB_KEY } from '../src/sim/oldClimb';
import { BACK_PAY_CACHES, cachesOf, oresOf } from '../src/sim/awakenMats';
import { settleKept } from '../src/sim/keptFeats';
import { featureOpen, openAllGates } from '../src/sim/castleGates';
import { SAVE_KEYS } from '../src/settings';
import { MODE_NEED } from '../src/sim/modeUnlock';

/** A storage holding the given keys, with removal. */
const store = (init: Record<string, string>) => {
  const kept = new Map(Object.entries(init));
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
};

/** A save as the Calamity left it: two clears, a title, the Calamity and the spire on its open list beside the castle. */
function oldSave(): Record<string, unknown> {
  const m = startedMeta(5) as unknown as Record<string, unknown>;
  m.calamity = { best: 6, clears: 2, ascension: 1 };
  m.calTitles = ['riftwalker'];
  m.opened = ['castle', 'calamity', 'tower'];
  delete m.caches;
  return m;
}

/** A run left in the Calamity's slot: three maps cleared at Ascension 2, and the ores its bosses dropped. */
const oldRun = (over = false, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ v: 1, seed: 777, stage: 30, over, mode: { kind: 'calamity', ascension: 2 }, tower: { act: 4, bosses: 3, ores: [{ trait: 'blade', n: 2 }, { trait: 'caster', n: 1 }, { trait: 'nonsense', n: 9 }] }, ...extra });

test('an old save loads with its Calamity record and titles dropped and the Calamity off its open list', () => {
  const m = loadMeta(1, store({ 'legends.meta': JSON.stringify(oldSave()) }));
  assert.ok(!('calamity' in m) && !('calTitles' in m), 'the fields are gone');
  assert.deepEqual(m.opened, ['castle'], 'only what is still a mode stays open');
  assert.deepEqual(Object.keys(MODE_NEED), ['castle']);
  assert.deepEqual(m.calamityGone, { crowns: 0, ores: 0, maps: 0, clears: 2 });
  assert.equal(m.hourglassOwed, true, 'a clear not yet paid its Hourglass is owed it');
  // (saved and loaded again: nothing more is read or owed)
  delete m.calamityGone;
  const s = store({});
  saveMeta(m, s);
  const again = loadMeta(1, s);
  assert.equal(again.calamityGone, undefined);
  assert.equal(again.crowns, m.crowns);
});

test('a save from before the rift ores is paid a Rift Cache for each Calamity it cleared, up to the cap, once', () => {
  assert.equal(cachesOf(loadMeta(1, store({ 'legends.meta': JSON.stringify(oldSave()) }))), 2);
  const many = oldSave();
  many.calamity = { best: 6, clears: 40 };
  assert.equal(cachesOf(loadMeta(1, store({ 'legends.meta': JSON.stringify(many) }))), BACK_PAY_CACHES);
  const counted = oldSave();
  counted.caches = 1;
  assert.equal(cachesOf(loadMeta(1, store({ 'legends.meta': JSON.stringify(counted) }))), 1, 'a save that already counts its caches keeps its count');
  const fresh = startedMeta(1);
  assert.equal(settleCalamityMeta(fresh as never), undefined, 'a save with nothing of it is left alone');
});

test("Karnok's Hourglass is owed only to a clear that was not given it, and given once the Reliquary stands", () => {
  const given = oldSave();
  given.reliquary = { ranks: { karnokHourglass: 1 } };
  assert.equal(loadMeta(1, store({ 'legends.meta': JSON.stringify(given) })).hourglassOwed, undefined);
  const never = oldSave();
  never.calamity = { best: 3, clears: 0 };
  assert.equal(loadMeta(1, store({ 'legends.meta': JSON.stringify(never) })).hourglassOwed, undefined, 'no clear, nothing owed');
  const m = startedMeta(1);
  m.hourglassOwed = true;
  m.gatesOpen = false;
  m.castle = { ...m.castle, armoury: 0 };
  assert.ok(!featureOpen(m, 'relics'));
  assert.deepEqual(settleKept(m), [], 'owed until the Reliquary stands');
  assert.equal(m.hourglassOwed, true);
  openAllGates(m);
  assert.ok(featureOpen(m, 'relics'));
  assert.deepEqual(settleKept(m), ['karnokHourglass']);
  assert.equal(m.hourglassOwed, undefined);
  assert.deepEqual(settleKept(m), [], 'given once');
});

test('a run left in the Calamity slot is paid as giving it up paid, once, and the slot and its hints emptied', () => {
  const m = startedMeta(3);
  const crowns = m.crowns;
  const s = store({ [OLD_CALAMITY_KEY]: oldRun(), [OLD_CALAMITY_HINTS[0]]: '1', [OLD_CALAMITY_HINTS[1]]: '1', 'legends.run': 'kept' });
  const g = settleCalamitySlot(m, s)!;
  const want = Math.round((OLD_MAP_CROWNS[0] + OLD_MAP_CROWNS[1] + OLD_MAP_CROWNS[2]) * oldAscCrowns(2));
  assert.deepEqual(g, { crowns: want, ores: 3, maps: 3, clears: 0 });
  assert.equal(m.crowns, crowns + want);
  assert.equal(oresOf(m, 'blade'), 2);
  assert.equal(oresOf(m, 'caster'), 1);
  assert.deepEqual([...s.kept.keys()], ['legends.run'], 'the slot and hints are gone, nothing else');
  assert.ok(calamityPaid(g));
  assert.equal(calamityGoneLine(g), `The Calamity has been retired: ${want} crowns and 3 rift ores paid for 3 maps of an unfinished run`);
  assert.equal(settleCalamitySlot(m, s), undefined, 'paid once');
  assert.equal(m.crowns, crowns + want);
});

test('a run already ended, or anything unreadable, is only dropped; the record from the save is added to', () => {
  for (const raw of [oldRun(true), oldRun(false, { tower: { bosses: 2, summary: { floors: 20 } } }), oldRun(false, { mode: { kind: 'army' } }), '{oops', 'null', '7']) {
    const m = startedMeta(2);
    const crowns = m.crowns;
    const into = { crowns: 0, ores: 0, maps: 0, clears: 4 };
    const s = store({ [OLD_CALAMITY_KEY]: raw });
    const g = settleCalamitySlot(m, s, into)!;
    assert.equal(g, into);
    assert.deepEqual(g, { crowns: 0, ores: 0, maps: 0, clears: 4 });
    assert.equal(m.crowns, crowns);
    assert.equal(s.kept.size, 0);
    assert.ok(!calamityPaid(g));
  }
  assert.equal(calamityGoneLine({ crowns: 0, ores: 0, maps: 0, clears: 0 }), 'The Calamity has been retired');
});

test('Start over still wipes the old slots a save may hold', () => {
  for (const key of [OLD_CALAMITY_KEY, OLD_CALAMITY_HINTS[0], OLD_CLIMB_KEY]) assert.ok(SAVE_KEYS.includes(key), key);
});

test('an old spire climb is closed on load and paid its chests once, in either slot', () => {
  assert.deepEqual(chestsFor(5, 0), { bronze: 0, silver: 0, gold: 0 });
  assert.deepEqual(chestsFor(13, 1), { bronze: 1, silver: 1, gold: 0 });
  assert.deepEqual(chestsFor(40, 3), { bronze: 5, silver: 3, gold: 1 });
  const climb = JSON.stringify({ seed: 21, stage: 31, mode: { kind: 'tower' }, tower: { act: 3, bosses: 2, armies: ['orcs'], prevBest: 0 } });
  for (const key of [OLD_CLIMB_KEY, 'legends.run']) {
    const m = startedMeta(1);
    const s = store({ [key]: climb });
    assert.equal(migrateOldClimb(m, s), 'The old tower climb has been closed: its 30 floors paid 5 chests.');
    assert.equal(m.stash.length, 5);
    assert.ok(m.stash.every((c) => c.tower));
    assert.equal(new Set(m.stash.map((c) => c.seed)).size, 5, 'each chest has its own seed');
    assert.equal(s.kept.size, 0);
    assert.equal(migrateOldClimb(m, s), null, 'paid once');
  }
  const other = store({ 'legends.run': JSON.stringify({ mode: { kind: 'army' } }), [OLD_CLIMB_KEY]: '{oops' });
  assert.equal(migrateOldClimb(startedMeta(1), other), null);
  assert.equal(other.kept.size, 2, 'an army run is left alone');
  const bare = store({ [OLD_CLIMB_KEY]: JSON.stringify({ mode: { kind: 'tower' }, stage: 4 }) });
  assert.equal(migrateOldClimb(startedMeta(1), bare), 'The old tower climb has been closed.');
});

// (VAELKHAR-CHAIN: the owner's ask brought his chain back, opened by the other five bound, so a save part way through it now keeps its place;
//  this test said a save dropped it while the chain was gone)
test("Vaelkhar's chain, opened by a Calamity cleared, went with it and is back on another opening: a save part way through it keeps it, and one that bound him keeps him", async () => {
  const { readChainState, CHAINS } = await import('../src/sim/eidolonChainData');
  const { bindEidolon, boundOf } = await import('../src/sim/warHorn');
  assert.notEqual(CHAINS.find((c) => c.id === 'vaelkhar')?.opens.kind, undefined);
  assert.doesNotMatch(JSON.stringify(CHAINS.find((c) => c.id === 'vaelkhar')), /calamity/i, 'nothing of the Calamity opens or words it');
  assert.deepEqual(readChainState({ chains: { vaelkhar: { part: 2, progress: 0 }, askel: { part: 1, progress: 0 } } }).chains, { vaelkhar: { part: 2, progress: 0 }, askel: { part: 1, progress: 0 } });
  const raw = oldSave();
  const m = startedMeta(5);
  bindEidolon(m, 'vaelkhar');
  raw.eidolons = m.eidolons;
  raw.quests = { active: [], offers: [], done: [], chains: { vaelkhar: { part: 5, progress: 0, bound: true } } };
  const back = loadMeta(1, store({ 'legends.meta': JSON.stringify(raw) }));
  assert.ok(boundOf(back).includes('vaelkhar'), 'he stays bound');
  assert.deepEqual(back.quests?.chains?.vaelkhar, { part: 5, progress: 0, bound: true }, 'and his chain is kept as done');
});
