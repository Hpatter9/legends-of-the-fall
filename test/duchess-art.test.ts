// DUCHESS-EIDOLON, her art and her call's film (docs/notes/duchess-eidolon.md, "Her art", "Her call as a film"): the painted cels she goes through, where what she wears is held, what is not
// sold on the goat she used to be, and whom her blow is told on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goatCel, HOLD, type Goat } from '../src/render/duchessRules';
import { hungAt, HUNG_FIT } from '../src/duchessHungRules';
import { SEVENTH } from '../src/sim/seventh';
import { PRODUCTS } from '../src/iapRules';
import { BLOWS, heathLane, heathLights } from '../src/eidolonBlowRules';
import { SHADOW_FILMS } from '../src/eidolonShadowRules';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle } from '../src/sim/battle';
import { armEidolon } from '../src/sim/eidolons';
import { orderEidolon } from '../src/sim/orders';

test('she lies down through her painted cels, stays down, and gets up through them the other way', () => {
  const g = { x: 0, dir: 1, mode: 'nest', at: 0, until: 1e9, then: 'nest', steps: 0 } as unknown as Goat;
  const down = [0, 1, 2, 3, 4].map((i) => goatCel(g, 100000 + i * HOLD.down));
  assert.deepEqual(down.map((c) => c.col), [0, 1, 2, 3, 4]);
  assert.equal(new Set(down.map((c) => c.row)).size, 1);
  const lain = goatCel(g, 100000 + 60000);
  assert.ok(lain.row === down[0].row && lain.col >= 4, 'she stays down');
  g.mode = 'graze';
  g.at = 14; // (one of the turns she stands through)
  const up = [0, 1, 2, 3].map((i) => goatCel(g, 200000 + i * HOLD.down));
  if (up[0].row === down[0].row) assert.deepEqual(up.map((c) => c.col), [3, 2, 1, 0]);
  assert.equal(goatCel({ ...g, mode: 'nest', seen: undefined } as Goat, 5, true).col, 4, 'with less motion she is simply down');
});

test('what she wears is held inside every painted cel, never through the ground, and as it was painted where it was fitted', () => {
  for (const look of [1, 2, 3, 4] as const) for (let cel = 0; cel < 24; cel++) for (let thing = 0; thing < 3; thing++) {
    const h = hungAt(look, cel, thing, 256);
    assert.ok(h.x > 0 && h.x < 256 && h.y > 0 && h.y < 256, `look ${look} cel ${cel} thing ${thing}: ${h.x}, ${h.y}`);
    assert.ok(h.k > 0.2 && h.k < 2);
    const half = hungAt(look, cel, thing, 128);
    assert.ok(Math.abs(half.x * 2 - h.x) < 1e-6 && Math.abs(half.k * 2 - h.k) < 1e-6);
  }
  assert.equal(hungAt(HUNG_FIT.look, HUNG_FIT.cel, 0, 256).rot, 0);
});

test('her costumes, painted on the old goat, are not sold once she is the seventh', (t) => {
  t.after(() => void (SEVENTH.on = true));
  const hers = PRODUCTS.filter((i) => i.name.startsWith('Duchess: '));
  assert.equal(hers.length, 4);
  SEVENTH.on = false;
  assert.ok(hers.every((i) => i.ready));
  SEVENTH.on = true;
  assert.ok(hers.every((i) => !i.ready));
});

test('her film has its landing: the first beat gives back and strikes nobody, and the call already says whom the next will strike', (t) => {
  SEVENTH.on = true;
  t.after(() => void (SEVENTH.on = true));
  assert.equal(BLOWS.duchess.hits.length, 2);
  assert.ok(SHADOW_FILMS.duchess.full.hush[1] > SHADOW_FILMS.duchess.full.hush[0]);
  for (const f of [SHADOW_FILMS.duchess.full, SHADOW_FILMS.duchess.short]) assert.ok(f.cues.every(([at]) => at >= 0 && at < f.ms));
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  addUnit(b, 'knight', 3, 1, {});
  addUnit(b, 'orcGrunt', 3, 7, {});
  addUnit(b, 'orcGrunt', 3, 8, {});
  armEidolon(b, 'duchess');
  orderEidolon(b, 'duchess');
  for (let i = 0; i < 5; i++) {
    const out = stepBattle(b);
    if (!out.some((e) => e.kind === 'eidolon' && e.phase === 'call')) continue;
    assert.ok(!out.some((e) => e.kind === 'hit' && e.eidolon));
    const named = b.eidolon!.next![0].foes.map((f) => f.id);
    assert.ok(named.length > 0);
    const hit = stepBattle(b).flatMap((e) => (e.kind === 'hit' && e.eidolon ? [e.to] : []));
    assert.deepEqual(hit, named);
    return;
  }
  assert.fail('she was never called');
});

test('her wall goes down the lane from the heroes to the foes: the nearest taken first, each knocked to its own side, all known before it is on them', () => {
  const b = BLOWS.duchess.beats;
  // (a lane going up the page to the right, a tile across it going down to the right)
  const lane = { start: { x: 40, y: 500 }, along: { x: 28, y: -14 }, across: { x: 28, y: 14 } };
  const on = (v: number, c: number) => ({ x: 40 + 28 * v + 28 * c, y: 500 - 14 * v + 14 * c });
  const l = heathLane([on(5, 0), on(7, 1), on(9, -1), on(8, 5)], lane, b, 1);
  assert.ok(l.taken[0] < l.taken[1] && l.taken[1] < l.taken[3] && l.taken[3] < l.taken[2]);
  assert.ok(l.taken.every((t) => t > BLOWS.duchess.hits[1] && t <= b.SPENT), 'who falls is known by then');
  assert.ok(l.aside[1].y > 0 && l.aside[2].y < 0, 'to the side it stands on');
  assert.ok(l.aside[3].k < l.aside[1].k, 'at the edge of it, less');
  for (const a of l.aside) assert.ok(Math.abs(Math.hypot(a.x, a.y) - 1) < 1e-9);
  assert.ok(heathLane([], lane, b, 1).half > 0, 'nobody to strike');
  for (const n of [0, 1, 5, 6]) {
    const li = heathLights(n, b);
    assert.equal(li.length, n || 3);
    assert.ok(li.every((q) => q.off >= l.t0 && q.off < b.PASSED && q.on > b.BACK && q.on < b.END), 'each leaves her in the dust and is home before the fight runs');
  }
});
