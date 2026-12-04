// NO-LAST-RUNES (docs/notes/no-last-runes.md): the owner, "runes dont need to drop in a final boss fight since they cant be added after
// that". On the last fight of a run with an end, no rune is added: an army's last wave, the daily's tenth, the Weekly Trial's seventh, a
// quest battle's and a muster's last, a calamity's last map's boss. Runes still come on the waves before it, the boss's trophy still comes,
// and the draws are the same, so nothing else in the run moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armyRun, finish, startStage, waveArmyOf, type Run } from '../src/sim/run';
import { dailyRun, calamityRun } from '../src/sim/modes';
import { trialRun, trialWeekOf } from '../src/sim/trial';
import { startedMeta } from '../src/sim/meta';
import { QUEST_BATTLES } from '../src/sim/questBattleData';
import { questArmy } from '../src/sim/questBattles';
import { musterArmy } from '../src/sim/muster';
import { armyById } from '../src/sim/armies';
import { SOURCE, lastRuneLet, waveRune } from '../src/sim/runGear';
import { CAL_MAPS } from '../src/sim/calamity';
import { clearNode, enterNode, finishTower, mapFor } from '../src/sim/tower';
import { newRunes } from '../src/sim/runes';

const RUNE_LINE = / rune [IV]+ \(/;
const bag = (run: Run) => JSON.stringify(run.runes!.bag);

/** Win every wave of `run` in turn; what each wave added to the bag (a rune line on its wave card) and what the last did. */
function play(run: Run): { before: number; last: number; bagSame: boolean; trophies: number; waves: number } {
  const n = waveArmyOf(run)!.waves.length;
  let before = 0;
  for (let w = 1; w < n; w++) {
    assert.equal(run.stage, w);
    finish(run, true, 3);
    before += run.found!.filter((l) => RUNE_LINE.test(l)).length;
  }
  assert.equal(run.stage, n);
  const was = bag(run);
  const trophies = run.trophies?.length ?? 0;
  finish(run, true, 3);
  assert.equal(run.over, true, 'the last wave ends the run');
  return { before, last: run.found!.filter((l) => RUNE_LINE.test(l)).length, bagSame: bag(run) === was, trophies: (run.trophies?.length ?? 0) - trophies, waves: n };
}

/** An army run dressed as another kind (its mode only: the waves are that kind's), with runes. */
const as = (mode: Run['mode']): Run => {
  const run = armyRun(31, 'orcs');
  run.mode = mode;
  run.runes ??= newRunes();
  return run;
};

test('an army run: runes on the waves before the last, none on the last; its boss\'s trophy still comes', () => {
  for (const army of ['orcs', 'undead', 'beasts']) {
    const r = play(armyRun(7, army));
    assert.ok(r.before >= 2, `${army}: runes before the last (${r.before})`);
    assert.equal(r.last, 0, `${army}: none on the last`);
    assert.ok(r.bagSame, `${army}: the bag unchanged by the last`);
    assert.equal(r.trophies, 1, `${army}: the last boss's trophy`);
  }
});

test('the daily\'s tenth, the Weekly Trial\'s seventh, a quest battle\'s and a muster\'s last: no rune; runes before', () => {
  const runs: [string, Run][] = [
    ['daily', dailyRun(20261021)],
    ['trial', trialRun(startedMeta(5), trialWeekOf(20261123))],
  ];
  const quest = QUEST_BATTLES.find((q) => (questArmy(q.id)?.waves.length ?? 0) >= 2);
  if (quest) runs.push(['quest', as({ kind: 'quest', quest: quest.id } as Run['mode'])]);
  const orcs = armyById('orcs')!;
  const chief = orcs.waves[orcs.waves.length - 1].foes[0];
  assert.ok(musterArmy('orcs', chief));
  runs.push(['muster', as({ kind: 'muster', army: 'orcs', chief: 1, base: chief })]);
  for (const [kind, run] of runs) {
    assert.ok(run.runes, `${kind}: a rune run`);
    const r = play(run);
    assert.ok(r.before >= 1, `${kind}: a rune before the last (${r.before} over ${r.waves} waves)`);
    assert.equal(r.last, 0, `${kind}: none on the last`);
    assert.ok(r.bagSame, `${kind}: the bag unchanged by the last`);
  }
});

test('a calamity: a map\'s boss before the last drops its rune; the last map\'s boss drops none, its trophy still comes', () => {
  const boss = (act: number) => {
    const r = calamityRun(5, startedMeta(5), 'knight');
    delete r.rift!.expedition;
    const t = r.tower!;
    t.act = act;
    t.map = mapFor(r, act);
    const node = t.map.find((n) => n.kind === 'boss')!;
    const door = t.map.find((n) => n.next.includes(node.id))!;
    const chain: number[] = [];
    for (let at: number | undefined = door.id; at !== undefined; at = t.map.find((n) => n.next.includes(at!) && n.row === t.map[at!].row - 1)?.id) chain.unshift(at);
    for (const id of chain) if (!t.path.includes(id)) {
      assert.equal(enterNode(r, id), true);
      clearNode(r);
    }
    r.found = [];
    assert.equal(enterNode(r, node.id), true);
    const was = bag(r);
    const trophies = r.trophies?.length ?? 0;
    finishTower(r, startStage(r), true);
    return { r, bagSame: bag(r) === was, lines: r.found!.filter((l) => RUNE_LINE.test(l)).length, trophies: (r.trophies?.length ?? 0) - trophies };
  };
  const mid = boss(1);
  assert.ok(!mid.bagSame && mid.lines >= 1, 'the first map\'s boss: its rune');
  assert.equal(mid.trophies, 1);
  const last = boss(CAL_MAPS);
  assert.ok(last.bagSame, 'the last map\'s boss: the bag unchanged');
  assert.equal(last.lines, 0);
  assert.equal(last.trophies, 1, 'its trophy still comes');
  clearNode(last.r);
  assert.equal(last.r.cleared, true);
});

test('the rule: a rune on the last fight is let go (a boss\'s leaves its trophy); a piece, or a rune with fights to come, is not', () => {
  const run = armyRun(3, 'orcs');
  run.stage = 1;
  const g = waveRune(run);
  assert.equal(lastRuneLet(run, g, SOURCE.curse, false), false, 'fights to come');
  assert.equal(lastRuneLet(run, g, SOURCE.curse, true), true);
  assert.equal(run.trophies?.length ?? 0, 0, 'a wave\'s rune has no trophy');
  assert.equal(lastRuneLet(run, g, SOURCE.boss, true), true);
  assert.equal(run.trophies?.length, 1, 'a boss\'s rune leaves its trophy');
  assert.equal(lastRuneLet(run, { ...g, rune: undefined }, SOURCE.boss, true), false, 'not a rune');
  assert.equal(lastRuneLet({ ...run, runes: undefined }, g, SOURCE.boss, true), false, 'a run without runes');
});

test('the draws are the same: the waves before the last, and every other run, play out as before', () => {
  // (two runs of one seed: the waves before the last add the same runes with the same ids; the last makes its draws, so the next id moves on)
  const a = armyRun(11, 'orcs');
  const b = armyRun(11, 'orcs');
  const n = waveArmyOf(a)!.waves.length;
  for (let w = 1; w < n; w++) {
    finish(a, true, 2);
    finish(b, true, 2);
  }
  assert.equal(bag(a), bag(b));
  const next = a.runes!.next;
  finish(a, true, 2);
  assert.ok(a.runes!.next > next, 'the last wave\'s runes are still drawn');
  assert.equal(bag(a), bag(b), 'and none added');
});
