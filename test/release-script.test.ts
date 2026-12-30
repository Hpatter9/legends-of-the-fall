// RELEASE-SCRIPT (docs/notes/release-script.md): what tools/release/release.mjs writes into the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bumpMinor, faultsOf, withEntry } from '../tools/release/rules.mjs';
import { UPDATES } from '../src/updates';

test('a release raises the minor version alone', () => {
  assert.equal(bumpMinor('0.822.0'), '0.823.0');
  assert.equal(bumpMinor('0.99.3'), '0.100.0');
  assert.throws(() => bumpMinor('soon'));
});

test('its words are held to the rules of the Updates page before anything runs', () => {
  assert.deepEqual(faultsOf({ title: 'The Night Another King Fell', notes: ['One line.'] }), []);
  assert.equal(faultsOf({}).length, 2);
  assert.equal(faultsOf({ title: 'x'.repeat(51), notes: ['a', 'b', 'c', 'd', 'e', 'f'] }).length, 2);
  assert.equal(faultsOf({ title: 'Long', notes: ['x'.repeat(161)] }).length, 1);
});

test('its entry goes in at the top, quotes and all, with every older one left as it was', () => {
  const source = readFileSync('src/updates.ts', 'utf8');
  const entry = { version: '9.1.0', date: '2030-01-01', title: "The King's Test", notes: ["A hero's line.", 'A back\\slash.'] };
  const now = withEntry(source, entry);
  // (what went in is one entry alone: the file without it is the file as it was)
  const at = now.indexOf("  {\n    version: '9.1.0'");
  const added = now.slice(at, at + now.length - source.length);
  assert.equal(now.replace(added, () => ''), source);
  assert.ok(now.slice(0, at).endsWith('UPDATES: readonly Update[] = [\n'));
  assert.deepEqual(JSON.parse(JSON.stringify(new Function(`return [${added}][0]`)())), entry);
  assert.throws(() => withEntry(source, { ...entry, version: UPDATES[0].version }));
});
