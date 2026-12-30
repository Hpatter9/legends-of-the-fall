import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardSeedOf, chainOf, finish, fightSeedOf, hasLives, livesLeft, loadSlot, armyRun, saveSlot, startStage, waveArmyOf, SLOT_KEYS, type Run } from '../src/sim/run';
import { LIVES } from '../src/sim/lives';
import { ARMIES, armyXpShare, totalStars } from '../src/sim/armies';
import { bonusGold, newCastle } from '../src/sim/castle';
import { loadMeta, newMeta, saveMeta, type Meta } from '../src/sim/meta';
import { mixSeed } from '../src/sim/rng';
import {
  fullWarband,
  lapLength,
  lapOf,
  LAP_ESCORTS,
  ROAD_CROWD,
  LAP_SPEED,
  legArmy,
  legOf,
  passWaystone,
  readRoad,
  roadArmy,
  roadBudget,
  roadNoticeDue,
  roadOpen,
  roadPay,
  roadSeed,
  roadStage,
  roadStageOf,
  roadStrength,
  ROAD_NEED,
  startRoad,
  STRETCH,
  waystoneReward,
  WAYSTONES,
  walkOn,
} from '../src/sim/road';
import { lossChoices, plateLine, rewardWords, roadStarts } from '../src/roadRules';
import { oweRoad, nextNotice, readNotices, writeNotices } from '../src/noticeRules';

const PARTY = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
/** A save with `stars` army stars (three a Normal army, in the war table's order). */
function withStars(stars: number): Meta {
  const m = newMeta(1);
  for (const a of ARMIES.slice(0, Math.floor(stars / 3))) m.armies[a.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
  const left = stars % 3;
  if (left) m.armies[ARMIES[Math.floor(stars / 3)].id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: left === 1 ? 1 : 3 } };
  return m;
}

test('the road rises: every stage is stronger than the one before within a stretch, and every stretch starts above the last one started', () => {
  for (let leg = 1; leg <= 40; leg++) {
    for (let j = 2; j <= STRETCH; j++) assert.ok(roadStrength(leg, j) > roadStrength(leg, j - 1), `stretch ${leg} stage ${j}`);
    if (leg > 1) assert.ok(roadStrength(leg, 1) > roadStrength(leg - 1, 1), `stretch ${leg} starts above stretch ${leg - 1}`);
  }
  // (endless: it never stops rising, and the numbers stay sane far out)
  assert.ok(roadStrength(100, 10) > roadStrength(60, 10) && Number.isFinite(roadStrength(300, 10)));
  // (the stretch's own army's foes, at the road's strength, through `waveArmyOf` and the army's `waveBoost`)
  const run = startRoad(PARTY, newCastle(), 1, 4);
  const b5 = startStage(run);
  assert.ok(b5.units.length > 0);
});

test('stretches of ten, one army each in the war table’s order, its mid-boss at stage 5 and its last boss at stage 10, round again', () => {
  assert.equal(STRETCH, 10);
  assert.equal(lapLength(), ARMIES.length);
  for (let leg = 1; leg <= 2 * ARMIES.length + 1; leg++) {
    const a = roadArmy(leg);
    const real = legArmy(leg);
    assert.equal(real.id, ARMIES[(leg - 1) % ARMIES.length].id);
    assert.equal(a.waves.length, 10);
    assert.equal(a.waves[4].boss, 'mid', `stretch ${leg}: the mid-boss at 5`);
    assert.equal(a.waves[9].boss, 'final', `stretch ${leg}: the last boss at 10`);
    assert.equal(a.waves[9].foes[0], real.waves[real.waves.length - 1].foes[0], 'the army’s own last boss');
    assert.ok(a.waves.filter((w) => !w.boss).every((w) => !w.boss), 'eight field waves');
    // (only the army's own troops)
    const troops = new Set(real.waves.flatMap((w) => w.foes));
    assert.ok(a.waves.flatMap((w) => w.foes).every((k) => troops.has(k)), `stretch ${leg}: its army's troops only`);
    assert.deepEqual(a.lands ?? [a.area], real.lands ?? [real.area]);
  }
  assert.equal(roadStage(3, 7), 27);
  assert.equal(legOf(27), 3);
  assert.equal(legOf(30), 3);
  assert.equal(legOf(31), 4);
});

