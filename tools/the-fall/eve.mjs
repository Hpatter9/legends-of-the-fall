// FALL-EVE (docs/notes/the-fall.md): the talk before the first fight, as a new player meets it (title, film skipped, the hall, the board): a still of
// each line once it is whole, then the first wave. Several sizes side by side.
//   npm run web && node tools/the-fall/eve.mjs <out dir> [393x852 360x780 412x915]
import { mkdirSync } from 'node:fs';
import { chromiumPath, playwright, serve } from '../hero-field/lib.mjs';
const [out = 'out/eve', ...sizes] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
await Promise.all((sizes.length ? sizes : ['393x852', '360x780', '412x915']).map(async (size) => {
  const [width, height] = size.split('x').map(Number);
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/ReadPixels|Service Worker|404/.test(m.text()) && errors.push(m.text().slice(0, 200)));
  await page.goto(`http://localhost:${port}/?fall=1`);
  await page.locator('#titleBeat button').last().click({ timeout: 90000 });
  const t0 = Date.now();
  const said = [];
  for (let last = ''; Date.now() - t0 < 240e3; ) {
    const v = await page.evaluate(() => {
      const c = document.getElementById('cutscene');
      if (!c || c.hidden || !c.querySelector('.pcWords')) {
        // (the intro film: skipped by its button)
        if (!document.querySelector('.fallRoot')) [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? ''))?.click();
        return { board: !!document.querySelector('.fallRoot') };
      }
      return { line: c.querySelector('.pcWords').innerText.replace(/\s+/g, ' ') };
    });
    if (v.board) break;
    if (v.line && v.line === last && !said.includes(v.line)) {
      said.push(v.line);
      await page.screenshot({ path: `${out}/${size}-${String(said.length).padStart(2, '0')}.png` });
    }
    last = v.line ?? '';
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/${size}-board.png` });
  if (errors.length || said.length < 8) bad++;
  console.log(`== ${size}: ${said.length} lines, ${((Date.now() - t0) / 1000).toFixed(0)} s\n${said.join('\n')}\n${errors.join('\n')}`);
}));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
