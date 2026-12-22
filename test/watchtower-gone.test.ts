// WATCHTOWER-GONE (docs/notes/watchtower-gone.md): the Watchtower is retired. It is offered, drawn and counted nowhere; a save that built it is
// paid back every crown once on load (`watchtowerGone.ts`), its plot freed and its rank kept; a run under way goes on as it set out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { ROOM_BUILDINGS, siteNextCost, siteTop, startSite, type SiteId, type Works } from '../src/sim/castle';
import { KEEP_STAGES, MAP_SITES, PLOT_IDS, castleRank, castleTopRank, keepLookOf, settleKeep, sitesToPlace, wallRings, type KeepMap } from '../src/sim/keepMap';
import { settleWatchtowerGone, watchtowerGoneLines } from '../src/sim/watchtowerGone';
import { armyRun, loadRun, saveRun, type Run } from '../src/sim/run';
import { landsOf, ARMIES } from '../src/sim/armies';
import { plotLook } from '../src/keepBuildRules';
import { ROOMS } from '../src/sim/rooms';

const box = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
};
/** The most the rank could be, and the sum, as the game had them with the Watchtower in it. */
const OLD_TOP = 47;
const oldRank = (c: Record<string, number>): number => [...MAP_SITES, 'watchtower' as SiteId].reduce((n, id) => n + (c[id] ?? 0), 0);
/** A save as the game before wrote it: no `towerPaid`. */
const old = (castle: Partial<Record<SiteId, number>>, over: Partial<Meta> = {}): Meta => {
  const m = { ...startedMeta(4), crowns: 100, ...over } as Meta;
  m.castle = { ...m.castle, ...castle } as Meta['castle'];
  delete m.towerPaid;
  delete m.rankKept;
  return m;
};
const load = (m: unknown, s = box()): { m: Meta; s: Storage } => {
  s.setItem('legends.meta', JSON.stringify(m));
  return { m: loadMeta(4, s), s };
};

test('a save that built it is paid back every crown it cost: 120, 470 or 1,270', () => {
  assert.deepEqual([...ROOM_BUILDINGS.watchtower.costs], [120, 350, 800], 'what the builders asked');
  for (const [level, crowns] of [[1, 120], [2, 470], [3, 1270]]) {
    const { m } = load(old({ watchtower: level }));
    assert.equal(m.crowns, 100 + crowns, `level ${level}`);
    assert.deepEqual(m.towerGone, { crowns, levels: level });
    assert.equal(m.castle.watchtower, undefined, 'and it is down');
    assert.equal(m.rankKept, level);
  }
  // (the crowns it was really charged are the crowns it gets back)
  const b = old({}, { crowns: 5000 });
  for (let l = 1; l <= 3; l++) {
    assert.equal(startSite(b, 'watchtower', 0), true);
    b.castle.watchtower = l;
    delete b.works;
  }
  assert.equal(b.crowns, 5000 - 1270);
  assert.equal(load(b).m.crowns, 5000);
});

test('a level still going up is paid back too, and the builders are free', () => {
  const works: Works = { id: 'watchtower', level: 2, doneAt: 9e15 };
  const { m } = load(old({ watchtower: 1 }, { works }));
  assert.equal(m.crowns, 100 + 120 + 350);
  assert.equal(m.works, undefined);
  assert.equal(m.rankKept, 1, 'the level that stood');
  // (its first level under way: nothing stood, so nothing is kept in the rank)
  const first = load(old({}, { works: { id: 'watchtower', level: 1, doneAt: 9e15 } })).m;
  assert.deepEqual([first.crowns, first.rankKept, first.works], [220, undefined, undefined]);
  // (another building's works are not touched)
  const other = load(old({ watchtower: 1, barracks: 1 }, { works: { id: 'barracks', level: 2, doneAt: 9e15 } })).m;
  assert.equal(other.works?.id, 'barracks');
});

test('paid once: a save loaded twice, saved between or not, a pay-back whose card was never seen, and Start over', () => {
  const s = box();
  const first = load(old({ watchtower: 3 }), s).m;
  // (loaded again before anything was saved: the same save, the same sum, never both)
  assert.equal(loadMeta(4, s).crowns, first.crowns);
  saveMeta(first, s);
  const again = loadMeta(4, s);
  assert.equal(again.crowns, 1370, 'not paid twice');
  assert.deepEqual(again.towerGone, { crowns: 1270, levels: 3 }, 'the card is still owed until it is shown');
  delete again.towerGone;
  saveMeta(again, s);
  const third = loadMeta(4, s);
  assert.deepEqual([third.crowns, third.towerGone, third.rankKept], [1370, undefined, 3]);
  assert.equal(settleWatchtowerGone(third), undefined);
});

test('a save with none is told nothing and paid nothing', () => {
  const { m } = load(old({ treasury: 2 }));
  assert.deepEqual([m.crowns, m.towerGone, m.rankKept], [100, undefined, undefined]);
  assert.equal(m.towerPaid, true);
});

