// DAILY-LATE (docs/notes/daily-late.md): the day's foes grow with the day's heroes past level 60, and only then; a save with none past it meets
// the daily it met.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_LATE, dailyRun, dailyScale, lateAnswer, startDaily } from '../src/sim/modes';
import { dailyTheme } from '../src/sim/dailyThemes';
import { startedMeta, type Meta } from '../src/sim/meta';
import { xpFor } from '../src/sim/levels';
import { ALL_HEROES as HERO_LIST } from '../src/sim/units';

const DATE = 20270105;
const at = (level: number, awake = 0): Meta => {
  const m = startedMeta(4);
  for (const k of HERO_LIST) {
    m.xp[k] = xpFor(level);
    if (awake) (m.awakened ??= {})[k] = awake;
  }
  return m;
};
const five = dailyTheme(DATE)!.five;

test('no hero past level 60: nothing is asked, awakened or not, and the run is the one it was', () => {
  for (const level of [1, 30, 59, 60]) for (const awake of [0, 2]) assert.equal(lateAnswer(at(level, awake), five), 1);
  const was = { ...DAILY_LATE };
  const run = JSON.stringify(startDaily(at(60), DATE));
  try {
    DAILY_LATE.LEVEL = DAILY_LATE.WAKE = 0;
    assert.equal(run, JSON.stringify(startDaily(at(60), DATE)), 'to the letter');
    assert.equal(dailyScale(at(60), DATE), JSON.parse(run).mode.scale);
  } finally {
    Object.assign(DAILY_LATE, was);
  }
  assert.equal((dailyRun(DATE).mode as { scale?: number }).scale, undefined, 'a fresh save has no scale at all');
});

test('past it the foes grow with each hero’s level to 100 and with awakening, never past the most', () => {
  const xs = [60, 61, 70, 80, 90, 100].map((l) => lateAnswer(at(l), five));
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] > xs[i - 1], `${xs}`);
  assert.ok(Math.abs(xs[5] - (1 + DAILY_LATE.LEVEL)) < 1e-9);
  assert.ok(Math.abs(lateAnswer(at(100, 2), five) - (1 + DAILY_LATE.LEVEL) * (1 + DAILY_LATE.WAKE)) < 1e-9);
  assert.ok(lateAnswer(at(100, 1), five) > xs[5]);
  // (one hero of the five past it moves it a fifth as far: a save is not punished for its best)
  const one = at(60);
  one.xp[five[0]] = xpFor(100);
  assert.ok(Math.abs(lateAnswer(one, five) - (1 + DAILY_LATE.LEVEL / 5)) < 1e-9);
});

test('only the day’s own five are read', () => {
  const m = at(60);
  for (const k of HERO_LIST) if (!five.includes(k)) m.xp[k] = xpFor(100);
  assert.equal(lateAnswer(m, five), 1);
});
