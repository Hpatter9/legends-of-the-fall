// Four sprites per field spell, with one shared row for the two rays.
import sharp from 'sharp';

const cell = 128;
const layers = [];
for (const [index, file] of ['wards', 'hazards', 'rays', 'walls', 'rising', 'illusions', 'elements'].entries()) {
  // The open wings and spectral wreath spread past the nominal quarter boundaries.
  const columns = file === 'rising' ? [0, 445, 864, 1357, 1774] : index === 2 ? [0, 627, 1254] : [0, 444, 887, 1331, 1774];
  const rows = [[0, 450, 887], [0, 430, 887], [0, 595, 1254], [0, 443, 887], [0, 443, 887], [0, 440, 887], [0, 443, 887]][index];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < columns.length - 1; col++) {
      const left = columns[col], top = rows[row];
      let sprite = sharp('art-source/battle-effects/' + file + '.png')
        .extract({ left, top, width: columns[col + 1] - left, height: rows[row + 1] - top })
        .resize(cell - 12, cell - 12, { fit: 'fill' });
      if (file === 'illusions') {
        // The outer glow spans the gutters in this master. Feather only translucent
        // light near the cell edge, leaving opaque star points and finials intact.
        const { data, info: { width, height } } = await sprite.raw().toBuffer({ resolveWithObject: true });
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
          const d = Math.min(x, y, width - 1 - x, height - 1 - y);
          const a = (y * width + x) * 4 + 3;
          if (d < 10) data[a] = Math.round(data[a] * Math.max(d / 10, Math.min(1, Math.max(0, (data[a] - 80) / 90))));
        }
        sprite = sharp(data, { raw: { width, height, channels: 4 } });
      }
      const input = await sprite.png().toBuffer();
      const n = layers.length;
      layers.push({ input, left: n % 4 * cell + 6, top: Math.floor(n / 4) * cell + 6 });
    }
  }
}
await sharp({ create: { width: 4 * cell, height: layers.length / 4 * cell, channels: 4, background: '#00000000' } })
  .composite(layers).webp({ quality: 94, alphaQuality: 95 }).toFile('src/art/fx/painted-fields.webp');
