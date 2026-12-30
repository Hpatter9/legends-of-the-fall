// COMBAT-ZOOM (docs/notes/combat-zoom.md): a regular fight mid-wave, filmed and measured. Each second it logs the fight camera: its zoom
// (and the layout's scale), a tile's width on the screen, and every fighter and the king's disc it leaves off the screen; at set times
// it saves a picture, or with --clip a frame every 32 ms (`--every`) of the wave.
//
//   npm run web && node tools/combat-zoom/shots.mjs [--size 393x852] [--army golems] [--stage 4] [--end 20000] [--clip] [--tag before]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 9071);
const OUT = process.env.OUT ?? 'out/combat-zoom';
const SIZE = opt('--size', '393x852');
const [W, H] = SIZE.split('x').map(Number);
const ARMY = opt('--army', 'golems');
const STAGE = Number(opt('--stage', '4'));
const END = Number(opt('--end', '20000'));
const CLIP = args.includes('--clip');
/** The game's time between two frames of a clip (ms). */
const EVERY = Number(opt('--every', '32'));
const TAG = opt('--tag', 'now');
const AT = opt('--at', '4000,8000,12000').split(',').map(Number);
mkdirSync(OUT, { recursive: true });

const root = process.env.ROOT ?? 'out/web';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
let errors = 0;

const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: CLIP ? 2 : 1, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
await page.addInitScript(([owned, xp, rest]) => {
  let z = 0x2545f491;
  Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  if (sessionStorage.getItem('cz-set')) return;
  sessionStorage.setItem('cz-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'castle'], ...rest }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
}, [PARTY, xpAt(20), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(1500);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
await page.evaluate(() => {
  const g = window.__game;
  window.__step = (ms) => {
    for (let t = 0; t < ms; t += 16) g.frame(16, 16);
    g.app.render();
  };
});
await page.evaluate(([party, stage, army]) => {
  const g = window.__game;
  g.app.ticker.start();
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  g.autoArrange(true);
}, [PARTY, STAGE, ARMY]);
await page.waitForTimeout(800);
const gotIt = async () => { for (let i = 0; i < 10; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Got it/.test(x.textContent ?? '') && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(450); } };
await gotIt();
const deploy = await page.evaluate(() => ({ scale: window.__game.scale, zoom: window.__game.zoom }));
await page.evaluate(() => { document.getElementById('fight').click(); window.__game.watchLoop = () => {}; window.__game.app.ticker.stop(); });
for (let i = 0; i < 4; i++) { await page.evaluate(() => window.__step(64)); await page.waitForTimeout(200); await gotIt(); }

/** The camera now: its zoom, a tile's width on the screen, and what of the fight it leaves off the screen. */
const measure = () => page.evaluate(() => {
  const g = window.__game;
  const k = g.scale * g.zoom;
  const cv = g.app.canvas.getBoundingClientRect();
  const sx = cv.width / g.app.screen.width;
  const panel = document.getElementById('panel').getBoundingClientRect().top;
  const off = [];
  for (const u of g.b.units.filter((x) => x.alive)) {
    const s = g.sprites.get(u.id);
    if (!s) continue;
    const p = s.root.getGlobalPosition();
    const x = cv.left + p.x * sx;
    const y = cv.top + p.y * sx;
    if (x < 0 || x > innerWidth || y < 60 || y > panel) off.push(`${u.side}:${u.def}`);
  }
  const disc = g.kingField?.feet?.();
  let king = 'none';
  if (disc) {
    const p = g.world.toGlobal(disc);
    const x = cv.left + p.x * sx;
    const y = cv.top + p.y * sx;
    king = x < 0 || x > innerWidth || y > panel ? 'off' : 'on';
  }
  return { t: g.b.t, phase: g.b.phase, scale: +g.scale.toFixed(3), zoom: +g.zoom.toFixed(3), tile: +(64 * k * sx).toFixed(1), tileShare: +((64 * k * sx) / innerWidth).toFixed(3), foes: g.b.units.filter((x) => x.alive && x.side === 'foe').length, off, king };
});
console.log('deploy', JSON.stringify(deploy));
let n = 0;
let shotAt = 0;
const log = [];
for (let t = 0; t <= END; t += CLIP ? EVERY : 250) {
  await page.evaluate((ms) => window.__step(ms), CLIP ? EVERY : 250);
  if (CLIP) {
    await page.waitForTimeout(30);
    await page.screenshot({ path: `${OUT}/clip-${TAG}-${String(n++).padStart(4, '0')}.png` });
  }
  if (t % (CLIP ? EVERY * Math.round(1000 / EVERY) : 1000) === 0) {
    const m = await measure();
    log.push(m);
    console.log('cam', JSON.stringify(m));
    if (m.phase !== 'fight') break;
  }
  if (!CLIP && shotAt < AT.length && t >= AT[shotAt]) {
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${OUT}/${TAG}-${W}-${AT[shotAt]}.png` });
    shotAt++;
  }
}
writeFileSync(`${OUT}/${TAG}-${W}.json`, JSON.stringify(log));
console.log('page errors', errors);
await browser.close();
srv.close();
