// THE FALL (docs/notes/the-fall.md): does it play with no connection? The page opened once with one, the service worker left to fetch its files, the
// server stopped, and the page opened again: the whole of it played to the king's pick, every request the browser could not answer named. Then the
// intro watched from its row in Settings, on a save on its way.
//   npm run web && node tools/the-fall/offline.mjs [--intro: only the intro's row]
import { chromiumPath, midSave, playwright, serve } from '../hero-field/lib.mjs';
const server = serve();
const url = `http://localhost:${server.address().port}/`;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
// (as the installed app is opened: a browser's tab keeps only part of the game, by design)
await (await context.newCDPSession(page)).send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
let bad = 0;
const check = (what, ok) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
await page.goto(url, { timeout: 240000 });
await page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ kind: 'installed' })));
let was0 = 0;
for (let was = -1, n = 0, same = 0; same < 4; ) {
  await page.waitForTimeout(4000);
  n = await page.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
  same = n === was && n > 0 ? same + 1 : 0;
  was = was0 = n;
}
console.log(`the worker holds ${was0} files`);
server.close();
server.closeAllConnections?.();
await context.setOffline(true);
const lost = [];
page.on('requestfailed', (r) => !/^blob:/.test(r.url()) && !/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && lost.push(r.url().replace(url, '')));
page.on('response', (r) => r.status() >= 400 && lost.push(`${r.status()} ${r.url().replace(url, '')}`));
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${url}?fall=1`, { timeout: 120000 });
await page.locator('#titleBeat button').last().click({ timeout: 120000 });
const passFilm = () => page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? '') && !b.classList.contains('fallSkip'))?.click());
for (const from = Date.now(); !(await page.evaluate(() => !!document.querySelector('.fallRoot'))); ) {
  if (Date.now() - from > 90e3) {
    await page.screenshot({ path: 'out/the-fall-offline.png' });
    console.log('FAIL the Fall never opened (out/the-fall-offline.png)', lost.slice(0, 8), errors.slice(0, 5), await page.evaluate(() => [...document.body.children].filter((e) => e.getClientRects().length).map((e) => `${e.tagName}#${e.id}.${e.className}`).join(' ')));
    process.exit(1);
  }
  await passFilm();
  await page.waitForTimeout(300);
}
const onlyIntro = process.argv.includes('--intro');
const waves = {};
let film = false;
const from = Date.now();
if (onlyIntro) await page.locator('.fallSkip').tap();
while (!(await page.evaluate(() => !!document.querySelector('#kingPick'))) && Date.now() - from < 480e3) {
  const v = await page.evaluate(() => ({ s: window.__game.run.stage, p: window.__game.b.phase, film: (document.querySelector('.ecFilm')?.readyState ?? 0) >= 2 }));
  waves[v.s] = v.p;
  film ||= v.film;
  await page.waitForTimeout(200);
}
if (!onlyIntro) check(`the whole of it, untouched: ${JSON.stringify(waves)}`, waves[3] === 'lost' && await page.evaluate(() => !!document.querySelector('#kingPick')));
if (!onlyIntro) check('Aurelan\'s film played', film);
// (laid as the next page opens: the page going away writes its own save)
await page.addInitScript((s) => { localStorage.clear(); localStorage.setItem('legends.meta', JSON.stringify(s)); localStorage.setItem('lotf-tips-off', '1'); }, { ...midSave(), king: { xp: 0, owned: ['iron_stag'] } });
await page.goto(url, { timeout: 120000 });
await page.waitForFunction(() => window.__game?.home?.isOpen, null, { timeout: 120000 });
await page.waitForTimeout(2500);
await page.evaluate(() => { document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); document.getElementById('gear').click(); });
await page.waitForTimeout(300);
await page.evaluate(() => { document.querySelector('#settings [data-page=gameplay]').click(); [...document.querySelectorAll('#settings .setting')].find((r) => /^The intro/.test(r.textContent)).querySelector('button').click(); });
const seen = await page.waitForFunction(() => [...document.querySelectorAll('video')].some((v) => Math.abs(v.duration - 36.5) < 1 && v.currentTime > 6), null, { timeout: 60000 }).then(() => true, () => false);
check('the intro plays from its row', seen);
await page.screenshot({ path: 'out/the-fall-intro.png' });
await passFilm();
await page.waitForTimeout(1500);
check('and leaves the camp as it was', await page.evaluate(() => window.__game.home.isOpen && ![...document.querySelectorAll('video')].some((v) => Math.abs(v.duration - 36.5) < 1)));
check(`nothing asked for and not had: ${[...new Set(lost)].slice(0, 8).join(', ')}`, !lost.length);
check(`no errors ${errors.slice(0, 3).join(' | ')}`, !errors.length);
await browser.close();
process.exit(bad ? 1 : 0);
