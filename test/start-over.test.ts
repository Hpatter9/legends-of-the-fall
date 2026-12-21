// START-OVER-FIX (docs/notes/start-over-fix.md): Start over wipes the saves and loads the page again; the page's own save as it is put
// away (IPHONE-SAVES 2's flush on `pagehide`) wrote the old game straight back, so a new game was never new. Once saves are stopped,
// no save writes until the page is loaded again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { savesStopped, stopSaves } from '../src/sim/saveGuard';
import { newMeta, saveMeta } from '../src/sim/meta';

function store() {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

test('once Start over stops the saves, the meta is not written back', () => {
  const s = store();
  assert.equal(saveMeta(newMeta(7), s), true);
  s.data.clear();
  stopSaves();
  assert.equal(savesStopped(), true);
  assert.equal(saveMeta(newMeta(7), s), false);
  assert.equal(s.data.size, 0);
});

test('Start over stops the saves before it wipes, and wipes what the game has shown as well as the saves', () => {
  const src = readFileSync('src/settings.ts', 'utf8');
  // (FIX-SAVES 2: the wipe is `startOver`, which the row calls, as does the card of a game that could not start)
  const row = src.slice(src.indexOf('export function startOver'));
  assert.ok(src.slice(src.indexOf('function startOverRow')).includes('startOver();'));
  assert.ok(row.indexOf('stopSaves()') > 0 && row.indexOf('stopSaves()') < row.indexOf('WIPE_KEYS'), 'saves stop before the wipe');
  for (const k of ['legends.meta', 'legends.run', 'legends.notices', 'legends.heroStatues']) assert.ok(src.includes(`'${k}'`), k);
  const wipe = src.slice(src.indexOf('export const WIPE_KEYS'), src.indexOf('\n', src.indexOf('export const WIPE_KEYS')));
  for (const k of ['legends.settings', 'legends.sound', 'legends.purchases']) assert.ok(!wipe.includes(k), `${k} stays`);
});
