// HERO-FIELD (docs/notes/hero-field.md): a short clip of a finger panning across the Hero Field and two fingers pinching in and out, at
// 393x852 (touch events, as a phone sends them). Run after `npm run web`.
//   node tools/hero-field/clip.mjs [OUT.webm] [--owned N]   (HERO-FIELD 2: N heroes owned, so the rows span several screens)
import { mkdirSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
import { serve, openGame, toField, playwright, midSave, heroKinds } from './lib.mjs';
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/samples/hero-field/pan-zoom.webm';
const ownedN = process.argv.includes('--owned') ? Number(process.argv[process.argv.indexOf('--owned') + 1]) : 0;
const save = midSave();
if (ownedN) {
  save.unlocked = [...save.unlocked, ...heroKinds().filter((k) => !save.unlocked.includes(k))].slice(0, ownedN);
  save.xp = Object.fromEntries(save.unlocked.map((k, i) => [k, 30 * (ownedN + 4 - i) * (ownedN + 5 - i)]));
}
const vdir = `${dirname(out)}/.video`;
mkdirSync(vdir, { recursive: true });
const server = serve();
const browser = await playwright.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const { context, page, errors } = await openGame(browser, server.address().port, { width: 393, height: 852, video: vdir, save });
await toField(page);
const cdp = await context.newCDPSession(page);
const box = await page.locator('.hfCanvas').boundingBox();
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x: box.x + x, y: box.y + y, id })) });
const wait = (ms) => page.waitForTimeout(ms);
/** One finger from a to b over `ms`. */
async function pan(a, b, ms) {
  await touch('touchStart', [a]);
  const n = Math.round(ms / 16);
  for (let k = 1; k <= n; k++) {
    await touch('touchMove', [[a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]]);
    await wait(16);
  }
  await touch('touchEnd', []);
}
/** Two fingers about a point, from one spread to another over `ms`. */
async function pinch(c, from, to, ms) {
  const at = (d) => [[c[0] - d, c[1]], [c[0] + d, c[1] + 4]];
  await touch('touchStart', at(from));
  const n = Math.round(ms / 16);
  for (let k = 1; k <= n; k++) {
    await touch('touchMove', at(from + ((to - from) * k) / n));
    await wait(16);
  }
  await touch('touchEnd', []);
}
const mid = [box.width / 2, box.height / 2];
await wait(900);
// (to the far end and back to the start: a slow sweep each way, as many as the field is wide)
const sweeps = Math.max(1, Math.ceil((await page.evaluate(() => window.__game.home.tavern.w)) / box.width));
for (let i = 0; i < sweeps; i++) await pan([box.width * 0.85, mid[1]], [box.width * 0.15, mid[1]], 900);
await wait(500);
for (let i = 0; i < sweeps * 2; i++) await pan([box.width * 0.15, mid[1]], [box.width * 0.85, mid[1]], 900);
await wait(500);
await pinch([box.width / 2, box.height * 0.75], 40, 130, 1000);
await wait(500);
await pan([box.width * 0.75, box.height * 0.6], [box.width * 0.2, box.height * 0.5], 1000);
await wait(400);
await pinch([box.width / 2, box.height * 0.6], 140, 30, 1000);
await wait(1000);
const video = page.video();
await context.close();
renameSync(await video.path(), out);
await browser.close();
server.close();
console.log(errors.length ? `errors: ${errors.join('; ')}` : `clip: ${out}`);
