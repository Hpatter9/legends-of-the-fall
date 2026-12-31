// QUICK-PACE (docs/notes/quick-pace.md): each setting of the speed button plays half a step faster than its name; the fight itself never knows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { momentSpeed, paceOf } from '../src/ultShowRules';

const main = readFileSync('src/main.ts', 'utf8');

test('×1 plays at 1.5, ×2 at 2.5 and ×3 at 3.5, and a show still at its own time', () => {
  assert.deepEqual([1, 2, 3].map(paceOf), [1.5, 2.5, 3.5]);
  for (const s of [1, 2, 3]) assert.equal(momentSpeed(s, true), 1);
});

test('the pace is the page\'s alone: nothing in the fight\'s rules reads it', () => {
  for (const f of readdirSync('src/sim').filter((x) => x.endsWith('.ts'))) assert.doesNotMatch(readFileSync(`src/sim/${f}`, 'utf8'), /paceOf|PACES|momentSpeed/, f);
});

test('the held beats keep the length they had, and the lost first fight its own time where it is read', () => {
  assert.match(main, /this\.fx\.beatPace = this\.ultm\.queue\.current \? 1 : \(paceOf\(this\.speed\) \/ this\.speed\) \* this\.fallCalm\(\);/);
  assert.match(main, /s && \(s\.ask \|\| s\.risen !== undefined\) \? 1 \/ paceOf\(1\) : 1/);
  // (the fight's clock and its effects are both given it, or they would drift apart)
  assert.equal(main.match(/\* this\.fallCalm\(\)\);/g)!.length, 2);
  assert.match(readFileSync('src/render/fx.ts', 'utf8'), /this\.stopLeft = Math\.max\(0, this\.stopLeft - beat\);/);
});

test('the button and Settings keep their names', () => {
  assert.match(main, /`×\$\{this\.speedShown \? 1 : this\.speed\}`/);
  assert.match(readFileSync('src/settings.ts', 'utf8'), /b\.textContent = `×\$\{n\}`;/);
});
