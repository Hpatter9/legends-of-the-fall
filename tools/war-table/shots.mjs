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
  const file = `${arg('--root', 'out/web')}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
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

// (nothing scrolls, nothing is cut off below the body, and nothing runs past the card's sides)
const fits = (page) => page.evaluate(() => {
  const b = document.querySelector('#armyPage .omBody');
  const card = document.querySelector('#armyPage .om').getBoundingClientRect();
  const kids = [...b.querySelectorAll('*')].filter((e) => e.offsetParent && e.getClientRects().length);
  const bottom = b.getBoundingClientRect().bottom;
  const side = Math.max(0, ...kids.map((e) => { const r = e.getBoundingClientRect(); return Math.max(card.left - r.left, r.right - card.right); }));
  const wide = kids.filter((e) => { const r = e.getBoundingClientRect(); return r.left < card.left - 1 || r.right > card.right + 1; }).slice(0, 3).map((e) => e.className);
  // (and no box inside it scrolling on its own, nor cutting its own words off)
  // (a frame that crops a picture on purpose, with no words in it, is not cutting anything off)
  const inner = kids.filter((e) => e.scrollHeight > e.clientHeight + 1 && ['auto', 'scroll', 'hidden'].includes(getComputedStyle(e).overflowY) && !!e.textContent.trim()).map((e) => e.className).slice(0, 3);
  return { inner, scroll: b.scrollHeight - b.clientHeight, over: Math.max(0, ...kids.map((e) => e.getBoundingClientRect().bottom - bottom)), side: Math.round(side), wide, top: Math.round(card.top) };
});
const fitOk = (f) => f.scroll <= 1 && f.over <= 1 && f.side <= 1 && !f.inner.length;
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
    // (WAR-TABLE-TOAST: a toast raised over the table starts under its head, never over the War Room's title: one told now, measured)
    r.toast = await page.evaluate(async () => {
      // (it waits its turn in the toasts' queue behind any the save's load raised, then shows)
      window.__toastLines?.(['A notice over the war table']);
      let t = null;
      for (let n = 0; n < 60 && !t; n++) {
        await new Promise((res) => setTimeout(res, 250));
        t = [...document.querySelectorAll('.toast.show')].find((e) => e.textContent === 'A notice over the war table') ?? null;
      }
      // (measured once it has slid down into its place)
      await new Promise((res) => setTimeout(res, 600));
      const h = document.querySelector('.wtHead');
      if (!t || !h) return { shown: !!t };
      const a = t.getBoundingClientRect();
      const b = h.getBoundingClientRect();
      return { shown: true, toastTop: Math.round(a.top), headBottom: Math.round(b.bottom) };
    });
    console.log(JSON.stringify(r.toast));
    if (r.toast.shown) assert.ok(r.toast.toastTop >= r.toast.headBottom - 1, 'a toast starts under the war table\'s head');
    await page.screenshot({ path: `${out}/toast-${width}.jpg`, type: 'jpeg', quality: 82 });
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
    r.mysteryFit = await fits(page);
    assert.ok(fitOk(r.mysteryFit), `the mystery's page fits (${JSON.stringify(r.mysteryFit)})`);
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
    // (two pages, neither scrolling: the Overview, then Tiers & rewards)
    r.overviewFit = await fits(page);
    assert.ok(fitOk(r.overviewFit), `the Overview fits (${JSON.stringify(r.overviewFit)})`);
    assert.ok(await page.locator('#armyPage .asFight').isVisible(), 'Prepare Battle on the Overview');
    await page.locator('#armyPage [data-tab="tiers"]').click();
    await page.waitForTimeout(300);
    r.tiersFit = await fits(page);
    assert.ok(fitOk(r.tiersFit), `Tiers & rewards fits (${JSON.stringify(r.tiersFit)})`);
    assert.ok(await page.locator('#armyPage .asStars').isVisible(), 'the star track on Tiers & rewards');
    assert.equal(r.tiersFit.top, r.overviewFit.top, 'both tabs stand at the same top');
    r.keepsake = await page.evaluate(() => { document.querySelector('#armyPage [data-tab="overview"]').click(); const h = document.querySelector('#armyPage .wtBanner').getBoundingClientRect().height; document.querySelector('#armyPage [data-tab="tiers"]').click(); return Math.round(h); });
    assert.ok(r.keepsake >= 72, `the keepsake 72 px at least (${r.keepsake})`);
    await page.screenshot({ path: `${out}/army-tiers-${width}.jpg`, type: 'jpeg', quality: 82 });
    await page.locator('#armyPage .omBack').click();
    await page.waitForSelector('#armyPage', { state: 'detached' });
    // (a beaten army's page: both pages fit too)
    await table("t.view({ x: a[0], y: a[1] - 40, s: 1.2 })", await table('return t.camps[0]'));
    await page.waitForTimeout(300);
    const [bx, by] = await table('return t.campOnScreen(0)');
    await page.mouse.click(canvas.x + bx, canvas.y + by - 30);
    await page.waitForSelector('#armyPage', { timeout: 5000 });
    await page.waitForTimeout(400);
    r.beatenFit = await fits(page);
    await page.screenshot({ path: `${out}/army-beaten-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (Auto on: its run counts and the day's tickets join the Overview, which still fits)
    if (await page.locator('#armyPage .asAuto').count()) {
      await page.locator('#armyPage .asAuto').click();
      await page.waitForTimeout(300);
      r.autoFit = await fits(page);
      assert.ok(fitOk(r.autoFit), `the Overview with Auto on fits (${JSON.stringify(r.autoFit)})`);
      await page.screenshot({ path: `${out}/army-auto-${width}.jpg`, type: 'jpeg', quality: 82 });
      await page.locator('#armyPage .asAuto').click();
      await page.waitForTimeout(200);
    }
    await page.locator('#armyPage [data-tab="tiers"]').click();
    await page.waitForTimeout(300);
    r.beatenTiersFit = await fits(page);
    for (const f of [r.beatenFit, r.beatenTiersFit]) assert.ok(fitOk(f), `a beaten army's pages fit (${JSON.stringify(f)})`);
    await page.locator('#armyPage .omBack').click();
    await page.waitForSelector('#armyPage', { state: 'detached' });
    // (the map's cost: frames a second at rest, the time a frame takes, the canvas at two device pixels at most)
    r.cost = await page.evaluate(async () => {
      const t = document.querySelector('.wtRoot').table;
      const f0 = t.frames;
      const t0 = performance.now();
      await new Promise((res) => setTimeout(res, 3000));
      const fps = ((t.frames - f0) * 1000) / (performance.now() - t0);
      const times = [];
      for (let i = 0; i < 40; i++) { const a = performance.now(); t.draw(); times.push(performance.now() - a); }
      times.sort((a, b) => a - b);
      return { fps: Math.round(fps * 10) / 10, drawMsMedian: Math.round(times[20] * 100) / 100, drawMsP90: Math.round(times[36] * 100) / 100, res: t.res };
    });
    assert.ok(r.cost.fps <= 31.5, `30 frames a second at most at rest (${r.cost.fps})`);
    assert.ok(r.cost.res <= 2);
    r.states = await table('return t.states');
    // (the keep at the map's heart opens the Castle)
    await table("t.view('home')");
    await table("t.view({ x: a[0], y: a[1], s: 1 })", [750, 1150]);
    await page.waitForTimeout(300);
    const kp = await table("return [(a[0] - t.cam.x) * t.cam.s + t.vw / 2, (a[1] - 40 - t.cam.y) * t.cam.s + t.vh / 2]", [750, 1150]);
    await page.mouse.click(canvas.x + kp[0], canvas.y + kp[1]);
    await page.waitForTimeout(800);
    r.keepTap = await page.evaluate(() => ({ sub: !document.getElementById('hmSub').hidden, tab: window.__game.home.tab }));
    assert.ok(!r.keepTap.sub && r.keepTap.tab === 'castle', `the keep opens the Castle (${JSON.stringify(r.keepTap)})`);
    // (a run of the next army in progress: Continue and Restart join its Overview, which still fits)
    await page.evaluate(() => { const h = window.__game.home; h.hooks.runInfo = () => ({ army: 'wildwood', stage: 3, label: 'The Wildwood' }); h.openArmies(); });
    await page.waitForSelector('.wtCanvas');
    await page.waitForTimeout(600);
    const [rx, ry] = await table("return t.campOnScreen(a)", next);
    await page.mouse.click(canvas.x + rx, canvas.y + ry - 30);
    await page.waitForSelector('#armyPage', { timeout: 5000 });
    await page.waitForTimeout(300);
    r.runFit = await fits(page);
    await page.screenshot({ path: `${out}/army-running-${width}.jpg`, type: 'jpeg', quality: 82 });
    assert.ok(fitOk(r.runFit), `the Overview with a run going fits (${JSON.stringify(r.runFit)})`);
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
