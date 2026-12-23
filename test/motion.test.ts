import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unitSheet } from '../src/render/fightSheetRules';
import { UNITS } from '../src/sim/units';
import { TICK_MS } from '../src/sim/battle';
import units from '../src/art/units/sheets.json';
import { attackMotion, attackTween, CELL_MS, swingCell, TICK, toldAt } from '../src/render/motionRules';

describe('attack presentation', () => {
  it('starts and ends at rest and clamps outside the swing', () => {
    assert.deepEqual(attackMotion(0), { offset: 0, stretch: 0 });
    assert.deepEqual(attackMotion(1), { offset: 0, stretch: 0 });
    assert.deepEqual(attackMotion(-1), attackMotion(0));
    assert.deepEqual(attackMotion(2), attackMotion(1));
  });
  it('draws back before a forward strike and settles without snapping', () => {
    assert.ok(attackMotion(0.2).offset < 0);
    assert.ok(attackMotion(0.45).offset > attackMotion(0.8).offset);
    for (const join of [0.25, 0.45]) {
      const a = attackMotion(join - 0.00001);
      const b = attackMotion(join + 0.00001);
      assert.ok(Math.abs(a.offset - b.offset) < 0.01);
      assert.ok(Math.abs(a.stretch - b.stretch) < 0.01);
    }
  });
});

describe('attack in-between frames', () => {
  it('adds one transition for a two-pose attack and two for longer rows', () => {
    for (const count of [2, 3, 4, 15]) {
      const transitions = Array.from({ length: count }, (_, i) => attackTween((i + 0.8) / count, count))
        .filter(i => i >= 0);
      assert.deepEqual(transitions, count === 2 ? [0] : [0, count - 2]);
    }
  });

  it('keeps the start of every authored pose and skips a one-pose row', () => {
    for (const count of [1, 2, 3, 4, 15]) {
      for (let i = 0; i <= count; i++) assert.equal(attackTween(i / count, count), -1);
    }
    assert.equal(attackTween(0.9, 1), -1);
  });
});

// PIXEL-MOTION (docs/notes/pixel-motion.md)
describe('fuller swings', () => {
  const strips = [...readFileSync('src/render/swingArt.ts', 'utf8').matchAll(/^  (\w+): \{ url: \w+, strike: ([\d.]+), key: (-?\d+), before: (\d+), after: (\d+), x: (-?\d+), y: (-?\d+), w: (\d+), h: (\d+) \},$/gm)]
    .map(([, sheet, ...n]) => { const [strike, key, before, after, x, y, w, h] = n.map(Number); return { sheet, strike, key, before, after, x, y, w, h }; });
  const layouts = units as unknown as Record<string, { w: number; h: number; counts: Record<string, number> }>;

  it('shows the contact pose as the blow lands or the shot leaves, whatever the swing, and the wind-up until then', () => {
    assert.equal(strips.length, 146);
    // (a summon is drawn from `summonArt.ts`'s sheet, not its `UNITS` one, and a thrall in the slain foe's: a strip for a sheet the board never draws is dead weight)
    const drawn = new Set(Object.values(UNITS).filter((u) => u.id !== 'thrall').flatMap((u) => [1, 2, 3].map((grade) => unitSheet(u.id, grade, u.side === 'hero'))));
    for (const s of strips) {
      assert.ok(drawn.has(s.sheet.replace(/_back$/, '')), `${s.sheet} is drawn on the board`);
      const count = layouts[s.sheet].counts.attack;
      const at = s.strike / count;
      assert.ok(at >= 0.4 && at <= 0.65 && s.key < count, s.sheet);
      // (the sim's own swing: the wind-up, 0.4 of the attack and 400 ms at the most, 500 for a shot, then 250 ms: `battle.ts`)
      // (a gun's flash waits for the shot itself, 500 ms into the longest swing)
      for (const windup of at > 0.6 ? [500] : [160, 220, 280, 400, 500]) {
        const ms = windup + 250;
        const blow = windup / ms;
        const from = Math.min(at, Math.max(0.2, toldAt(ms) / ms));
        assert.ok(swingCell(from - 0.001, ms, count, s) >= 0, s.sheet);
        for (const p of [from + 0.001, from + 0.149, blow]) assert.equal(swingCell(p, ms, count, s), -1, `${s.sheet} ${ms}`);
        if (s.after) assert.ok(swingCell(0.9, ms, count, s) >= s.before, s.sheet);
        else assert.equal(swingCell(1, ms, count, s), -1, s.sheet);
      }
    }
  });
  // (FIX-RUNS)
  it('has the contact pose up as the hit is told, a tick before the tick it falls on, at every pace', () => {
    assert.equal(TICK, TICK_MS);
    assert.deepEqual([141, 193, 200, 201, 400, 500].map((w) => toldAt(w + 250)), [100, 100, 100, 200, 300, 400]);
    for (let windup = 101; windup <= 500; windup++) {
      const ms = windup + 250;
      const told = toldAt(ms) / ms;
      // (the longest swings' contact may be up a little sooner; none is later, and it is still up when the blow falls)
      for (const strike of windup === 500 ? [2, 2.6] : [2]) for (const p of [Math.max(0.2, told) + 1e-6, windup / ms]) assert.equal(swingCell(p, ms, 4, { strike, before: 9, after: 5 }), -1, `${windup} ms at ${p}`);
      assert.ok(swingCell(0.19, ms, 4, { strike: 2, before: 9, after: 5 }) >= 0, 'a wind-up is always seen');
    }
  });
  it('plays every cell in order when there is time, and skips some, never lengthening, when there is not', () => {
    const s = { strike: 2, before: 9, after: 5 };
    const seen = (ms: number): number[] => [...new Set(Array.from({ length: 1000 }, (_, i) => swingCell(i / 1000, ms, 4, s)).filter((c) => c >= 0))];
    assert.deepEqual(seen(900), Array.from({ length: 14 }, (_, i) => i));
    const quick = seen(260);
    assert.ok(quick.length < 14 && quick.length <= 260 / CELL_MS);
    assert.deepEqual(quick, [...quick].sort((a, b) => a - b));
    for (const p of [-1, 0, 1, 2]) assert.ok(swingCell(p, 260, 4, s) < 14);
  });
  it('every strip on disk is its cells side by side', () => {
    for (const s of strips) {
      const b = readFileSync(`src/art/swings/${s.sheet}.png`);
      assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [s.w * (s.before + s.after + (s.key < 0 ? 1 : 0)), s.h], s.sheet);
      assert.ok(s.y + s.h <= layouts[s.sheet].h, `${s.sheet}: nothing under the feet's line`);
    }
  });
});
