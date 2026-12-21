// OWNER-LIST D (docs/notes/owner-list-d.md): faults the owner saw while playing. Item 1: "Ravens are called stones when gained from a
// chest." The draw currency is ravens everywhere a player reads it (`src/ravenWords.ts`); the sim's own names (`Meta.stones`, the
// `'stones'` kinds) and the picture's file name (`stone.webp`, which is the raven) stay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ravenWord, ravens } from '../src/ravenWords';
import { stoneItems } from '../src/sim/armyStars';
import { SHOP } from '../src/sim/chestShop';
import { rewardRows } from '../src/questCompleteRules';
import { spoilsOf } from '../src/sim/runSpoils';
import { PRODUCTS, contentsOf } from '../src/iapRules';
import { iconRuns } from '../src/sweepIconRules';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
/** A file's code without its comment lines. */
const code = (src: string): string =>
  src.split('\n').filter((l) => { const t = l.trim(); return !(t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')); }).join('\n');

test('the one name: a count of the draw currency is "raven" or "ravens"', () => {
  assert.equal(ravenWord(1), 'raven');
  assert.equal(ravenWord(0), 'ravens');
  assert.equal(ravenWord(12), 'ravens');
  assert.equal(ravens(1), `1 ${ravenWord(1)}`);
  assert.equal(ravens(3), `3 ${ravenWord(3)}`);
});

test('every reward label that pays the draw currency says ravens, never stones', () => {
  const said: string[] = [];
  // (a chest's reveal lines, the stash's and the shop's)
  for (const it of stoneItems(1, 5)) said.push(it.text);
  for (const c of SHOP) for (const it of stoneItems(c.stones, 0)) said.push(it.text);
  // (a quest's reward rows; a secret hero's shards are paid, and read, as ravens)
  for (const r of rewardRows({ stones: 1 }, [])) said.push(`${r.n} ${r.text}`);
  for (const r of rewardRows({ stones: 4, crowns: 10 }, []).filter((x) => x.kind === 'stones')) said.push(`${r.n} ${r.text}`);
  // (the run's end)
  for (const g of spoilsOf([{ kind: 'stone', id: 'stone', name: 'Raven', n: 2 }], 0).money.filter((x) => x.id === 'stones')) said.push(g.label);
  // (the Treasury's packs)
  for (const p of PRODUCTS.filter((x) => x.kind === 'stones')) { said.push(p.name); said.push(...contentsOf(p).slice(0, 1)); }
  assert.ok(said.length >= 12);
  for (const s of said) {
    assert.match(s, /\bravens?\b/i, s);
    assert.doesNotMatch(s, /\bstones?\b/i, s);
  }
});

test('no code writes the old word beside a count: no "stone"/"stones" pair, no sum in stones', () => {
  const bad: string[] = [];
  for (const f of files('src')) {
    if (f.replace(/\\/g, '/') === 'src/updates.ts') continue;
    const src = code(readFileSync(f, 'utf8'));
    // (the bare word picked by a count, as the chest stash's Open all tile had it: `n === 1 ? 'stone' : 'stones'`)
    if (/['"`]stone['"`]\s*:\s*['"`]stones['"`]/.test(src)) bad.push(`${f}: 'stone' : 'stones'`);
    if (/(?<!way)stone\$\{[^}]*\? *'' *: *'s'[^}]*\}/.test(src)) bad.push(`${f}: stone\${… 's'}`);
    if (/\$\{[^}]*\}\s+(summoning )?stones?\b/.test(src)) bad.push(`${f}: \${n} stones`);
  }
  assert.deepEqual(bad, []);
});

test('a sum in ravens takes the raven\'s picture, as a sum in crowns takes the crown', () => {
  assert.deepEqual(iconRuns('+3 ravens · +200 crowns', undefined, true), [{ icon: 'stone' }, { text: '+3 · ' }, { icon: 'crown' }, { text: '+200' }]);
  assert.deepEqual(iconRuns('1 raven', undefined, true), [{ icon: 'stone' }, { text: '1' }]);
  // (the word outside a sum is left alone)
  assert.deepEqual(iconRuns('The ravens return', undefined, true), [{ text: 'The ravens return' }]);
  // (the chest stash's totals tile and the top bar draw it with this picture)
  assert.match(readFileSync('src/chestStash.ts', 'utf8'), /tile\(ICONS\.stones, sum\.stones, ravenWord\(sum\.stones\)\)/);
});
