// THE FALL: a quick look at its three waves, each set out and a few seconds into the fight. node tools/the-fall/look.mjs <dir> [WxH] [seconds,...]
import { mkdirSync } from 'node:fs';
import { chromiumPath, playwright, serve } from '../hero-field/lib.mjs';
const [DIR = 'out/fall-look', size = '393x852', at = '5', waves = '1,2,3'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
mkdirSync(DIR, { recursive: true });
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('error', m.text().slice(0, 300)));
await page.goto(`http://localhost:${server.address().port}/?fall=1`, { timeout: 240000 });
await page.locator('#titleBeat button').last().click({ timeout: 240000 });
while (!(await page.evaluate(() => !!document.querySelector('.fallRoot')))) {
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? '') && !b.classList.contains('fallSkip'))?.click());
  await page.waitForTimeout(300);
}
for (const n of waves.split(',').map(Number)) {
  await page.evaluate((n) => { const g = window.__game; if (n > 1) { while (g.run.stage < n) { g.b.phase = 'won'; g.fallWaveOver(); } } }, n);
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__game.fallPlace());
  await page.waitForTimeout(n === 3 ? 9000 : 1500);
  await page.screenshot({ path: `${DIR}/w${n}-deploy.png` });
  await page.evaluate(() => window.__game.begin());
  for (const s of at.split(',').map(Number)) {
    await page.waitForFunction((t) => window.__game.b.t >= t || window.__game.b.phase !== 'fight', s * 1000, { timeout: 120000 });
    await page.screenshot({ path: `${DIR}/w${n}-${s}.png` });
  }
}
await browser.close();
server.close();
