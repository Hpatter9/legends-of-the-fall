// RAVENS 4 (docs/notes/ravens-4.md): the art. The Rookery's tower on the keep map (the `sanctum` piece, by day and at dusk, its ravens
// circling), the ravens' currency icon in place of the stone's gem, and the prompts for the paintings still to come, at the file names
// stages 2 and 3 load.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { KEEP_ART, KEEP_FX } from '../src/keepMapArtData';
import { RAVEN_FLOCK, ravenFlock } from '../src/keepMapRules';
import { ALL_HEROES } from '../src/sim/units';
import { RAVEN_CLASSES } from '../src/ravenShared';
import { classOf } from '../src/sim/armyWeakness';

const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');

test('the Rookery stands on the keep map as its own render, by day and at dusk, with its ravens circling over it', () => {
  for (const n of ['sanctum', 'sanctum-dusk']) {
    assert.ok(KEEP_ART[n], `${n} packed`);
    assert.ok(existsSync(`src/art/keep-map/${n}.webp`), `${n}.webp`);
    // (a tall tower: taller than it is wide)
    assert.ok(KEEP_ART[n][3] > KEEP_ART[n][2], `${n} is a tower`);
  }
  assert.ok((KEEP_FX.sanctum ?? []).some((f) => f[0] === 'ravens'), 'its ravens are recorded for the map’s life');
  assert.match(readFileSync('tools/keep-map/blender/build.py', 'utf8'), /def g_sanctum\(\):\n    """RAVENS 4: the Rookery/);
});

test('the ravens circle round their point, beating their wings, and hold still with motion reduced', () => {
  const at = (t: number, reduced = false) => ravenFlock(t, 100, 200, reduced);
  assert.equal(at(0).length, RAVEN_FLOCK);
  for (const t of [0, 1234, 98765])
    for (const b of at(t)) {
      assert.ok(Math.hypot(b.x - 100, (b.y - 200) / 0.38) < 40, 'near its tower');
      assert.ok(b.flap >= -1 && b.flap <= 1);
    }
  assert.notDeepEqual(at(0), at(2500), 'they fly');
  assert.deepEqual(at(2500, true), at(0), 'still with motion reduced');
});

test('the ravens’ currency icon is a raven at the stone’s file names and sizes', async () => {
  for (const [f, size] of [['src/art/ui/sweep/stone.webp', 64], ['src/art/ui/buttons/stones.webp', 96]] as const) {
    const m = await sharp(f).metadata();
    assert.equal(m.width, size, f);
    assert.equal(m.height, size, f);
  }
  // (the small icon is the raven: mostly dark feathers, little of the old gem's violet)
  const { data, info } = await sharp('src/art/ui/sweep/stone.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let shown = 0;
  let violet = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < 128) continue;
    shown++;
    if (data[i + 2] > 140 && data[i] > 90 && data[i + 1] < 90) violet++;
  }
  assert.ok(shown > 400, 'a picture, not an empty square');
  assert.ok(violet / shown < 0.15, `not the purple gem (${((100 * violet) / shown).toFixed(0)}% violet)`);
  assert.ok(existsSync('tools/ravens/icon/build.py') && existsSync('art-source/ravens/raven-icon.png'), 'its render and its source kept');
});

test('every painting the ravens asked for is in, cut to the size the page draws it at', async () => {
  const strips: Record<string, [number, number]> = { 'raven-perch': [4, 1], 'raven-lift': [6, 1], 'raven-fly': [8, 1], 'raven-letter': [8, 1], 'campfire-far': [6, 1], 'seal-press': [6, 1], tokens: [13, 1], silhouettes: [13, 1.5] };
  for (const [name, [n, tall]] of Object.entries(strips)) {
    const m = await sharp(`src/art/ravens/${name}.webp`).metadata();
    assert.equal(m.width! / n * tall, m.height, `${name}: ${n} frames`);
    assert.ok(m.hasAlpha, name);
  }
  for (const f of ['letter-sealed', 'letter-fold', 'letter-paper', 'seal-broken', 'horizon']) assert.ok(existsSync(`src/art/ravens/${f}.webp`), f);
  for (const f of ['raven-fly', 'raven-perch', 'raven-letter', 'seal-press', 'letters', 'tokens', 'horizon', 'campfire-far', 'silhouettes']) assert.ok(existsSync(`art-source/ravens/${f}.png`), f);
  assert.doesNotMatch(readFileSync('docs/art-needed.md', 'utf8'), /\| 1 \| (RAVENS|ROOKERY-TOWER):/, 'neither is asked for any more');
});

test('the Rookery’s tab and the send buttons wear a raven, dark against the moon, no crystal', async () => {
  for (const name of ['tab-recruit', 'tab-recruit-lit', 'pull-1', 'pull-10']) {
    const { data, info } = await sharp(`src/art/ui/buttons/${name}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [96, 96], name);
    let dark = 0;
    let pale = 0;
    let all = 0;
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 96; x++) {
        if (Math.hypot(x - 48, y - 48) > 30) continue;
        all++;
        const v = Math.max(...data.subarray((y * 96 + x) * 4, (y * 96 + x) * 4 + 3));
        if (v < 110) dark++;
        if (v > 170) pale++;
      }
    assert.ok(dark / all > 0.25 && pale / all > 0.2, `${name}: ${(dark / all).toFixed(2)} dark on ${(pale / all).toFixed(2)} pale`);
  }
});

test('the paper our own words lie on has no writing left on it: its middle is even paper, no stroke darker than the paper round it', async () => {
  const { data, info } = await sharp('src/art/ravens/letter-paper.webp').greyscale().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number): number => data[(y * info.width + x) * info.channels];
  let dark = 0;
  let seen = 0;
  for (let y = 40; y < info.height - 60; y++)
    for (let x = 40; x < info.width - 40; x++) {
      seen++;
      if ((at(x - 9, y) + at(x + 9, y) + at(x, y - 9) + at(x, y + 9)) / 4 - at(x, y) > 22) dark++;
    }
  assert.ok(dark / seen < 0.002, `${dark} of ${seen}`);
});

test('the cutter gives every hero a token by its class, and its classes are the game’s', () => {
  const cut = readFileSync('tools/ravens/cut.py', 'utf8');
  const block = cut.slice(cut.indexOf('CLASSES = {'), cut.indexOf('}', cut.indexOf('CLASSES = {')));
  const rows = [...block.matchAll(/'(\w+)': '([\w ]+)'/g)].map((m) => [m[1], m[2].split(' ')] as const);
  assert.deepEqual(rows.map((r) => r[0]), RAVEN_CLASSES, 'in the order the page reads the strips');
  const seen = new Set<string>();
  for (const [cls, kinds] of rows)
    for (const k of kinds) {
      assert.equal(classOf(k), cls, `${k} is a ${cls}`);
      assert.ok(!seen.has(k), `${k} once`);
      seen.add(k);
    }
  assert.deepEqual([...seen].sort(), [...ALL_HEROES].sort(), 'every hero, all 70');
});
