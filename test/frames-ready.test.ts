import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameAt, framesReady } from '../src/render/framesReadyRules';

test('a list of frames that load out of order is whole only when every place is filled, whatever its length', () => {
  // (the castle's goat: the last of eight pictures arrives first, and the list is at once eight long)
  const frames: (string | undefined)[] = [];
  frames[7] = 'h';
  assert.equal(frames.length, 8);
  assert.equal(framesReady(frames, 8), false);
  assert.equal(frameAt(frames, 4), undefined);
  assert.equal(frameAt(frames, 7), 'h');
  for (let i = 0; i < 7; i++) {
    frames[i] = String(i);
    assert.equal(framesReady(frames, 8), i === 6, `after ${i + 1} more`);
  }
  assert.equal(frameAt(frames, 4), '4');
  assert.equal(framesReady([], 0), true);
  assert.equal(frameAt(frames, 99), undefined);
});

test('the castle paints its goat only once her pictures are in, never by a list\'s length', () => {
  // (KEEP-MAP: the throne hall and its eight-picture goat went with the owner's map, 2026-12-02; on the map Duchess is drawn from her one
  // walking sheet, and only once it has loaded)
  const castle = readFileSync('src/castle.ts', 'utf8');
  const map = readFileSync('src/keepMapView.ts', 'utf8');
  for (const src of [castle, map]) assert.ok(!/duchess\.length/.test(src), 'the length is not asked');
  assert.match(map, /if \(this\.goat && this\.goatArt\) items\.push/);
  assert.match(map, /void goatSheet\(\)\.then\(\(im\) => \{\n\s+this\.goatArt = im;/);
});
