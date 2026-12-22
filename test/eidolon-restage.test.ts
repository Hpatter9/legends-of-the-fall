// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the restaged call's rules: its beats in order and its lengths, the camera (the foes whole
// in the frame as the fire lands, the fight's own frame again before the light), the throw, the window's panes, and the call never outliving
// the fight it ended.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beatsOf, BLOW_SEEN_MS, camAt, camFrame, catchOrder, darkAt, EIDOLON_STYLE, GLASS, onPicture, panesOf, reachAt, RESTAGE, restageGeo, restageMoment, thrownAt, type P, type RestageMode } from '../src/eidolonRestageRules';
import { CALL_OVER_MS } from '../src/eidolonRules';
import { LEAVE_AFTER_MS, LEAVE_FADE_MS } from '../src/eidolonEpicRules';

const PHONES: [number, number][] = [[360, 780], [393, 852], [412, 915]];
const MODES: RestageMode[] = ['full', 'short', 'glass'];
const FOES: Record<string, (W: number, H: number) => P[]> = {
  'a knot to the right': (W, H) => [[0.7, 0.3], [0.78, 0.33], [0.66, 0.35]].map(([x, y]) => ({ x: x * W, y: y * H })),
  'a crowd across the field': (W, H) => [[0.2, 0.25], [0.5, 0.22], [0.85, 0.3], [0.35, 0.45], [0.7, 0.48]].map(([x, y]) => ({ x: x * W, y: y * H })),
  'one alone, far off': (W, H) => [{ x: 0.3 * W, y: 0.18 * H }],
};

test('nothing changes for players until the owner has chosen', () => assert.equal(EIDOLON_STYLE, 'today'));

test('the beats come in order, and the call is as long as was asked', () => {
  for (const id of Object.keys(RESTAGE))
    for (const mode of MODES) {
      const b = beatsOf(id, mode)!;
      const run = [b.RUN, b.LEAP, b.STAND, b.LOOSE, b.HIT, b.SPENT, b.AWAY, b.LIGHT, b.END];
      for (let i = 1; i < run.length; i++) assert.ok(run[i] >= run[i - 1], `${id} ${mode} beat ${i}`);
      const m = restageMoment(id, mode)!;
      assert.equal(m.STRIKE, b.HIT);
      assert.equal(m.RESUME, b.END);
    }
  assert.ok(beatsOf('askel', 'full')!.END >= 5000 && beatsOf('askel', 'full')!.END <= 6000);
  assert.ok(beatsOf('askel', 'short')!.END <= 2500);
  assert.equal(beatsOf('askel', 'glass')!.LEAP, GLASS.BREAK);
  assert.ok(beatsOf('askel', 'glass')!.END <= 6000);
  assert.equal(beatsOf('nivra', 'full'), undefined);
});

test('as the fire lands every foe is in the frame, and the fight has its own frame again before the light is back', () => {
  for (const [W, H] of PHONES)
    for (const [name, foesOf] of Object.entries(FOES))
      for (const dir of [1, -1] as const)
        for (const mode of MODES) {
          const foes = foesOf(W, H);
          const b = beatsOf('askel', mode)!;
          const g = restageGeo('askel', foes, dir, W, H);
          for (const t of [b.HIT + 40, b.SPENT]) {
            const f = camFrame(camAt(g, b, t, W, H), W, H);
            for (const p of foes) {
              const x = p.x * f.zoom + f.tx, y = p.y * f.zoom + f.ty;
              assert.ok(x > 0 && x < W && y > H * 0.08 && y < H * 0.72, `${name} ${W} ${mode} dir ${dir} at ${t}: ${Math.round(x)}, ${Math.round(y)}`);
            }
          }
          for (const t of [b.LIGHT + 130, b.END]) {
            const f = camFrame(camAt(g, b, t, W, H), W, H);
            assert.ok(Math.abs(f.zoom - 1) < 1e-6 && Math.abs(f.tx) < 0.01 && Math.abs(f.ty) < 0.01);
            assert.ok(t !== b.LIGHT + 130 || darkAt(b, t) > 0.6);
          }
          assert.equal(darkAt(b, b.END), 0);
        }
});

test('it stands large, whole across the screen, its jaws towards the foes', () => {
  for (const [W, H] of PHONES) {
    const g = restageGeo('askel', FOES['a knot to the right'](W, H), 1, W, H);
    assert.ok(g.size >= H * 0.42, 'twice the old call\'s fifth of the screen');
    assert.ok(g.mouth.x > g.feet.x && g.mouth.x < g.mid.x);
    const l = restageGeo('askel', FOES['one alone, far off'](W, H), -1, W, H);
    assert.ok(l.mouth.x < l.feet.x && l.mouth.x > l.mid.x);
    const b = beatsOf('askel', 'full')!;
    const f = camFrame(camAt(g, b, b.STAND + 200, W, H), W, H);
    for (const e of RESTAGE.askel.eyes) {
      const p = onPicture(RESTAGE.askel, g.feet, g.size, 1, e);
      const x = p.x * f.zoom + f.tx, y = p.y * f.zoom + f.ty;
      assert.ok(x > W * 0.15 && x < W * 0.95 && y > H * 0.05 && y < H * 0.5);
    }
  }
});

test('the fire reaches the foes as the strike lands, the nearest catching first', () => {
  const b = beatsOf('askel', 'full')!;
  assert.equal(reachAt(b, b.LOOSE).head, 0);
  assert.ok(reachAt(b, b.HIT).head > 0.8);
  assert.equal(reachAt(b, b.AWAY + 200).tail, 1);
  const due = catchOrder({ x: 0, y: 0 }, [{ x: 200, y: 0 }, { x: 90, y: 0 }, { x: 900, y: 0 }]);
  assert.equal(due[1], 0);
  assert.ok(due[0] > 0 && due[2] >= due[0] && due[2] <= 260);
});

test('a foe left standing is back on its tile; one felled lies where it was thrown', () => {
  const back = thrownAt(1600, false);
  assert.ok(Math.abs(back.x) < 1e-9 && Math.abs(back.lift) < 1e-9 && Math.abs(back.rot) < 1e-9);
  assert.equal(thrownAt(1600, true).x, 1);
  assert.ok(thrownAt(200, true).lift > 20);
  assert.deepEqual(thrownAt(0, true), { x: 0, lift: 0, rot: 0 });
});

test('a call whose strike ended the fight is gone before the result, today\'s creatures too', () => {
  assert.ok(BLOW_SEEN_MS <= 2000);
  assert.ok(LEAVE_AFTER_MS + LEAVE_FADE_MS < CALL_OVER_MS);
});

test('the window\'s panes cover the screen once over, each holding its own middle', () => {
  for (const [W, H] of PHONES) {
    const panes = panesOf(W, H, W / 6.2);
    // (every point of the screen is in the pane whose middle is nearest: so in one, and only one)
    for (let i = 0; i < 300; i++) {
      const p = { x: ((i * 97) % 389) / 389 * W, y: ((i * 53) % 383) / 383 * H };
      const inside = panes.filter((q) => q.at.every((a, k) => {
        const b = q.at[(k + 1) % q.at.length];
        const s = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
        const m = (b.x - a.x) * (q.mid.y - a.y) - (b.y - a.y) * (q.mid.x - a.x);
        return s * m >= -1e-6;
      }));
      assert.ok(inside.length >= 1 && inside.length <= 2, `${Math.round(p.x)}, ${Math.round(p.y)}: ${inside.length} panes`);
    }
  }
});
