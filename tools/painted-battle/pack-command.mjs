// Twelve of the sixteen sprites, on a page of their own (BATTLE-FX step C: the king's other commands are painted in the battle's own hand now, and
// the thread of Drain Life with them; the wolf's head stays for the ultimates that borrow it).
import sharp from 'sharp';

const layers = [];
for (const [name, split, upper, lower] of [
  ['command', 437, [0, 439, 880, 1325, 1774], [0, 439, 885, 1332, 1774]],
  ['spirits', 443, [0, 431, 877, 1347, 1774], [0, 433, 901, 1345, 1774]],
]) {
  for (const [top, bottom, cols] of [[0, split, upper], [split, 887, lower]]) {
    for (let col = 0; col < 4; col++) {
      const left = cols[col];
      const data = await sharp('art-source/battle-effects/' + name + '.png')
        .extract({ left, top, width: cols[col + 1] - left, height: bottom - top })
        .resize(116, 116, { fit: 'fill' }).raw().toBuffer();
      // Fade the diffuse light at the wolf's trailing edge before the clear gutter.
      for (let y = 0; y < 116; y++) for (let x = 0; x < 116; x++) {
        const a = (116 * y + x) * 4 + 3;
        const d = Math.min(x, y, 115 - x, 115 - y);
        if (d < 4) data[a] = Math.round(data[a] * Math.min(1, d / (name === 'spirits' ? 4 : 1)));
      }
      const input = await sharp(data, { raw: { width: 116, height: 116, channels: 4 } }).png().toBuffer();
      layers.push({ input, left: col * 128 + 6, top: Math.floor(layers.length / 4) * 128 + 6 });
    }
  }
}
const kept = [1, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15].map((n, i) => ({ ...layers[n], left: i % 4 * 128 + 6, top: Math.floor(i / 4) * 128 + 6 }));
await sharp({ create: { width: 512, height: 384, channels: 4, background: '#00000000' } })
  .composite(kept).webp({ quality: 95, alphaQuality: 96 }).toFile('src/art/fx/painted-command.webp');
