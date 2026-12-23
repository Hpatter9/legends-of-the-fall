// EIDOLON-HORN (docs/notes/eidolon-horn.md): the War Horn's fan picks which bound Eidolon answers. The sim: a fight armed with the chosen
// Eidolon and the others bound (`may`) takes an order for any of them; the order and the log name the one picked, so a fight replays the
// same call; one not armed is refused; the fan's pure rules (the ring, the lines, the default, the warming).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight, place, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { ULT_LEVEL } from '../src/sim/abilities';
import { armEidolon, EIDOLONS, mayAnswer } from '../src/sim/eidolons';
import { orderEidolon, replayLog } from '../src/sim/orders';
import { gradeBoost } from '../src/sim/run';
import { mixSeed, Rng } from '../src/sim/rng';
import { deploySpots } from '../tools/heroSweep';
import { FAN_NODE, defaultPick, fanNodes, glideTo, nodeLine, ringLayout } from '../src/hornFanRules';

/** A fight of the starting five against orcs, armed with Askel and every other bound one; `pick` blown at `at`, or the log replayed. */
function playPicked(seed: number, opts: { pick?: string; at?: number; log?: Battle['log']; may?: string[] }): { b: Battle; trace: string } {
  const b = startBattle(seed, 'orcs', { foes: { hp: 4, atk: 2 } });
  const spots = deploySpots(b, new Rng(mixSeed(seed, 0xba1a)));
  ['knight', 'reaper', 'werewolf', 'timeWitch', 'dreadPirate'].forEach((id, i) => place(b, id, spots[i][0], spots[i][1], undefined, gradeBoost(1, 0, ULT_LEVEL)));
  armEidolon(b, 'askel', { may: opts.may ?? EIDOLONS.map((e) => e.id) });
  fight(b);
  let trace = '';
  while (b.phase === 'fight') {
    if (opts.log) replayLog(b, opts.log);
    else if (opts.pick && b.t === opts.at) assert.ok(orderEidolon(b, opts.pick));
    for (const e of stepBattle(b)) if (e.kind === 'hit' || e.kind === 'eidolon') trace += `${b.t}:${e.kind}:${'id' in e ? e.id : ''}:${'to' in e ? e.to : ''};`;
  }
  return { b, trace };
}

test('a fight armed with the bound Eidolons answers the one picked: the order and the log name it, and the call strikes as that one', () => {
  const b = startBattle(4);
  b.phase = 'fight';
  assert.ok(armEidolon(b, 'askel', { may: ['askel', 'nivra', 'gorm', 'nobody'] }));
  assert.deepEqual(b.eidolon?.may, ['nivra', 'gorm'], 'the chosen one and an unknown one are not kept as others');
  assert.ok(mayAnswer(b, 'askel') && mayAnswer(b, 'nivra') && mayAnswer(b, 'gorm'));
  assert.equal(mayAnswer(b, 'voltara'), false, 'not bound: not armed');
  assert.equal(orderEidolon(b, 'voltara'), false);
  assert.ok(orderEidolon(b, 'nivra'));
  assert.equal(orderEidolon(b, 'askel'), false, 'one call waiting already');
  const events = stepBattle(b);
  assert.ok(events.some((e) => e.kind === 'eidolon' && e.id === 'nivra' && e.phase === 'call'));
  assert.equal(b.eidolon?.id, 'nivra');
  assert.equal(b.eidolon?.may, undefined, 'once called, only the one that answered');
  assert.deepEqual(b.log?.find((e) => e.kind === 'eidolon'), { t: 0, kind: 'eidolon', id: 'nivra' });
  assert.equal(orderEidolon(b, 'gorm'), false, 'once a fight');
});