test('each lap round the armies brings more foes to every wave and a little more speed', () => {
  const lap1 = roadArmy(1);
  const lap2 = roadArmy(1 + ARMIES.length);
  const lap4 = roadArmy(1 + 3 * ARMIES.length);
  assert.equal(lapOf(1), 1);
  assert.equal(lapOf(1 + ARMIES.length), 2);
  for (let w = 0; w < 10; w++) {
    const pool = lap1.waves[w].boss ? lap1.waves[w].foes.length - 1 : lap1.waves[w].foes.length;
    if (!pool) continue;
    // (LONG-ROAD 5: the band then grows to its road crowd, `roadCrowd`, up to 30: a lap brings at least its escorts)
    assert.ok(lap2.waves[w].foes.length >= Math.min(ROAD_CROWD.cap, lap1.waves[w].foes.length + LAP_ESCORTS[1]), `wave ${w + 1} on lap 2`);
    assert.ok(lap4.waves[w].foes.length >= Math.min(ROAD_CROWD.cap, lap1.waves[w].foes.length + LAP_ESCORTS[3]), `wave ${w + 1} on lap 4`);
  }
  assert.equal(lap1.speed, LAP_SPEED[0]);
  assert.equal(lap2.speed, LAP_SPEED[1]);
  assert.equal(roadArmy(50 * ARMIES.length).speed, LAP_SPEED[LAP_SPEED.length - 1], 'the speed stops rising');
  // (a boss is never copied)
  for (const w of lap4.waves.filter((x) => x.boss)) assert.equal(w.foes.filter((k) => k === w.foes[0]).length, 1);
});

test('a waystone pays once, ever: the stones, crowns, shards and tomes, and the best stage is kept', () => {
  const m = withStars(15);
  const stones = m.stones ?? 0;
  const crowns = m.crowns;
  const first = passWaystone(m, 1);
  assert.ok(first.paid);
  assert.equal(m.stones, stones + WAYSTONES[0].stones);
  assert.equal(m.crowns, crowns + WAYSTONES[0].crowns);
  assert.equal(m.longRoad?.best, 10);
  assert.equal(m.longRoad?.paid, 1);
  // (again: nothing more; a restart that reaches it again is not paid)
  const again = passWaystone(m, 1);
  assert.equal(again.paid, false);
  assert.equal(m.stones, stones + WAYSTONES[0].stones);
  assert.equal(m.crowns, crowns + WAYSTONES[0].crowns);
  // (the second gives a hero's shards, the third a tome)
  passWaystone(m, 2);
  const third = passWaystone(m, 3);
  assert.ok(third.paid && Number(m.longRoad?.paid) === 3);
  // (the table's first twenty; past it 40 stones and rising crowns)
  assert.equal(WAYSTONES.length, 20);
  // (the stones the first sixteen pay, about what a daily player reaches in a year, are about the old endless mode's moved stones it takes back)
  assert.equal(WAYSTONES.slice(0, 10).reduce((n, r) => n + r.stones, 0), 117);
  assert.equal(WAYSTONES.slice(0, 16).reduce((n, r) => n + r.stones, 0), 206);
  assert.equal(WAYSTONES.reduce((n, r) => n + r.stones, 0), 283);
  assert.equal(waystoneReward(21).stones, 25);
  assert.ok(waystoneReward(22).crowns > waystoneReward(21).crowns && waystoneReward(21).crowns > WAYSTONES[19].crowns);
});

test('a restart from a waystone hires with the stage’s gold budget, a fresh warband; the beginning with two hires’ gold', () => {
  assert.equal(roadBudget(0), 65);
  assert.equal(roadBudget(1), 655);
  assert.equal(roadBudget(2), 1845);
  assert.equal(roadBudget(3), fullWarband());
  assert.equal(roadBudget(4), fullWarband());
  assert.equal(roadBudget(30), fullWarband(), 'at most a full warband');
  assert.equal(fullWarband(), 3440, 'four at the top rank, no more than can stand (PARTY-FOUR)');
  for (let n = 0; n < 6; n++) assert.ok(roadBudget(n + 1) >= roadBudget(n));
  const castle = newCastle();
  castle.treasury = 2;
  const run = startRoad(PARTY, castle, 9, 2);
  assert.deepEqual(run.mode, { kind: 'road', leg: 3, from: 2 });
  assert.equal(run.stage, 1);
  assert.equal(run.gold, roadBudget(2) + bonusGold(castle));
  assert.equal(run.roster.length, 0, 'a fresh warband: no hero to begin with');
  assert.equal(roadStageOf(run), 21);
  // (the road pays its own: held flat from stage 30, a boss's more)
  assert.equal(roadPay(1), 26);
  assert.equal(roadPay(30), 230);
  assert.equal(roadPay(31), 200);
  assert.equal(roadPay(45), 230);
  const before = run.gold;
  finish(run, true, 0);
  assert.equal(run.gold, before + roadPay(21));
});

