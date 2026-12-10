// NEW-PLAYER-REVIEW 2 (docs/notes/new-player-review-2.md): walk the screens outside the fight by real taps at 393x852 on a mid-game save
// (tools/hero-field/lib.mjs `midSave`, with more crowns, stones and a keep), taking a numbered shot of each into docs/samples/new-player-2/.
// `node tools/new-player-2/walk.mjs <route>`: a route is a list of steps in routes.mjs; `--dump` prints the tappable things at each shot.
import { serve, openGame, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ROUTES } from './routes.mjs';
const OUT = 'docs/samples/new-player-2';
mkdirSync(OUT, { recursive: true });
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const dump = process.argv.includes('--dump');
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
import { SAVE } from './save.mjs';
const report = [];
for (const name of names) {
  const { page, errors, context } = await openGame(browser, port, { width: 393, height: 852, save: SAVE });
  const tap = async (sel, opt = {}) => {
    const loc = typeof sel === 'string' ? page.locator(sel).filter({ visible: true }).first() : sel(page);
    const box = await loc.boundingBox({ timeout: 8000 });
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(opt.wait ?? 900);
  };
  const tapText = (text, opt) => tap((p) => p.getByText(text, { exact: opt?.exact ?? false }).filter({ visible: true }).first(), opt);
  const tapAt = async (x, y, wait = 900) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(wait); };
  const shot = async (n) => {
    await page.screenshot({ path: '/tmp/np2.png' });
    execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=78)', '/tmp/np2.png', `${OUT}/${n}.webp`]);
    let seen = '';
    if (dump) seen = await page.evaluate(() => [...document.querySelectorAll('button, [role=button], a, .tab, [data-tab]')].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; }).map((e) => `${(e.id ? '#' + e.id : e.className.toString().split(' ')[0])}:"${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`).join(' | '));
    report.push(`${n}${dump ? '\n   ' + seen : ''}`);
    console.log(n, dump ? '\n   ' + seen : '');
  };
  const gotIt = async () => { for (let i = 0; i < 3; i++) { const b = page.locator('button:has-text("Got it")').filter({ visible: true }).first(); if (!(await b.count())) return; const box = await b.boundingBox(); await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(700); } };
  const text = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 4000));
  await page.waitForTimeout(6000);
  try { await ROUTES[name]({ page, gotIt, tap, tapText, tapAt, shot, text, log: (...a) => console.log(...a) }); }
  catch (e) { console.log(`ROUTE ${name} FAILED: ${e.message.split('\n')[0]}`); await page.screenshot({ path: `/tmp/np2-fail-${name}.png` }); }
  if (errors.length) console.log(`  page errors in ${name}:`, errors.slice(0, 5));
  await context.close();
}
await browser.close(); server.close();
