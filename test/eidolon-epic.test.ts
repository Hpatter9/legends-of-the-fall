// EIDOLON-EPIC (docs/notes/eidolon-epic.md): each Eidolon's strike has its own shape (`src/sim/eidolonShapes.ts`): Askel's cone, Aurelan's
// column falling off from its heart, Nivra's two hits (the wave, then the shatter inside the ring), Voltara's cage, Gorm's fault line
// launching the foes on it, Vaelkhar's chains holding those left. The shape is fixed by the board (no stream), and a call still replays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { armEidolon, STRIKE } from '../src/sim/eidolons';
import { columnMult, EIDOLON_SHAPES, inCone, SHAPE, strikeShape } from '../src/sim/eidolonShapes';
import { orderEidolon } from '../src/sim/orders';

function arena(): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  return b;
}
const spawn = (b: Battle, def: string, u: number, v: number, boost = {}): Unit => addUnit(b, def, u, v, boost);
function call(b: Battle, id: string): BattleEvent[] {
  assert.ok(armEidolon(b, id));
  assert.ok(orderEidolon(b, id));
  return stepBattle(b);
}
const share = (u: Unit) => (u.maxHp - u.hp) / u.maxHp;

test('Askel: a cone of fire from the side of the field; the foes in it take the strike in full, those outside half of it', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  // (three elites in a row and one far off the cone's line, all tough enough to stand)
  const row = [1, 3, 5].map((u) => spawn(b, 'eliteGorrak', u, 2, { hp: 10 }));
  const off = spawn(b, 'eliteGorrak', 4, 9, { hp: 10 });
  const s = strikeShape(b, 'askel');
  assert.ok(s.apex && s.dir !== undefined);
  for (const f of row) assert.ok(inCone(s.apex!, s.dir!, SHAPE.CONE_HALF, f), `in the cone: ${f.u},${f.v}`);
  assert.ok(!inCone(s.apex!, s.dir!, SHAPE.CONE_HALF, off));
  call(b, 'askel');
  for (const f of row) assert.ok(Math.abs(share(f) - STRIKE.ELITE) < 0.01);
  assert.ok(Math.abs(share(off) - STRIKE.ELITE * SHAPE.CONE_OUT) < 0.01, `outside ${share(off)}`);
});

test('Aurelan: the column strikes hardest at its heart and less a tile at a time further out', () => {
  assert.equal(columnMult(0), SHAPE.COLUMN_CORE);
  assert.ok(columnMult(3) < columnMult(1) && columnMult(3) > columnMult(9));
  assert.equal(columnMult(40), SHAPE.COLUMN_MIN);
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const near = spawn(b, 'eliteGorrak', 3, 2, { hp: 10 });
  const far = spawn(b, 'eliteGorrak', 7, 6, { hp: 10 });
  spawn(b, 'eliteGorrak', 4, 2, { hp: 10 });
  call(b, 'aurelan');
  assert.ok(share(near) > share(far));
});

test('Nivra: two hits, the wave now and the shatter a tick later inside the ring only; the freeze after the last', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const a = spawn(b, 'eliteGorrak', 3, 1, { hp: 10 });
  const ev1 = call(b, 'nivra');
  assert.ok(Math.abs(share(a) - STRIKE.ELITE * SHAPE.WAVE_IN) < 0.01, `wave ${share(a)}`);
  assert.deepEqual(ev1.filter((e) => e.kind === 'eidolon').map((e) => (e as { phase: string }).phase), ['call']);
  assert.ok(!((a.stunUntil ?? 0) > b.t), 'not frozen before the shatter');
  const ev2 = stepBattle(b);
  assert.deepEqual(ev2.filter((e) => e.kind === 'eidolon').map((e) => (e as { phase: string }).phase), ['hit', 'done']);
  assert.ok(Math.abs(share(a) - STRIKE.ELITE * (SHAPE.WAVE_IN + SHAPE.SHATTER)) < 0.02, `shatter ${share(a)}`);
  assert.ok((a.stunUntil ?? 0) > b.t, 'frozen after');
  // (an ordinary foe falls to the second hit)
  const c = arena();
  spawn(c, 'knight', 3, 9);
  const plain = spawn(c, 'skeleton', 2, 1, { hp: 40 });
  call(c, 'nivra');
  assert.equal(plain.alive, true);
  stepBattle(c);
  assert.equal(plain.alive, false);
});

