// Pack the two painted masters into one small, padded sheet. The impact and flight share a
// constant foot across frames. Align each spark on its star before it fans to the right.
import sharp from 'sharp';

const cell = 160;
const layers = [];
async function row(row, file, xs, top, bottom, shifts = []) {
  for (let i = 0; i < 4; i++) {
    const width = xs[i+1] - xs[i];
    const left = xs[i];
    const image = sharp('art-source/battle-effects/' + file + '.png');
    const w = file === 'critical-cut' ? 444 : 314;
    const k = (cell - 8) / w;
    const buffer = await image.extract({ left, top, width, height: bottom - top })
      .resize(Math.round(k * width), Math.round(k * (bottom - top)), { fit: 'fill' }).png().toBuffer();
    layers.push({ input: buffer, left: i * cell + 4 + (shifts[i] ?? 0), top: row * cell + 4 });
  }
}
const meteor = [0, 314, 627, 941, 1254];
const slash = [0, 444, 887, 1331, 1774];
for (let i = 0; i < 4; i++) await row(i, 'meteor-swarm', meteor, meteor[i], meteor[i+1]);
await row(4, 'critical-cut', slash, 0, 436);
await row(5, 'critical-cut', [60, 445, 900, 1331, 1774], 447, 887, [-1, -2, 4, 0]);
await sharp({ create: { width: 4 * cell, height: 6 * cell, channels: 4, background: '#00000000' } })
  .composite(layers).webp({ quality: 94, alphaQuality: 95 }).toFile('src/art/fx/painted-battle.webp');
