// FIX-PAID 2, the steps (docs/notes/fix-paid-moves.md): everything that quickens a hero's step, held to the steps a hero really gains. A
// fighter acts on the 100 ms tick, so a step made a few ms shorter ends on the same tick: the count below is what the game did
// (`MOVE_EVEN` off), and the rule it ships with counts every quickening whole, as the castle's Stable is. The walk and
// the list of sources are the tool's (`tools/fix-paid/walk.ts`), so the test and `node tools/fix-paid/moves.mjs` count the same thing; the
// move-speed numbers a player can collect are read from the catalogues (every talent, glyph and rune), so a new one is counted too.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { BLOW_EVEN, fight, MOVE_EVEN, STABLE_EVEN, stepBattle, stepTo, TICK_MS } from '../src/sim/battle';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { BUILDINGS, moveRate, newCastle, type Castle } from '../src/sim/castle';
import { GLYPHS } from '../src/sim/glyphs';
import { startedMeta } from '../src/sim/meta';
import { armyRun, startStage } from '../src/sim/run';
import { RUNE_STATS } from '../src/sim/runes';
import { SLOW_MULT } from '../src/sim/spells';
import { TREES } from '../src/sim/talents';
import { ALL_HEROES, HEROES } from '../src/sim/units';
import { SOURCES, stat, trait, walkMs, type Lay } from '../tools/fix-paid/walk';

const STEPS = 200;
const withEven = <T>(on: boolean, f: () => T): T => {
  const was = MOVE_EVEN.on;
  MOVE_EVEN.on = on;
  try {
    return f();
  } finally {
    MOVE_EVEN.on = was;
  }
};
const stable = (level: number): Castle => ({ ...newCastle(), stable: level });

/** Every move-speed share a player can collect, read from the catalogues: each talent node's, each glyph's, each rune's. */
function collected(): Map<number, string> {
  const out = new Map<number, string>();
  const walk = (x: unknown, where: string): void => {
    if (!x || typeof x !== 'object') return;
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      if (k === 'moveSpeed' && typeof v === 'number' && v > 0) out.set(v, out.get(v) ?? where);
      else walk(v, where);
    }
  };
  for (const [kind, tree] of Object.entries(TREES)) walk(tree, `a talent of the ${kind}'s`);
  walk(GLYPHS, 'a glyph');
  walk(RUNE_STATS, 'a rune');
  return out;
}

test('the switches are on: speed bonuses give their full amount (the owner\'s yes, after the joint sweep)', () => {
  assert.equal(MOVE_EVEN.on, true);
  assert.equal(BLOW_EVEN.on, true);
  assert.equal(STABLE_EVEN.on, true);
});

test('the count with the switch off, the old rule: a small quickening moved most heroes no faster, and the rest far more than it says', () => withEven(false, () => {
  const base = new Map(ALL_HEROES.map((k) => [k, walkMs(k, null, undefined, STEPS)]));
  for (const s of SOURCES) {
    const gains = ALL_HEROES.map((k) => base.get(k)! / walkMs(k, s.lay, undefined, STEPS) - 1);
    const none = gains.filter((g) => g <= 1e-9).length;
    // (what FIX-PAID found, pinned so a change to the tick or the walk is seen: under +5%, nine heroes in ten gain nothing; under +15%,
    // about three in ten or more; and whoever does gain from a small one gains a whole tick of its step, 8% to 33%)
    if (s.k < 1.045) assert.ok(none >= 0.9 * ALL_HEROES.length, `${s.name}: ${none} of ${ALL_HEROES.length} gain nothing`);
    else if (s.k < 1.13) assert.ok(none >= 0.3 * ALL_HEROES.length, `${s.name}: ${none} of ${ALL_HEROES.length} gain nothing`);
    if (s.k < 1.07) for (const g of gains) assert.ok(g <= 1e-9 || g >= 0.08, `${s.name}: a hero gains ${(g * 100).toFixed(1)}%, a whole tick of its step or nothing`);
  }
}));

