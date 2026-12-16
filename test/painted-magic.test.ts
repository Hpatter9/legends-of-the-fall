import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { BODY } from '../src/render/onFighterRules';
import { chainStep, frostWave, MAGIC_ROWS, MAGIC_SPELL, magicTiming, orbHit } from '../src/render/paintedMagicRules';
import { missileOf } from '../src/render/fxRules';

test('painted magic has four padded frames per row, within a 2.25 MiB decoded texture', () => {
  const atlas = readFileSync('src/art/fx/painted-magic.webp');
  assert.equal(atlas.toString('ascii', 12, 16), 'VP8X');
  assert.ok(atlas[20] & 16, 'WebP alpha flag');
  assert.equal(atlas.readUIntLE(24, 3) + 1, 4 * 128);
  assert.equal(atlas.readUIntLE(27, 3) + 1, MAGIC_ROWS.length * 128);
  assert.equal(new Set(MAGIC_ROWS).size, 9);
  for (const hit of Object.values(MAGIC_SPELL)) assert.ok(MAGIC_ROWS.includes(hit.shape));
});

test('painted effects clear the upper edge and Smite keeps its impact under the halo', async () => {
  // Load the native decoder outside the test bundle. Inspect the packed pixels, including
  // the first few rows INSIDE the gutter where the old sun shaft had a hard cut.
  const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');
  for (const [sheet, cell] of [['magic', 128], ['battle', 160]] as const) {
    const { data, info } = await sharp('src/art/fx/painted-' + sheet + '.webp')
      .extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
    for (let top = 0; top < info.height; top += cell) {
      const edge = data.subarray(top * info.width, (top + 6) * info.width);
      assert.ok(edge.every(a => a < 128), sheet + ' touches the top of row ' + top / cell);
    }
    if (sheet !== 'magic') continue;
    const top = MAGIC_ROWS.indexOf('sun') * cell;
    for (let x = 0; x < info.width; x += cell) {
      for (let y = 0; y < 12; y++) {
        const start = (top + y) * info.width + x;
        assert.ok(data.subarray(start, start + cell).every(a => a < 32), 'keep clear sky above the star');
      }
      const foot = (top + Math.round(cell * 0.86)) * info.width + x + cell / 2;
      assert.ok(data.subarray(foot - 3, foot + 4).some(a => a > 160), 'keep the impact on target');
    }
  }
});

test('a frost wave grows outwards and the battery saver drops just the corner shards', () => {
  const wave = (still: boolean, saver: boolean) =>
    [2, 1, 2, 1, 0, 1, 2, 1, 2].flatMap(distance => frostWave(distance, still, saver) ?? []);
  const normal = wave(false, false);
  assert.deepEqual(normal.map(p => p.delay), [136, 68, 136, 68, 0, 68, 136, 68, 136]);
  assert.ok(normal[0].width < normal[1].width && normal[1].width < normal[4].width);
  assert.deepEqual(wave(false, true), normal.filter(p => p.delay <= 68));
  for (const saver of [true, false]) assert.deepEqual(wave(true, saver), [normal[4]]);
});

test('magic keeps its contact brief and reduced motion never draws the flash over a body', () => {
  for (const { ms } of [...Object.values(MAGIC_SPELL), { ms: 310 }, { ms: 610 }]) {
    const { flash, tail } = magicTiming(ms, false);
    assert.ok(flash > 0 && flash <= BODY.FLASH_MS);
    assert.equal(flash + tail, ms);
    assert.deepEqual(magicTiming(ms, true), { flash: 0, tail: Math.min(ms, 360) });
  }
});

test('orb impacts follow the missile, without changing bullets, bones, arrows or leaf shots', () => {
  const fire = missileOf('fire', 'Fire Wizard');
  assert.equal(orbHit(fire, 0.3, false)?.shape, 'flame');
  assert.ok(orbHit(fire, 0.3, true)!.width < orbHit(fire, 0.3, false)!.width);
  assert.deepEqual(orbHit(fire, 1, false), orbHit(fire, 5, false));
  assert.equal(orbHit(missileOf('bolt', 'Gorgon'), 0.1, false)?.shape, 'venom');
  assert.equal(orbHit(missileOf('bolt', 'Lightning Mage'), 0.1, false)?.shape, 'spark');
  assert.equal(orbHit(missileOf('curse', 'Shaman'), 0.1, false)?.shape, 'rift');
  assert.equal(orbHit(missileOf('holy', 'Cleric'), 0.1, false)?.shape, 'sun');
  for (const shot of ['bullet', 'arrow', 'bone', 'leaf'] as const)
    assert.equal(orbHit(missileOf(shot, ''), 0.3, false), undefined);
});

test('a chain has one cloud, then diminishing sparks in contact order', () => {
  const hits = [0, 1, 2, 3, 4].map(n => chainStep(n, false));
  assert.deepEqual(hits.map(s => s.hit.shape), ['bolt', 'spark', 'spark', 'spark', 'spark']);
  assert.deepEqual(hits.map(s => s.delay), [0, 80, 160, 240, 320]);
  for (let n = 1; n < hits.length; n++) {
    assert.ok(hits[n].arcDelay > hits[n - 1].delay && hits[n].arcDelay < hits[n].delay);
    assert.ok(hits[n].hit.width < hits[n - 1].hit.width);
    assert.equal(chainStep(n, true).delay, 0);
    assert.equal(chainStep(n, true).arcDelay, 0);
  }
});
