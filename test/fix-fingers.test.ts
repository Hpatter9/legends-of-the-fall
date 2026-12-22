// FIX-FINGERS (docs/notes/fix-fingers.md): what careless fingers broke, each held by its rule here; the page's half of each is a tool in
// tools/fix-fingers/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aimRate, AIM_RATE } from '../src/spellFanRules';

const main = readFileSync('src/main.ts', 'utf8');

test('a fight begins at its own pace, whatever the last fight’s aim left behind', () => {
  // (the aim's pace eases towards its slow rate while a spell is aimed, and to a stop with Pause while aiming)
  let pace = 1;
  for (let i = 0; i < 60; i++) pace = aimRate(pace, true, 50);
  assert.equal(pace, AIM_RATE);
  let stopped = 1;
  for (let i = 0; i < 60; i++) stopped = aimRate(stopped, true, 50, true);
  assert.equal(stopped, 0);
  // (it is stepped only while a fight is on, so a fight that ends mid-aim leaves it there: the next fight's beginning sets it back)
  const begin = main.slice(main.indexOf('  private begin(): void {'), main.indexOf('  private anchorOfKind('));
  assert.ok(begin.indexOf('this.aimPace = 1;') > begin.indexOf('if (!fight(this.b)) return;'));
});
