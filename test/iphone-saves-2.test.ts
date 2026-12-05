// IPHONE-SAVES 2 (docs/notes/iphone-saves-2.md): the keep written as the page is hidden or put away, never a half-fought wave's run; a
// storage that throws as it is reached (Safari's Block All Cookies) stood in for by one in memory, so the game starts and says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flushPlan } from '../src/flushRules';
import { canHold, MemoryStorage, reachable, STORAGE_WORDS } from '../src/storageRules';

test('hidden or put away: the keep is written once the game has started, the run only at a deploy and only one already saved', () => {
  const at = (phase: string, o: Partial<Parameters<typeof flushPlan>[0]> = {}) => flushPlan({ started: true, phase, runSaved: true, stand: false, ...o });
  assert.deepEqual(at('deploy'), { meta: true, run: true });
  // (mid-fight the run was saved as the wave began and is fought again from there: a half-fought wave's gains are not kept twice)
  assert.deepEqual(at('fight'), { meta: true, run: false });
  for (const p of ['won', 'lost']) assert.equal(at(p).run, false, p);
  // (a run never begun, the board behind the home screen, is not written; nor the army's run under the Last Stand, which keeps its own)
  assert.equal(at('deploy', { runSaved: false }).run, false);
  assert.equal(at('deploy', { stand: true }).run, false);
  assert.deepEqual(at('deploy', { started: false }), { meta: false, run: false });
});

test('the page writes the keep on visibilitychange to hidden and on pagehide, through the rule', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /addEventListener\('visibilitychange', \(\) => document\.visibilityState === 'hidden' && flush\(\)\)/);
  assert.match(main, /addEventListener\('pagehide', flush\)/);
  const body = main.slice(main.indexOf('const flush = (): void => {'), main.indexOf("addEventListener('pagehide', flush)"));
  assert.match(body, /flushPlan\(/);
  assert.match(body, /if \(plan\.meta\) saveMeta\(this\.meta\)/);
  assert.match(body, /if \(plan\.run\) saveRun\(this\.run\)/);
});

test('the storage stand-in is put in place before any module reads the storage: the page imports it first of all', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const first = main.split('\n').find((l) => l.startsWith('import '));
  assert.equal(first, "import './storageSafe';");
  // (and it imports nothing that reads the storage as it loads)
  const safe = readFileSync('src/storageSafe.ts', 'utf8');
  assert.deepEqual([...safe.matchAll(/^import .* from '(.+)';$/gm)].map((m) => m[1]), ['./storageRules']);
  assert.doesNotMatch(readFileSync('src/storageRules.ts', 'utf8'), /^import /m);
});

test('a storage that throws as it is reached is told from one that can be read', () => {
  assert.ok(reachable(() => new MemoryStorage()));
  assert.ok(!reachable(() => { throw new Error('SecurityError: The operation is insecure.'); }));
  assert.ok(!reachable(() => ({ getItem: () => { throw new Error('insecure'); } })));
  assert.ok(!reachable(() => null));
});

test('the stand-in behaves as a Storage, and holds a write (the page tells the player nothing is kept, not the probe)', () => {
  const s = new MemoryStorage();
  assert.equal(s.length, 0);
  s.setItem('legends.meta', '{"a":1}');
  s.setItem('n', 5 as unknown as string);
  assert.equal(s.getItem('legends.meta'), '{"a":1}');
  assert.equal(s.getItem('n'), '5');
  assert.equal(s.length, 2);
  assert.equal(s.key(0), 'legends.meta');
  assert.equal(s.key(9), null);
  s.removeItem('n');
  assert.equal(s.getItem('n'), null);
  assert.ok(canHold(s));
  s.clear();
  assert.equal(s.length, 0);
  // (so `tellStorage` asks `storageStandIn` as well as the probe)
  assert.match(readFileSync('src/storageNotice.ts', 'utf8'), /canHold\(store\) && !storageStandIn\(\)/);
  assert.match(STORAGE_WORDS.keepElsewhere.noStore, /Block All Cookies/);
});
