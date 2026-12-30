// FIX-SPEED 3 (docs/notes/fix-speed-3.md): the paintings the build leaves out are ones no code can ask for, and those it needs are in.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { STATUES, UNSHIPPED, ships } from '../tools/unshipped.mjs';

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === 'art' ? [] : walk(`${dir}/${d.name}`)) : /\.(ts|css|html)$/.test(d.name) && d.name !== 'updates.ts' ? [`${dir}/${d.name}`] : []));
const code = walk('src').map((f) => readFileSync(f, 'utf8')).join('\n');
const art = ['crown-terrace', 'ui', 'eidolons', 'shop', 'ravens'].flatMap((d) => readdirSync(`src/art/${d}`).map((f) => `${d}/${f}`));
const out = art.filter((f) => !ships(f));

test('nothing left out of the build is named in the code', () => {
  assert.ok(out.length > 70, `${out.length} left out`);
  for (const re of UNSHIPPED) assert.ok(out.some((f) => re.test(f)), `${re} covers nothing any more: take it out`);
  for (const f of out) {
    const name = f.slice(f.indexOf('/') + 1), stem = name.replace(/\.\w+$/, '');
    assert.ok(!code.includes(name), `${name} is named in the code`);
    assert.ok(!new RegExp(`['"\`/]${stem}['"\`]`).test(code), `${stem} is named in the code`);
  }
});

test('nothing left out is a name the code builds from parts', () => {
  // (the Shop's skill books are: `shop/book-${kind}-${rare}.webp`. The offline tour caught them left out)
  // (an element's id is no picture)
  const built = [...code.replace(/\.id = `[^`]*`/g, '').matchAll(/`([^`\n]*\$\{[^`\n]*)`/g)].map((m) => m[1]).filter((t) => /\.(webp|png)$|^[a-z]+-/.test(t));
  const shape = (t: string) => new RegExp(`(^|/)${t.replace(/\$\{[^}]*\}/g, '\u0000').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('\u0000', '[\\w-]+')}$`);
  const shapes = built
    // (a whole folder by name says nothing of which names are asked for: those are looked for above; the statues have their own test below)
    .filter((t) => /[a-z]{2}/i.test(t.replace(/^.*\//, '').replace(/\$\{[^}]*\}/g, '').replace(/\.\w+$/, '')) && !t.includes('crown-terrace/hero-'))
    .map((t) => [t, shape(t)] as const);
  assert.ok(shapes.some(([t]) => t.startsWith('shop/book-')), 'the books\' own name is among those looked at');
  for (const f of out) for (const [t, re] of shapes) {
    const at = f.startsWith('ui/') || f.startsWith('eidolons/') || f.startsWith('shop/') ? f : `ui/${f}`;
    assert.ok(!re.test(at) && !re.test(at.replace(/\.\w+$/, '')), `${f} may be asked for as \`${t}\``);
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
