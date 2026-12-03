// WAR-TABLE: the Armies page as the war table at the three upright phones (393x852, 360x780, 412x915): a save with three armies beaten,
// one to fight next and the rest met or not; the map as it opens, the whole table zoomed out, a close view of the pieces, a mystery piece,
// a met army's page and a mystery's page. Serves a built game (out/web) and writes <out>/<shot>-<width>.jpg and results.json.
//   node tools/war-table/shots.mjs [--out docs/samples/war-table] [--widths 393]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/war-table');
const widths = arg('--widths', '393,360,412').split(',').map(Number);
const SIZES = { 393: 852, 360: 780, 412: 915 };
mkdirSync(out, { recursive: true });
const port = Number(process.env.PORT || 8781);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `out/web/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const won = { best: 20, won: 20, clears: 1, stars: {} };
const save = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead', 'beasts', 'wildwood'],
  armies: { orcs: won, undead: won, beasts: won }, achievements: [], stash: [], opened: ['castle', 'tower', 'calamity', 'undead', 'beasts', 'wildwood'],
  castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, smithy: 1 }, chapel: true,
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const results = [];
try {
  for (const width of widths) {
    const height = SIZES[width];
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((s) => {
      if (sessionStorage.getItem('wt-shot')) return;
      sessionStorage.setItem('wt-shot', '1');
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, save);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.openArmies(); });
    await page.waitForSelector('.wtCanvas', { timeout: 20000 });
    // (every piece's picture in before the shots)
    await page.waitForFunction(() => { const t = document.querySelector('.wtRoot').table; return t.frames > 2 && [...t.pics.values()].every(Boolean) && t.pics.size >= 8; }, null, { timeout: 60000 });
    await page.waitForTimeout(800);
    // (the War Room's first-visit tutorial cards, closed)
    for (let i = 0; i < 4; i++) {
      const got = page.locator('.omPrimary', { hasText: 'Got it' });
      if (!(await got.count())) break;
      await got.first().click();
      await page.waitForTimeout(400);
    }
    const table = (fn, a) => page.evaluate(([fn, a]) => { const t = document.querySelector('.wtRoot').table; return new Function('t', 'a', fn)(t, a); }, [fn, a]);
    const r = { width };
    r.view = await table('return { vw: t.vw, vh: t.vh, cam: t.cam, res: t.res, cw: t.canvas.width, ch: t.canvas.height }');
    console.log(JSON.stringify(r.view));
    // (the page does not scroll; the map fills it)
    r.box = await page.evaluate(() => { const w = document.querySelector('.wtWrap').getBoundingClientRect(); return { top: Math.round(w.top), bottom: Math.round(w.bottom), w: Math.round(w.width), pageW: document.documentElement.scrollWidth }; });
    assert.ok(r.box.pageW <= width, 'no sideways scroll');
    await page.screenshot({ path: `${out}/open-${width}.jpg`, type: 'jpeg', quality: 82 });
    await table("t.view('whole')");
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/whole-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (close on the keep and the camps round it)
    await table("t.view({ x: a[0], y: a[1], s: 1.35 })", [750, 1150]);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/pieces-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (close on a mystery: the first army not met)
    const unmet = await table("return t.states.indexOf('unmet')");
    const at = await table("return t.camps[a]", unmet);
    await table("t.view({ x: a[0], y: a[1] - 40, s: 1.6 })", at);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/mystery-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (the tap's reach is a finger's size: tap the mystery's plinth, its page opens)
    const [mx, my] = await table("return t.campOnScreen(a)", unmet);
    const canvas = await page.locator('.wtCanvas').boundingBox();
    await page.mouse.click(canvas.x + mx, canvas.y + my - 30);
    await page.waitForSelector('#armyPage', { timeout: 5000 });
    await page.waitForTimeout(400);
    r.mystery = await page.evaluate(() => document.querySelector('#armyPage .omTitle').textContent);
    assert.equal(r.mystery, 'An unknown army', 'a mystery keeps its name');
    await page.screenshot({ path: `${out}/mystery-page-${width}.jpg`, type: 'jpeg', quality: 82 });
    await page.locator('#armyPage .omBack').click();
    await page.waitForSelector('#armyPage', { state: 'detached' });
    // (the army to fight next: its page)
    await table("t.view('home')");
    await page.waitForTimeout(400);
    const next = await table("return t.states.indexOf('next')");
    const [nx, ny] = await table("return t.campOnScreen(a)", next);
    await page.mouse.click(canvas.x + nx, canvas.y + ny - 30);
    await page.waitForSelector('#armyPage', { timeout: 5000 });
    await page.waitForTimeout(600);
    r.page = await page.evaluate(() => document.querySelector('#armyPage .omTitle').textContent);
    await page.screenshot({ path: `${out}/army-page-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (the page's foot, scrolled to)
    await page.evaluate(() => { const b = document.querySelector('#armyPage .omBody'); b.scrollTop = b.scrollHeight; });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/army-page-foot-${width}.jpg`, type: 'jpeg', quality: 82 });
    r.states = await table('return t.states');
    assert.deepEqual(errors, [], 'no page errors');
    results.push(r);
    console.log(JSON.stringify(r));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
  writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
}
