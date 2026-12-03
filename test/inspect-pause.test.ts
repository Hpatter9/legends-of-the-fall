// ULT-BAR's companion (docs/notes/ult-bar.md): the fight pauses while a hero's stats are open, and goes on when they close. The page's clock
// only: these rules say when; the battle itself never knows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectPaused, pickAfterCast, pickOnTap } from '../src/heroLiveRules';
import { addUnit, startBattle } from '../src/sim/battle';

test('paused while a hero is picked mid-fight, and only then', () => {
  assert.equal(inspectPaused('fight', 7, false), true);
  assert.equal(inspectPaused('fight', null, false), false, 'the skills panel: the fight goes on');
  for (const phase of ['deploy', 'won', 'lost']) assert.equal(inspectPaused(phase, 7, false), false, `${phase}: nothing to pause`);
});

test('the spell fan aiming has its own pace: the stats do not hold it still', () => {
  assert.equal(inspectPaused('fight', 7, true), false);
});

test('the same hero or the empty board closes the stats (resume); another hero swaps them (still paused); a cast closes them', () => {
  const b = startBattle(5);
  b.units = [];
  const a = addUnit(b, 'knight', 3, 9);
  const c = addUnit(b, 'cleric', 4, 9);
  const foe = addUnit(b, 'skeleton', 3, 4);
  b.phase = 'fight';
  const open = pickOnTap(null, a);
  assert.equal(open, a.id);
  assert.equal(inspectPaused(b.phase, open, false), true);
  const swapped = pickOnTap(open, c);
  assert.equal(swapped, c.id);
  assert.equal(inspectPaused(b.phase, swapped, false), true, 'still paused on the other hero');
  assert.equal(pickOnTap(swapped, c), null, 'the same hero closes');
  assert.equal(pickOnTap(swapped, undefined), null, 'the empty board closes');
  assert.equal(pickOnTap(swapped, foe), null, 'a foe is not inspected: closes');
  assert.equal(inspectPaused(b.phase, pickAfterCast(swapped), false), false, 'a cast closes the stats and the fight goes on');
});
