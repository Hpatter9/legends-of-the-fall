import test from 'node:test';
import assert from 'node:assert/strict';
import { drawOrder } from '../src/render/summonRules';
import type { Pull } from '../src/sim/meta';

// SUMMON-SHOW (the owner: "Have the tarot cards, shards only show first. Then after that the unlocked heroes can show."): a draw's pleas
// and oaths all come before any hero who answers, and the heroes come one after another, the last one held. RAVENS 2 kept the order for
// the Rookery's replies; RAVENS 2b took away the show it once timed (its rift and burst, the card flourishes, the totals list).
const shard = (kind: string, n = 1, have?: number, need?: number): Pull => ({ kind, isNew: false, shards: have === undefined ? n : 0, ...(have !== undefined ? { unlock: n, have, need } : {}) });
const hero = (kind: string, lucky = false): Pull => ({ kind, isNew: true, shards: 0, ...(lucky ? { lucky } : {}) });

test('a ten-draw shows every shard card before any new hero, each in the order drawn', () => {
  const got = [shard('a'), hero('h1'), shard('b'), shard('c'), hero('h2'), shard('a'), shard('d'), shard('e'), hero('h3'), shard('b')];
  const o = drawOrder(got);
  assert.deepEqual(o.cards, [0, 2, 3, 5, 6, 7, 9]);
  assert.deepEqual(o.heroes, [1, 4, 8]);
  assert.equal(o.held, 8, 'the last new hero is the one held');
  // (every result is shown once)
  assert.deepEqual([...o.cards, ...o.heroes].sort((x, y) => x - y), [...got.keys()]);
});

test('a draw of shards only has no heroes and nothing held', () => {
  const o = drawOrder(Array.from({ length: 10 }, (_, i) => shard(`k${i % 3}`)));
  assert.equal(o.cards.length, 10);
  assert.deepEqual(o.heroes, []);
  assert.equal(o.held, -1);
});

test('a draw of new heroes only has no pleas or oaths before them', () => {
  const o = drawOrder(Array.from({ length: 10 }, (_, i) => hero(`h${i}`)));
  assert.deepEqual(o.cards, []);
  assert.equal(o.heroes.length, 10);
  assert.equal(o.held, 9);
});

test('a single draw keeps working: one card, or one hero held', () => {
  assert.deepEqual(drawOrder([shard('a')]), { cards: [0], heroes: [], held: -1 });
  assert.deepEqual(drawOrder([hero('h')]), { cards: [], heroes: [0], held: 0 });
});
