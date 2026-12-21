// FIX-SAVES (docs/notes/fix-saves.md): the saving and loading bugs found in the audit, each held by a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearShown } from '../src/saveCode';
import { SAVE_KEYS, SHOWN_KEYS, WIPE_KEYS } from '../src/settings';

function store(init: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(init));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}

test('Load save code stops the saves before the page loads again, and clears the old keep’s notices and marks', () => {
  const src = readFileSync('src/saveCodeView.ts', 'utf8');
  const fn = src.slice(src.indexOf('function confirmLoad'));
  const at = (s: string) => fn.indexOf(s);
  assert.ok(at('applySave(') > 0 && at('stopSaves()') > at('applySave(') && at('stopSaves()') < at('location.reload()'), 'saves stop after the code is written and before the reload');
  assert.ok(at('clearShown(') > 0 && at('clearShown(') < at('location.reload()'));
  // (the marks cleared are the device's records of the keep, all of them wiped by Start over too; no save key, no unreadable save kept aside)
  for (const k of SHOWN_KEYS) {
    assert.ok(WIPE_KEYS.includes(k), k);
    assert.ok(!SAVE_KEYS.includes(k), k);
    assert.ok(!k.endsWith('.unreadable'), k);
  }
  assert.ok(SHOWN_KEYS.includes('legends.notices'));
  const s = store({ 'legends.notices': '[1]', 'legends.heroStatues': '[]', 'legends.settings': '{}', 'legends.meta.unreadable': 'x' });
  clearShown(s, SHOWN_KEYS);
  assert.deepEqual([...s.data.keys()].sort(), ['legends.meta.unreadable', 'legends.settings']);
  // (a storage that refuses stops nothing)
  clearShown({ removeItem: () => { throw new Error('refused'); } }, SHOWN_KEYS);
});

test('another tab writing a save takes the game over from this one; its settings and marks do not', async () => {
  const { takenOver, TAKEN_KEYS, OTHER_TAB_WORDS } = await import('../src/otherTabRules');
  const { RUN_KEY, SLOT_KEYS } = await import('../src/sim/run');
  const { STONES_KEY } = await import('../src/sim/roadStones');
  // (every save a page holds in memory and writes whole)
  for (const k of ['legends.meta', RUN_KEY, ...Object.values(SLOT_KEYS), STONES_KEY]) {
    assert.ok(takenOver(k), k);
    assert.ok(SAVE_KEYS.includes(k), `${k} is a save key`);
  }
  assert.equal(TAKEN_KEYS.length, 3 + Object.values(SLOT_KEYS).length);
  // (the whole storage cleared)
  assert.ok(takenOver(null));
  for (const k of ['legends.settings', 'legends.sound', 'legends.tips', 'legends.notices', 'legends.diag', 'legends.updatesSeen', 'legends.purchases', 'somebody.else']) assert.ok(!takenOver(k), k);
  assert.ok(OTHER_TAB_WORDS.lines.join(' ').includes('stopped saving'));
  // (the page listens once the keep is read, stops its saves at the first such write, and its card has one way on: the reload)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(main.indexOf('watchOtherTab()') > main.indexOf('this.meta = loadMeta('), 'listening once the keep is read');
  const view = readFileSync('src/otherTab.ts', 'utf8');
  assert.ok(view.indexOf('stopSaves()') > 0 && view.indexOf('stopSaves()') < view.indexOf('tell();\n  });'));
  assert.ok(view.includes('location.reload()') && !view.includes('back:'), 'no way past the card but the reload');
});
