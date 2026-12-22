// LIVES-KEPT (docs/notes/lives-kept.md): closing the page mid-fight gives back no life the fight has spent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight, stepBattle, type Battle } from '../src/sim/battle';
import { newCastle } from '../src/sim/castle';
import { keepFall, keepLives, keptKey, keyOfRun, owedBy, settleFallen } from '../src/sim/livesKept';
import { startedMeta } from '../src/sim/meta';
import { settleDaily, startDaily } from '../src/sim/modes';
import { armyRun, canJoin, finish, livesLeft, loadRun, loadSlot, noteFight, recycle, RUN_KEY, saveSlot, settleLives, SLOT_KEYS, startStage, type Run } from '../src/sim/run';
import { canMerge } from '../src/sim/merge';
import { startRoad } from '../src/sim/road';
import { livesLine, resumeWord } from '../src/livesKeptRules';
import { roadStarts } from '../src/roadRules';
import { dropNotice, nextNotice, oweFallen, readNotices, writeNotices, type Notice } from '../src/noticeRules';
import { autoDeploy, autoRound } from '../src/sim/autoplay';

const disk = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
};
const PARTY = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
/** A run hired and saved as its wave begins, and the fight begun. */
function begun(run: Run, store: Storage): Battle {
  const meta = startedMeta(1);
  autoRound(run, meta, false);
  saveSlot(run, store);
  const b = startStage(run);
  autoDeploy(b, run, meta);
  fight(b);
  return b;
}
/** Every hero down at once: they all rise for a life each, or the wave is lost. */
function wipe(b: Battle): void {
  for (const u of b.units) if (u.side === 'hero') (u.alive = false), (u.hp = 0), (u.diedAt = b.t);
  stepBattle(b);
}
const RUNS: [string, () => Run][] = [
  ['army', () => armyRun(9, 'orcs', PARTY, newCastle())],
  ['daily', () => startDaily(startedMeta(1), 20261222)],
  ['road', () => startRoad(PARTY, newCastle(), 5, 0)],
];

test('a life spent is in the saved run at once, and only it: the wave is fought again as it began, with the lives left', () => {
  for (const [name, make] of RUNS) {
    const store = disk();
    const run = make();
    const b = begun(run, store);
    const before = JSON.parse(store.getItem(keyOfRun(run))!) as Run;
    wipe(b);
    const paid = settleLives(run, b);
    assert.ok(paid > 0, `${name}: the fall paid its Hire`);
    assert.ok(keepLives(run, store), name);
    // (the page is killed here)
    const back = (name === 'road' ? loadSlot('road', store) : loadRun(store))!;
    const spent = b.lives!.spent;
    assert.ok(spent > 0);
    assert.equal(livesLeft(back), 10 - spent, name);
    const { lives: _l, falls, fallsUnpaid, ...rest } = JSON.parse(store.getItem(keyOfRun(run))!) as Run;
    const { lives: _b, ...was } = before;
    assert.deepEqual([falls, fallsUnpaid], [1, 1], `${name}: the fall stands, its gold not had`);
    assert.deepEqual(rest, was, `${name}: the gold, heroes and runes the wave began with`);
    // (fought again: only what the replay loses is charged, and its own fall is paid)
    const again = startStage(back);
    assert.equal(again.lives!.left, 10 - spent);
    assert.equal(settleLives(back, again), 0);
    assert.equal(livesLeft(back), 10 - spent, 'the same loss is not charged twice');
    // (and a fall of its own pays the Hire the first one never did; no third fall pays)
    const pays = [0, 1, 2].map(() => {
      const l = again.lives!;
      l.falls++;
      return settleLives(back, again) > 0;
    });
    assert.deepEqual(pays, [true, true, false], name);
  }
});

test('telling the saved run again of the same lives changes nothing', () => {
  const store = disk();
  const run = RUNS[0][1]();
  const b = begun(run, store);
  wipe(b);
  settleLives(run, b);
  keepLives(run, store);
  const once = store.getItem(RUN_KEY);
  settleLives(run, b);
  keepLives(run, store);
  assert.equal(store.getItem(RUN_KEY), once);
});

test('Last Rites is not had again by closing the page', () => {
  const store = disk();
  const run = armyRun(9, 'orcs', PARTY, { ...newCastle(), chapel: 3 });
  const b = begun(run, store);
  assert.equal(b.lives!.rite, true);
  wipe(b);
  settleLives(run, b);
  keepLives(run, store);
  const back = loadRun(store)!;
  assert.equal(back.ritesUsed, true);
  assert.equal(startStage(back).lives!.rite, undefined);
});

