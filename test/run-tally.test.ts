// RUN-TALLY (docs/notes/run-tally.md): the hero stats panel counts the whole run so far, not the wave alone, with the wave beside it; its
// worn runes show there, taken off from it between waves (as a drag off the hero does) and read only mid-fight. Nothing of it touches the
// battle: a fight read every tick with the run's tally plays out as one left alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readyBattle } from './helpers';
import { fight, stepBattle, type Battle } from '../src/sim/battle';
import { startStats, tally } from '../src/sim/fightStats';
import { newRun } from '../src/sim/run';
import { noteFightStats, recapOf } from '../src/sim/runRecap';
import { BAG_MAX, dropRune, type Rune, type RuneState } from '../src/sim/runes';
import { deployOf, liveOf, pickable, runLabel, statNumbers, tallyOf } from '../src/heroLiveRules';

const heroes = (b: Battle) => b.units.filter((u) => u.side === 'hero');
const fighting = (seed = 3) => {
  const b = readyBattle(seed);
  fight(b);
  return b;
};
const rune = (id: number, kind: Rune['kind'] = 'ember', lv: Rune['lv'] = 2): Rune => ({ id, kind, lv });

test('the tally is the run before this wave and the wave being fought, with the wave beside it; with no run, the fight alone', () => {
  const wave = { dealt: 40, taken: 12, healed: 5, kills: 1, casts: 2 };
  const t = tallyOf(wave, { before: { dealt: 900.4, taken: 300, healed: 0, kills: 7, casts: 9 }, label: 'This run · wave 6' });
  assert.deepEqual(t, { dealt: 940, taken: 312, healed: 5, kills: 8, casts: 11, label: 'This run · wave 6', wave });
  // (a kind the run has not fielded before this wave, and an old recap with no casts kept: they count from this wave)
  assert.deepEqual(tallyOf(wave, { label: 'This run · wave 2' }), { ...wave, label: 'This run · wave 2', wave });
  assert.equal(tallyOf(wave, { before: { dealt: 10, taken: 0, healed: 0, kills: 0 }, label: 'x' }).casts, 2);
  assert.deepEqual(tallyOf(wave), { ...wave, label: 'This fight' });
  assert.equal(runLabel(6, 5), 'This run · wave 6');
  assert.equal(runLabel(null, 3), 'This run · fight 4', 'where the run counts fights (the Calamity)');
});

test('the run keeps its casts with the rest of its tally, wave by wave; an old recap without them counts from the next', () => {
  const run = newRun(1, ['knight', 'cleric']);
  const row = (casts: number) => [{ id: 1, kind: 'knight', dealt: 100, taken: 10, healed: 0, kills: 2, casts }];
  noteFightStats(run, row(3), 1000, true);
  noteFightStats(run, row(4), 1000, true);
  assert.equal(recapOf(run).heroes.knight.dealt, 200);
  assert.equal(recapOf(run).heroes.knight.casts, 7);
  // (an old run's recap: its damage and kills are there already, its casts not)
  delete recapOf(run).heroes.knight.casts;
  noteFightStats(run, row(2), 1000, true);
  assert.equal(recapOf(run).heroes.knight.casts, 2);
  assert.equal(recapOf(run).heroes.knight.kills, 6);
});

