// IPHONE-SAVES (docs/notes/iphone-saves.md): the notices and the save code at the three upright phones, in Playwright's iPhone profile
// (Chromium standing in for Safari, its user agent and touch screen): the card in Instagram's own browser on a new save, Safari's tip once,
// and Settings, Save and data with its two save-code cards (the code copied; a bad code refused, then a good one loaded and the game started
// again from it). Writes docs/samples/iphone-saves/<shot>-<width>.png (the samples kept are those turned to WebP, quality 82). Fails on a
// page error, a card missing or a load that did not take.
//
//   npm run web && node tools/iphone-saves/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/iphone-saves';
mkdirSync(OUT, { recursive: true });
const SIZES = [[393, 852], [360, 780], [412, 915]];
const IPHONE = playwright.devices['iPhone 14'];
const INSTAGRAM = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 334.0.4.32.98 (iPhone15,2; iOS 17_5; en_GB; en; scale=3.00; 1179x2556; 612381154)';
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

/** A page in the iPhone profile at a size, with a user agent and a save (none: a new player). */
async function open(w, h, { ua = IPHONE.userAgent, save = null, tipSeen = false } = {}) {
  const ctx = await browser.newContext({ ...IPHONE, userAgent: ua, viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${port}` }).catch(() => {});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([save, tipSeen]) => {
    if (sessionStorage.getItem('is-set')) return;
    sessionStorage.setItem('is-set', '1');
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
    if (save) localStorage.setItem('legends.meta', JSON.stringify(save));
    if (tipSeen) localStorage.setItem('legends.homeTip', '1');
  }, [save, tipSeen]);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  return { ctx, page, errors };
}
const cardUp = (page, id) => page.waitForSelector(`#${id} .om`, { timeout: 60000 }).then(() => true).catch(() => false);

for (const [w, h] of SIZES) {
  // (1) a new player, opened from a link inside Instagram: the card, before anything else
  {
    const { ctx, page, errors } = await open(w, h, { ua: INSTAGRAM });
    check(await cardUp(page, 'keepElsewhere'), `${w}: Instagram's browser puts up the card`);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/in-app-${w}.png` });
    const words = await page.locator('#keepElsewhere').innerText();
    check(words.includes('Open this page in Safari and tap Share → Add to Home Screen to keep your keep.'), `${w}: the card's words`);
    await page.locator('#keepElsewhere .omPrimary').click();
    await page.waitForTimeout(300);
    const copied = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    check(copied === `http://localhost:${port}/`, `${w}: Copy the link copies the game's address (${copied})`);
    await page.locator('#keepElsewhere .omBack').click();
    check(await page.locator('#keepElsewhere').count() === 0, `${w}: the card closes`);
    if (errors.length) { console.log(errors); bad++; }
    await ctx.close();
  }
  // (2) Safari, not installed: the tip once; loaded again, no tip
  {
    const { ctx, page, errors } = await open(w, h, { save: midSave() });
    check(await cardUp(page, 'homeScreenTip'), `${w}: Safari shows the Add to Home Screen tip`);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/safari-tip-${w}.png` });
    await page.locator('#homeScreenTip .omBack').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(800);
    check(await page.locator('#homeScreenTip').count() === 0, `${w}: and only once`);
    if (errors.length) { console.log(errors); bad++; }
    await ctx.close();
  }
  // (3) Settings, Save and data: the rows, the code copied, a bad code refused, the copied code loaded back over a changed keep
  {
    const { ctx, page, errors } = await open(w, h, { save: midSave(), tipSeen: true });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
    const size = await page.evaluate(() => (localStorage.getItem('legends.meta') ?? '').length);
    console.log(`     ${w}: the mid-game save is ${(size / 1024).toFixed(1)} KB`);
    await page.locator('#hmGear').click();
    await page.locator('.setMenu[data-page="data"]').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/settings-data-${w}.png` });
    await page.locator('#settingsBody .saveCodeCopy').click();
    check(await cardUp(page, 'saveCodeCopy'), `${w}: Copy save code's card`);
    const code = await page.locator('#saveCodeCopy .saveCodeBox').inputValue();
    await page.locator('#saveCodeCopy .omPrimary').click();
    await page.waitForTimeout(300);
    check((await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))) === code, `${w}: the code is copied (${code.length} characters)`);
    await page.screenshot({ path: `${OUT}/save-code-copy-${w}.png` });
    await page.locator('#saveCodeCopy .omBack').click();
    // (the keep changed after the code was made: loading the code puts it back as it was)
    const crowns = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).crowns);
    await page.evaluate(() => { const m = JSON.parse(localStorage.getItem('legends.meta')); m.crowns = 1; localStorage.setItem('legends.meta', JSON.stringify(m)); });
    await page.locator('#settingsBody .saveCodeLoad').click();
    check(await cardUp(page, 'saveCodeLoad'), `${w}: Load save code's card`);
    await page.locator('#saveCodeLoad .saveCodeBox').fill(code.slice(0, 60));
    await page.locator('#saveCodeLoad .omPrimary').click();
    await page.waitForTimeout(400);
    const said = await page.locator('#saveCodeLoad .saveCodeSaid').innerText();
    check(/damaged or cut short/.test(said), `${w}: a cut-off code is refused (${said})`);
    check((await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).crowns)) === 1, `${w}: and the save is untouched`);
    await page.screenshot({ path: `${OUT}/save-code-refused-${w}.png` });
    await page.locator('#saveCodeLoad .saveCodeBox').fill(code);
    await page.locator('#saveCodeLoad .omPrimary').click();
    check(await cardUp(page, 'saveCodeConfirm'), `${w}: a good code asks first`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/save-code-confirm-${w}.png` });
    await Promise.all([page.waitForEvent('load', { timeout: 60000 }), page.locator('#saveCodeConfirm .omPrimary').click()]);
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    const back = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).crowns);
    check(back === crowns, `${w}: the code's keep loaded (${back} crowns, as when copied)`);
    if (errors.length) { console.log(errors); bad++; }
    await ctx.close();
  }
}
await browser.close();
server.close();
if (bad) process.exit(1);