test('only the wave being fought is touched: not another run, another wave, or an ended one', () => {
  const store = disk();
  const run = RUNS[0][1]();
  const b = begun(run, store);
  wipe(b);
  settleLives(run, b);
  for (const change of [{ seed: 77 }, { stage: 4 }, { over: true }]) {
    store.setItem(RUN_KEY, JSON.stringify({ ...run, lives: 0, ...change }));
    const was = store.getItem(RUN_KEY);
    assert.equal(keepLives(run, store), false);
    assert.equal(store.getItem(RUN_KEY), was);
  }
  store.removeItem(RUN_KEY);
  assert.equal(keepLives(run, store), false, 'a run never begun is not written');
  assert.equal(store.getItem(RUN_KEY), null);
});

test('no lives left, closed before the fall: the wave can be fought again, its heroes all to place, and none rises', () => {
  const store = disk();
  const run = RUNS[0][1]();
  run.lives = 10;
  const b = begun(run, store);
  assert.equal(b.lives!.left, 0);
  const back = loadRun(store)!;
  assert.equal(livesLeft(back), 0);
  const again = begun(back, disk());
  assert.ok(again.units.some((u) => u.side === 'hero' && u.alive));
  wipe(again);
  assert.equal(again.phase, 'lost');
});

test('a fight lost for good ends its run though the page closed before the result', () => {
  for (const [name, make] of RUNS) {
    const store = disk();
    const meta = startedMeta(1);
    const run = make();
    run.lives = 10;
    const b = begun(run, store);
    wipe(b);
    assert.equal(b.phase, 'lost');
    assert.ok(keepFall(run, store), name);
    const live = name === 'road' ? loadSlot('road', store) : loadRun(store);
    assert.ok(!live || live.over, `${name}: never offered again`);
    const ended = settleFallen(meta, store);
    assert.equal(ended.length, 1, name);
    assert.equal(ended[0].over, true);
    if (name === 'daily') {
      assert.equal(meta.daily['20261222'].over, true);
      // (the day's record as the result itself would have written it)
      const m2 = startedMeta(1);
      noteFight(run, b);
      run.over = true;
      settleDaily(m2, run, { won: false, stage: run.stage });
      assert.deepEqual(meta.daily, m2.daily);
    }
    assert.deepEqual(settleFallen(meta, store), [], 'once');
    const after = name === 'road' ? loadSlot('road', store) : loadRun(store);
    assert.ok(!after || after.over);
  }
});

test('a quest battle lost is not marked: a new try costs nothing; an old save with a fight under way loads as before', () => {
  const store = disk();
  const run = { ...RUNS[0][1](), mode: { kind: 'quest', quest: 'x', cast: [] } } as unknown as Run;
  store.setItem(SLOT_KEYS.quest, JSON.stringify(run));
  assert.equal(keepFall(run, store), false);
  const old = RUNS[0][1]();
  store.setItem(RUN_KEY, JSON.stringify(old));
  const was = store.getItem(RUN_KEY);
  assert.deepEqual(settleFallen(startedMeta(1), store), []);
  assert.equal(store.getItem(RUN_KEY), was);
  assert.equal(livesLeft(loadRun(store)!), 10);
});

test('a run ended with the page closed is told once, first of the notices, and outlives another closed page', () => {
  const store = disk();
  const q: Notice[] = [{ kind: 'road' }];
  oweFallen(oweFallen(q, 'Orc Warband · wave 7/15'), 'Orc Warband · wave 7/15');
  writeNotices(store, q);
  const back = readNotices(store);
  assert.equal(back.length, 2);
  const n = nextNotice(back)!;
  assert.deepEqual(n, { kind: 'fallen', label: 'Orc Warband · wave 7/15' });
  assert.deepEqual(dropNotice(back, n), [{ kind: 'road' }]);
});

test('the ways back in say the lives left', () => {
  assert.equal(livesLine(7), '7 lives left');
  assert.equal(livesLine(1), '1 life left');
  assert.equal(livesLine(0), 'No lives left');
  assert.equal(resumeWord('Continue', 4), 'Continue · 4 lives left');
  assert.equal(resumeWord('Continue', null), 'Continue');
  assert.match(roadStarts(startedMeta(1), 23, null, [], 6)[0].line, /6 lives left/);
});

const heroes = (b: Battle) => b.units.filter((u) => u.side === 'hero' && u.tag !== undefined && u.owner === undefined);
const down = (b: Battle, n: number): number[] =>
  heroes(b)
    .filter((u) => u.alive)
    .slice(0, n)
    .map((u, i) => ((u.alive = false), (u.hp = 0), (u.diedAt = b.t + i), u.tag!));

