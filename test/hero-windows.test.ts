// HERO-WINDOWS (docs/notes/hero-windows.md): the Heroes tab as stained-glass windows: every hero has its glass, no window shows where a painting
// cuts its figure off or a hero's face against the stone, the pages, the ranks, the lighting, and that nothing the Hero Field did is lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ARCH, ARCH_OFF, COLS, HEAD_PX, HOLE_ASPECT, LIGHT, PIPS_PX, SORTS, WORDS_PX, cropOf, fillOrder, lightAt, pageLay, panesOf, rankLook, rgbOf, windowOrder,
} from '../src/heroWindowRules';
import { WINDOW_DATA } from '../src/heroWindowsData';
import { faceBox } from '../src/heroFaceRules';
import { ALL_HEROES } from '../src/sim/units';
import { BACK_LAYERS } from '../src/backRules';

const WINDOWS = ALL_HEROES.flatMap((k) => [0, 1].map((awake) => ({ key: `${k}${awake ? '-awakened' : ''}`, face: faceBox(k, awake)! })));
// (the Heroes page at the three phones: between the top bar and the tabs)
const PHONES: [number, number][] = [[393, 700], [360, 628], [412, 763]];

test('every hero has a window for its painting and its awakened one: its leading, its colours and its places', () => {
  for (const { key, face } of WINDOWS) {
    const d = WINDOW_DATA[key];
    assert.ok(d && face, key);
    assert.ok(existsSync(`src/art/hero-windows/${key}.webp`), `${key}: no leading (python3 tools/hero-windows/leads.py)`);
    assert.equal(d.glass.length, 3, key);
    for (const c of d.glass) assert.ok(rgbOf(c).every((v) => v >= 0 && v <= 1), `${key}: ${c}`);
    assert.ok(d.box[0] < d.box[2] && d.box[1] < d.box[3], key);
  }
  assert.equal(Object.keys(WINDOW_DATA).length, WINDOWS.length, 'and none for a hero that is not');
});

test('no window shows the side where a painting cuts its figure off, or puts a face against the stone', () => {
  let cut = 0;
  for (const { key, face } of WINDOWS) for (const tall of [false, true]) {
    const d = WINDOW_DATA[key];
    const [x, y, w, h] = cropOf(key, face, tall);
    const at = (face[0] - x) / w;
    assert.ok(at > 0.2 && at < 0.8, `${key}${tall ? ' tall' : ''}: its face at ${at.toFixed(2)} across`);
    const down = (face[1] - y) / h;
    assert.ok(down > 0.15 && down < 0.72, `${key}${tall ? ' tall' : ''}: its face at ${down.toFixed(2)} down`);
    assert.ok(Math.abs((h * d.size[1]) / (w * d.size[0]) - HOLE_ASPECT) < 1e-6, `${key}: never stretched`);
    // (one side at a time: a figure cut on both has the side nearer its face kept out)
    if (d.cut === 'r' || d.cut === 'lr') assert.ok(x + w <= d.box[2] + 1e-6, `${key}${tall ? ' tall' : ''}: its cut side shows`), cut++;
    else if (d.cut === 'l') assert.ok(x >= d.box[0] - 1e-6, `${key}${tall ? ' tall' : ''}: its cut side shows`), cut++;
  }
  assert.ok(cut > 10, `${cut} looked at`);
});

test('no glass is olive: no yellow gone green', () => {
  for (const { key } of WINDOWS) {
    if (WINDOW_DATA[key].whole) continue;
    const [r, g, b] = rgbOf(WINDOW_DATA[key].glass[1]);
    const most = Math.max(r, g, b);
    const olive = most === g && r > b && r / g > 0.75 && (most - b) / most > 0.35;
    assert.ok(!olive, `${key}: ${WINDOW_DATA[key].glass[1]}`);
  }
});

test('the panes round a hero are the same every time, open from the head, and cover the window', () => {
  for (const tall of [false, true]) {
    const p = panesOf('knight', tall);
    assert.deepEqual(panesOf('knight', tall), p);
    assert.notDeepEqual(panesOf('cleric', tall), p);
    assert.ok(p.length > 20 && p.length <= 56, `${p.length}`);
    const o = fillOrder(p, 'knight', 45, 64);
    assert.ok(o.every((v) => v >= 0 && v <= 1));
    assert.equal(Math.min(...o), 0, 'the head first');
  }
});

test('the windows are three across at the three phones, whole, with a finger\'s room, faces never stretched', () => {
  assert.equal(COLS, 3);
  for (const [vw, vh] of PHONES) {
    const L = pageLay(vw, vh - HEAD_PX - PIPS_PX);
    assert.ok(L.rows === 3 && L.per === 9, `${vw}: ${L.rows} rows`);
    assert.ok((ARCH.foot - ARCH_OFF) * L.s + WORDS_PX <= L.row + 0.5, `${vw}: a window and its words in their row`);
    assert.ok(L.w <= L.cell + 0.01 && L.kx >= 1 && L.kx <= 1.06, `${vw}`);
    assert.ok(L.cell >= 44 && L.row >= 44);
  }
});

