// KEEP-MAP 5 (docs/notes/keep-map-5.md): the three buildings that were flat paintings on the map (the Hall of Heroes, the Summoning
// Sanctum, the Eidolon Shrine) are rendered with the rest of the castle, and every building looks different at every level.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { siteTop } from '../src/sim/castle';
import { ART_STAND_IN, MAP_SITES, lookOf } from '../src/sim/keepMap';
import { KEEP_ART } from '../src/keepMapArtData';

const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');
const sets = ['', '-dusk'];
/** How far apart two levels look on the map: both stood bottom-centre on one dark ground the size of the larger, at the map's one scale
 *  (so a level's growth counts, as it does on the map), shrunk eight times, the mean difference of their colours (0 to 255). */
async function apart(a: string, b: string): Promise<number> {
  const [ma, mb] = [await sharp(`src/art/keep-map/${a}.webp`).metadata(), await sharp(`src/art/keep-map/${b}.webp`).metadata()];
  const W = Math.max(ma.width!, mb.width!);
  const H = Math.max(ma.height!, mb.height!);
  const background = { r: 51, g: 64, b: 44, alpha: 1 };
  const grid = async (n: string, m: typeof ma) => {
    const laid = await sharp({ create: { width: W, height: H, channels: 4, background } })
      .composite([{ input: `src/art/keep-map/${n}.webp`, left: Math.floor((W - m.width!) / 2), top: H - m.height! }])
      .png()
      .toBuffer();
    return sharp(laid).removeAlpha().resize(Math.max(1, Math.floor(W / 8)), Math.max(1, Math.floor(H / 8)), { kernel: 'linear' }).raw().toBuffer();
  };
  const [x, y] = [await grid(a, ma), await grid(b, mb)];
  let d = 0;
  for (let i = 0; i < x.length; i++) d += Math.abs(x[i] - y[i]);
  return d / x.length;
}
/** The least two levels in a row may look apart, by day and at dusk (the dusk pictures are darker, so their steps measure smaller: the
 *  Chapel's, plainly different, about 8.7). Before KEEP-MAP 5 the Barracks' levels 4 and 5 measured about 7 by day and the Mage Tower's
 *  every step about 8 (its levels told apart by height alone), 4 to 6 at dusk. */
const LEVEL_APART: Record<string, number> = { '': 9, '-dusk': 6 };
const pic = (n: string) => readFileSync(`src/art/keep-map/${n}.webp`);
const hash = (n: string) => createHash('sha1').update(pic(n)).digest('hex');

test('the three gate buildings have renders of their own, by day and at dusk, and the map draws no painting for them', () => {
  for (const n of ['heroes-hall', 'sanctum', 'b-shrine-0'])
    for (const sfx of sets) {
      const box = KEEP_ART[n + sfx];
      assert.ok(box && box[2] > 40 && box[3] > 40, `${n + sfx} rendered`);
      assert.ok(existsSync(`src/art/keep-map/${n + sfx}.webp`), `${n + sfx}.webp`);
    }
  assert.deepEqual(ART_STAND_IN, {}, 'no building borrows another building’s look');
  const view = readFileSync('src/keepMapView.ts', 'utf8');
  assert.ok(!/gateArtUrl|gatePainting|GATE_ON_MAP/.test(view), 'the map draws no flat painting');
  assert.match(view, /this\.piece\('sanctum', x, y\)/);
  assert.match(view, /this\.piece\('heroes-hall', HALL_AT\[0\], HALL_AT\[1\]\)/);
});

test('every building on the map has a distinct look at every level, by day and at dusk', async () => {
  const steps: string[] = [];
  for (const id of MAP_SITES) {
    const top = siteTop(id);
    const looks = Array.from({ length: top }, (_, k) => lookOf(k + 1, top));
    assert.equal(new Set(looks).size, top, `${id}: one look a level`);
    for (const sfx of sets) {
      const names = looks.map((k) => `b-${id}-${k}${sfx}`);
      for (const n of names) assert.ok(KEEP_ART[n] && existsSync(`src/art/keep-map/${n}.webp`), `${n} rendered`);
      assert.equal(new Set(names.map(hash)).size, top, `${id}${sfx}: no two levels share a picture`);
      // (and each level looks clearly unlike the one before, not the same picture a few pixels changed)
      for (let k = 1; k < top; k++) {
        const d = await apart(names[k - 1], names[k]);
        steps.push(`${names[k]} ${d.toFixed(1)}`);
        assert.ok(d >= LEVEL_APART[sfx], `${names[k]} looks too like ${names[k - 1]} (${d.toFixed(1)})`);
      }
    }
  }
  if (process.env.KEEP_STEPS) console.log(steps.join('\n'));
});
