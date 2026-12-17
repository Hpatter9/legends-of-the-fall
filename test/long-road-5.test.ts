// LONG-ROAD 5 (docs/notes/long-road-5.md): the road keeps going past its waystones (a checkpoint, no card), and a waystone is a real save
// point (its snapshot taken up again exactly).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { finish, type Run } from '../src/sim/run';
import { newCastle } from '../src/sim/castle';
import { newMeta } from '../src/sim/meta';
import { passWaystone, startRoad, walkOn } from '../src/sim/road';
import { hasStone, loadStone, saveStone, stonesSaved, STONES_KEY } from '../src/sim/roadStones';
import { CHECKPOINT_LINE, checkpointWords, lossChoices, passedLines, roadStarts } from '../src/roadRules';
import { nextNotice, oweWaystone, readNotices, writeNotices, type Notice } from '../src/noticeRules';
import { SAVE_KEYS } from '../src/settings';

const PARTY = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];

/** A storage in memory. */
function mem(): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k: string) => data.get(k) ?? null,
    key: (i: number) => [...data.keys()][i] ?? null,
    removeItem: (k: string) => void data.delete(k),
    setItem: (k: string, v: string) => void data.set(k, String(v)),
  };
}

/** A road run that has just won stretch `leg`'s last boss, holding some heroes, gold, a Boon and runes' worth of state. */
function clearedStretch(leg: number): Run {
  const run = startRoad(PARTY, newCastle(), 11, leg - 1);
  run.gold = 777;
  run.relics = ['voidShard'];
  run.roster = [{ id: 1, kind: 'knight', grade: 3 } as Run['roster'][number], { id: 2, kind: 'cleric', grade: 2 } as Run['roster'][number]];
  run.squad = [1, 2];
  run.lives = 6;
  run.stage = 10;
  finish(run, true, 3);
  return run;
}

test('a stretch’s last boss clears the stretch; walking on is the next stretch’s first stage, everything held, the lives refilled', () => {
  const run = clearedStretch(3);
  assert.equal(run.cleared, true);
  walkOn(run);
  assert.deepEqual([run.mode?.kind === 'road' && run.mode.leg, run.stage, run.cleared, run.over, run.lives], [4, 1, false, false, 0]);
  assert.equal(run.relics?.[0], 'voidShard');
  assert.equal(run.roster.length, 2);
  assert.ok(run.gold >= 777);
});

test('the snapshot round trip: a waystone keeps the run as it walked on past it, taken up again exactly; the latest kept for each', () => {
  const store = mem();
  const run = walkOn(clearedStretch(2));
  assert.equal(saveStone(2, run, store), true);
  const kept = JSON.stringify(run);
  // (the run going on changes nothing kept)
  run.gold = 1;
  run.roster.pop();
  const back = loadStone(2, store)!;
  assert.ok(back);
  assert.equal(JSON.stringify({ ...back, relicBook: undefined }), JSON.stringify({ ...JSON.parse(kept), relicBook: undefined }));
  assert.equal(back.gold, JSON.parse(kept).gold);
  assert.equal(back.roster.length, 2);
  assert.deepEqual(back.relics, ['voidShard']);
  // (each load is a fresh copy)
  back.gold = 5;
  assert.notEqual(loadStone(2, store)!.gold, 5);
  // (the latest for each waystone; another waystone's is its own)
  const later = walkOn(clearedStretch(2));
  later.gold = 4242;
  saveStone(2, later, store);
  saveStone(5, walkOn(clearedStretch(5)), store);
  assert.equal(loadStone(2, store)!.gold, 4242);
  assert.deepEqual(stonesSaved(store), [2, 5]);
  assert.equal(hasStone(5, store), true);
  assert.equal(hasStone(3, store), false);
  assert.equal(loadStone(3, store), null);
});

test('only a run walked on past that waystone is kept; a broken store is no snapshot', () => {
  const store = mem();
  const notWalked = clearedStretch(2);
  assert.equal(saveStone(2, notWalked, store), false, 'still on the stretch it cleared');
  assert.equal(saveStone(3, walkOn(clearedStretch(2)), store), false, 'another waystone’s run');
  store.setItem(STONES_KEY, '{nope');
  assert.deepEqual(stonesSaved(store), []);
  store.setItem(STONES_KEY, JSON.stringify({ 2: { roster: 'x' }, x: 1 }));
  assert.deepEqual(stonesSaved(store), []);
  assert.equal(loadStone(2, store), null);
  // (a full storage keeps nothing and says so)
  const full = { getItem: () => null, setItem: () => { throw new Error('full'); } };
  assert.equal(saveStone(2, walkOn(clearedStretch(2)), full), false);
  // (exported with the save)
  assert.ok(SAVE_KEYS.includes(STONES_KEY));
});