test('with the switch on, every source gives every hero its share of the steps, within a tenth of its promise and never more than 1% out', () => {
  withEven(true, () => {
    const base = new Map(ALL_HEROES.map((k) => [k, walkMs(k, null, undefined, STEPS)]));
    const sources: { name: string; k: number; lay: Lay }[] = [...SOURCES, ...[...collected()].map(([v, where]) => ({ name: `${where} +${Math.round(v * 100)}%`, k: 1 + v, lay: stat(v) }))];
    assert.ok(collected().size >= 3, 'talents, glyphs and runes were read');
    for (const s of sources) {
      for (const kind of ALL_HEROES) {
        const gain = base.get(kind)! / walkMs(kind, s.lay, undefined, STEPS) - 1;
        assert.ok(Math.abs(gain - (s.k - 1)) <= Math.max(0.005, 0.01 * (s.k - 1)) + 1e-9, `${s.name} on the ${kind}: promised ${((s.k - 1) * 100).toFixed(1)}%, walked ${(gain * 100).toFixed(2)}% faster`);
      }
    }
  });
});

test('with the switch on, a step nothing quickens, a slowed hero and the Stable alone walk exactly as they do with it off', () => {
  const slow: Lay = trait(SLOW_MULT);
  const both: Lay = trait(SLOW_MULT * 1.5);
  for (const kind of ALL_HEROES) {
    const off = withEven(false, () => [walkMs(kind, null, undefined, 60), walkMs(kind, slow, undefined, 60), walkMs(kind, both, undefined, 60)]);
    const on = withEven(true, () => [walkMs(kind, null, undefined, 60), walkMs(kind, slow, undefined, 60), walkMs(kind, both, undefined, 60)]);
    assert.deepEqual(on, off, `${kind}: plain, slowed, and hasted while slowed`);
  }
  // (the Stable alone: the new rule is the Stable's own, to the ms, at every level)
  for (let level = 1; level <= BUILDINGS.stable.costs.length; level++) {
    for (const kind of ALL_HEROES) assert.equal(withEven(true, () => walkMs(kind, null, stable(level), 60)), withEven(false, () => walkMs(kind, null, stable(level), 60)), `${kind}: Stable ${level}`);
  }
});

test('with the switch on, the Stable and another quickening both count whole (off, the other is lost under the Stable)', () => {
  const top = BUILDINGS.stable.costs.length;
  const want = moveRate(stable(top)) * 1.06;
  let lost = 0;
  for (const kind of ALL_HEROES) {
    const base = walkMs(kind, null, undefined, STEPS);
    const on = withEven(true, () => base / walkMs(kind, stat(0.06), stable(top), STEPS));
    assert.ok(Math.abs(on - want) < 0.01, `${kind}: Stable ${top} and a +6% talent walk x${on.toFixed(3)}, promised x${want.toFixed(3)}`);
    if (withEven(false, () => walkMs(kind, stat(0.06), stable(top), STEPS) === walkMs(kind, null, stable(top), STEPS))) lost++;
  }
  assert.ok(lost > 0, `with it off, ${lost} heroes with a full Stable gain nothing from a +6% talent`);
});

test('the foes walk as they did, switch on or off: the evening is the heroes’ alone', () => {
  const play = (on: boolean): { foes: string; owed: boolean } =>
    withEven(on, () => {
      const m = startedMeta(7);
      const run = armyRun(7, ARMIES[0].id, [...HEROES], newCastle());
      run.gold = 9999;
      autoRound(run, m, false);
      const b = startStage(run);
      autoDeploy(b, run, m);
      // (every foe hasted, and walked by hand a step each tick it is free, so its steps do not hang on what the heroes do)
      const foes = b.units.filter((u) => u.side === 'foe');
      for (const f of foes) f.hasteUntil = Number.MAX_SAFE_INTEGER;
      const steps: number[] = [];
      for (const f of foes.slice(0, 3)) {
        for (let n = 0; n < 20; n++) {
          const to = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([du, dv]) => ({ u: f.u + du, v: f.v + dv })).find((p) => p.u >= 0 && p.v >= 0 && p.u < b.board.w && p.v < b.board.d && !b.units.some((x) => x.alive && x.u === p.u && x.v === p.v));
          if (!to) break;
          stepTo(b, f, to.v * b.board.w + to.u, []);
          steps.push(f.step?.ms ?? -1);
        }
      }
      // (and a real fight: no foe is ever owed a step)
      assert.ok(fight(b));
      for (let i = 0; i < 80 && b.phase === 'fight'; i++) stepBattle(b);
      return { foes: steps.join(','), owed: b.units.some((u) => u.side === 'foe' && u.stepOwed !== undefined) };
    });
  const off = play(false);
  const on = play(true);
  assert.ok(off.foes.length > 0, 'the foes stepped');
  assert.equal(on.foes, off.foes, 'a hasted foe steps the same ms');
  assert.equal(on.owed, false);
  assert.equal(TICK_MS, 100);
});
