// KEEP-MAP 3: the Castle tab at 393x852 for a new castle, a mid one and a fully built one, by day and at dusk, for before and after
// pictures. Serves a built game (ROOT, default out/web) and writes <out>/<prefix>-<castle>-<day|dusk>.jpg.
//   node tools/keep-map/shots.mjs --out docs/samples/keep-map-3 --prefix after [--root out/web] [--sizes 393,360,412] [--castles fresh,max] [--close] [--mid]
// (CASTLE-DETAIL: --sizes takes each upright phone in turn, its width added to the names; --castles picks some; --close adds a shot at the
// map's closest zoom over the keep)
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/keep-map-3');
const prefix = arg('--prefix', 'after');
const root = arg('--root', 'out/web');
const PHONES = { 393: 852, 360: 780, 412: 915 };
const sizes = arg('--sizes', null);
const widths = sizes ? sizes.split(',').map(Number) : [393];
const only = arg('--castles', null);
const close = process.argv.includes('--close');
// (KEEP-MAP 5: --mid adds a shot zoomed between home and closest, the keep with the Hall of Heroes and the Sanctum either side of it)
const mid = process.argv.includes('--mid');
/** KEEP-MAP 5: close any card over the map (a word of advice, a notice) so the shot shows the map. */
async function clearCards(page) {
  for (let i = 0; i < 6; i++) {
    const b = page.locator('button:visible', { hasText: /^\s*(✕\s*)?(Got it|Close|Later|Not now)\s*$/ }).first();
    if (!(await b.count())) return;
    await b.click({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(400);
  }
}
mkdirSync(out, { recursive: true });
const port = Number(process.env.PORT || 8771);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const heroes = [...party, 'paladin', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger', 'mercenary', 'buccaneer', 'lancer', 'reaper'];
const base = { seed: 7, crowns: 9000, stones: 25, unlocked: heroes, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armies: {}, armySeen: [], achievements: [], stash: [], opened: ['castle'] };
// (KEEP-MAP 5: the mid and full castles have the gate buildings standing too: the Hall of Heroes and the Sanctum, and the Shrine at the full)
const castles = {
  fresh: { castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: false },
  mid: { castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, heroHall: 1, sanctum: 1 }, chapel: true },
  // (WATCHTOWER-GONE: a middling castle that built the Watchtower, a building behind it on its side)
  tower: { castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, watchtower: 2, heroHall: 1, sanctum: 1 }, chapel: true },
  max: { castle: { treasury: 5, barracks: 7, armoury: 7, mageTower: 7, stable: 5, library: 5, chapel: 3, watchtower: 3, hall: 4, heroHall: 1, sanctum: 1, shrine: 1 }, chapel: true },
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  for (const w of widths) for (const [name, c] of Object.entries(castles)) {
    if (only && !only.split(',').includes(name)) continue;
    const tag = sizes ? `-${w}` : '';
    const context = await browser.newContext({ viewport: { width: w, height: PHONES[w] }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.addInitScript((s) => {
      if (sessionStorage.getItem('km-shot')) return;
      sessionStorage.setItem('km-shot', '1');
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, { ...base, ...c });
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('castle'); });
    await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && (!('rendered' in m) || (m.rendered && [...m.pics.values()].every(Boolean))); }, null, { timeout: 90000 });
    await page.waitForTimeout(2500);
    await clearCards(page);
    for (const time of ['day', 'dusk']) {
      await page.evaluate((night) => { const m = window.__game.home.castle.map; m.nightNow = () => night; m.draw(); }, time === 'dusk');
      await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !('rendered' in m) || (m.rendered && [...m.pics.values()].every(Boolean)); }, null, { timeout: 90000 });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${out}/${prefix}-${name}-${time}${tag}.jpg`, type: 'jpeg', quality: 82 });
      console.log(`${prefix}-${name}-${time}${tag}`);
      if (close) {
        // (CASTLE-DETAIL 2: the map at its closest zoom over the keep, then back)
        await page.evaluate(() => { const m = window.__game.home.castle.map; m.homeAt = { ...m.cam }; m.cam = { x: 512, y: 780, s: 1.1 }; m.draw(); });
        // (the pieces' full sizes cut, a few a frame, before the shot: what the frame asked for (`want`); RAVENS 4: not the whole queue cut
        // ahead in idle time, which at dusk, with the life drawn every frame, the page may not reach for a long while)
        await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !m.want?.size; }, null, { timeout: 30000 });
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${out}/${prefix}-${name}-${time}-close${tag}.jpg`, type: 'jpeg', quality: 82 });
        await page.evaluate(() => { const m = window.__game.home.castle.map; m.cam = m.homeAt; m.draw(); });
        console.log(`${prefix}-${name}-${time}-close${tag}`);
      }
      if (mid) {
        await page.evaluate(() => { const m = window.__game.home.castle.map; m.homeAt = { ...m.cam }; m.cam = { x: 512, y: 760, s: 0.74 }; m.draw(); });
        await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !m.want?.size; }, null, { timeout: 30000 });
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${out}/${prefix}-${name}-${time}-mid${tag}.jpg`, type: 'jpeg', quality: 82 });
        await page.evaluate(() => { const m = window.__game.home.castle.map; m.cam = m.homeAt; m.draw(); });
        console.log(`${prefix}-${name}-${time}-mid${tag}`);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