test('determinism: a picked call replays from the log, each pick plays its own fight, and an armed fight never called plays as before', () => {
  const nivra = playPicked(21, { pick: 'nivra', at: 3000 });
  assert.ok(nivra.trace.includes(':eidolon:nivra:'));
  const again = playPicked(21, { log: nivra.b.log });
  assert.equal(again.trace, nivra.trace);
  assert.deepEqual(again.b.units.map((u) => [u.hp, u.alive]), nivra.b.units.map((u) => [u.hp, u.alive]));
  const gorm = playPicked(21, { pick: 'gorm', at: 3000 });
  assert.ok(gorm.trace.includes(':eidolon:gorm:'));
  assert.notEqual(gorm.trace, nivra.trace);
  // (the chosen one picked from the fan plays exactly as the old one-Eidolon horn did)
  assert.equal(playPicked(21, { pick: 'askel', at: 3000, may: [] }).trace, playPicked(21, { pick: 'askel', at: 3000 }).trace);
  // (never called: the others armed change nothing)
  assert.equal(playPicked(21, {}).trace, playPicked(21, { may: [] }).trace);
});

test('the fan: a node for every bound Eidolon in the game order, the chosen one the default, its line short, and a ring that fits each phone', () => {
  const one = fanNodes(['nivra'], 'nivra');
  assert.equal(one.length, 1);
  assert.equal(one[0].on, true);
  const all = fanNodes(['gorm', 'askel', 'vaelkhar', 'nivra', 'voltara', 'aurelan'], 'voltara');
  assert.deepEqual(all.map((n) => n.id), EIDOLONS.map((e) => e.id), 'in the game order, whatever the save holds');
  assert.deepEqual(all.filter((n) => n.on).map((n) => n.id), ['voltara']);
  for (const e of EIDOLONS) assert.ok(nodeLine(e.id).length > 0 && nodeLine(e.id).length <= 34, `${e.id}: one short line`);
  // (an Eidolon fought in its own trial cannot answer there: greyed, with the reason)
  const trial = fanNodes(['askel', 'nivra'], 'askel', 'nivra');
  assert.equal(trial.find((n) => n.id === 'nivra')?.why, 'This is its own trial');
  assert.equal(trial.find((n) => n.id === 'askel')?.why, undefined);
  assert.equal(fanNodes(['askel', 'nivra'], 'nivra', 'nivra').find((n) => n.on)?.id, 'askel', 'the default moves to one that can answer');
  // (Duchess on the field already, her road walked again: the horn does not bring a second of her, and only she is held back)
  const walked = fanNodes(['askel', 'duchess'], 'duchess', undefined, true);
  assert.deepEqual(walked.map((n) => n.why), [undefined, 'She is here already']);
  assert.equal(walked.find((n) => n.on)?.id, 'askel');
  assert.equal(fanNodes(['askel', 'duchess'], 'duchess').find((n) => n.on)?.id, 'duchess');
  for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
    for (const n of [1, 2, 6]) {
      const c = glideTo(w, h);
      const ring = ringLayout(n, c.x, c.y, w, h);
      assert.equal(ring.length, n);
      for (const p of ring) {
        assert.ok(p.x - FAN_NODE.w / 2 >= 0 && p.x + FAN_NODE.w / 2 <= w, `${w}: node ${n} in from the sides`);
        assert.ok(p.y - FAN_NODE.h / 2 >= 0 && p.y + FAN_NODE.h / 2 <= h);
      }
      for (let i = 0; i < ring.length; i++) for (let j = i + 1; j < ring.length; j++) {
        const overlapX = Math.abs(ring[i].x - ring[j].x) < FAN_NODE.w;
        const overlapY = Math.abs(ring[i].y - ring[j].y) < FAN_NODE.h;
        assert.ok(!(overlapX && overlapY), `${w}x${h}, ${n} nodes: ${i} and ${j} do not overlap`);
      }
    }
  }
});

test("the default: the chosen one when it can answer, else the first that can (Auto never blows the horn)", () => {
  assert.equal(defaultPick(fanNodes(['askel', 'gorm'], 'gorm')), 'gorm');
  assert.equal(defaultPick(fanNodes(['askel', 'gorm'], 'gorm', 'gorm')), 'askel');
  assert.equal(defaultPick([]), null);
});