test('the order: the owned first, sorted as asked, then those still to answer; the chips show the ready and the waiting alone', () => {
  const by = { power: (k: string) => ({ a: 1, b: 9, c: 5 })[k] ?? 0, cls: (k: string) => ({ a: 'Blade', b: 'Warden', c: 'Blade' })[k] ?? '', name: (k: string) => ({ a: 'Zed', b: 'Ann', c: 'Moe' })[k] ?? k, ready: (k: string) => k === 'c' };
  const go = (show: 'all' | 'rise' | 'wait', sort: (typeof SORTS)[number]) => windowOrder(['a', 'b', 'c'], ['y', 'x'], show, sort, by);
  assert.deepEqual(go('all', 'strength'), ['b', 'c', 'a', 'y', 'x']);
  assert.deepEqual(go('all', 'name'), ['b', 'c', 'a', 'y', 'x']);
  assert.deepEqual(go('all', 'class'), ['c', 'a', 'b', 'y', 'x']);
  assert.deepEqual(go('rise', 'strength'), ['c']);
  assert.deepEqual(go('wait', 'strength'), ['y', 'x']);
});

test('each rank\'s window is brighter than the last, its metal its own; awakened, white gold with rays', () => {
  const looks = [0, 1, 2, 3, 4].map((r) => rankLook(r, 0)).concat(rankLook(4, 1));
  for (let i = 1; i < looks.length; i++) assert.ok(looks[i].light > looks[i - 1].light, looks[i].name);
  assert.equal(new Set(looks.map((l) => l.name)).size, looks.length);
  assert.equal(looks[0].rim, null, 'no rank: the bare stone');
  assert.ok(looks[5].rays && !looks[4].rays);
});

test('a window lit: the raven waits and goes, the panes fill, the light rests; with motion reduced, one fade', () => {
  assert.equal(lightAt(0, false).phase, 'hold');
  assert.equal(lightAt(LIGHT.hold + 1, false).phase, 'wing');
  assert.equal(lightAt(LIGHT.hold + LIGHT.wing + 1, false).phase, 'fill');
  const all = LIGHT.hold + LIGHT.wing + LIGHT.fill + LIGHT.rest;
  assert.equal(lightAt(all - 1, false).phase, 'rest');
  assert.equal(lightAt(all + 1, false).phase, 'done');
  assert.ok(all < 4500, 'never long to wait');
  assert.equal(lightAt(10, true).phase, 'fade');
  assert.equal(lightAt(LIGHT.fade + 1, true).phase, 'done');
});

test('its light stays in the glass: the filling and the band of a rank taken are cut to the opening, and never lie over the card', () => {
  const page = readFileSync('src/heroWindows.ts', 'utf8');
  assert.equal(page.match(/ clipHole\(/g)?.length, 3, 'its own line, the filling and the band');
  assert.match(page, /g\.rect\(0, 0, this\.vw, this\.candleFoot\(c\.page\)\)/);
  // (both of a hero's windows take a new rank, the small one behind the tall one too)
  assert.match(page, /for \(const c of this\.cells\) if \(c\.kind === p\.kind\) this\.paintCell\(c\);/);
});

test('all the Hero Field did is here: the sheet, the next step, the letters, the Rookery; and the talents, alight with points to spend', () => {
  const page = readFileSync('src/heroWindows.ts', 'utf8');
  for (const hook of ['onPick', 'onRise', 'onTalents', 'onRecruit']) assert.match(page, new RegExp(`this\\.hooks\\.${hook}\\(`), hook);
  assert.match(page, /Your ravens plead with/);
  assert.match(page, /lettersBlock\(w\.letters\)/);
  assert.match(page, /hwTalents\$\{points \? ' lit' : ''\}/);
  const css = readFileSync('src/heroWindows.css', 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.hwCard \.omFoot \.hwTalents\.lit \{ animation: none/);
  // (the tall window over the page's bar, so Back is never under it)
  assert.match(css, /\.hwTall \{ position: absolute; z-index: 2;/);
  assert.match(css, /\.hwHead \{ position: absolute; z-index: 1;/);
  assert.ok(BACK_LAYERS.some((l) => l.sel === '.hwTall:not([hidden])' && l.act?.includes('.hwBack')), 'the phone\'s own Back closes it');
  assert.match(readFileSync('src/home.ts', 'utf8'), /onTalents: \(kind\) => this\.openSheet\(kind, 'talents'\)/);
});

test('the Hero Field is gone: its code, its plain and its files in the build', () => {
  for (const f of ['src/heroField.ts', 'src/heroField.css', 'src/heroFieldRules.ts', 'src/art/hero-field']) assert.ok(!existsSync(f), f);
  assert.doesNotMatch(readFileSync('build.mjs', 'utf8'), /hero-field\/|heroField/);
  // (the owner's painting of it is kept)
  assert.ok(existsSync('art-source/hero-field/field.png'));
});
