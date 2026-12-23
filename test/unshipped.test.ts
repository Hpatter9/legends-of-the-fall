// FIX-SPEED 3 (docs/notes/fix-speed-3.md): the paintings the build leaves out are ones no code can ask for, and those it needs are in.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { STATUES, UNSHIPPED, ships } from '../tools/unshipped.mjs';

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === 'art' ? [] : walk(`${dir}/${d.name}`)) : /\.(ts|css|html)$/.test(d.name) && d.name !== 'updates.ts' ? [`${dir}/${d.name}`] : []));
const code = walk('src').map((f) => readFileSync(f, 'utf8')).join('\n');
const art = ['crown-terrace', 'ui', 'eidolons', 'shop'].flatMap((d) => readdirSync(`src/art/${d}`).map((f) => `${d}/${f}`));
const out = art.filter((f) => !ships(f));

test('nothing left out of the build is named in the code', () => {
  assert.ok(out.length > 80, `${out.length} left out`);
  for (const re of UNSHIPPED) assert.ok(out.some((f) => re.test(f)), `${re} covers nothing any more: take it out`);
  for (const f of out) {
    const name = f.slice(f.indexOf('/') + 1), stem = name.replace(/\.\w+$/, '');
    assert.ok(!code.includes(name), `${name} is named in the code`);
    assert.ok(!new RegExp(`['"\`/]${stem}['"\`]`).test(code), `${stem} is named in the code`);
  }
});

test('the statues the shadow plays cut are shipped, each of them, and the kings', () => {
  const asked = [...code.matchAll(/TERRACE\('(\w+)'\)/g)].map((m) => m[1]);
  assert.deepEqual([...asked].sort(), [...STATUES].sort());
  for (const id of STATUES) assert.ok(existsSync(`src/art/crown-terrace/hero-${id}.webp`) && ships(`crown-terrace/hero-${id}.webp`));
  // (every other name the terrace is asked for by is built from a king's or a costume's)
  const names = [...code.matchAll(/terraceArtUrl\(([^)]*)\)/g)].map((m) => m[1]).filter((x) => x !== 'name: string');
  assert.deepEqual([...new Set(names)].sort(), ['`duchess-${c}-${i}`', '`ruler-${ruler}`', 'id', 'ruler.id'].sort(), 'a new way of naming one: see that `tools/unshipped.mjs` still ships it');
  for (const f of art.filter((x) => /^crown-terrace\/(ruler|duchess)-|^crown-terrace\/[a-z]+_[a-z]+\./.test(x))) assert.ok(ships(f), f);
});
