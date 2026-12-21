// FIX-SAVES (docs/notes/fix-saves.md): the "open elsewhere" card at the three upright phones, into docs/samples/fix-saves/.
//
//   npm run web && node tools/fix-saves/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch, ready, midSave } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const dir = 'docs/samples/fix-saves';
mkdirSync(dir, { recursive: true });
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const save = { ...midSave(), ...settled(midSave()) };
let bad = false;
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const first = await context.newPage();
  await first.goto(`${base}manifest.webmanifest`);
  await first.evaluate((s) => localStorage.setItem('legends.meta', JSON.stringify(s)), save);
  const a = await context.newPage();
  await a.goto(base);
  await ready(a);
  // (another page of the site writes the save)
  await first.evaluate((s) => localStorage.setItem('legends.meta', JSON.stringify({ ...s, crowns: s.crowns + 1 })), save);
  await a.bringToFront();
  await a.waitForSelector('#otherTab', { timeout: 10000 });
  await a.waitForTimeout(700);
  const box = await a.evaluate(() => {
    const c = document.querySelector('#otherTab .omCard, #otherTab [role="dialog"]') ?? document.querySelector('#otherTab').firstElementChild;
    const r = c.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, scrolls: c.scrollHeight > c.clientHeight + 1 };
  });
  const fits = box.left >= 0 && box.right <= w && box.top >= 0 && box.bottom <= h;
  console.log(`${w}x${h}: the card ${fits ? 'fits' : 'does NOT fit'} (${Math.round(box.left)},${Math.round(box.top)} to ${Math.round(box.right)},${Math.round(box.bottom)})`);
  if (!fits) bad = true;
  await a.screenshot({ path: `${dir}/other-tab-${w}.png` });
  await context.close();
}
await browser.close();
server.close();
if (bad) process.exit(1);