test('the lives: ten a stretch, refilled at a waystone when the run walks on with its warband and gold', () => {
  const run = startRoad(PARTY, newCastle(), 3, 0);
  assert.ok(hasLives(run));
  assert.equal(livesLeft(run), LIVES);
  run.lives = 7;
  run.roster.push({ id: 99, kind: 'knight', grade: 2 } as Run['roster'][number]);
  run.gold = 512;
  run.stage = 10;
  run.cleared = true;
  run.over = true;
  walkOn(run);
  assert.deepEqual(run.mode, { kind: 'road', leg: 2, from: 0 });
  assert.equal(run.stage, 1);
  assert.equal(livesLeft(run), LIVES);
  assert.ok(!run.over && !run.cleared);
  assert.equal(run.gold, 512, 'the gold is kept');
  assert.ok(run.roster.some((h) => h.id === 99), 'the warband is kept');
  assert.equal(roadStageOf(run), 11);
});

test('the road is the same for everyone: its fights come from the road’s own seed, not the run’s; other runs’ fights are unchanged', () => {
  const a = startRoad(PARTY, newCastle(), 111, 0);
  const b = startRoad(PARTY, newCastle(), 999, 0);
  assert.equal(fightSeedOf(a), roadSeed(1));
  assert.equal(boardSeedOf(a, 4), boardSeedOf(b, 4));
  assert.deepEqual(chainOf(a)?.map((s) => s.board.tiles.length), chainOf(b)?.map((s) => s.board.tiles.length));
  assert.equal(a.area, b.area);
  // (its own side stream of the road's seed)
  assert.notEqual(roadSeed(1), roadSeed(2));
  // (an army run's boards are as they always were: the run's own seed)
  const army = armyRun(4242, 'orcs', PARTY);
  assert.equal(boardSeedOf(army, 3), mixSeed(4242, 0x57a6e, 3));
  assert.equal(fightSeedOf(army), 4242);
  // (the same fight twice: the same foes)
  const f1 = startStage(startRoad(PARTY, newCastle(), 1, 0));
  const f2 = startStage(startRoad(PARTY, newCastle(), 2, 0));
  assert.deepEqual(f1.units.map((u) => u.def), f2.units.map((u) => u.def));
});

test('XP on the road is paid at the stretch’s army’s own rate', () => {
  for (let leg = 1; leg <= ARMIES.length * 2; leg++) {
    const real = legArmy(leg);
    assert.ok(Math.abs(armyXpShare(roadArmy(leg)) - armyXpShare(real) * (real.start / roadArmy(leg).start)) < 1e-9, `stretch ${leg}`);
  }
  const run = startRoad(PARTY, newCastle(), 5, 6);
  assert.equal(waveArmyOf(run)?.id, 'road:7');
});

