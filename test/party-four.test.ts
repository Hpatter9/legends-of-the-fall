// PARTY-FOUR (docs/notes/party-four.md): a run fields four heroes, each stronger for the fifth that is gone; a run begun with five ends with five.
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { addUnit, fight, startBattle } from '../src/sim/battle';
import { newCastle } from '../src/sim/castle';
import { COMBO_FIELD } from '../src/sim/combos';
import { DAILY_THEMES } from '../src/sim/dailyThemes';
import { FOUR, FULL_PARTY, fightXp, lastingBoost, MAX_LEVEL, plainBoost } from '../src/sim/levels';
import { PARTY_SIZE } from '../src/sim/meta';
import { dailyRun } from '../src/sim/modes';
import { armyRun, DAILY_FOUR, loadRun, newRun, OLD_SQUAD, PARTY, saveRun, SQUAD, squadLimit, startStage, type Run } from '../src/sim/run';

const FIVE = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const was = FOUR.lift;
afterEach(() => void (FOUR.lift = was));
/** The same run as one saved before the change: no size of its own. */
const older = (run: Run): Run => {
  delete run.field;
  return run;
};

test('every list agrees on four', () => {
  assert.equal(SQUAD, 4);
  for (const n of [PARTY.size, PARTY_SIZE, FULL_PARTY, COMBO_FIELD]) assert.equal(n, SQUAD);
  for (const t of DAILY_THEMES) assert.equal(t.four.length, SQUAD, t.id);
});

test('a new run fields four; one saved before the change fields five to its end', () => {
  assert.equal(squadLimit(newRun(3, FIVE.slice(0, 4))), 4);
  assert.equal(squadLimit(armyRun(3, 'orcs', FIVE.slice(0, 4), newCastle())), 4);
  assert.equal(squadLimit(dailyRun(20270101)), 4);
  const run = older(armyRun(3, 'orcs', FIVE, newCastle()));
  assert.equal(squadLimit(run), OLD_SQUAD);
  const store = new Map<string, string>();
  const io = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  saveRun(run, io);
  assert.equal(squadLimit(loadRun(io)!), OLD_SQUAD, 'saved and loaded, still five');
  const young = armyRun(3, 'orcs', FIVE.slice(0, 4), newCastle());
  saveRun(young, io);
  assert.equal(squadLimit(loadRun(io)!), 4, 'and a new one still four');
});

test('no hero is weaker than it was, the lift only grows with the level, and a new save’s first level has none', () => {
  assert.equal(FOUR.lift(1), 1);
  for (let l = 2; l <= MAX_LEVEL; l++) {
    assert.ok(FOUR.lift(l) >= FOUR.lift(l - 1), `level ${l}`);
    assert.ok(lastingBoost(l).hp >= lastingBoost(l - 1).hp && lastingBoost(l).atk >= lastingBoost(l - 1).atk, `level ${l}`);
    assert.ok(Math.abs(lastingBoost(l).hp / plainBoost(l).hp - FOUR.lift(l)) < 1e-9);
  }
});

test('in a run begun with five a hero fights at the strength it had; the foes are the same either way', () => {
  FOUR.lift = () => 1.25;
  const run = armyRun(5, 'orcs', FIVE, newCastle());
  const four = startStage(run);
  const five = startStage(older(run));
  assert.deepEqual(four.units.map((u) => [u.def, u.maxHp, u.power]), five.units.map((u) => [u.def, u.maxHp, u.power]), 'the same band');
  const boost = { level: 40, hp: lastingBoost(40).hp, atk: lastingBoost(40).atk };
  const a = addUnit(four, 'knight', 4, 8, boost);
  const b = addUnit(five, 'knight', 4, 8, boost);
  assert.ok(Math.abs(a.maxHp / b.maxHp - 1.25) < 0.01, `${a.maxHp} ${b.maxHp}`);
  assert.ok(Math.abs((a.power ?? 1) / (b.power ?? 1) - 1.25) < 1e-9);
});

test('the Daily’s four are stronger than their level says; a Daily begun with five is not', () => {
  const run = dailyRun(20270101);
  const day = addUnit(startStage(run), 'knight', 4, 8, {});
  const plain = addUnit(startStage(older(run)), 'knight', 4, 8, {});
  assert.ok(DAILY_FOUR.lift > 1);
  assert.ok(Math.abs(day.maxHp / plain.maxHp - DAILY_FOUR.lift) < 0.01);
});

test('four level at the pace five did: a full party’s own work pays as if one more shared it, a smaller band’s in full', () => {
  const paid = (kinds: string[], oldFive = false) => {
    const b = startBattle(9, ['orcGrunt'], oldFive ? { oldFive } : {});
    kinds.forEach((k, i) => addUnit(b, k, 2 + i, 8));
    fight(b);
    for (const u of b.units) if (u.side === 'hero') u.slain = 4000;
    return fightXp(b);
  };
  const [four, old, three] = [paid(FIVE.slice(0, 4)), paid(FIVE.slice(0, 4), true), paid(FIVE.slice(0, 3))];
  assert.ok(four.knight < old.knight && four.knight > old.knight * 0.79);
  assert.equal(three.knight, old.knight);
});

test('an army’s waves hold as many foes as they did', () => {
  // (the owner's ask: the same number of foes; the count of every wave of the first army, as it stood before the change)
  const counts = ARMIES[0].waves.map((_, i) => startStage({ ...armyRun(1, ARMIES[0].id, FIVE.slice(0, 4), newCastle()), stage: i + 1 }).units.filter((u) => u.side === 'foe').length);
  const five = ARMIES[0].waves.map((_, i) => startStage({ ...older(armyRun(1, ARMIES[0].id, FIVE, newCastle())), stage: i + 1 }).units.filter((u) => u.side === 'foe').length);
  assert.deepEqual(counts, five);
});
