// LAST-WAVE RETRY (docs/notes/last-wave-retry.md): an army run lost on its last wave may fight that wave once more, once a run.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { autoRound } from '../src/sim/autoplay';
import { newCastle } from '../src/sim/castle';
import { againShort, fightAgain, keepLastWave, LAST_WAVE, livesAgain, mayFightAgain, payAgain } from '../src/sim/lastWave';
import { keepFall, settleFallen } from '../src/sim/livesKept';
import { startedMeta } from '../src/sim/meta';
import { startDaily } from '../src/sim/modes';
import { startRoad } from '../src/sim/road';
import { startQuestBattle } from '../src/sim/questRun';
import { armyRun, finish, livesLeft, livesMax, loadRun, partyFalls, RUN_KEY, saveSlot, SQUAD, startStage, type Run } from '../src/sim/run';
import { beginStamina, chargeWave, forgiveFirstLoss, settleStamina, staminaOf } from '../src/sim/stamina';
import { againLine, againPrice, againShortWord } from '../src/lastWaveRules';

const PARTY = ['knight', 'paladin', 'archer', 'cleric'];
const T = 1_800_000_000_000;
const disk = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
};
// (the rule itself, whether or not the game has it on)
LAST_WAVE.on = true;
afterEach(() => void (LAST_WAVE.on = true));
/** An army run standing on its last wave, its warband hired, two lives spent on the way. */
function atLast(spent = 2): Run {
  const run = armyRun(9, 'orcs', PARTY, newCastle());
  autoRound(run, startedMeta(1), false);
  run.roster = PARTY.map((kind, i) => ({ id: 100 + i, kind, grade: 2 }));
  run.stage = ARMIES[0].waves.length;
  run.gold = 200;
  run.lives = spent;
  return run;
}
/** The last wave's deploy opened, changed by the player, fought and lost with every life. */
function lost(spent = 2): Run {
  const run = atLast(spent);
  assert.ok(keepLastWave(run));
  run.gold = 3;
  run.roster.pop();
  run.lives = livesMax(run);
  run.falls = 1;
  return run;
}

test('the run is put back as the last wave’s deploy opened: warband, gold and all, with the lives it had', () => {
  const opened = atLast();
  const run = lost();
  assert.ok(mayFightAgain(run));
  const again = fightAgain(run);
  assert.deepEqual(again.roster, opened.roster);
  assert.equal(again.gold, 200);
  assert.equal(again.stage, 15);
  assert.equal(livesLeft(again), livesMax(opened) - 2);
  assert.equal(again.lastWave, undefined);
  // (a party fall in the wave lost still stands, its gold not had)
  assert.equal(partyFalls(again), 1);
  assert.equal(again.fallsUnpaid, 1);
});

test('never with fewer lives than one for each hero', () => {
  assert.equal(LAST_WAVE.FLOOR, SQUAD);
  for (const [spent, left] of [[0, 10], [5, 5], [6, 4], [8, 4], [10, 4]]) {
    const run = lost(spent);
    assert.equal(livesAgain(run), left);
    assert.equal(livesLeft(fightAgain(run)), left);
    assert.match(againLine(run), new RegExp(`${left} lives\\.$`));
  }
  const old = lost(0);
  old.lastWave!.retries = 2;
  old.lastWave!.lives = 0;
  assert.equal(livesLeft(fightAgain(old)), 4, 'an old run’s burnt hearts');
  // (PARTY-FOUR: a run begun with five keeps a life for each of its five)
  const five = lost(10);
  delete five.field;
  delete five.lastWave!.field;
  five.lastWave!.roster.push({ id: 199, kind: 'warlock', grade: 1 });
  assert.equal(livesAgain(five), 5);
});

test('the wave lost counts as a party fall, even with no life left to rise on, and gives no gold for it', () => {
  const run = lost();
  run.falls = run.lastWave!.falls;
  const was = partyFalls(run.lastWave!);
  const again = fightAgain(run);
  assert.equal(partyFalls(again), was + 1);
  assert.equal(again.fallsUnpaid ?? 0, run.lastWave!.fallsUnpaid ?? 0);
  assert.equal(again.gold, run.lastWave!.gold);
});