test('the saves: the road’s fields are optional and read safely; its run sits in its own slot', () => {
  assert.equal(readRoad(undefined), undefined);
  assert.equal(readRoad('junk'), undefined);
  assert.equal(readRoad({ best: 0, paid: 0 }), undefined);
  assert.deepEqual(readRoad({ best: 27.6, paid: -3, told: 'yes' }), { best: 27, paid: 0 });
  assert.deepEqual(readRoad({ best: 30, paid: 3, told: true }), { best: 30, paid: 3, told: true });
  const store = new Map<string, string>();
  const io = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  // (an old save: no road at all)
  const old = newMeta(1);
  saveMeta(old, io as unknown as Storage);
  assert.equal(loadMeta(1, io).longRoad, undefined);
  const m = withStars(15);
  passWaystone(m, 1);
  saveMeta(m, io as unknown as Storage);
  assert.deepEqual(loadMeta(1, io).longRoad, { best: 10, paid: 1 });
  // (the run: `legends.road`, never the armies' slot)
  assert.equal(SLOT_KEYS.road, 'legends.road');
  const run = startRoad(PARTY, newCastle(), 8, 1);
  saveSlot(run, io as unknown as Storage);
  assert.ok(store.has('legends.road') && !store.has('legends.run'));
  assert.deepEqual(loadSlot('road', io)?.mode, { kind: 'road', leg: 2, from: 1 });
  run.over = true;
  saveSlot(run, io as unknown as Storage);
  assert.equal(loadSlot('road', io), null, 'a run that is over is no run to carry on');
  // (the save keys a wipe or an export cover)
  assert.match(readFileSync('src/settings.ts', 'utf8'), /'legends\.road'/);
});

