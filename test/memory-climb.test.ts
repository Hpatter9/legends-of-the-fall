// MEMORY-CLIMB (docs/notes/memory-climb.md): what a long session lets go.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bakedToDrop } from '../src/render/boardWarmRules';

test("a finished run's baked sections go once a new road is set; within a run, and with no road set, none go", () => {
  const [a, b, c, d] = ['a', 'b', 'c', 'd'];
  // (within a run: every baked section is on the road behind, so none goes)
  assert.deepEqual(bakedToDrop([a, b], new Set([a, b, c])), []);
  // (a new run's road: the last run's pictures go, this run's stay)
  assert.deepEqual(bakedToDrop([a, b, c], new Set([d])), [a, b, c]);
  assert.deepEqual(bakedToDrop([a, d], new Set([d])), [a]);
  // (no long map, the camp or a quest battle: nothing goes, so a run come back to finds its pictures)
  assert.deepEqual(bakedToDrop([a, b], new Set()), []);
});

test('the board view lets each dropped picture go from the graphics card as well as from its list', () => {
  const src = readFileSync('src/render/boardView.ts', 'utf8');
  assert.match(src, /for \(const b of bakedToDrop\(this\.baked\.keys\(\), want\)\) \{\s+this\.baked\.get\(b\)\?\.tex\.destroy\(true\);\s+this\.baked\.delete\(b\);/);
  // (and the cap stays behind it)
  assert.match(src, /const BAKED_MAX = \d+;/);
});
