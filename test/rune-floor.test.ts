// RUNE-FLOOR (docs/notes/rune-floor.md): the owner, "i want at least 1 rune to drop a wave. and 2 per boss". Every won wave drops a rune at
// least, a boss's two at least, in every run that has runes (an army run, the daily, the Weekly Trial, a quest battle, a muster, a calamity's
// fights); the run's last fight still drops none (NO-LAST-RUNES). The floor's runes come from their own source on the rune side stream, and
// a rune a full bag cannot take still falls from the foe and breaks into its gold where it hangs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armyRun, finish, isBossRun, startStage, waveArmyOf, type Run } from '../src/sim/run';
import { calamityRun, dailyRun } from '../src/sim/modes';
import { trialRun, trialWeekOf } from '../src/sim/trial';
import { startedMeta } from '../src/sim/meta';
import { QUEST_BATTLES } from '../src/sim/questBattleData';
import { questArmy } from '../src/sim/questBattles';
import { armyById } from '../src/sim/armies';
import { RUNE_FLOOR, floorRunes } from '../src/sim/runGear';
import { BAG_MAX, FLOOR_SOURCE, newRunes, type Rune } from '../src/sim/runes';
import { choices, clearNode, enterNode, finishTower, mapFor } from '../src/sim/tower';
import { dropsShown, breakFade, BREAK_AT_MS, BREAK_FADE_MS } from '../src/runeFloatRules';
import { readFileSync } from 'node:fs';

/** Win every wave of `run` in turn: what each dropped (`Run.dropped`), its boss or not, and whether it was the last. */
function play(run: Run): { stage: number; boss: boolean; last: boolean; dropped: number }[] {
  const n = waveArmyOf(run)!.waves.length;
  const out: { stage: number; boss: boolean; last: boolean; dropped: number }[] = [];
  while (!run.over) {
    const stage = run.stage;
    const boss = isBossRun(run);
    finish(run, true, 3);
    out.push({ stage, boss, last: stage >= n, dropped: run.dropped?.length ?? 0 });
  }
  return out;
}

/** An army run dressed as another kind (its mode only: the waves are that kind's), with runes. */
const as = (mode: Run['mode']): Run => {
  const run = armyRun(31, 'orcs');
  run.mode = mode;
  run.runes ??= newRunes();
  return run;
};

const pinned = (what: string, waves: ReturnType<typeof play>) => {
  assert.ok(waves.length >= 2, `${what}: waves played`);
  assert.ok(waves.some((w) => w.boss && !w.last) || waves.length <= 3, `${what}: a boss before the last`);
  for (const w of waves) {
    if (w.last) assert.equal(w.dropped, 0, `${what}: wave ${w.stage}, the last, drops none`);
    else if (w.boss) assert.ok(w.dropped >= RUNE_FLOOR.boss, `${what}: boss wave ${w.stage} drops ${w.dropped}`);
    else assert.ok(w.dropped >= RUNE_FLOOR.wave, `${what}: wave ${w.stage} drops ${w.dropped}`);
  }
};

test('the floor: one a wave, two a boss\'s', () => {
  assert.deepEqual(RUNE_FLOOR, { on: true, wave: 1, boss: 2 });
});

test('an army run: every wave drops a rune at least, every boss wave two, the last none', () => {
  for (const id of ['orcs', 'undead', 'beasts', 'wildwood']) {
    const waves = play(armyRun(7, id));
    pinned(id, waves);
    assert.equal(waves.length, armyById(id)!.waves.length);
  }
});

test('the daily, the Weekly Trial, a quest battle and a muster: the same floor, none in the last fight', () => {
  pinned('daily', play(dailyRun(20261021)));
  pinned('trial', play(trialRun(startedMeta(5), trialWeekOf(20261123))));
  const quest = QUEST_BATTLES.find((q) => (questArmy(q.id)?.waves.length ?? 0) >= 2);
  if (quest) pinned('quest', play(as({ kind: 'quest', quest: quest.id } as Run['mode'])));
  const orcs = armyById('orcs')!;
  pinned('muster', play(as({ kind: 'muster', army: 'orcs', chief: 1, base: orcs.waves[orcs.waves.length - 1].foes[0] })));
});

