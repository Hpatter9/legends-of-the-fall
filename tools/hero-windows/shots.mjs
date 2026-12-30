// HERO-WINDOWS (docs/notes/hero-windows.md): the Heroes page at the upright phones, from the built game, with its checks. After `npm run web`:
//   node tools/hero-windows/shots.mjs [DIR] [--sizes 393x852,360x780,412x915]
import { mkdirSync } from 'node:fs';
import { serve, openGame, toField, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
const dir = process.argv[2]?.startsWith('--') || !process.argv[2] ? 'docs/samples/hero-windows' : process.argv[2];
const i = process.argv.indexOf('--sizes');
const sizes = (i > 0 ? process.argv[i + 1] : '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
let bad = 0, n = 0;
const check = (what, ok, more = '') => { n++; if (!ok) { bad++; console.log('FAIL', what, more); } };
const main = process.argv[1].endsWith('hero-windows/shots.mjs');
const server = main && serve();
const browser = main && await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
export const richSave = () => {
  const s = midSave(), o = s.unlocked;
  s.stars = {}; s.shards = {}; s.ranked = {};
  // (every rank among the first page: 4 awakened, 4, 3, 2, 1 and none; and a few with a step ready)
  o.forEach((k, j) => { const r = [4, 4, 3, 2, 1, 3, 2, 1, 0, 0, 1, 2][j] ?? 0; s.ranked[k] = r; s.shards[k] = [10, 10, 6, 6, 1, 6, 3, 1, 1, 0, 1, 3][j] ?? 0; });
  s.shards.knight = 90; s.awakened = { knight: 1 };
  s.unlock = { lightningMage: 11, gorgon: 9, sage: 4, dragoon: 2 };
  return s;
};
/** The windows near all drawn, and nothing playing. */
export const settled = (page) => page.waitForFunction(() => { const t = window.__game.home.tavern; return t.cells.length && t.cells.every((c) => c.shows === c.want) && !t.revealNow() && !t.pages.moving && !t.tall.moving; }, null, { timeout: 9000 });
const tap = async (page, sel) => { await page.locator(sel).first().tap(); await page.waitForTimeout(250); };
const run = async ([width, height]) => {
  const at = `${width}x${height}`;
  const { context, page, errors } = await openGame(browser, server.address().port, { width, height, scale: 2, save: richSave() });
  const shot = (name) => page.screenshot({ path: `${dir}/${name}-${width}.jpg`, type: 'jpeg', quality: 88 });
  await toField(page); await settled(page); await page.waitForTimeout(300); await shot('list');
  const laid = await page.evaluate(() => { const r = document.querySelector('.hwRoot').getBoundingClientRect(); const now = [...document.querySelectorAll('.hwPage')].find((p) => !p.inert); return { root: [r.width, r.height], over: [...now.querySelectorAll('.hwWords, .hwPick')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < r.left - 1 || b.right > r.right + 1 || b.bottom > r.bottom; }).length, n: now.querySelectorAll('.hwPick').length, scroll: document.querySelector('.hwRoot').scrollHeight - r.height }; });
  check(`nine windows, none past the page ${at}`, laid.n === 9 && !laid.over && laid.scroll <= 1, JSON.stringify(laid));
  // a swipe follows the finger and turns the page
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (dx, stop) => { const y = height * 0.5, x0 = dx < 0 ? width * 0.8 : width * 0.2; await touch('touchStart', x0, y); for (let k = 1; k <= 8; k++) { await touch('touchMove', x0 + (dx * k) / 8, y); await page.waitForTimeout(16); } if (stop) await stop(); await touch('touchEnd'); await page.waitForTimeout(120); };
  await swipe(-width * 0.45, async () => { check(`the page follows the finger ${at}`, await page.evaluate(() => Math.abs(window.__game.home.tavern.pages.x) > 60)); await shot('swipe'); });
  await settled(page);
  check(`a swipe turns the page and taps nothing ${at}`, await page.evaluate(() => window.__game.home.tavern.pages.at === 1 && !window.__game.home.tavern.tallOn));
  await shot('list-2'); await swipe(-width * 0.45); await settled(page); await shot('waiting');
  // the chips
  await tap(page, '.hwChip:nth-child(2)'); await settled(page); await shot('ready');
  check(`the ready chip shows those with a step ${at}`, await page.evaluate(() => { const t = window.__game.home.tavern; return t.list.length > 0 && t.list.length < 18; }));
  await tap(page, '.hwChip:nth-child(1)'); await settled(page);
  // a hero tapped
  await tap(page, '.hwPage:not([inert]) .hwPick[data-kind="archer"]'); await settled(page); await page.waitForTimeout(200); await shot('hero');
  const card = await page.evaluate(() => { const c = document.querySelector('.hwOne:not([inert]) .hwCard'); const r = c.getBoundingClientRect(); return { cut: [...c.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className), top: r.top, h: r.height }; });
  check(`the card's words are whole ${at}`, !card.cut.length, JSON.stringify(card));
  await swipe(-width * 0.45); await settled(page); await shot('hero-next');
  await tap(page, '.hwBack'); check(`Back goes to the windows ${at}`, await page.evaluate(() => !window.__game.home.tavern.tallOn));
  const one = async (kind, name) => { await page.evaluate((k) => window.__game.home.tavern.openOne(k), kind); await settled(page); await page.waitForTimeout(200); await shot(name); };
  await one('knight', 'hero-awakened'); await one('lightningMage', 'hero-waiting');
  await tap(page, '.hwOne:not([inert]) .omBack'); await page.waitForTimeout(300); await shot('letters');
  check(`the letters open ${at}`, await page.evaluate(() => !!document.querySelector('#hwLetters')));
  await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  const secret = await page.evaluate(() => window.__game.home.tavern.list.at(-1)); await one(secret, 'hero-secret');
  check(`a secret says nothing of itself ${at}`, await page.evaluate(() => document.querySelector('.hwOne:not([inert]) .omTitle').textContent === '???'));
  check(`no errors ${at}`, !errors.length, errors.join());
  await context.close();
};
if (main) {
  mkdirSync(dir, { recursive: true });
  await Promise.all(sizes.map(run));
  await browser.close(); server.close();
  console.log(`${n - bad} of ${n} checks pass`); process.exit(bad ? 1 : 0);
}
