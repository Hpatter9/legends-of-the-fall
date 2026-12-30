// REMINDERS (docs/notes/reminders.md): the small icon Android shows for a reminder, which it draws as a plain white shape: the app icon's
// own outline (its foreground's alpha), trimmed and made white, for the two densities phones use.
//   node tools/reminders/icon.mjs
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const res = 'android/app/src/main/res';
const { data, info } = await sharp(`${res}/mipmap-xxxhdpi/ic_launcher_foreground.png`).ensureAlpha().trim({ threshold: 40 }).raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255;
for (const [name, px] of [['xxhdpi', 72], ['xxxhdpi', 96]]) {
  mkdirSync(`${res}/drawable-${name}`, { recursive: true });
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(px, px, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toFile(`${res}/drawable-${name}/ic_reminder.png`);
}