test('a hero down as the page closes has its life charged, and is owed for no longer once a healer raises it', () => {
  const store = disk();
  const run = RUNS[0][1]();
  const b = begun(run, store);
  const [id] = down(b, 1);
  const key0 = keptKey(run, { lives: 0, rite: false, down: [] });
  assert.deepEqual(owedBy(b), { lives: 1, rite: false, down: [] });
  assert.notEqual(keptKey(run, owedBy(b)), key0, 'the page writes it as the hero falls');
  keepLives(run, store, owedBy(b));
  assert.equal(livesLeft(loadRun(store)!), 9);
  assert.ok(canJoin({ ...loadRun(store)!, squad: [] }, id), 'its life paid, it can fight');
  // (raised by the life: the same one, not a second)
  b.t += 5000;
  while (!b.lives!.spent) stepBattle(b);
  settleLives(run, b);
  keepLives(run, store, owedBy(b));
  assert.equal(livesLeft(loadRun(store)!), 9);
  // (another falls and is revived by a healer: nothing is owed)
  const c = heroes(b).find((u) => u.alive && u.tag !== id)!;
  c.alive = false;
  c.diedAt = b.t;
  keepLives(run, store, owedBy(b));
  assert.equal(livesLeft(loadRun(store)!), 8);
  c.alive = true;
  keepLives(run, store, owedBy(b));
  assert.equal(livesLeft(loadRun(store)!), 9);
  // (and a fight won charges nobody for one still down)
  c.alive = false;
  b.phase = 'won';
  assert.deepEqual(owedBy(b), { lives: 0, rite: false, down: [] });
});

test('Last Rites is used by the first hero down as the page closes', () => {
  const store = disk();
  const run = armyRun(9, 'orcs', PARTY, { ...newCastle(), chapel: 3 });
  const b = begun(run, store);
  if (heroes(b).length < 2) return assert.fail('two heroes to fell');
  down(b, 2);
  assert.deepEqual(owedBy(b), { lives: 1, rite: true, down: [] });
  keepLives(run, store, owedBy(b));
  const back = loadRun(store)!;
  assert.equal(back.ritesUsed, true);
  assert.equal(livesLeft(back), 9);
});

test('with no life left the fallen stand out of the wave fought again, and are back for the next', () => {
  const store = disk();
  const run = RUNS[0][1]();
  run.gold = 400;
  run.lives = 9;
  const b = begun(run, store);
  const n = heroes(b).length;
  assert.ok(n >= 3, `${n} heroes`);
  const [first, second] = down(b, 2);
  // (one life: the first to fall is paid for, the second stays down)
  assert.deepEqual(owedBy(b), { lives: 1, rite: false, down: [second] });
  keepLives(run, store, owedBy(b));
  const back = loadRun(store)!;
  assert.equal(livesLeft(back), 0);
  assert.deepEqual(back.down, [second]);
  assert.ok(!back.squad.includes(second) && back.squad.includes(first));
  assert.equal(canJoin(back, second), false);
  // (nobody bought back by a merge, nor the last who can fight sold)
  const twin = { ...back.roster.find((h) => h.id === second)!, id: 900 };
  assert.equal(canMerge({ ...back, roster: [...back.roster, twin] }, 900, second), false);
  const alone = { ...back, roster: back.roster.filter((h) => h.id === second || h.id === first), squad: [first] };
  assert.equal(recycle(alone, first), null);
  // (closed again as another falls: both stand out)
  const again = startStage(back);
  autoDeploy(again, back, startedMeta(1));
  fight(again);
  assert.ok(!heroes(again).some((u) => u.tag === second));
  const [third] = down(again, 1);
  keepLives(back, store, owedBy(again));
  const last = loadRun(store)!;
  assert.deepEqual([...last.down!].sort(), [second, third].sort());
  // (the wave won: they are back)
  finish(last, true);
  assert.equal(last.down, undefined);
  assert.ok(canJoin({ ...last, squad: [] }, second));
});

test('a saved list of the down that makes no sense is dropped, never leaving nobody to fight', () => {
  const store = disk();
  const run = RUNS[0][1]();
  begun(run, store);
  const raw = JSON.parse(store.getItem(RUN_KEY)!) as Run;
  for (const bad of ['x', [9999], raw.roster.map((h) => h.id)]) {
    store.setItem(RUN_KEY, JSON.stringify({ ...raw, down: bad }));
    const r = loadRun(store)!;
    assert.equal(r.down, undefined);
    assert.deepEqual(r.squad, raw.squad);
  }
});
