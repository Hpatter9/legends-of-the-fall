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

test('every painting still to come has its prompt, at the file names stages 2 and 3 load, and a row on the art list', () => {
  const prompts = readFileSync('docs/notes/ravens-art-prompts.md', 'utf8');
  const list = readFileSync('docs/art-needed.md', 'utf8');
  // (the design note's names, and the three this stage adds)
  for (const f of ['raven-fly.webp', 'raven-perch.webp', 'raven-letter.webp', 'seal-king.webp', 'letter-sealed.webp', 'letter-open.webp',
    'tokens/<kind>.webp', 'horizon.webp', 'campfire-far.webp', 'seal-press.webp', 'silhouettes/<class>.webp', 'rookery.webp'])
    assert.ok(prompts.includes(f), `${f} named`);
  const outs = [...prompts.matchAll(/Output\s+(art-source\/ravens\/[\w-]+\.png)/g)].map((m) => m[1]);
  // (the tenth, the Rookery's inside, is ROOKERY-TOWER's layered room now: `rookery-tower-art-prompts.md`)
  assert.equal(outs.length, 9, 'nine paintings');
  const copied = [...list.matchAll(/Output\s+(art-source\/ravens\/[\w-]+\.png)/g)].map((m) => m[1]);
  for (const o of outs) assert.ok(copied.includes(o), `${o}'s prompt copied into the art list`);
  assert.match(list, /\| 1 \| RAVENS: [^\n]+\| `art\/ravens` \|/);
  // (each prompt one fenced block)
  assert.equal((prompts.match(/^```$/gm) ?? []).length, 18);
});

test('the cutter gives every hero a token by its class, and its classes are the game’s', () => {
  const cut = readFileSync('tools/ravens/cut.py', 'utf8');
  const block = cut.slice(cut.indexOf('CLASSES = {'), cut.indexOf('}', cut.indexOf('CLASSES = {')));
  const rows = [...block.matchAll(/'(\w+)': '([\w ]+)'/g)].map((m) => [m[1], m[2].split(' ')] as const);
  assert.equal(rows.length, 13);
  const seen = new Set<string>();
  for (const [cls, kinds] of rows)
    for (const k of kinds) {
      assert.equal(classOf(k), cls, `${k} is a ${cls}`);
      assert.ok(!seen.has(k), `${k} once`);
      seen.add(k);
    }
  assert.deepEqual([...seen].sort(), [...ALL_HEROES].sort(), 'every hero, all 70');
});