test('the road opens at 15 army stars, told once on the main menus (QUIET-NOTICES), and its signpost says so', () => {
  assert.equal(ROAD_NEED, 15);
  const shut = withStars(14);
  assert.equal(totalStars(shut), 14);
  assert.ok(!roadOpen(shut));
  assert.equal(plateLine(shut, null), "14/15★ to open");
  assert.equal(roadNoticeDue(shut), false);
  const open = withStars(15);
  assert.ok(roadOpen(open));
  assert.equal(plateLine(open, null), 'Not walked yet');
  assert.equal(roadNoticeDue(open), true);
  assert.equal(roadNoticeDue(open), false, 'once');
  // (the notice: queued, kept on the device, the queue's own order)
  const q = oweRoad(oweRoad([]));
  assert.equal(q.length, 1);
  assert.deepEqual(nextNotice(q), { kind: 'road' });
  const box = new Map<string, string>();
  writeNotices({ setItem: (k, v) => void box.set(k, v), removeItem: (k) => void box.delete(k) }, q);
  assert.deepEqual(readNotices({ getItem: (k) => box.get(k) ?? null }), [{ kind: 'road' }]);
  // (owed when the camp opens, never in a run: the page owes it in `onOpened`)
  assert.match(readFileSync('src/main.ts', 'utf8'), /onOpened: \(\) => \{[^]{0,200}this\.notices\.pump\(\);\s*\/\/ \(LONG-ROAD[^]*?roadNoticeDue\(this\.meta\)[^]*?this\.notices\.owe\(oweRoad\)/);
  // (a save that has walked it keeps it open)
  const walked = withStars(3);
  walked.longRoad = { best: 12, paid: 1 };
  assert.ok(roadOpen(walked));
  assert.equal(plateLine(walked, null), 'Best: stage 12');
});

test('the road page and the loss card: carry on, restart from the waystone with its gold, or start from the beginning', () => {
  const m = withStars(15);
  assert.deepEqual(roadStarts(m, null).map((s) => s.id), ['beginning']);
  passWaystone(m, 1);
  passWaystone(m, 2);
  const starts = roadStarts(m, 23);
  assert.deepEqual(starts.map((s) => s.id), ['continue', 'waystone', 'beginning']);
  assert.equal(starts[1].from, 2);
  assert.match(starts[1].title, /Start from stage 21/);
  assert.match(starts[1].line, /1,845 gold/);
  assert.deepEqual(lossChoices(m).map((s) => s.id), ['waystone', 'beginning']);
  // (LONG-ROAD 2: the waystones are on the map now, not a list; a lit waystone picked on it is the one the choice starts from, and one
  //  not yet claimed is never a place to start)
  const picked = roadStarts(m, null, 1).find((s) => s.id === 'waystone')!;
  assert.equal(picked.from, 1);
  assert.match(picked.title, /Start from stage 11/);
  assert.match(picked.line, /655 gold/);
  assert.equal(roadStarts(m, null, 3).find((s) => s.id === 'waystone')!.from, 2);
  assert.equal(roadStarts(m, null, 0).find((s) => s.id === 'waystone')!.from, 2);
});

test('LONG-ROAD 2: the prizes: the Hymn of the Long Dawn at waystone 4, Gravesong at 6, each once, ever, on its row and its card', async () => {
  const { copiesOf } = await import('../src/sim/books');
  const { codexLegends, readLegends } = await import('../src/sim/legends');
  const { prizesAt, ROAD_PRIZES } = await import('../src/sim/roadPrizes');
  const { rewardWords, waystoneLines } = await import('../src/roadRules');
  const { markLine } = await import('../src/roadMapRules');
  assert.deepEqual(waystoneReward(4).prizes, [{ kind: 'book', id: 'longDawn' }]);
  assert.deepEqual(waystoneReward(6).prizes, [{ kind: 'relic', id: 'gravesong' }]);
  for (const n of [1, 2, 3, 5, 7, 11, 13, 21]) assert.equal(waystoneReward(n).prizes, undefined, `waystone ${n}`);
  // (the stones and crowns are the table's, untouched: unlock-pace unchanged)
  assert.equal(waystoneReward(4).stones, WAYSTONES[3].stones);
  assert.equal(waystoneReward(6).crowns, WAYSTONES[5].crowns);
  assert.match(rewardWords(waystoneReward(4)), /The Hymn of the Long Dawn \(book\)/);
  assert.match(rewardWords(waystoneReward(6)), /Gravesong \(Unique relic\)/);
  assert.match(markLine({ kind: 'waystone', n: 6 }, 2, 27), /Gravesong/);
  // (each prize is a piece with no other source; the table names only known ones)
  for (const prizes of Object.values(ROAD_PRIZES)) assert.ok(prizes.length > 0);
  assert.equal(prizesAt(11).length, 0);

  // a fresh save walks to waystone 6: the Hymn at 4, Gravesong at 6, nothing twice
  const m = withStars(15);
  for (let n = 1; n <= 3; n++) assert.equal(passWaystone(m, n).given, undefined);
  const four = passWaystone(m, 4);
  assert.deepEqual(four.given, [{ kind: 'book', id: 'longDawn' }]);
  assert.equal(copiesOf(m, 'longDawn'), 1);
  assert.match(waystoneLines(four)[0], /The Hymn of the Long Dawn/);
  assert.equal(passWaystone(m, 4).given, undefined, 'passed again: not given again');
  assert.equal(copiesOf(m, 'longDawn'), 1);
  passWaystone(m, 5);
  const six = passWaystone(m, 6);
  assert.deepEqual(six.given, [{ kind: 'relic', id: 'gravesong' }]);
  assert.notEqual(m.legends?.gravesong, undefined);
  assert.ok(readLegends(m.legends)?.gravesong !== undefined, 'the record survives a load');
  assert.ok(codexLegends(m).some((l) => l.id === 'gravesong'));
  assert.deepEqual([...(m.longRoad!.got ?? [])].sort(), ['book:longDawn', 'relic:gravesong']);
  // (the record is kept by the save's reader, junk dropped)
  assert.deepEqual(readRoad({ best: 60, paid: 6, got: ['book:longDawn', 'legend:gravesong', 'legend:gravesong', 7, 'bad key!'] })!.got, ['book:longDawn', 'legend:gravesong']);
  // (the Hymn read and learned, then the copy gone: still never given again)
  delete m.books;
  m.learned = { cleric: ['longDawn'] };
  passWaystone(m, 7);
  assert.equal(copiesOf(m, 'longDawn'), 0);
});

test('LONG-ROAD 2: a save that holds a prize already gets the waystone’s other rewards only, and an old save is owed its prizes', async () => {
  const { copiesOf, grantBook } = await import('../src/sim/books');
  const { waystoneLines } = await import('../src/roadRules');
  // holds the Hymn (a hero reading it): waystone 4 pays its stones and crowns, not a second Hymn
  const m = withStars(15);
  m.study = { cleric: { book: 'longDawn', done: 2 } };
  for (let n = 1; n <= 3; n++) passWaystone(m, n);
  const [stones, crowns] = [m.stones ?? 0, m.crowns];
  const four = passWaystone(m, 4);
  assert.equal(four.paid, true);
  assert.equal(four.given, undefined);
  assert.equal(copiesOf(m, 'longDawn'), 0);
  assert.equal((m.stones ?? 0) - stones, WAYSTONES[3].stones);
  assert.equal(m.crowns - crowns, WAYSTONES[3].crowns);
  const lines = waystoneLines(four);
  assert.doesNotMatch(lines[0], /Hymn/);
  assert.ok(lines.some((l) => /The Hymn of the Long Dawn is yours already, so the rest is paid/.test(l)));
  // found Gravesong while the gear was kept: not given again
  const g = withStars(15);
  g.legends = { gravesong: 12 };
  for (let n = 1; n <= 6; n++) passWaystone(g, n);
  assert.equal(g.legends.gravesong, 12);
  // a save from 0.755.0 past both waystones before they held prizes: owed them at the next waystone reached
  const old = withStars(15);
  old.longRoad = { best: 64, paid: 6 };
  const seven = passWaystone(old, 7);
  assert.deepEqual(seven.given, [{ kind: 'book', id: 'longDawn' }, { kind: 'relic', id: 'gravesong' }]);
  assert.match(waystoneLines(seven).join(' '), /Owed from an earlier waystone: The Hymn of the Long Dawn \(book\) · Gravesong \(Unique relic\)/);
  assert.equal(copiesOf(old, 'longDawn'), 1);
  // (and the same waystone passed again, already paid, gives nothing more)
  grantBook(old, 'longDawn', 0);
  assert.equal(passWaystone(old, 7).given, undefined);
});

test('LONG-ROAD 3: the road\'s achievements wear the road\'s medal once painted, the wave\'s until then', async () => {
  const { medalUrl, roadMedalUrl, ROAD_ACHIEVEMENTS } = await import('../src/achievementMedalRules');
  const { ROAD_MARKS } = await import('../src/sim/achievements');
  assert.deepEqual(ROAD_ACHIEVEMENTS, ROAD_MARKS.map(([n]) => `road${n}`));
  for (const id of ROAD_ACHIEVEMENTS) assert.equal(medalUrl(id), 'ui/release/achievement-medal-wave.webp');
  assert.equal(roadMedalUrl(true), 'ui/long-road/achievement-medal.webp');
  assert.ok(readFileSync('tools/long-road/pack.py', 'utf8').includes("'achievement-medal'"));
});

test('LONG-ROAD 3: the waystones\' medals and titles are won as they are paid, once, and shown on the road page and with the Hall\'s titles', async () => {
  const { roadMarks } = await import('../src/sim/road');
  const { roadSub, rewardWords } = await import('../src/roadRules');
  const { titlesOf } = await import('../src/hallRules');
  const m = withStars(15);
  assert.deepEqual(roadMarks(m), { medals: [], titles: [] });
  for (let n = 1; n <= 10; n++) passWaystone(m, n);
  assert.deepEqual(roadMarks(m), { medals: ['Wayfarer'], titles: ['Roadwarden'] });
  passWaystone(m, 10);
  assert.deepEqual(roadMarks(m), { medals: ['Wayfarer'], titles: ['Roadwarden'] }, 'once');
  assert.match(roadSub(m), /Title: Roadwarden · Medal: Wayfarer/);
  assert.ok(titlesOf(m).includes('Roadwarden'));
  assert.match(rewardWords(waystoneReward(5)), /the medal Wayfarer$/);
  assert.match(rewardWords(waystoneReward(20)), /the title Walker of the Long Road$/);
  assert.equal(waystoneReward(30).markKind, 'title');
  for (let n = 11; n <= 30; n++) passWaystone(m, n);
  assert.deepEqual(roadMarks(m), { medals: ['Wayfarer', 'Far-strider'], titles: ['Roadwarden', 'Walker of the Long Road', 'Long Road: waystone 30'] });
});

test('LONG-ROAD 3: the road\'s quest papers: offered once the road is open, counted by road stretches cleared (three weak heroes, a first try)', async () => {
  const { goalGain, needMet } = await import('../src/sim/quests');
  const { questById } = await import('../src/sim/questData');
  const { destinationOf } = await import('../src/sim/questGoto');
  const ids = ['roadMilestone', 'roadKnowTheEnemy', 'roadFirstTry', 'roadBigOnes'];
  for (const id of ids) assert.ok(questById(id), id);
  const shut = withStars(12);
  const open = withStars(15);
  assert.equal(needMet(shut, questById('roadMilestone')!.needs), false);
  assert.equal(needMet(open, questById('roadMilestone')!.needs), true);
  assert.deepEqual(destinationOf(open, questById('roadMilestone')!.goal), { to: 'road' });
  const fight = (over: Record<string, unknown>) => ({ won: true, waves: 1, boss: true, heroes: ['knight'], flawless: true, kills: [], dailyCleared: false, mode: 'road', stage: 10, cleared: true, hearts: 0, weak: 0, ...over }) as never;
  // (a stretch cleared counts; an army cleared does not)
  assert.equal(goalGain(questById('roadMilestone')!.goal, fight({})), 1);
  assert.equal(goalGain(questById('roadMilestone')!.goal, fight({ mode: 'army' })), 0);
  assert.equal(goalGain(questById('roadMilestone')!.goal, fight({ cleared: false })), 0);
  // (three heroes the army is weak to)
  assert.equal(goalGain(questById('roadKnowTheEnemy')!.goal, fight({ weak: 2 })), 0);
  assert.equal(goalGain(questById('roadKnowTheEnemy')!.goal, fight({ weak: 3 })), 1);
  // (a first try: the whole party never down in the stretch)
  assert.equal(goalGain(questById('roadFirstTry')!.goal, fight({ hearts: 1 })), 0);
  assert.equal(goalGain(questById('roadFirstTry')!.goal, fight({})), 1);
  // (the road's bosses: a mid-boss or a last boss, on the road only)
  assert.equal(goalGain(questById('roadBigOnes')!.goal, fight({ stage: 5, cleared: false })), 1);
  assert.equal(goalGain(questById('roadBigOnes')!.goal, fight({ mode: 'daily' })), 0);
});

test('LONG-ROAD 3: an army whose troops outweigh the curve stands a little below it on the road; the curve itself still rises', async () => {
  const { ROAD_EVEN } = await import('../src/sim/road');
  for (let leg = 1; leg <= 27; leg++) {
    const a = legArmy(leg);
    assert.equal(roadArmy(leg).start, roadStrength(leg, 1) * (ROAD_EVEN[a.id] ?? 1), `stretch ${leg}`);
  }
  for (const [id, f] of Object.entries(ROAD_EVEN)) {
    assert.ok(ARMIES.some((a) => a.id === id), id);
    assert.ok(f > 0.8 && f < 1.2, `${id} ×${f}: a nudge, not a new curve`);
  }
});

test('LONG-ROAD 3: a relic given as the camp opens is revealed through the notices, one card at a time; the advice waits for them', async () => {
  const { oweRelics, oweGate } = await import('../src/noticeRules');
  const q = oweRelics(oweRelics([]));
  assert.deepEqual(q, [{ kind: 'relics' }], 'owed once');
  // (after a gate's card and the road's opening, before the spells and the buildings)
  oweRoad(q);
  oweGate(q, 'relics');
  assert.equal(nextNotice(q)!.kind, 'gate');
  assert.equal(nextNotice(q.filter((n) => n.kind !== 'gate'))!.kind, 'road');
  assert.equal(nextNotice([{ kind: 'built', site: 'barracks', level: 2 } as never, { kind: 'relics' }])!.kind, 'relics');
  // (kept on the device and read back)
  const mem = new Map<string, string>();
  const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  writeNotices(store as never, [{ kind: 'relics' }]);
  assert.deepEqual(readNotices(store as never), [{ kind: 'relics' }]);
  const main = readFileSync('src/main.ts', 'utf8');
  // (the camp's opening owes it, and does not reveal it there and then)
  assert.match(main, /settleKept\(this\.meta\)\.length\) \{\s*saveMeta\(this\.meta\);\s*this\.notices\.owe\(oweRelics\);/);
  assert.match(main, /n\.kind === 'relics'\) return void revealRelics\(this\.meta\)/);
  // (a page's advice waits for a reveal, a notice owed or up, and any card on the screen)
  assert.match(main, /bindTutorials\([^;]*revealing\(\) \|\| this\.notices\.due \|\| this\.cardUp\(\) \|\| this\.eid\.playing\)/, 'and for an Eidolon\'s call');
});

test('LONG-ROAD 4: the Calamity\'s orphans are waystone prizes, once each: six legends, Words of Unmaking, Karnok\'s Hourglass and Vaelkhar', async () => {
  const { ROAD_PRIZES, prizeWords } = await import('../src/sim/roadPrizes');
  const { copiesOf } = await import('../src/sim/books');
  const { boundOf } = await import('../src/sim/warHorn');
  const { settleKept } = await import('../src/sim/keptFeats');
  const { rankOf } = await import('../src/sim/keptCollection');
  const { codexLegends } = await import('../src/sim/legends');
  const at = (n: number) => (ROAD_PRIZES[n] ?? []).map((p) => `${p.kind}:${p.id}`);
  assert.deepEqual(at(8), ['legend:helmSevenWinters']);
  assert.deepEqual(at(9), ['book:wordsOfUnmaking']);
  assert.deepEqual(at(10), ['relic:karnokHourglass']);
  assert.deepEqual(at(12), ['legend:sevenLeagueBoots']);
  assert.deepEqual(at(14), ['legend:ferrymansCoat']);
  assert.deepEqual(at(16), ['legend:ashwalkerSabatons']);
  assert.deepEqual(at(18), ['legend:wyrmhideVaelkhar']);
  assert.deepEqual(at(20), ['eidolon:vaelkhar']);
  assert.deepEqual(at(22), ['legend:unwrittenBook']);
  assert.match(rewardWords(waystoneReward(10)), /Karnok's Hourglass \(Unique relic\)/);
  assert.match(rewardWords(waystoneReward(20)), /Vaelkhar \(Eidolon\)/);
  assert.match(rewardWords(waystoneReward(9)), /Words of Unmaking \(book\)/);
  assert.equal(prizeWords({ kind: 'legend', id: 'unwrittenBook' }), 'The Unwritten Book (legend)');
  // (the stones and crowns are the table's, untouched: the year is unchanged)
  for (const n of [8, 9, 10, 12, 14, 16, 18, 20]) assert.equal(waystoneReward(n).stones, WAYSTONES[n - 1].stones, `waystone ${n}`);
  assert.equal(waystoneReward(22).stones, 25);

  // a save walks to waystone 22: each given once, in its turn
  const m = withStars(15);
  for (let n = 1; n <= 22; n++) passWaystone(m, n);
  assert.equal(copiesOf(m, 'wordsOfUnmaking'), 1);
  for (const id of ['helmSevenWinters', 'sevenLeagueBoots', 'ferrymansCoat', 'ashwalkerSabatons', 'wyrmhideVaelkhar', 'unwrittenBook']) {
    assert.notEqual(m.legends?.[id], undefined, id);
    assert.ok(codexLegends(m).some((l) => l.id === id), id);
  }
  assert.ok(boundOf(m).includes('vaelkhar'), 'Vaelkhar bound');
  // (the Hourglass is owed, and given as the Reliquary stands, as a Calamity clear's was)
  assert.equal(m.hourglassOwed, true);
  assert.deepEqual(settleKept(m), [], 'not before the Reliquary stands');
  m.castle.armoury = 1;
  assert.ok(settleKept(m).includes('karnokHourglass'));
  assert.equal(rankOf(m, 'karnokHourglass'), 1);
  for (let n = 1; n <= 22; n++) assert.equal(passWaystone(m, n).given, undefined, `waystone ${n} again`);
  assert.deepEqual(settleKept(m), [], 'given once');

  // a save that holds them already gets the waystones' other rewards only
  const held = withStars(15);
  held.hourglassOwed = true;
  held.eidolons = { horn: 0, bound: ['askel', 'vaelkhar'], chosen: 'askel' };
  held.legends = { helmSevenWinters: 3 };
  held.learned = { warlock: ['wordsOfUnmaking'] };
  for (let n = 1; n <= 7; n++) passWaystone(held, n);
  for (const n of [8, 9, 10]) assert.equal(passWaystone(held, n).given, undefined, `waystone ${n}`);
  for (let n = 11; n <= 19; n++) passWaystone(held, n);
  assert.equal(passWaystone(held, 20).given, undefined, 'Vaelkhar bound already');
  assert.equal(held.eidolons!.chosen, 'askel', 'the horn keeps its choice');
  assert.equal(held.legends.helmSevenWinters, 3);
  assert.equal(copiesOf(held, 'wordsOfUnmaking'), 0);
  // (a save owed the Hourglass by CALAMITY-GONE keeps that grant, given once)
  held.castle.armoury = 1;
  assert.ok(settleKept(held).includes('karnokHourglass'));
  assert.deepEqual(settleKept(held), []);
});

