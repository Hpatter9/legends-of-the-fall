// FIX-PAID: the cards whose words or numbers changed, at the upright phone sizes, opened by the page's own ways; it fails when a card's text
// runs past its card or the screen.   npm run web && node tools/fix-paid/shots.mjs --out <folder> [--sizes 393,360] [--only keep,daily]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/fix-paid');
const PHONES = { 393: 852, 360: 780, 412: 915 };
const only = arg('--only', '').split(',').filter(Boolean);
mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `out/web/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) return r.writeHead(404), r.end();
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(8793);
const party = ['knight', 'cleric', 'beastmaster', 'archer', 'samurai'];
const heroes = [...party, 'wizard', 'paladin', 'shambler', 'druid'];
const ranks = { quilt: 5, lens: 2 };
const save = {
  seed: 7, crowns: 90000, stones: 25, unlocked: heroes, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(heroes.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: [], achievements: [], stash: [], opened: ['castle'],
  armies: Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth'].map((a) => [a, { clears: 3, best: 15, stars: 3 }])),
  castle: { treasury: 3, barracks: 4, armoury: 5, mageTower: 5, stable: 2, library: 3, chapel: 3, heroHall: 1, sanctum: 1, hall: 2 }, chapel: true, king: { xp: 9000, trees: {} }, ranks,
};
/** Each view: how it is opened (in the page), given the home screen. */
const VIEWS = {
  keep: (h) => h.castle.openKeepCard(),
  treasury: (h) => h.openBuilding('treasury'),
  armoury: (h) => h.openBuilding('armoury'),
  library: (h) => h.openBuilding('library'),
  stable: (h) => h.openBuilding('stable'),
  chapel: (h) => h.openBuilding('chapel'),
  daily: (h) => { h.show('battle'); const b = [...document.querySelectorAll('button')].find((x) => /daily/i.test(x.textContent + (x.getAttribute('aria-label') ?? '')) && x.offsetParent); if (!b) throw new Error('no daily button'); b.click(); },
  talents: (h) => h.openSheet('knight', 'talents'),
  skills: (h) => h.openSheet('beastmaster', 'skills'),
  king: (h) => h.show('spells'),
  shop: (h) => h.openShop(),
  relics: (h) => h.openReliquary(),
};
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let bad = 0;
try {
  for (const w of arg('--sizes', '393,360').split(',').map(Number)) {
    const context = await browser.newContext({ viewport: { width: w, height: PHONES[w] }, deviceScaleFactor: 1 });
    await context.addInitScript((s) => {
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, save);
    for (const [name, open] of Object.entries(VIEWS)) {
      if (only.length && !only.includes(name)) continue;
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('http://localhost:8793/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
      await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('castle'); });
      await page.waitForTimeout(1800);
      for (let i = 0; i < 8; i++) {
        const b = page.locator('button:visible', { hasText: /^\s*(✕\s*)?(Got it|Close|Later|Not now|Continue|Skip)\s*$/ }).first();
        if (!(await b.count())) break;
        await b.click({ timeout: 2000 }).catch(() => undefined);
        await page.waitForTimeout(350);
      }
      const why = await page.evaluate(`(() => { try { (${open.toString()})(window.__game.home); return ''; } catch (e) { return String(e); } })()`);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${out}/${name}-${w}.png` });
      // (text cut off or past the screen, in the topmost card)
      const over = await page.evaluate((W) => [...document.querySelectorAll('.omBody *, .omCard *')].filter((e) => e.offsetParent && e.children.length === 0 && e.textContent.trim() && (e.getBoundingClientRect().right > W + 1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible')).map((e) => e.textContent.trim().slice(0, 60)), w);
      if (why || over.length || errors.length) bad++;
      console.log(name, w, why, over.length ? `OVER: ${over.join(' / ')}` : '', errors.length ? `ERRORS: ${errors.join(' / ')}` : 'ok');
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(bad ? 1 : 0);
