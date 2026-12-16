// BENCH-MARKS: the Heroes tab wears one mark at most, and only when there is something to do inside (docs/notes/bench-marks.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { castleShopMark, heroesTabMark, type HeroesNews } from '../src/heroesTabMark';

const none: HeroesNews = { ready: 0, quest: false, freshStock: false, visitor: null };

test('nothing to do inside: no mark at all', () => {
  assert.equal(heroesTabMark(none), null);
});

test('each thing to do alone gives its own mark', () => {
  assert.deepEqual(heroesTabMark({ ...none, ready: 2 }), { kind: 'upgrade', count: 2 });
  assert.deepEqual(heroesTabMark({ ...none, quest: true }), { kind: 'quest' });
});

test('several at once: only the most pressing one shows', () => {
  const all: HeroesNews = { ready: 3, quest: true, freshStock: true, visitor: 'caravan' };
  assert.deepEqual(heroesTabMark(all), { kind: 'upgrade', count: 3 });
  assert.deepEqual(heroesTabMark({ ...all, ready: 0 }), { kind: 'quest' });
  assert.equal(heroesTabMark({ ...all, ready: 0, quest: false }), null);
});

test('the upgrade count is capped at 99', () => {
  assert.deepEqual(heroesTabMark({ ...none, ready: 140 }), { kind: 'upgrade', count: 99 });
});

// LOOSE-ENDS (docs/notes/loose-ends.md, the director's ask): one home for Hester, the Castle's Shop. Her coin left the Heroes tab (above: the
// stall's news is no mark there) and is the Castle tab's.
test('Hester\'s news is the Castle tab\'s mark, never the Heroes tab\'s', () => {
  assert.equal(heroesTabMark({ ...none, freshStock: true, visitor: 'caravan' }), null);
  assert.equal(castleShopMark({ freshStock: false, visitor: null }), null);
  assert.deepEqual(castleShopMark({ freshStock: true, visitor: null }), { visitor: null });
  assert.deepEqual(castleShopMark({ freshStock: true, visitor: 'caravan' }), { visitor: 'caravan' });
  assert.deepEqual(castleShopMark({ freshStock: false, visitor: 'caravan' }), { visitor: 'caravan' });
});
