// KING-FIRST (docs/notes/king-first-art.md): the Mage Tower's Spell Lectern (DEPTH-BUILD) is retired, the director's call: the king's three
// slots are swapped freely out of a fight. Its old tests (the spare swapped in at the mid-boss camp) were replaced by these: the room is gone, and
// a save that had it is paid back once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMeta, newMeta, saveMeta, startedMeta } from '../src/sim/meta';
import { LECTERN_LEVEL, LECTERN_REFUND, lecternLine, settleLecternGone } from '../src/sim/lectern';
import { ROOMS } from '../src/sim/rooms';
import { readOrders } from '../src/sim/march';

const store = () => {
  const raw: Record<string, string> = {};
  return { getItem: (k: string) => raw[k] ?? null, setItem: (k: string, v: string) => void (raw[k] = v) };
};

test('the Lectern room is gone: no room, no spare on the march card, no swap at the camp', () => {
  assert.equal(ROOMS.some((r) => (r.id as string) === 'spellLectern'), false);
  const card = readFileSync('src/marchCard.ts', 'utf8');
  assert.equal(/showLectern|spareChoices/.test(card), false);
  assert.equal(/showLectern|lecternSwap/.test(readFileSync('src/main.ts', 'utf8')), false);
  // (an old run's saved orders still read)
  assert.deepEqual(readOrders({ spare: 'heal', spareUsed: true }), { spare: 'heal', spareUsed: true });
});

test('a save whose Mage Tower had opened the Lectern is paid back once; one that had not, and a new save, are not', () => {
  const m = startedMeta(1);
  delete m.lecternGone;
  m.castle.mageTower = LECTERN_LEVEL;
  m.crowns = 10;
  assert.equal(settleLecternGone(m), LECTERN_REFUND);
  assert.equal(m.crowns, 10 + LECTERN_REFUND);
  assert.equal(settleLecternGone(m), 0, 'once');
  const low = startedMeta(2);
  delete low.lecternGone;
  low.castle.mageTower = LECTERN_LEVEL - 1;
  assert.equal(settleLecternGone(low), 0);
  low.castle.mageTower = 7;
  assert.equal(settleLecternGone(low), 0, 'settled: a tower raised later pays nothing');
  const fresh = newMeta(3);
  fresh.castle.mageTower = 5;
  assert.equal(settleLecternGone(fresh), 0, 'a new save is born settled');
  assert.match(lecternLine(300), /300 crowns returned/);
  // (on load, through a save)
  const s = store();
  const old = startedMeta(4) as unknown as Record<string, unknown>;
  delete old.lecternGone;
  (old.castle as Record<string, number>).mageTower = 4;
  old.crowns = 0;
  s.setItem('legends.meta', JSON.stringify(old));
  const back = loadMeta(1, s);
  assert.equal(back.crowns, LECTERN_REFUND);
  assert.equal(back.lecternPaid, LECTERN_REFUND);
  saveMeta(back, s);
  assert.equal(loadMeta(1, s).crowns, LECTERN_REFUND, 'not paid twice');
});