test('a calamity: each fight a rune at least (what it finds counting), a map\'s boss two, the last map\'s boss none', () => {
  const fightOf = (seed: number) => {
    const r = calamityRun(seed, startedMeta(5), 'knight');
    delete r.rift!.expedition;
    r.tower!.map = mapFor(r, 1);
    const node = choices(r).find((n) => n.kind === 'fight' || n.kind === 'elite');
    if (!node) return null;
    assert.equal(enterNode(r, node.id), true);
    finishTower(r, startStage(r), true);
    return r.dropped?.length ?? 0;
  };
  let fights = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const n = fightOf(seed);
    if (n === null) continue;
    fights++;
    assert.ok(n >= 1, `seed ${seed}: a fight drops ${n}`);
  }
  assert.ok(fights >= 6);
  const boss = (act: number, maps?: number) => {
    const r = calamityRun(5, startedMeta(5), 'knight');
    delete r.rift!.expedition;
    const t = r.tower!;
    t.act = act;
    if (maps) t.maps = maps;
    t.map = mapFor(r, act);
    const node = t.map.find((n) => n.kind === 'boss')!;
    const door = t.map.find((n) => n.next.includes(node.id))!;
    const chain: number[] = [];
    for (let at: number | undefined = door.id; at !== undefined; at = t.map.find((n) => n.next.includes(at!) && n.row === t.map[at!].row - 1)?.id) chain.unshift(at);
    for (const id of chain) if (!t.path.includes(id)) {
      enterNode(r, id);
      clearNode(r);
    }
    enterNode(r, node.id);
    finishTower(r, startStage(r), true);
    return r.dropped?.length ?? 0;
  };
  assert.ok(boss(1) >= 2, 'the first map\'s boss: two at least');
  assert.equal(boss(r0Maps()), 0, 'the last map\'s boss: none');
});
const r0Maps = (): number => calamityRun(5, startedMeta(5), 'knight').tower!.maps!;

test('the floor\'s runes: level I, from their own source on the rune side stream, the same for the same seed; none to add past the floor', () => {
  const a = armyRun(4, 'orcs');
  const b = armyRun(4, 'orcs');
  const x = floorRunes(a, 0, true, 5);
  const y = floorRunes(b, 0, true, 5);
  assert.equal(x.length, 2);
  assert.deepEqual(x.map((g) => [g.rune!.kind, g.rune!.lv]), y.map((g) => [g.rune!.kind, g.rune!.lv]));
  assert.ok(x.every((g) => g.rune!.lv === 1));
  assert.equal(floorRunes(a, 1, false, 5).length, 0, 'a wave that drops one already adds none');
  assert.equal(floorRunes(a, 1, true, 5).length, 1, 'a boss with its own adds one');
  assert.equal(floorRunes({ ...a, runes: undefined }, 0, true, 5).length, 0, 'none in a run without runes');
  assert.equal(FLOOR_SOURCE, 21);
  // (finish never reads a fight: the battle's own stream is not touched, so every recorded fight plays as before)
  assert.doesNotMatch(readFileSync('src/sim/runGear.ts', 'utf8').match(/export function floorRunes[\s\S]*?\n}/)![0], /b\.rng|Math\.random/);
});

test('a full bag: the floor\'s rune still falls from the foe; one the bag cannot take breaks into its gold where it hangs', () => {
  const run = armyRun(9, 'orcs');
  // (six runes of level III, no level I among them: a level I drop has no twin and nothing lower to push out)
  let id = 900;
  run.runes = { bag: (['ember', 'bulwark', 'arcana', 'gale', 'hawk', 'wellspring'] as Rune['kind'][]).map((kind) => ({ id: id++, kind, lv: 3 as Rune['lv'] })), worn: {}, next: 1000 };
  assert.equal(run.runes.bag.length, BAG_MAX);
  run.stage = 2;
  const gold = run.gold;
  const before = new Set(run.runes.bag.map((r) => r.id));
  finish(run, true, 0);
  assert.equal(run.dropped?.length, 1);
  assert.equal(run.dropped![0].to, 'broke');
  assert.ok(run.gold > gold, 'its gold is paid');
  const shown = dropsShown(run.dropped, before, run.runes.bag);
  assert.equal(shown.length, 1, 'the guarantee still shows');
  assert.equal(shown[0].breaks, true, 'falling, then breaking into its gold');
  // (one the bag took rises to its slot; one merged rises to the rune it made, the twin's)
  assert.deepEqual(dropsShown([{ id: 5, kind: 'ember', lv: 1, to: 'bag' }], new Set(), [{ id: 5, kind: 'ember', lv: 1 }]), [{ rune: { id: 5, kind: 'ember', lv: 1 }, breaks: false }]);
  assert.deepEqual(dropsShown([{ id: 6, kind: 'ember', lv: 2, to: 'merged', into: 2 }], new Set([2]), [{ id: 2, kind: 'ember', lv: 2 }]), [{ rune: { id: 2, kind: 'ember', lv: 2 }, breaks: false }]);
  // (a run settled before RUNE-FLOOR: the new runes in the bag, as before)
  assert.deepEqual(dropsShown(undefined, new Set([1]), [{ id: 1, kind: 'gale', lv: 1 }, { id: 3, kind: 'hawk', lv: 1 }]).map((d) => d.rune.id), [3]);
  // (the break: whole until it has hung a while, then gone)
  assert.equal(breakFade(0), 1);
  assert.equal(breakFade(BREAK_AT_MS - 1), 1);
  assert.equal(breakFade(BREAK_AT_MS + BREAK_FADE_MS), 0);
});