test('the ways onto the road: a waystone with its snapshot is the run as it stood; an old save’s, with none, hires with its gold', () => {
  const m = newMeta(1);
  m.longRoad = { best: 31, paid: 3 };
  const w = (saved: number[]) => roadStarts(m, null, null, saved).find((s) => s.id === 'waystone')!;
  assert.equal(w([3]).line, CHECKPOINT_LINE);
  assert.match(w([]).line, /A fresh warband · [\d,]+ gold to hire with/);
  assert.match(w([1, 2]).line, /A fresh warband/, 'another waystone’s snapshot is not this one’s');
  assert.equal(lossChoices(m, [3]).find((s) => s.id === 'waystone')!.line, CHECKPOINT_LINE);
  // (the map's pick of an earlier waystone with its own snapshot)
  assert.equal(roadStarts(m, null, 2, [2]).find((s) => s.id === 'waystone')!.from, 2);
  assert.equal(roadStarts(m, null, 2, [2]).find((s) => s.id === 'waystone')!.line, CHECKPOINT_LINE);
  // ("Start from the beginning" stays as it is)
  assert.match(roadStarts(m, null, null, [3]).find((s) => s.id === 'beginning')!.line, /Stage 1 · \d+ gold/);
});

test('no card at a waystone: the run walks straight on with a checkpoint banner, and what it paid is owed to the camp', () => {
  const m = newMeta(1);
  const pay = passWaystone(m, 1);
  const w = checkpointWords(pay);
  assert.equal(w.title, 'Checkpoint reached · Waystone 1');
  assert.match(w.line, /ravens · [\d,]+ crowns.*run saved · lives refilled/);
  assert.match(checkpointWords({ ...pay, paid: false }).line, /your run is saved here/);
  // (owed once a waystone, latest pay, in order; told on the main menus only, by QUIET-NOTICES)
  let q: Notice[] = [];
  q = oweWaystone(q, pay);
  q = oweWaystone(q, passWaystone(m, 2));
  q = oweWaystone(q, { ...pay, paid: false });
  const n = q.find((x) => x.kind === 'waystones') as Extract<Notice, { kind: 'waystones' }>;
  assert.equal(q.length, 1);
  assert.deepEqual(n.pays.map((p) => p.n), [1, 2]);
  assert.equal(n.pays[0].paid, false, 'the latest pay for a waystone');
  assert.equal(nextNotice([{ kind: 'built', site: 'barracks', level: 2 } as Notice, ...q])?.kind, 'waystones');
  // (kept on the device and read back)
  const store = mem();
  writeNotices(store, q);
  assert.deepEqual(readNotices(store), q);
  store.setItem('legends.notices', JSON.stringify([{ kind: 'waystones', pays: [] }, { kind: 'waystones', pays: [{ n: 'x' }] }]));
  assert.deepEqual(readNotices(store), []);
  // (the camp's card lists what each paid; the run being saved is said once, on the card)
  assert.ok(passedLines(pay).every((l) => !/start from stage|lives are refilled/i.test(l)));
  assert.match(passedLines(pay)[0], /^Reward: /);
  // (the page: the waystone's own card is gone; the run walks on once the stretch is settled, and its snapshot is kept)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.doesNotMatch(main, /showWaystone\(/);
  assert.match(main, /walkOn\(run\);\s*saveStone\(this\.roadPay\.n, run\);/);
  assert.match(main, /oweWaystone\(q, pay\)/);
  assert.match(main, /showCheckpoint\(this\.roadPay\)/);
  assert.match(main, /const kept = s\.id === 'waystone' \? loadStone\(s\.from\) : null;\s*if \(kept\) return this\.startRun\(kept\);/);
});

