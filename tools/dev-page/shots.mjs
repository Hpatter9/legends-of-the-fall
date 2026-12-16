// DEV-PAGE (docs/notes/dev-page.md): Settings' Developer page, and the Pact Gallery (where the War Horn's Eidolon is chosen) after its
// Unlock all Eidolons, at the three upright phone sizes, into docs/samples/dev-page/. Fails on a page error, on a Settings list without
// the Developer row, on a sub-page with more than one way back, or if Unlock all leaves an Eidolon unbound.
//
//   npm run web && node tools/dev-page/shots.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve, HEROES, saveScript } from '../audit/lib.mjs';
import { chromiumPath } from '../lib/browser.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const exe = chromiumPath();
const dir = process.env.OUT ?? 'docs/samples/dev-page';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
let failed = false;
const srv = serve('out/web');
const base = `http://localhost:${srv.address().port}/`;
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${w}: ${e.message}`));
  await page.addInitScript(saveScript(), [HEROES, {}]);
  await page.goto(base);
  await page.waitForTimeout(3000);
  await page.locator('#hmGear').click();
  await page.waitForTimeout(600);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#settingsBody .setMenu')].map((b) => b.dataset.page));
  console.log(w, 'rows:', rows.join(','));
  if (!rows.includes('dev')) failed = true;
  await page.screenshot({ path: `${dir}/settings-${w}.png` });
  await page.locator('.setMenu[data-page="dev"]').click();
  await page.waitForTimeout(400);
  const backs = await page.evaluate(() => [...document.querySelectorAll('#settings button')].filter((b) => b.offsetParent && /back/i.test(b.textContent)).length);
  if (backs !== 1) failed = true;
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  if (!fits) failed = true;
  console.log(w, 'Back buttons:', backs, 'fits across:', fits);
  await page.screenshot({ path: `${dir}/developer-${w}.png` });
  // (a grant, then Unlock all Eidolons: each says what it did in its row and a toast)
  await page.locator('#settingsBody button[aria-label="Add 1000 crowns"]').click();
  await page.locator('#settingsBody .devEidolons').click();
  await page.waitForTimeout(500);
  const bound = await page.evaluate(() => window.__game.meta.eidolons?.bound?.length ?? 0);
  const said = await page.evaluate(() => [...document.querySelectorAll('#settingsBody .setting em')].map((e) => e.textContent).filter((t) => /^\+|Bound|bound/.test(t)));
  console.log(w, 'bound:', bound, 'said:', said.join(' | '));
  if (bound !== 6) failed = true;
  await page.screenshot({ path: `${dir}/developer-after-${w}.png` });
  // (the Pact Gallery, where the War Horn's Eidolon is chosen: all six bound)
  await page.locator('#settingsClose').click().catch(() => {});
  await page.evaluate(() => { document.getElementById('settings').hidden = true; window.__game.home.openGallery(); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/gallery-${w}.png` });
  await ctx.close();
}
srv.close();
console.log('errors', errors);
await browser.close();
if (failed || errors.length) process.exit(1);
