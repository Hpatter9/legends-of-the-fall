// FIX-RUNS (docs/notes/fix-runs.md): the pace between two waves, and the hero left on the bench.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardStay, END_WAIT_MS, endWaitMs, MARCH_RATE, NEXT_WAIT_MS, PASS_AFTER_MARCH_MS, PASS_NO_MARCH_MS, waitingOnBench, waitingWords } from '../src/betweenRules';

test('the wait after the last kill is short only for a wave won with more to come', () => {
  assert.equal(endWaitMs(true, true), NEXT_WAIT_MS);
  for (const [won, more] of [[false, true], [true, false], [false, false]] as const) assert.equal(endWaitMs(won, more), END_WAIT_MS);
});

test('the card stays a moment after the march, and as long as its lines take to read', () => {
  assert.equal(cardStay({ marched: true, shown: 5000, wait: 100, read: 0 }), PASS_AFTER_MARCH_MS);
  // (4 s to read, up for 3 s of march: the last second is waited for)
  assert.equal(cardStay({ marched: true, shown: 3000, wait: 0, read: 4000 }), 1000);
  assert.equal(cardStay({ marched: false, shown: 0, wait: 0, read: 0 }), PASS_NO_MARCH_MS);
});

test('the march is quicker by its own rate, never by the fight\'s speed', () => {
  assert.equal(MARCH_RATE, 1.6);
  assert.match(readFileSync('src/main.ts', 'utf8'), /this\.chain\.step\(this\.chain\.active \? dt \* MARCH_RATE : dt\);/);
});

test('a hero waits on the bench only when it could be on the board', () => {
  assert.equal(waitingOnBench(['cleric'], ['knight'], 5), 1);
  assert.equal(waitingOnBench(['cleric', 'cleric', 'archer'], ['knight'], 5), 2, 'one of a kind');
  assert.equal(waitingOnBench(['knight'], ['knight'], 5), 0, 'a copy waits to be merged');
  assert.equal(waitingOnBench(['archer', 'wizard'], ['knight', 'cleric', 'a', 'b'], 5), 1, 'no more than there is room for');
  assert.equal(waitingOnBench(['archer'], ['knight', 'cleric', 'a', 'b', 'c'], 5), 0, 'never with the board full');
  assert.equal(waitingWords(1), '1 hero waits on the bench');
  assert.equal(waitingWords(2), '2 heroes wait on the bench');
});