test('once a run', () => {
  const again = fightAgain(lost());
  assert.ok(!keepLastWave(again), 'nothing is kept as the deploy opens again');
  assert.ok(!mayFightAgain(again));
});

test('only an army’s run, only its last wave, and never a duel wave', () => {
  const early = atLast();
  early.stage = 14;
  assert.ok(!keepLastWave(early));
  const m = startedMeta(1);
  for (const run of [startDaily(m, 20270101), startRoad(PARTY, newCastle(), 5, 0), startQuestBattle(m, 'oldRoad', PARTY)]) {
    if (!run) continue;
    run.stage = 10;
    assert.ok(!keepLastWave(run), String(run.mode?.kind));
  }
  const duel = atLast();
  duel.duel = { wave: 15, id: 1, out: 'refused' } as unknown as Run['duel'];
  assert.ok(!keepLastWave(duel));
  LAST_WAVE.on = false;
  assert.ok(!keepLastWave(atLast()), 'switched off');
});

test('the same foes on the same ground, but not the same luck', () => {
  const run = lost();
  const first = startStage(run.lastWave!);
  const second = startStage(fightAgain(run));
  assert.deepEqual(second.units.map((u) => [u.def, u.u, u.v, u.maxHp]), first.units.map((u) => [u.def, u.u, u.v, u.maxHp]));
  assert.deepEqual(second.board, first.board);
  assert.notEqual(second.rng, first.rng);
});

test('closed on the choice, the run waits: nothing is recorded, and it reads as still going; let go, it is settled once', () => {
  const store = disk();
  const m = startedMeta(1);
  const run = lost();
  saveSlot(run, store);
  assert.ok(keepFall(run, store));
  assert.deepEqual(settleFallen(m, store), []);
  assert.deepEqual(m.armies, {}, 'no record of the loss');
  const back = loadRun(store)!;
  assert.ok(!back.over && back.fell && mayFightAgain(back));
  assert.equal(settleFallen(m, store, true).length, 1);
  assert.equal(m.armies.orcs!.best, 15);
  assert.equal(loadRun(store)!.over, true);
  assert.deepEqual(settleFallen(m, store, true), [], 'and never twice');
});

test('the try lost too is a loss for good, though the page closes on it', () => {
  const store = disk();
  const m = startedMeta(1);
  const again = fightAgain(lost());
  saveSlot(again, store);
  keepFall(again, store);
  assert.equal(loadRun(store)!.over, true);
  assert.equal(settleFallen(m, store).length, 1);
  assert.ok(!('lastWave' in JSON.parse(store.getItem(RUN_KEY)!)));
});

test('a run settled, won or lost, keeps no copy of itself', () => {
  for (const won of [true, false]) {
    const run = lost();
    finish(run, won);
    assert.equal(run.lastWave, undefined);
    assert.ok(run.over && !mayFightAgain(run));
  }
});

test('the try costs ravens, taken once, and no stamina; with too few nothing is taken and the run waits', () => {
  const m = startedMeta(1);
  m.stones = LAST_WAVE.RAVENS + 1;
  assert.equal(againShort(m), 0);
  assert.ok(payAgain(m));
  assert.equal(m.stones, 1);
  assert.equal(againShort(m), LAST_WAVE.RAVENS - 1);
  assert.ok(!payAgain(m));
  assert.equal(m.stones, 1, 'nothing taken');
  assert.equal(againPrice(3, 12), '3 ravens · you have 12');
  assert.equal(againShortWord(1), '1 more raven needed');
  settleStamina(m, T);
  beginStamina(m, 'army', 9, 1, 15, T);
  for (let w = 1; w <= 15; w++) chargeWave(m, 'army', 9, w, T);
  const left = staminaOf(m, T);
  assert.equal(chargeWave(m, 'army', 9, 15, T), 0, 'the wave is paid for already');
  assert.equal(staminaOf(m, T), left);
  assert.equal(forgiveFirstLoss(m, 9, T), 15, 'the save’s first loss still gives its stamina back');
});
