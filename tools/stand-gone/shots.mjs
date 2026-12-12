// STAND-GONE: the camp and the war table at the three upright phones, from an old save that still held the Last Stand's leavings (a best
// wave, its achievements, a run in its old slot): the page loads, settles it once (the toast), and the camp has no gap where the
// watchtower's place was. Serves a built game (out/web) and writes <out>/<shot>-<width>.jpg and results.json.
//   node tools/stand-gone/shots.mjs [--out docs/samples/stand-gone] [--widths 393]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/stand-gone');
const widths = arg('--widths', '393,360,412').split(',').map(Number);
const SIZES = { 393: 852, 360: 780, 412: 915 };
mkdirSync(out, { recursive: true });
const port = Number(process.env.PORT || 8783);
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
  armies: { orcs: won, undead: won, beasts: won }, stash: [], opened: ['castle', 'tower', 'calamity', 'undead', 'beasts', 'wildwood'],
  castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, smithy: 1 }, chapel: true,
  // (the Last Stand's leavings)
  stand: 34, standAct: 2, achievements: ['firstWin', 'tower1', 'tower20'], claimed: ['firstWin', 'tower1'],
};
const slot = JSON.stringify({ v: 1, seed: 4242, wave: 12, best: 12, armies: ['orcs', 'undead'], heroes: [{ kind: 'knight' }], relics: [], gold: 100, offer: [] });

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const results = [];
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: SIZES[width] }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // (every toast's words, as it is put on the page: a toast may come and go before the page is ready to be asked)
    await page.addInitScript(() => {
      window.__sgToasts = [];
      new MutationObserver((ms) => {
        for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /retired/.test(n.textContent ?? '')) window.__sgToasts.push(n.textContent);
        for (const m of ms) if (m.type === 'characterData' || m.type === 'childList') { const t = m.target.textContent ?? ''; if (/Last Stand has been retired/.test(t) && t.length < 300) window.__sgToasts.push(t); }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    await page.addInitScript(([s, run]) => {
      if (sessionStorage.getItem('sg-shot')) return;
      sessionStorage.setItem('sg-shot', '1');
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('legends.stand', run);
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, [save, slot]);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    const r = { width };
    // (the first load's cards closed: the toasts wait behind any card that is open)
    for (let i = 0; i < 10; i++) {
      const left = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
        if (!card) return false;
        const btn = [...card.querySelectorAll('button')].find((b) => /^(Close|Got it)$/.test(b.textContent.trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      if (!left) break;
      await page.waitForTimeout(500);
    }
    r.cardsOpen = await page.evaluate(() => [...document.querySelectorAll('.om')].filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed').map((e) => `${e.id}:${e.querySelector('.omTitle')?.textContent ?? ''}:${[...e.querySelectorAll('button')].map((b) => b.className + '=' + b.textContent).join('|')}`));
    console.log(JSON.stringify(r.cardsOpen));
    // (the settling's toast, told once)
    r.toast = await page.evaluate(async () => {
      for (let n = 0; n < 40; n++) {
        const t = window.__sgToasts.find((x) => /Last Stand has been retired/.test(x));
        if (t) return t;
        await new Promise((res) => setTimeout(res, 250));
      }
      return null;
    });
    r.slotLeft = await page.evaluate(() => localStorage.getItem('legends.stand'));
    r.meta = await page.evaluate(() => { const m = window.__game.meta; return { crowns: m.crowns, stones: m.stones, achievements: m.achievements, stand: m.stand, chests: m.stash.length }; });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
    await page.waitForTimeout(2500);
    assert.match(r.toast ?? '', /The Last Stand has been retired/, 'the settling is told');
    assert.equal(r.slotLeft, null, 'the old slot is emptied');
    r.camp = await page.evaluate(() => ({ tower: !!document.querySelector('.cpTowerSlot, #hmTower'), pageW: document.documentElement.scrollWidth }));
    assert.equal(r.camp.tower, false, 'no watchtower place');
    assert.ok(r.camp.pageW <= window_w(width), 'no sideways scroll');
    await page.screenshot({ path: `${out}/camp-${width}.jpg`, type: 'jpeg', quality: 82 });
    await page.evaluate(() => window.__game.home.openArmies());
    await page.waitForSelector('.wtCanvas', { timeout: 20000 });
    await page.waitForTimeout(2500);
    for (let i = 0; i < 4; i++) {
      const got = page.locator('.omPrimary', { hasText: 'Got it' });
      if (!(await got.count())) break;
      await got.first().click();
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: `${out}/war-table-${width}.jpg`, type: 'jpeg', quality: 82 });
    r.errors = errors;
    results.push(r);
    console.log(JSON.stringify(r));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
function window_w(w) { return w; }
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