test('mid-fight the panel reads the run, and the runes worn read only; between waves the run so far and the runes to take off', () => {
  const b = fighting();
  const [h] = heroes(b);
  const stats = startStats(b.units);
  tally(stats, [{ kind: 'skill', by: h.id, name: 'x', ms: 300 }]);
  const worn = [rune(4), rune(5, 'gale', 3)];
  const before = { dealt: 500, taken: 80, healed: 0, kills: 3, casts: 6 };
  const v = liveOf(b, h, stats.find((s) => s.id === h.id), undefined, { run: () => ({ before, label: 'This run · wave 4' }), wornOf: () => worn });
  assert.deepEqual(v.fight, { dealt: 500, taken: 80, healed: 0, kills: 3, casts: 7, label: 'This run · wave 4', wave: { dealt: 0, taken: 0, healed: 0, kills: 0, casts: 1 } });
  assert.deepEqual(v.runes?.map((r) => [r.id, r.kind, r.lv]), [[4, 'ember', 2], [5, 'gale', 3]]);
  assert.match(v.runes![0].name, /II$/);
  assert.deepEqual(before, { dealt: 500, taken: 80, healed: 0, kills: 3, casts: 6 }, 'the run before the wave is read, not written');
  // (between waves: the run so far, no wave beside it, the runes in the deploy view with their ids for Take off)
  const d = deployOf(b, h, { worn, sockets: true, soFar: { before, label: 'This run so far' } });
  assert.deepEqual(d.fight, { ...before, label: 'This run so far', wave: undefined });
  assert.deepEqual(d.deploy?.runes.map((r) => r.id), [4, 5]);
  assert.equal(d.deploy?.sockets, true);
  // (a run with nothing counted yet, or none: no tally between waves, as before)
  assert.equal(deployOf(b, h, { soFar: { before: { dealt: 0, taken: 0, healed: 0, kills: 0 }, label: 'x' } }).fight, undefined);
  assert.equal(deployOf(b, h, {}).fight, undefined);
});

test('a rune taken off from the panel goes back to the bag as a drag off does, a full bag too; the panel offers it only between waves', () => {
  const s: RuneState = { bag: Array.from({ length: BAG_MAX }, (_, i) => rune(10 + i, 'hawk', 1)), worn: { knight: [rune(1), rune(2, 'bulwark')] }, next: 30 };
  assert.equal(dropRune(s, 2, { bag: true }), 'off');
  assert.deepEqual(s.worn.knight.map((r) => r.id), [1]);
  assert.equal(s.bag.length, BAG_MAX + 1, 'a full bag takes it, as the drag off the hero does');
  const panel = readFileSync('src/heroLive.ts', 'utf8');
  const float = readFileSync('src/runeFloat.ts', 'utf8');
  const main = readFileSync('src/main.ts', 'utf8');
  // (the stones sit on the tally's line; Take off is drawn only in the deploy view, and only when the runes can change, in the list and in
  // a stone's line; mid-fight a stone's line says when it comes off)
  assert.match(panel, /const list = \(v\.deploy \? v\.deploy\.runes : v\.runes\) \?\? \[\];/);
  assert.match(panel, /const note = v\.deploy \? \(v\.deploy\.sockets \? 'Tap one to take it off' : ''\) : 'Off between waves';/);
  assert.match(panel, /\(!d \? ' Take it off between waves\.' : d\.sockets \? ` <button type="button" class="fhlOff" data-off=/);
  assert.match(panel, /d\.sockets \? `<button type="button" class="fhlOff" data-off=/);
  assert.match(float, /takeOff\(kind: string, id: number\): boolean \{\s*const s = this\.hooks\.runes\(\);\s*if \(!s \|\| !this\.hooks\.canEdit\(\)/);
  assert.match(float, /dropRune\(s, id, \{ bag: true \}\)/);
  assert.match(main, /onTakeOff: \(id\) => \{[\s\S]{0,200}this\.runeFloat\.takeOff\(h\.kind, id\)/);
  // (the page reads the run before the fight from a copy of the recap, taken as the fight starts, and passes the runes worn)
  assert.match(main, /this\.runBefore = JSON\.parse\(JSON\.stringify\(recapOf\(this\.run\)\.heroes\)\)/);
  assert.match(main, /runOf: \(u\) => \(\{ before: this\.runBefore\[u\.def\]/);
});

test('reading the run tally never changes the battle: a fight read every tick plays out as one left alone', () => {
  const play = (read: boolean) => {
    const x = fighting(11);
    const stats = startStats(x.units);
    const before = { dealt: 1000, taken: 200, healed: 50, kills: 9, casts: 12 };
    for (let i = 0; i < 3000 && x.phase === 'fight'; i++) {
      const ev = stepBattle(x);
      tally(stats, ev, x.units);
      if (read) for (const u of heroes(x)) if (pickable(u)) liveOf(x, u, stats.find((s) => s.id === u.id), statNumbers(x, u), { run: () => ({ before, label: 'This run · wave 3' }), wornOf: () => [rune(1)] });
    }
    return JSON.stringify(x);
  };
  assert.equal(play(true), play(false));
});
