// CASTLE-DETAIL: a short clip of the Castle map panned slowly over a fully built castle at 393x852, by day and then at dusk, close enough
// to see the stone, the roofs and the trees: the camera stepped by hand frame by frame (each frame drawn, then photographed), so the clip
// is smooth whatever the machine. Writes <out>/castle-pan.mp4 (ffmpeg).
//   npm run web && node tools/keep-map/pan-clip.mjs [--out docs/samples/castle-detail] [--root out/web]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/castle-detail');
const root = arg('--root', 'out/web');
const frames = `${process.env.FRAMES_DIR ?? 'out/castle-pan'}`;
mkdirSync(out, { recursive: true });
mkdirSync(frames, { recursive: true });
const port = Number(process.env.PORT || 8791);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const heroes = [...party, 'paladin', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger', 'mercenary', 'buccaneer', 'lancer', 'reaper'];
const meta = { seed: 7, crowns: 9000, stones: 25, unlocked: heroes, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armies: {}, armySeen: [], achievements: [], stash: [], opened: ['castle', 'tower', 'calamity'], castle: { treasury: 5, barracks: 7, armoury: 7, mageTower: 7, stable: 5, library: 5, chapel: 3, smithy: 3, watchtower: 3, hall: 4 }, chapel: true };
const FPS = 24;
const N = FPS * 4;

const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('km-clip')) return;
    sessionStorage.setItem('km-clip', '1');
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
  }, meta);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('castle'); });
  await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
  const box = await page.locator('.kmCanvas').boundingBox();
  let f = 0;
  for (const time of ['day', 'dusk']) {
    await page.evaluate((night) => { const m = window.__game.home.castle.map; m.nightNow = () => night; m.draw(); }, time === 'dusk');
    await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
    await page.waitForTimeout(1500);
    // (from the keep's gate up past the keep to the far wall and out over the land, at a close zoom; dusk goes the other way)
    const path = await page.evaluate(() => { const m = window.__game.home.castle.map; return { ...m.cam }; });
    const s = 1.1; // (the closest the map zooms)
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      const e = k * k * (3 - 2 * k);
      const t = time === 'day' ? e : 1 - e;
      // (CASTLE-DETAIL 2: drawn until the pieces' full sizes are cut, so each frame shows them)
      await page.evaluate(({ x, y, s }) => { const m = window.__game.home.castle.map; m.cam = { x, y, s }; m.draw(); }, { x: path.x - 120 + 240 * t, y: path.y + 160 - 360 * t, s });
      await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !m.want?.size && !m.cutting; }, null, { timeout: 30000 });
      await page.screenshot({ path: `${frames}/f${String(f++).padStart(4, '0')}.png`, clip: box });
    }
  }
  await context.close();
} finally {
  await browser.close();
  server.close();
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${frames}/f%04d.png`, '-vf', 'scale=trunc(iw/4)*2:trunc(ih/4)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', `${out}/castle-pan.mp4`]);
console.log(`${out}/castle-pan.mp4`);
