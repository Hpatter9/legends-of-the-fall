// FOES-TIRE (docs/notes/foes-tire.md): in a long fight the foes' healing fades, whole to 60 s and nothing from 150 s; the heroes' never does;
// a fight over inside a minute is as it was; the page is told once; and a run lost to the clock is known for one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight, stepBattle, TIME_LIMIT_MS, type Battle, type BattleEvent } from '../src/sim/battle';
import { FOES_TIRE, TIRE, tireShare } from '../src/sim/foesTire';
import { mendUnit } from '../src/sim/abilities';
import { lostToTime } from '../src/sim/lives';
import { DUEL_MS } from '../src/sim/duelRing';
import { readyBattle } from './helpers';

/** A fight in which nobody can win or die by itself, stepped to `t`. */
function heldAt(t: number, seed = 41): Battle {
  const b = readyBattle(seed, 'skeletons', {});
  fight(b);
  b.timeLimit = 1e9;
  for (const u of b.units) {
    u.maxHp = u.hp = 1e9;
    u.busyUntil = 1e12;
  }
  while (b.t < t) stepBattle(b);
  return b;
}
const mend = (b: Battle, side: 'hero' | 'foe', amount = 1000): number => {
  const u = b.units.find((x) => x.side === side && x.alive)!;
  u.hp = 1e6;
  const out: BattleEvent[] = [];
  mendUnit(u, amount, out);
  return u.hp - 1e6;
};
function off<T>(fn: () => T): T {
  FOES_TIRE.on = false;
  try {
    return fn();
  } finally {
    FOES_TIRE.on = true;
  }
}

test('a foe heals whole to the first minute, less and less after, and not at all from two and a half', () => {
  assert.equal(FOES_TIRE.on, true);
  assert.deepEqual([0, 30_000, 60_000, 105_000, 150_000, 600_000].map(tireShare), [1, 1, 1, 0.5, 0, 0]);
  for (const [t, share] of [[30_000, 1], [60_000, 1], [105_000, 0.5], [150_000, 0], [200_000, 0]] as const) {
    const b = heldAt(t);
    assert.equal(mend(b, 'foe'), 1000 * share, `a foe at ${t / 1000} s`);
    assert.equal(mend(b, 'hero'), 1000, `a hero at ${t / 1000} s: never touched`);
  }
  assert.equal(off(() => mend(heldAt(200_000), 'foe')), 1000, 'with the switch off, as it was');
});

test('a foe turned to the heroes’ side heals whole, and one called up late is tired with the rest', () => {
  const b = heldAt(110_000);
  const f = b.units.find((u) => u.side === 'foe')!;
  assert.ok(f.tired! < 1);
  f.side = 'hero';
  stepBattle(b);
  assert.equal(f.tired, undefined);
  f.side = 'foe';
  delete f.tired;
  stepBattle(b);
  assert.equal(f.tired, tireShare(b.t));
});

test('the page is told once, the first time a foe heals after it began, and never where no foe heals', () => {
  const b = heldAt(TIRE.FROM);
  const told = (n: number): number => { let k = 0; for (let i = 0; i < n; i++) k += stepBattle(b).filter((e) => e.kind === 'tire').length; return k; };
  assert.equal(told(100), 0, 'no foe has healed');
  // (cabbages are the simplest healing there is: one under a foe's feet)
  const f = b.units.find((u) => u.side === 'foe')!;
  const feed = (): void => { f.hp = 1000; b.cabbages = [{ u: f.u, v: f.v } as NonNullable<Battle['cabbages']>[number]]; };
  feed();
  assert.equal(told(3), 1);
  feed();
  assert.equal(told(3), 0, 'once');
});

test('a fight over inside a minute plays the same with the rule and without: a duel, sixty seconds at most, always does', () => {
  assert.ok(DUEL_MS <= TIRE.FROM);
  const play = (): string => { const b = readyBattle(7, 'skeletons', {}); fight(b); const log: BattleEvent[] = []; while (b.phase === 'fight' && b.t < TIRE.FROM) log.push(...stepBattle(b)); return JSON.stringify([log, b.units]); };
  assert.equal(play(), off(play));
});

test('a fight lost with both sides standing at the end of its time was lost to the clock; a party that fell was not', () => {
  const b = heldAt(1000);
  b.timeLimit = undefined;
  while (b.phase === 'fight') stepBattle(b);
  assert.equal(b.phase, 'lost');
  assert.equal(lostToTime(b, TIME_LIMIT_MS), true);
  for (const u of b.units) if (u.side === 'hero') u.alive = false;
  assert.equal(lostToTime(b, TIME_LIMIT_MS), false);
  const c = heldAt(1000);
  c.phase = 'lost';
  assert.equal(lostToTime(c, TIME_LIMIT_MS), false, 'ended early, by some other rule');
});
