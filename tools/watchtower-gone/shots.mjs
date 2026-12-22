// WATCHTOWER-GONE (docs/notes/watchtower-gone.md): a save that built the Watchtower, loaded in the built page at the three phones: the card that
// pays it back, the castle map after, the freed plot's list (or, for a finished castle, that the plot asks for nothing), and the page loaded
// again, which must pay nothing more and show no card. Fails if any of that is wrong or the page writes a fault.
//   node tools/watchtower-gone/shots.mjs [--root out/web] [--out out/watchtower-gone] [--sizes 393,360,412]
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const root = arg('--root', 'out/web');
const out = arg('--out', 'out/watchtower-gone');
const TALL = { 393: 852, 360: 780, 412: 915 };
mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(0);
await new Promise((ok) => server.once('listening', ok));
const url = `http://localhost:${server.address().port}/`;

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const base = { seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armies: {}, armySeen: [], achievements: [], lecternGone: true, chapel: true };
const CASTLES = {
  tower: { castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, watchtower: 2, heroHall: 1, sanctum: 1 }, back: 470, plot: 'NE2' },
  max: { castle: { treasury: 5, barracks: 7, armoury: 7, mageTower: 7, stable: 5, library: 5, chapel: 3, watchtower: 3, hall: 4, heroHall: 1, sanctum: 1, shrine: 1 }, back: 1270, plot: null },
};
const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  for (const w of arg('--sizes', '393,360,412').split(',').map(Number)) for (const [name, c] of Object.entries(CASTLES)) {
    const context = await browser.newContext({ viewport: { width: w, height: TALL[w] }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', (e) => faults.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && faults.push(m.text()));
    const shot = (what) => page.screenshot({ path: `${out}/${what}-${name}-${w}.jpg`, type: 'jpeg', quality: 80 });
    await page.addInitScript((s) => {
      if (sessionStorage.getItem('wt')) return;
      sessionStorage.setItem('wt', '1');
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, { ...base, castle: c.castle });
    const start = async () => {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
      await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
      await page.waitForTimeout(1200);
    };
    // (any card of the first visit put away, so the map is what is seen)
    const clear = async () => { for (let i = 0; i < 5; i++) { const b = page.locator('button:visible', { hasText: /^\s*(Got it|Later|Not now)\s*$/ }).first(); if (!(await b.count())) return; await b.click({ timeout: 2000 }).catch(() => undefined); await page.waitForTimeout(500); } };
    const crowns = () => page.evaluate(() => window.__game.home.meta.crowns);

    await start();
    await page.waitForSelector('#towerGoneCard', { timeout: 15000 });
    await page.waitForTimeout(500);
    await shot('card');
    const paid = await crowns();
    assert.ok(await page.evaluate(() => { const b = document.querySelector('#towerGoneCard .omBody'); return !b || b.scrollHeight <= b.clientHeight + 1; }), 'the card needs no scrolling');
    await page.locator('#towerGoneCard .omPrimary').click();
    await page.waitForSelector('#towerGoneCard', { state: 'detached', timeout: 5000 });
    await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
    await page.waitForTimeout(1500);
    await clear();
    await page.evaluate(() => { const m = window.__game.home.castle.map; m.nightNow = () => false; m.draw(); });
    await page.waitForTimeout(4500);
    await shot('map');
    const keep = await page.evaluate(() => { const m = window.__game.home.meta; return { plots: m.keep.plots, words: document.querySelector('#home').innerText.match(/Castle rank \d+ of \d+/)?.[0] }; });
    assert.ok(!Object.values(keep.plots).includes('watchtower'));
    if (c.plot) {
      assert.equal(keep.plots[c.plot], undefined, 'its plot is free');
      await page.evaluate((p) => window.__game.home.openBuildList(p), c.plot);
      await page.waitForSelector('#castleBuild [data-site]', { timeout: 5000 });
      await page.waitForTimeout(1500);
      assert.equal(await page.locator('#castleBuild [data-site="watchtower"]').count(), 0, 'not offered');
      await shot('list');
    }
    // loaded again: nothing more is paid, and nothing said
    await start();
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('#towerGoneCard').count(), 0, 'told once');
    assert.equal(await crowns(), paid, 'paid once');
    assert.equal(paid, 9000 + c.back, 'every crown');
    assert.deepEqual(faults, []);
    console.log(`${name} ${w}: ${paid} crowns, ${keep.words}`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
