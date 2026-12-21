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
