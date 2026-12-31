import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIED, begin, deathLine, leanStart, parseAlive, type PageDeath } from '../src/pageDiedRules';

// BEGIN-CRASH (docs/notes/begin-crash.md): the phone may stop the page's process under the player; the app opens it again, and the page knows.

const DAY = 86400000;
const death = (at: number, v = '1.0.0'): PageDeath => ({ at, v, doing: 'a fight begun' });

test('a mark still there as a page begins is a death; one taken off is not', () => {
  const left = begin(parseAlive(JSON.stringify({ now: null, deaths: [] })));
  assert.equal(left.died, null);
  assert.equal(left.deaths.length, 0);
  const dead = begin(parseAlive(JSON.stringify({ now: death(5), deaths: [] })));
  assert.deepEqual(dead.died, death(5));
  assert.deepEqual(dead.deaths, [death(5)]);
  assert.match(deathLine(dead.died!), /a fight begun/);
});

test('only the newest deaths are kept, and anything else stored is nothing', () => {
  const many = begin({ now: death(99), deaths: [1, 2, 3, 4, 5].map((n) => death(n)) });
  assert.equal(many.deaths.length, DIED.KEEP);
  assert.equal(many.deaths.at(-1)!.at, 99);
  for (const raw of [null, '', '{', '4', '"x"', '[]', '{"now":{"at":"1"},"deaths":[null,7]}']) assert.deepEqual(parseAlive(raw), { now: null, deaths: [] }, String(raw));
});

test('the start after a death is lean, and every start once they come often, in that version alone', () => {
  const now = 100 * DAY;
  assert.equal(leanStart([], null, '1.0.0', now), false);
  assert.equal(leanStart([death(now)], death(now), '1.0.0', now), true);
  assert.equal(leanStart([death(now)], null, '1.0.0', now), false, 'one, and a good start since');
  assert.equal(leanStart([death(now - DAY), death(now)], null, '1.0.0', now), true);
  assert.equal(leanStart([death(now - 9 * DAY), death(now)], null, '1.0.0', now), false, 'one of them long ago');
  assert.equal(leanStart([death(now - DAY), death(now)], death(now), '1.1.0', now), false, 'a new version starts afresh');
});

test('the app answers for a page that is gone, and gives up where it keeps dying', () => {
  const java = readFileSync('android/app/src/main/java/com/hpatter9/lastkeep/MainActivity.java', 'utf8');
  assert.match(java, /addWebViewListener\(new WebViewListener\(\) \{\s+@Override\s+public boolean onRenderProcessGone/);
  assert.match(java, /if \(returns >= RETURNS && now - oldest < RETURNS_WITHIN_MS\) return false;/);
  assert.match(java, /if \(inSight\) getWindow\(\)\.getDecorView\(\)\.post\(this::recreate\);/);
  assert.match(java, /if \(pageGone\) recreate\(\);/, 'out of sight, it waits for the player');
});

test('a page that died in the opening talk does not play it again', () => {
  assert.match(readFileSync('src/main.ts', 'utf8'), /if \(lastDeath\(\)\?\.doing === IN_TALK\) return;\s+nowDoing\(IN_TALK\);/);
});
