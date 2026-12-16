// OWNER-LIST A (docs/notes/owner-list-a.md). The owner: "Final boss of a run always walks in with the boss intro." The boss of a run's
// last wave plays the full entrance every time, met before or not, unless Settings says Short or Off; every other boss keeps the full
// entrance the first time and the short one after.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entranceMode, finalBossOf } from '../src/bossEntranceRules';
import { ARMIES } from '../src/sim/armies';
import { dailyArmy } from '../src/sim/daily';
import { trialArmy } from '../src/sim/trialRules';

test('a run\'s final boss walks in with the full entrance every time, as the setting allows', () => {
  assert.equal(entranceMode('full', true, false, true), 'full');
  assert.equal(entranceMode('full', false, false, true), 'full');
  assert.equal(entranceMode(undefined, true, false, true), 'full');
  assert.equal(entranceMode('short', true, false, true), 'short');
  assert.equal(entranceMode('short', false, false, true), 'short');
  assert.equal(entranceMode('off', true, false, true), 'none');
  assert.equal(entranceMode('off', false, false, true), 'none');
  // (a story film has just introduced it: the short card follows the film, never the walk again)
  assert.equal(entranceMode('full', false, true, true), 'short');
});

test('any other boss: the full entrance the first time, the short one after', () => {
  assert.equal(entranceMode('full', false), 'full');
  assert.equal(entranceMode('full', true), 'short');
  assert.equal(entranceMode('short', false), 'short');
  assert.equal(entranceMode('off', false), 'none');
});

test('the final boss is the last wave\'s boss of an army, a Daily and a Trial, and no other wave\'s', () => {
  for (const a of ARMIES) {
    const n = a.waves.length;
    assert.equal(finalBossOf(a.waves, n), a.waves[n - 1].foes[0], a.id);
    for (let s = 1; s < n; s++) assert.equal(finalBossOf(a.waves, s), null, `${a.id} wave ${s}`);
  }
  const daily = dailyArmy(20261209, null);
  assert.equal(finalBossOf(daily.waves, daily.waves.length), daily.waves[daily.waves.length - 1].foes[0]);
  assert.equal(finalBossOf(daily.waves, 5), null, 'the Daily\'s mid-boss is not its final boss');
  const trial = trialArmy(100);
  assert.equal(finalBossOf(trial.waves, trial.waves.length), trial.waves[trial.waves.length - 1].foes[0]);
  // (an endless run has no waves of its own: no final boss)
  assert.equal(finalBossOf(undefined, 30), null);
  assert.equal(finalBossOf([{ foes: ['x'] }], 1), null, 'a last wave without a boss');
});
