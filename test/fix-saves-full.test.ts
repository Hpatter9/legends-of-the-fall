// FIX-SAVES 3 (docs/notes/fix-saves.md): the storage full. The keep takes the room of the device's own log; a finished run never goes in
// ahead of a keep that was refused, which holds its pay; and a storage that is only full is not taken for one that keeps nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardedSave, isQuotaError, KEEP_KEY } from '../src/sim/saveGuard';
import { newMeta, saveMeta } from '../src/sim/meta';
import { armyRun, loadRun, RUN_KEY, saveSlot } from '../src/sim/run';
import { newCastle } from '../src/sim/castle';
import { canHold } from '../src/storageRules';

/** A storage with `room` characters in all, which can be changed. */
function store(room = Infinity) {
  const data = new Map<string, string>();
  const s = {
    room,
    data,
    get length() { return data.size; },
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => void data.delete(k),
    setItem: (k: string, v: string) => {
      const used = [...data].reduce((n, [key, val]) => n + (key === k ? 0 : key.length + val.length), 0);
      if (used + k.length + v.length > s.room) throw Object.assign(new Error('full'), { name: 'QuotaExceededError', code: 22 });
      data.set(k, v);
    },
    used: () => [...data].reduce((n, [k, v]) => n + k.length + v.length, 0),
  };
  return s;
}
const aRun = (stage: number) => { const r = armyRun(21, 'orcs', ['knight', 'samurai', 'kunoichi', 'archer', 'wizard'], newCastle()); r.stage = stage; return r; };

test('a save with no room for it takes the room of the log of stops, and of nothing else', () => {
  const s = store();
  s.setItem('legends.diag', 'x'.repeat(500));
  s.setItem('legends.meta.unreadable', 'a damaged keep');
  s.setItem(KEEP_KEY, 'small');
  s.room = s.used();
  assert.equal(guardedSave(s, KEEP_KEY, 'y'.repeat(300)), true);
  assert.equal(s.getItem(KEEP_KEY), 'y'.repeat(300));
  assert.equal(s.getItem('legends.diag'), null);
  assert.equal(s.getItem('legends.meta.unreadable'), 'a damaged keep');
  // (still no room: refused as before, what was saved left as it was)
  assert.equal(guardedSave(s, KEEP_KEY, 'z'.repeat(5000)), false);
  assert.equal(s.getItem(KEEP_KEY), 'y'.repeat(300));
});

test('a finished run waits for the keep that holds its pay; both go in once there is room', () => {
  const s = store();
  const m = newMeta(1);
  const r = aRun(15);
  saveMeta(m, s);
  saveSlot(r, s);
  // (the last wave won: the keep has grown past the room, the run, marked as cleared, has not)
  s.room = s.used() + 40;
  m.crowns = 5000;
  m.party = [...m.party, ...Array.from({ length: 20 }, () => 'knight')];
  r.cleared = true;
  r.over = true;
  assert.equal(saveMeta(m, s), false);
  assert.equal(saveSlot(r, s), false, 'held back');
  assert.equal(loadRun(s)?.over, false, 'the run is still there to finish');
  s.room = Infinity;
  assert.equal(saveMeta(m, s), true);
  assert.equal(JSON.parse(s.getItem(RUN_KEY)!).cleared, true, 'the finished run goes in with the keep, so its wave is not paid twice');
});

test('a run in progress is still saved while the keep is refused, and a newer run is never written over by the one held back', () => {
  const s = store();
  const m = newMeta(2);
  saveMeta(m, s);
  s.room = s.used() + 6000;
  const big = { ...m, party: Array.from({ length: 2000 }, () => 'knight') };
  assert.equal(saveMeta(big, s), false);
  const old = aRun(15);
  old.over = true;
  assert.equal(saveSlot(old, s), false);
  assert.equal(saveSlot(aRun(3), s), true);
  assert.equal(saveMeta(m, s), true);
  assert.equal(JSON.parse(s.getItem(RUN_KEY)!).stage, 3);
});

test('a full storage holds what is in it; an empty one that calls itself full, or a refused one, does not', () => {
  const s = store();
  s.setItem(KEEP_KEY, 'the keep');
  s.room = s.used();
  assert.equal(canHold(s, '123', isQuotaError), true);
  assert.equal(canHold(store(0), '123', isQuotaError), false);
  assert.equal(canHold({ length: 3, getItem: () => null, removeItem: () => {}, setItem: () => { throw Object.assign(new Error('no'), { name: 'SecurityError' }); } }, '123', isQuotaError), false);
});