test('Voltara: the cage holds the foes\' middle; a straggler outside it takes a stray arc', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const inside = [2, 3, 4].map((u) => spawn(b, 'eliteGorrak', u, 1, { hp: 10 }));
  const out = spawn(b, 'eliteGorrak', 7, 9, { hp: 10 });
  const s = strikeShape(b, 'voltara');
  assert.ok(s.cage!.u1 - s.cage!.u0 <= SHAPE.CAGE_MAX + 1e-9 && s.cage!.v1 - s.cage!.v0 <= SHAPE.CAGE_MAX + 1e-9);
  call(b, 'voltara');
  for (const f of inside) assert.ok(Math.abs(share(f) - STRIKE.ELITE) < 0.01);
  assert.ok(Math.abs(share(out) - STRIKE.ELITE * SHAPE.CAGE_OUT) < 0.01, `outside ${share(out)}`);
});

test('Gorm: the fault line runs through the most foes; those on it are struck harder and launched, the rest shaken', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const line = [1, 2, 3].map((v) => spawn(b, 'eliteGorrak', 3, v, { hp: 10 }));
  const aside = spawn(b, 'eliteGorrak', 7, 1, { hp: 10 });
  const s = strikeShape(b, 'gorm');
  assert.deepEqual(new Set(s.line), new Set(line.map((f) => f.id)));
  // (the pillars reach the nearest first)
  assert.deepEqual(s.line, [...line].reverse().map((f) => f.id));
  call(b, 'gorm');
  for (const f of line) {
    assert.ok(Math.abs(share(f) - STRIKE.ELITE * SHAPE.LINE_IN) < 0.01);
    assert.ok((f.stunUntil ?? 0) >= b.t + SHAPE.LAUNCH_MS - 200, 'launched');
  }
  assert.ok(Math.abs(share(aside) - STRIKE.ELITE * SHAPE.QUAKE) < 0.01);
  assert.ok(!((aside.stunUntil ?? 0) > b.t));
});

test('Vaelkhar: the strike as before, and every foe left standing held by the chains', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const e = spawn(b, 'eliteGorrak', 3, 1, { hp: 10 });
  const plain = spawn(b, 'skeleton', 5, 2);
  call(b, 'vaelkhar');
  assert.ok(Math.abs(share(e) - STRIKE.ELITE) < 0.01);
  assert.equal(plain.alive, false);
  assert.ok((e.stunUntil ?? 0) >= b.t + SHAPE.HOLD_MS - 200);
});

test('the shape is fixed by the board, and with the switch off the strike is the old one', (t) => {
  const make = () => {
    const b = arena();
    spawn(b, 'knight', 3, 9);
    for (const [u, v] of [[1, 1], [4, 3], [6, 0], [2, 5]]) spawn(b, 'eliteGorrak', u, v, { hp: 10 });
    return b;
  };
  for (const id of ['askel', 'aurelan', 'nivra', 'voltara', 'gorm', 'vaelkhar']) assert.deepEqual(strikeShape(make(), id), strikeShape(make(), id));
  EIDOLON_SHAPES.on = false;
  t.after(() => void (EIDOLON_SHAPES.on = true));
  const b = make();
  call(b, 'askel');
  for (const f of b.units.filter((u) => u.side === 'foe')) assert.ok(Math.abs(share(f) - STRIKE.ELITE) < 0.01);
});
