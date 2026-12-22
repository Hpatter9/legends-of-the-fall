import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// FIGHT-FIXES: "Trophy wall comes up and locks castle screen." The wall had an overlay of its own that stood over the castle and the tavern
// while closed. FIX-UI: that overlay is gone; the wall is a standard menu, on the page only while it is open, so nothing is left to stand.
test('the trophy wall leaves nothing on the page while closed', () => {
  assert.doesNotMatch(readFileSync('src/trophyWall.css', 'utf8'), /twOverlay|twDetailOverlay|position:\s*fixed/);
  const ts = readFileSync('src/trophyWall.ts', 'utf8');
  assert.doesNotMatch(ts, /readonly root|\.append\(this\.root/);
  assert.match(ts, /ornateMenu\(\{\s*id: 'trophyWall'/);
  assert.match(ts, /ornateMenu\(\{ id: 'trophyDetail'/);
  for (const host of ['src/castle.ts', 'src/tavern.ts']) assert.doesNotMatch(readFileSync(host, 'utf8'), /trophyModal\.root/);
});