test('its plot is free for another building; one behind it moves in; every other building stays where it was', () => {
  // (on a far plot, its own)
  const far = load(old({ watchtower: 2, treasury: 1 }, { keep: { plots: { NE1: 'treasury', NE2: 'watchtower' } } as KeepMap })).m;
  settleKeep(far);
  assert.deepEqual(far.keep!.plots, { NE1: 'treasury' });
  // (on a near plot with one behind it)
  const near = load(old({ watchtower: 1, stable: 1, library: 1 }, { keep: { plots: { NE1: 'watchtower', NE2: 'stable', NW1: 'library' } } as KeepMap })).m;
  settleKeep(near);
  assert.deepEqual(near.keep!.plots, { NE1: 'stable', NW1: 'library' });
  // (an old save with no map yet is laid out without it)
  const none = load(old({ watchtower: 3, treasury: 1 })).m;
  settleKeep(none);
  assert.ok(!Object.values(none.keep!.plots).includes('watchtower'));
  assert.ok(!sitesToPlace(none).includes('watchtower'));
});

test('no castle\'s rank or keep looks less than it did, whatever stood, and a finished castle reads as finished', () => {
  // (every mix of a level for all the others and a level of the tower)
  for (let part = 0; part <= 20; part++)
    for (let tower = 0; tower <= 3; tower++) {
      const c = Object.fromEntries(MAP_SITES.map((id, i) => [id, Math.min(siteTop(id), Math.floor((siteTop(id) * part) / 20 + (i % 3) / 3))])) as Record<string, number>;
      const before = oldRank({ ...c, watchtower: tower });
      const { m } = load(old({ ...c, watchtower: tower }, { chapel: c.chapel > 0 }));
      const now = castleRank(m);
      assert.ok(now / castleTopRank() >= before / OLD_TOP - 1e-9, `share ${before}/${OLD_TOP} to ${now}/${castleTopRank()}`);
      assert.ok(keepLookOf(now, castleTopRank()) >= keepLookOf(before, OLD_TOP), `keep's look at ${before}`);
      assert.ok(now >= Math.min(before, castleTopRank()), 'nor is the number less, but past the new top');
    }
  // (finished, with the tower and, the same, without it)
  const all = Object.fromEntries(MAP_SITES.map((id) => [id, siteTop(id)]));
  for (const tower of [3, 0]) {
    const { m } = load(old({ ...all, watchtower: tower }, { chapel: true }));
    assert.equal(castleRank(m), castleTopRank());
    assert.equal(keepLookOf(castleRank(m), castleTopRank()), KEEP_STAGES - 1);
    settleKeep(m);
    // (nothing is left to raise, and the spare plot asks for nothing)
    assert.deepEqual(sitesToPlace(m), []);
    for (const id of MAP_SITES) assert.equal(siteNextCost(m.castle, id, m.chapel), null, id);
    assert.deepEqual(Object.values(wallRings(m.keep!)), [2, 2, 2, 2, 2, 2], 'the wall is out all the way round, the spare plot no gap in it');
    const spare = PLOT_IDS.filter((p) => !m.keep!.plots[p]);
    assert.equal(spare.length, 1);
    assert.equal(plotLook(m.keep!, spare[0], sitesToPlace(m).length), 'idle');
  }
});

test('a run under way keeps the road and the orders it set out with; a new march takes none', () => {
  const s = box();
  const lands = landsOf(ARMIES[0]);
  const run = armyRun(9, ARMIES[0].id, ['knight', 'archer', 'wizard'], { ...startedMeta(4).castle, watchtower: 3 }) as Run;
  run.orders = { mod: 'scouted', route: lands[1] ?? lands[0] };
  run.area = lands[1] ?? lands[0];
  run.stage = 4;
  saveRun(run, s);
  const back = loadRun(s)!;
  assert.deepEqual([back.orders, back.area, back.stage], [run.orders, run.area, 4]);
});

test('the Watchtower is gone from the castle\'s words, rooms and art', () => {
  // (src/art/castle/watchtower.png is no building: it is the corner of the old yard's wall, castleSpots.ts)
  assert.ok(!MAP_SITES.includes('watchtower'));
  assert.ok(ROOMS.every((r) => r.building !== 'watchtower'));
  for (const f of ['src/castle.ts', 'src/castleArt.ts', 'src/keepMapView.ts', 'src/keepMapArtData.ts', 'src/crownTerrace.ts', 'src/marchCard.ts', 'src/quipData.ts', 'src/tips.ts', 'src/tutorialRules.ts']) assert.doesNotMatch(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), /watchtower/i, f);
  for (const d of ['src/art/castle', 'src/art/castle-remake', 'src/art/crown-terrace', 'src/art/keep-map']) if (existsSync(d)) assert.deepEqual(readdirSync(d).filter((f) => /watchtower/i.test(f) && f !== 'watchtower.png'), [], d);
});

test('the card: what came back and why, in one breath', () => {
  assert.deepEqual(watchtowerGoneLines({ crowns: 1270, levels: 3 }), ['1,270 crowns back', 'That is every crown its 3 levels cost.', 'Its plot is free for another building.', 'Your castle keeps its rank.']);
  assert.ok(!watchtowerGoneLines({ crowns: 1270, levels: 3 }, false).some((l) => /plot/.test(l)), 'a finished castle has no building left to be told of');
  assert.equal(watchtowerGoneLines({ crowns: 120, levels: 1 })[1], 'That is every crown its one level cost.');
  assert.equal(watchtowerGoneLines({ crowns: 470, levels: 1, building: true })[1], 'That is every crown its one level and the one going up cost.');
  assert.deepEqual(watchtowerGoneLines({ crowns: 120, levels: 0, building: true }).slice(1), ['That is every crown it cost, and the builders are free.', 'Its plot is free for another building.']);
});
