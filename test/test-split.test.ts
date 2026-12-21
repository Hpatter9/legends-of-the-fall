import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTallies, heroLifts, heroTally, liftsOf } from '../tools/heroSweep';
import { heroLiftsSplit, playedAsPart } from './splitSweep';

// TEST-SPLIT: the balance tests play their fights in parts, side by side. The parts must add up to the table one long sweep gives, fight for fight.
if (!playedAsPart()) {
  test('a hero sweep in parts is the same table as the sweep in one go', async () => {
    const whole = heroTally(60, 5);
    const parts = addTallies([0, 1, 2].map((p) => heroTally(60, 5, 0, 1, p, 3)));
    assert.deepEqual(parts, whole);
    assert.deepEqual(await heroLiftsSplit(__filename, 60, 5, 0, 1, 3), liftsOf(whole), 'and played by workers');
    assert.deepEqual(liftsOf(whole), heroLifts(60, 5));
  });
}
