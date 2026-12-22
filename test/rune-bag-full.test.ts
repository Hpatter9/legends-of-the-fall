// FIX-RUNS (docs/notes/fix-runs.md): the rune bag says it is nearly full, and full, before a find is broken for want of room.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addRune, BAG_MAX, bagNear, bagWords, BREAK_GOLD, newRunes, type Rune } from '../src/sim/runes';
import { waveNotes } from '../src/sim/waveCard';

test('the bag warns at its last place and full, and only a find after that is broken', () => {
  const s = newRunes();
  const rune = (id: number, lv: number): Rune => ({ id, kind: (['ember', 'gale'] as const)[id % 2], lv }) as unknown as Rune;
  for (let i = 1; i <= BAG_MAX; i++) {
    // (no two alike, so none merges)
    assert.deepEqual(addRune(s, rune(i, Math.ceil(i / 2))), {}, `place ${i}`);
    assert.equal(bagNear(s.bag.length), i < BAG_MAX - 1 ? null : i === BAG_MAX ? 'full' : 'last');
  }
  assert.match(bagWords(BAG_MAX)!, new RegExp(`full.*weakest for ${BREAK_GOLD} gold`));
  assert.match(bagWords(BAG_MAX - 1)!, /5 of 6/);
  assert.equal(bagWords(BAG_MAX - 2), null);
  assert.ok(addRune(s, rune(20, 5)).broke, 'the next is what the words warn of');
});

test('the card that gives the rune carries the line', () => {
  const m = { wave: 6, of: 15, ups: [], fell: [], hearts: 0, heartsLeft: 10, found: [] };
  assert.deepEqual(waveNotes({ ...m, bag: bagWords(6)! }).map((n) => n.kind), ['bag']);
  assert.deepEqual(waveNotes(m), []);
});
