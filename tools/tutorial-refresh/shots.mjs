// TUTORIAL-REFRESH (docs/notes/tutorial-refresh.md): the coach card's new foot and the tutorials brought up to date, photographed. After
// `npm run web`:
//   node tools/tutorial-refresh/shots.mjs                (393x852, 360x780 and 412x915; SIZES=393 for one)
// At each size: a fresh save's first mark (Hire a hero: a step that waits for something done, so Next is dimmed and shut), the "Skip
// tutorial" confirm (then Keep going: the mark comes back), and every changed or new unlock tutorial's card, opened from Settings ›
// Tutorials. Shots go to docs/samples/tutorial-refresh/<scene>-<w>.jpg. Checks: Skip is the small red one (narrower than Next, on the left),
// Next is shut on the waiting step, the confirm's Skip is red too, each card is on the screen and its foot clear. Exits 1 on a failed check.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9071);
const root = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/tutorial-refresh';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css', svg: 'image/svg+xml', jpg: 'image/jpeg' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
// (the unlock tutorials this change rewrote or added, by their titles on the Tutorials page)
const CARDS = ['Auto merge unlocked', 'A second spell slot', 'The Eidolons', 'Rune Auto unlocked', 'The Chapel', 'Talent points', 'The War Horn', 'Each Eidolon\'s mark', 'Ultimates', 'The Hero Field', 'Weaknesses', 'The quest board'];
const fails = [];
const wait = (page, ms) => page.waitForTimeout(ms);
const slug = (t) => t.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => fails.push(`${w}: page error: ${e.message}`));
  const tap = (x, y) => page.touchscreen.tap(x, y);
  const mid = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await wait(page, 5000);
  // (a new player's start: the first king, then the first pack, each with its button)
  await tap(...(await mid('#kingPick .kpKing')));
  await wait(page, 300);
  await tap(...(await mid('#kingPick .omPrimary')));
  await page.waitForFunction(() => !!document.querySelector('#starter .omChoice'), null, { timeout: 30000 });
  await wait(page, 600);
  await tap(...(await page.evaluate(() => { const r = document.querySelector('#starter .omChoice').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 40]; })));
  await wait(page, 300);
  await tap(...(await mid('#starter .omPrimary')));
  await page.waitForFunction(() => !!document.querySelector('#coachCard .om'), null, { timeout: 60000 }).catch(() => fails.push(`${w}: no first mark`));
  await wait(page, 900);
  // (the first mark: Hire a hero, which waits for the hire: Next dimmed and shut, Skip small and red on its left)
  const foot = await page.evaluate(() => {
    const card = document.querySelector('#coachCard .om');
    const skip = card.querySelector('.omBack');
    const next = card.querySelector('.omPrimary');
    const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    const c = card.getBoundingClientRect();
    return { title: card.querySelector('.omTitle').textContent, skip: skip && { box: box(skip), text: skip.textContent.trim(), danger: skip.classList.contains('omDanger'), img: getComputedStyle(skip).borderImageSource }, next: next && { box: box(next), text: next.textContent.trim(), off: next.disabled, opacity: getComputedStyle(next).opacity }, card: [c.left, c.top, c.width, c.height] };
  });
  await page.screenshot({ path: `${OUT}/coach-waiting-${w}.jpg`, type: 'jpeg', quality: 84 });
  console.log(`${w}: "${foot.title}": skip ${JSON.stringify(foot.skip)}; next ${JSON.stringify(foot.next)}`);
  if (!foot.skip || foot.skip.text !== 'Skip tutorial' || !foot.skip.danger || !/plate-danger/.test(foot.skip.img)) fails.push(`${w}: Skip is not the small red one`);
  if (!foot.next || foot.next.text !== 'Next' || !foot.next.off) fails.push(`${w}: Next is not there and shut on a waiting step`);
  if (foot.skip && foot.next && !(foot.skip.box[2] < foot.next.box[2] && foot.skip.box[0] < foot.next.box[0])) fails.push(`${w}: Skip is not narrower than Next and on its left`);
  // (Skip asks once more; its Skip is red too; Keep going brings the mark back)
  await tap(foot.skip.box[0] + foot.skip.box[2] / 2, foot.skip.box[1] + foot.skip.box[3] / 2);
  await page.waitForFunction(() => !!document.querySelector('#coachSkip .om'), null, { timeout: 10000 }).catch(() => fails.push(`${w}: no skip confirm`));
  await wait(page, 500);
  const conf = await page.evaluate(() => { const p = document.querySelector('#coachSkip .omPrimary'); return { text: p?.textContent.trim(), danger: !!p?.classList.contains('omDanger'), img: p && getComputedStyle(p).borderImageSource }; });
  await page.screenshot({ path: `${OUT}/coach-skip-confirm-${w}.jpg`, type: 'jpeg', quality: 84 });
  if (conf.text !== 'Skip' || !conf.danger || !/plate-danger/.test(conf.img ?? '')) fails.push(`${w}: the confirm's Skip is not red (${JSON.stringify(conf)})`);
  await tap(...(await mid('#coachSkip .omBack')));
  await wait(page, 900);
  if (!(await page.evaluate(() => !!document.querySelector('#coachCard .om') && !document.querySelector('#coachSkip')))) fails.push(`${w}: Keep going did not bring the mark back`);
  // (the hire done, the next mark; then a mark that only tells, with Next open, is the walk's: tools/first-steps/walk.mjs)
  // (Settings › Tutorials, each changed card)
  await page.evaluate(() => { const fs = JSON.parse(localStorage.getItem('legends.meta')); fs.firstSteps = { ...(fs.firstSteps ?? { done: [] }), off: true }; localStorage.setItem('legends.meta', JSON.stringify(fs)); });
  await page.reload();
  await wait(page, 4000);
  for (const t of CARDS) {
    const opened = await page.evaluate((title) => {
      const vis = (e) => e && e.offsetParent !== null;
      if (!document.getElementById('tutorials')) {
        const gear = [...document.querySelectorAll('#gear, #hmGear, [aria-label="Settings"]')].find(vis);
        gear?.click();
        document.querySelector('.setMenu[data-page="tutorials"]')?.click();
      }
      const row = [...document.querySelectorAll('#tutorials .tuRow')].find((b) => b.querySelector('b')?.textContent === title);
      row?.click();
      return !!row;
    }, t);
    if (!opened) {
      fails.push(`${w}: no "${t}" on the Tutorials page`);
      continue;
    }
    await page.waitForFunction(() => !!document.querySelector('#tutorialCard .om'), null, { timeout: 10000 }).catch(() => fails.push(`${w}: "${t}": no card`));
    await wait(page, 450);
    const c = await page.evaluate(() => { const r = document.querySelector('#tutorialCard .om').getBoundingClientRect(); return [r.left, r.top, r.width, r.height, document.querySelector('#tutorialCard .omTitle').textContent]; });
    if (c[0] < 0 || c[1] < 0 || c[0] + c[2] > w + 0.5 || c[1] + c[3] > h + 0.5) fails.push(`${w}: "${t}": the card runs off the screen`);
    if (c[4] !== t) fails.push(`${w}: the card says "${c[4]}", not "${t}"`);
    await page.screenshot({ path: `${OUT}/card-${slug(t)}-${w}.jpg`, type: 'jpeg', quality: 84 });
    await page.evaluate(() => document.querySelector('#tutorialCard .omPrimary').click());
    await wait(page, 300);
  }
  // (the Tutorials page itself, with the new rows)
  await page.screenshot({ path: `${OUT}/tutorials-page-${w}.jpg`, type: 'jpeg', quality: 84 });
  await ctx.close();
}
await browser.close();
srv.close();
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
console.log('all checks passed');
