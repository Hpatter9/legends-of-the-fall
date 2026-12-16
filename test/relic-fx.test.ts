// RELIC-FX (docs/notes/relic-fx.md; the owner: "Make them visually interesting and animated wherever possible."): the relics' rarity frames
// loop without a seam at a few pictures a second (twice as slow on the saver, still for reduced motion), the atlases are the size the
// manifest says, and every moment has a plan that ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_FRAMES,
  FRAME_INSET,
  LOOP,
  MOMENT_KINDS,
  RARITIES,
  STILL,
  WINDOW,
  colAt,
  loopOf,
  momentPlan,
  rankLayers,
  relicCss,
  stripKeyframes,
  type RelicFxManifest,
} from '../src/relicFxRules';

const manifest = JSON.parse(readFileSync('src/art/fx/relic/relic.json', 'utf8')) as RelicFxManifest;

/** A WebP's canvas size, read from its header (VP8X, VP8L or VP8). */
function webpSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

test('the atlases are the manifest\'s size: a row a strip, a cell a picture', () => {
  const f = webpSize('src/art/fx/relic/frames.webp');
  assert.deepEqual(f, { w: manifest.cell * manifest.frames.cols, h: manifest.cell * RARITIES.length });
  const m = webpSize('src/art/fx/relic/moments.webp');
  assert.deepEqual(m, { w: manifest.cell * manifest.moments.cols, h: manifest.cell * Object.keys(manifest.moments.strips).length });
  for (const r of RARITIES) assert.ok(manifest.frames.strips[r], r);
  for (const [s, [, n]] of Object.entries(manifest.moments.strips)) assert.equal(DEFAULT_FRAMES[s as keyof typeof DEFAULT_FRAMES], n, s);
});

test('a frame stands out round its element so the window lies over it', () => {
  assert.ok(Math.abs((1 + 2 * FRAME_INSET) * WINDOW - 1) < 1e-9);
});

test('each frame loops at a few pictures a second, under COOL-RUN\'s caps, and twice as slow on the saver', () => {
  for (const r of RARITIES) {
    const n = manifest.frames.strips[r][1];
    const l = loopOf(r, n, false);
    const s = loopOf(r, n, true);
    assert.ok(1000 / l.ms <= 12 && 1000 / l.ms >= 6, `${r} steps ${1000 / l.ms} a second`);
    assert.equal(s.ms, l.ms * 2);
    assert.equal(l.run, n * l.ms);
    assert.ok(STILL[r] >= 0 && STILL[r] < n);
  }
  // (the Common's glint comes now and then: its loop rests far longer than it runs)
  assert.ok(LOOP.common.rest > loopOf('common', 16, false).run * 2);
});

test('a loop steps past its last picture to the first again, so it has no seam', () => {
  // (16 pictures in a row of 16: the 17th place is one picture beyond the last, shown as the first as the loop begins again)
  assert.equal(colAt(16, 16), (16 / 15) * 100);
  assert.match(stripKeyframes('x', 16, 16), /to\{background-position-x:106\.667%\}/);
  const rest = stripKeyframes('y', 16, 16, 0.3);
  assert.match(rest, /steps\(16,end\)/);
  assert.match(rest, /30\.01%,100%\{background-position-x:0%\}/);
});

test('the stylesheet draws every rarity, a saver loop for each, and a still picture for reduced motion', () => {
  const css = relicCss(manifest, 'f.webp', 'm.webp');
  for (const r of RARITIES) {
    assert.match(css, new RegExp(`\\.rfFrame\\.rf-${r}\\{`));
    assert.match(css, new RegExp(`\\.rfSaver \\.rfFrame\\.rf-${r}\\{`));
    assert.match(css, new RegExp(`prefers-reduced-motion: reduce\\)\\{\\.rfFrame\\.rf-${r},`));
  }
  for (const s of Object.keys(manifest.moments.strips)) assert.match(css, new RegExp(`@keyframes rfm-${s}\\{`));
});

test('every moment has layers and ends; an unlock reveals the colours under its light', () => {
  for (const k of MOMENT_KINDS) {
    const p = momentPlan(k, { rarity: 'epic' });
    assert.ok(p.layers.length > 0, k);
    assert.ok(p.total > 0 && p.total < 2500, `${k} lasts ${p.total} ms`);
    assert.equal(p.tint, '#b77bff');
  }
  const u = momentPlan('unlock');
  assert.ok(u.revealAt !== null && u.revealAt > 0 && u.revealAt < u.total);
  assert.equal(momentPlan('set').revealAt, null);
  // (the Unique's round frame takes the round pulse; every other the square one)
  assert.equal(momentPlan('set', { rarity: 'unique' }).layers[0].strip, 'ring');
  assert.equal(momentPlan('set', { rarity: 'rare' }).layers[0].strip, 'pulse');
  // (RELIC-PULSE: no moment plays in a fight any more: the fight's trigger and the Uniques' ripple, wisp and flare are gone, and the atlas
  // holds only the four strips still played)
  assert.deepEqual([...MOMENT_KINDS], ['set', 'rankUp', 'unlock']);
  assert.deepEqual(Object.keys(manifest.moments.strips), ['pulse', 'ring', 'burst', 'crack']);
});

test('a rank-up\'s burst grows with the rank, I to V', () => {
  const size = (r: number) => Math.max(...rankLayers(r).map((l) => l.scale));
  for (let r = 1; r < 5; r++) assert.ok(size(r + 1) > size(r), `rank ${r + 1}`);
  assert.equal(rankLayers(1).length, 1);
  assert.equal(rankLayers(5).length, 3);
  assert.deepEqual(rankLayers(9), rankLayers(5));
});

test('a reduced-motion moment is a still picture, briefly, and an unlock still reveals', () => {
  const p = momentPlan('rankUp', { rank: 5, reduced: true });
  assert.equal(p.still, true);
  assert.ok(p.total <= 1000);
  assert.equal(momentPlan('unlock', { reduced: true }).revealAt, 0);
});
