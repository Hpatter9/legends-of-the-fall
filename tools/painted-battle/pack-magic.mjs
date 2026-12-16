// Pack the painted masters in MAGIC_ROWS order. Leave transparent gutters on every side.
import sharp from 'sharp';

const cell = 128;
const columns = [0, 314, 627, 941, 1254];
const wide = [0, 444, 887, 1331, 1774];
const layers = [];
async function row(dest, file, xs, top, bottom) {
  for (let col = 0; col < 4; col++) {
    const i = col % (xs.length - 1);
    const left = xs[i], width = xs[i + 1] - left, height = bottom - top;
    const y = top + Math.floor(col / (xs.length - 1)) * height;
    const input = await sharp('art-source/battle-effects/' + file + '.png')
      .extract({ left, top: y, width, height })
      .resize(cell - 6, cell - 6, { fit: 'fill' }).png().toBuffer();
    layers.push({ input, left: col * cell + 3, top: dest * cell + 3 });
  }
}

await row(0, 'thunder', wide, 0, 448);
await row(1, 'storm', columns, 313, 625);
// Leave the outermost leaf of the large fan inside the second frame.
await row(2, 'storm', [0, 302, 627, 941, 1254], 625, 954);
await row(3, 'storm', columns, 954, 1254);
await row(4, 'sorcery', columns, 0, 308);
// Smite has its own 2 × 2 master so the entire halo fits above the shaft.
await row(5, 'sun', [0, 627, 1254], 0, 627);
await row(6, 'embers', wide, 0, 440);
// The fire leans right. Centre the foot, leaving the tip its full width.
await row(7, 'embers', [0, 427, 897, 1315, 1774], 442, 887);
await row(8, 'thunder', wide, 448, 887);
await sharp({ create: { width: 4 * cell, height: 9 * cell, channels: 4, background: '#00000000' } })
  .composite(layers).webp({ quality: 94, alphaQuality: 95 }).toFile('src/art/fx/painted-magic.webp');
