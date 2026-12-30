// HEAVY-SHOTS (docs/notes/heavy-shots.md): each hero with a gun or a spell to throw has a shot with a weight of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UNITS } from '../src/sim/units';
import { BRUSH_TIME, BURST_STANDS, brushMissile, CLIP_CELLS, MISSILE_SIZE } from '../src/render/brushFxRules';
import { missileOf } from '../src/render/fxRules';
import { HEAVY_SHOOTERS, heavyShot } from '../src/render/heavyShotRules';

const shooters = Object.values(UNITS).filter((d) => d.side === 'hero' && d.shot && d.shot !== 'arrow' && d.shot !== 'bone' && d.id !== 'sentry');

test('every hero with a gun or a spell to throw has a great shot, and no one else', () => {
  assert.deepEqual([...HEAVY_SHOOTERS].sort(), shooters.map((d) => d.id).sort());
  for (const d of shooters) {
    const h = heavyShot(d.id, d.shot)!;
    for (const p of [h.cast, h.fly, h.shed, h.land, h.also]) if (p) assert.ok(p.clip in CLIP_CELLS && p.size > 0 && p.size <= 1.6, `${d.id} ${p.clip}`);
    assert.ok(BRUSH_TIME[h.land.clip].ms <= 900 && h.stop <= 34, d.id);
    if (BURST_STANDS.has(h.land.clip)) assert.equal(h.land.at, 'feet', d.id);
  }
});

test('a shot that is not the hero’s own keeps its look', () => {
  assert.equal(heavyShot('siegeBot', 'fire'), undefined);
  assert.equal(heavyShot('knight', undefined), undefined);
  assert.equal(heavyShot('archer', 'arrow'), undefined);
});

test('the cannon, the long shot and the comet are three different things, seen and heard', () => {
  const three = [heavyShot('siegeBot', 'bullet')!, heavyShot('gunslinger', 'bullet')!, heavyShot('wizard', 'fire')!];
  for (const part of ['cast', 'fly', 'land'] as const) assert.equal(new Set(three.map((h) => h[part]!.clip)).size, 3, part);
  assert.equal(new Set(three.map((h) => JSON.stringify(h.leaves))).size, 3);
  // (the only ones that stop the fight a moment, and they drive back furthest)
  assert.deepEqual(HEAVY_SHOOTERS.filter((k) => heavyShot(k, UNITS[k].shot)!.stop > 0).sort(), ['gunslinger', 'siegeBot', 'wizard']);
});

test('a spell thrown is larger than its element’s everyday missile', () => {
  for (const d of shooters) {
    const h = heavyShot(d.id, d.shot)!, was = brushMissile(missileOf(d.shot!, d.name));
    if (was === h.fly.clip) assert.ok(h.fly.size > (MISSILE_SIZE[was] ?? 0.72), d.id);
  }
});

test('the sheet plays offline', () => {
  assert.match(readFileSync('build.mjs', 'utf8'), /for \(const f of \['heavy\.webp', 'heavy-half\.webp'\]\)[^]{0,120}SPELL_ART_FILES\.push\(`fx\/brush\/\$\{f\}`\);/);
});