test('the Boon pick is a full-screen moment: the standard ornate sheet, cards framed by rarity, dealt in turn, still for reduced motion', async () => {
  const { boonFrame, DEAL_MS, SWEEP_MS } = await import('../src/roadBoonsView');
  const { ROAD_BOON_IDS } = await import('../src/sim/roadBoons');
  const { GREAT_RELIC_IDS } = await import('../src/sim/relics');
  for (const id of ROAD_BOON_IDS) assert.equal(boonFrame(id), GREAT_RELIC_IDS.includes(id) ? 'storied' : 'eidolon', id);
  // (dealt one after another, the sweep into the seal under a second)
  assert.deepEqual([...DEAL_MS].sort((a, b) => a - b), [...DEAL_MS]);
  assert.ok(SWEEP_MS < 1000);
  const view = readFileSync('src/roadBoonsView.ts', 'utf8');
  assert.match(view, /ornateMenu\(\{\s*id: 'roadBoons',\s*kind: 'sheet'/);
  assert.match(view, /prefers-reduced-motion: reduce/);
  assert.match(view, /if \(calm\(\) \|\| typeof card\.animate !== 'function'\) return close\(\);/);
  const css = readFileSync('src/campPlaces.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.rbCard/);
  assert.match(css, /\.rbCalm \.rbCard/);
  // (every Boon the road offers has its painting for the card)
  const { relicIcon } = await import('../src/render/items');
  for (const id of ROAD_BOON_IDS) assert.match(relicIcon(id), /^relics\/\w+\.webp$/, id);
  // (its missing paintings are asked for, and listed for the owner)
  assert.match(readFileSync('docs/art-needed.md', 'utf8'), /long-road-5-art-prompts\.md/);
});

test('the crowds: a road wave grows with the road to 30 at most, every foe placed, on its army’s big map', async () => {
  const { roadArmy, roadCrowd, ROAD_CROWD, ROAD_MAPS, legArmy } = await import('../src/sim/road');
  const { startStage, chainOf } = await import('../src/sim/run');
  const { SCENARIO_SIZE } = await import('../src/sim/scenario');
  assert.equal(ROAD_CROWD.cap, 30);
  // (never fewer than the wave's own, never past 30; a boss's wave and the last three more than the rest)
  for (let leg = 1; leg <= 60; leg += 3) for (let j = 1; j <= 10; j++) for (const base of [2, 4, 7, 9]) {
    const n = roadCrowd(base, leg, j, j === 5 || j === 10);
    assert.ok(n >= base && n <= 30, `stretch ${leg} stage ${j}: ${n}`);
  }
  assert.ok(roadCrowd(6, 10, 10, true) > roadCrowd(6, 10, 4, false));
  // (it rises with the road: 30 on a boss's wave by stretch 10, and on the field waves later)
  const top = (leg: number) => Math.max(...roadArmy(leg).waves.map((w) => w.foes.length));
  assert.ok(top(1) < 30);
  assert.equal(top(10), 30);
  assert.ok(roadArmy(10).waves[0].foes.length < 30, 'not every wave of stretch 10');
  for (let leg = 1; leg <= 30; leg++) for (const w of roadArmy(leg).waves) {
    assert.ok(w.foes.length <= 30);
    // (a boss is never copied)
    if (w.boss) assert.equal(w.foes.filter((k) => k === w.foes[0]).length, 1);
  }
  // (on the army's big map, and every foe finds its place)
  assert.equal(ROAD_MAPS.on, true);
  for (const leg of [1, 10, 19, 28]) for (const j of [1, 5, 9, 10]) {
    const run = startRoad(PARTY, newCastle(), 5, leg - 1);
    run.stage = j;
    const sec = chainOf(run)![j - 1];
    assert.deepEqual([sec.board.w, sec.board.d], [SCENARIO_SIZE.w, SCENARIO_SIZE.d], `stretch ${leg}'s map (${legArmy(leg).id})`);
    const b = startStage(run);
    assert.equal(b.units.filter((u) => u.side === 'foe').length, roadArmy(leg).waves[j - 1].foes.length, `stretch ${leg} stage ${j}`);
  }
});

test('the curve holds under the crowds: a band thinned to its old strength, its boss as strong as before', async () => {
  const { roadArmy } = await import('../src/sim/road');
  const { waveBoost } = await import('../src/sim/armies');
  for (const leg of [3, 10, 19]) {
    const a = roadArmy(leg);
    // (the same stretch with its thinning taken off: what each wave fought at before the crowds)
    const plain = { ...a, waves: a.waves.map((w) => ({ ...w, thin: undefined })) };
    for (let j = 1; j <= 10; j++) {
      const w = a.waves[j - 1];
      const thin = w.thin ?? 1;
      assert.ok(thin > 0 && thin <= 1);
      // (the band is its old count's worth of bodies: the count before it grew, spread over the crowd)
      const band = w.boss ? w.foes.length - 1 : w.foes.length;
      assert.ok(Math.abs(band * thin - Math.round(band * thin)) < 1e-9, `stretch ${leg} stage ${j}`);
      const s = waveBoost(a, j);
      const p = waveBoost(plain, j);
      assert.ok(Math.abs(s.foes!.hp! - p.foes!.hp! * thin) < 1e-9 && Math.abs(s.foes!.atk! - p.foes!.atk! * thin) < 1e-9);
      // (the boss: its own share and the band's multiply to what they were)
      if (w.boss) {
        assert.ok(Math.abs(s.foes!.hp! * (s.boss!.hp ?? 1) - p.foes!.hp! * (p.boss!.hp ?? 1)) < 1e-9);
        assert.ok(Math.abs(s.foes!.atk! * (s.boss!.atk ?? 1) - p.foes!.atk! * (p.boss!.atk ?? 1)) < 1e-9);
      }
    }
  }
  // (the curve itself, raised for the road’s new rules: every stretch still starts above the last)
  const { roadStrength, ROAD_CURVE } = await import('../src/sim/road');
  for (let leg = 2; leg <= 40; leg++) assert.ok(roadStrength(leg, 1) > roadStrength(leg - 1, 1));
  assert.ok(ROAD_CURVE.late > 1.12, 'raised from 1.12 for the crowds and the snapshots');
});
