// OWNER-LIST D (docs/notes/owner-list-d-2.md): faults the owner saw while playing. Item 1: "Ravens are called stones when gained from a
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

// Item 2: "Too much screen shake. Maybe remove it completely to see how it feels." Every shake asks one switch (`SCREEN_SHAKE`, off).
import { SCREEN_SHAKE, SHAKE_GAIN, fadeTrauma, screenShakes, shakeBy, shakeOf, traumaFor } from '../src/render/juiceRules';
import { frame } from '../src/render/cineShots';

test('the screen shake is off, behind one switch, and nothing else of a blow is', () => {
  assert.equal(SCREEN_SHAKE, false);
  // (off: no picture is moved, however hard the blow)
  assert.equal(screenShakes(), false);
  assert.equal(shakeBy(shakeOf(1)), 0);
  assert.equal(shakeBy(shakeOf(traumaFor(1, true, true))), 0);
  // (on, it is what it was, times the gain; and the screen kept still stays still)
  assert.equal(screenShakes(false, true), true);
  assert.equal(shakeBy(shakeOf(1), false, true), 14 * SHAKE_GAIN);
  assert.equal(shakeBy(shakeOf(1), true, true), 0);
  // (the trauma is still counted and still fades, so what is timed beside a shake keeps its time)
  assert.ok(traumaFor(0.5, true) > 0.5);
  assert.ok(fadeTrauma(1, 0.25) < 1 && fadeTrauma(1, 0.25) > 0);
});

test('a film\'s shaking camera holds still with the switch off; its other moves are as they were', () => {
  const base = { x: 100, y: 100, zoom: 1 };
  for (const t of [0.1, 0.37, 1.2]) {
    const f = frame('wide', 'shake', base, null, t, 3);
    assert.equal(f.jx, 0);
    assert.equal(f.jy, 0);
  }
  assert.notDeepEqual(frame('wide', 'pushIn', base, null, 0.2, 3), frame('wide', 'pushIn', base, null, 2.5, 3));
});

test('every place that shakes a picture asks the one switch', () => {
  const read = (f: string) => readFileSync(f, 'utf8');
  // (the fight's board: the trauma's shake and the directed thud)
  assert.match(read('src/render/fx.ts'), /shakeBy\(shakeOf\(this\.trauma\), this\.calm\(\)\)/);
  assert.match(read('src/render/fx.ts'), /this\.thudLeft > 0 && !this\.still && screenShakes\(this\.calm\(\)\)/);
  // (the only reader of the fight's shake is the board's place)
  const users = files('src').filter((f) => /\.shakeX\b/.test(code(read(f)))).map((f) => f.replace(/\\/g, '/')).sort();
  assert.deepEqual(users, ['src/main.ts', 'src/render/fx.ts']);
  // (an Eidolon's call, and the films, pixel and painted)
  assert.match(read('src/eidolonCall.ts'), /if \(!screenShakes\(this\.reduced \|\| !settings\(\)\.shake\)\) return;\n\s+L\.style\.setProperty\('--shk'/);
  for (const f of ['src/render/sceneView.ts', 'src/render/paintedView.ts']) {
    const src = read(f);
    assert.match(src, /if \(screenShakes\(calm\(\)\)\) \{\n\s+if \(fx\.includes\('shake'\)/, f);
    // (no shake or rumble outside that block)
    assert.equal(src.split("fx.includes('shake')").length, 2, f);
    assert.equal(src.split("fx.includes('rumble')").length, 2, f);
  }
  // (no stylesheet shakes a whole page or board but the call's own layer, which the switch gates)
  const css = readdirSync('src').filter((f) => f.endsWith('.css')).map((f) => read(join('src', f))).join('\n') + read('src/index.html');
  const shaken = [...css.matchAll(/([^\n{}]*)\{[^{}]*animation:[^;{}]*[sS]hake/g)].map((m) => m[1].trim());
  assert.deepEqual(shaken.sort(), ['.chestPic.shaking', '.ecBoard.shake', '.rfGhost.refused .rfGhostStones']);
});

// Item 3: "The ice shimmers too fast on the ice dragon attack." Nivra's glassy ice holds each frame of its glint longer.
import { ICEFLOOR, ICE_GLINT_MS, ICE_GLINT_WAS, iceFrame } from '../src/eidolonEpicRules';

test('Nivra\'s ice glitters at about two fifths of its old rate, and never strobes', () => {
  assert.equal(ICE_GLINT_WAS, 110);
  const share = ICE_GLINT_WAS / ICE_GLINT_MS;
  assert.ok(share >= 1 / 3 && share <= 1 / 2, `the new rate is ${share.toFixed(2)} of the old`);
  // (no more than four frames a second: a glitter, not a flicker)
  assert.ok(1000 / ICE_GLINT_MS <= 4);
  // (a tile's glint: each frame of the loop held `ICE_GLINT_MS`, the eight in order, a whole crossing in eight of them)
  const at = 1000, melt = 60000;
  const changes: number[] = [];
  let last = -1;
  for (let t = at + 280; t < at + 280 + ICE_GLINT_MS * 16; t += 5) {
    const f = iceFrame(t, at, melt, 0);
    assert.ok(f >= 4 && f <= 11);
    if (f !== last) { changes.push(t); if (last >= 0) assert.equal(f, 4 + ((last - 4 + 1) % 8)); last = f; }
  }
  assert.equal(changes.length, 16);
  for (let i = 1; i < changes.length; i++) assert.ok(Math.abs(changes[i] - changes[i - 1] - ICE_GLINT_MS) <= 5);
  // (the band lies over the field as it did: the next tile out is the same part of a frame behind, 90 ms of the old loop)
  const lag = (phase: number) => { for (let t = at + 280; ; t += 1) if (iceFrame(t, at, melt, phase) !== iceFrame(at + 280, at, melt, phase)) return t - at - 280; };
  assert.ok(Math.abs(lag(0) - lag(90) - (90 / ICE_GLINT_WAS) * ICE_GLINT_MS) <= 2);
  // (the freezing on and the melting off are as they were)
  assert.deepEqual([0, 70, 140, 210].map((o) => iceFrame(at + o, at, melt, 0)), [0, 1, 2, 3]);
  assert.deepEqual([0, 250, 500, 750, 1000].map((s) => iceFrame(melt + s, at, melt, 0)), [12, 13, 14, 15, -1]);
  assert.equal(ICEFLOOR.n, 16);
});
