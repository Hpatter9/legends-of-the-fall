// HERO-HIRES (docs/notes/hero-hires.md): the automatic cool mode still steps the stage down from the full setting's resolution. A fight
// at 412x915 at a device pixel ratio of 3, the CPU throttled (CPU=6 by default), the automatic mode left on; the board's resolution and
// the canvas's image-rendering are read each second until the cool mode has come on (or 60 seconds pass). After `npm run web`:
//   node tools/hero-hires/coolstep.mjs            fails unless the stage starts at 3 and ends at the saver's 1.5
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const CPU = Number(process.env.CPU ?? 6);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = 'out/web/' + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(9033);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 3, hasTouch: true });
const page = await ctx.newPage();
page.setDefaultTimeout(240000);
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
await page.addInitScript((party) => {
  if (sessionStorage.getItem('cs-set')) return;
  sessionStorage.setItem('cs-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: party, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'] }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
}, PARTY);
await page.goto('http://localhost:9033/');
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(1500);
await page.evaluate((party) => {
  document.getElementById('tipSkip')?.click();
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  g.autoArrange(true);
}, PARTY);
await page.waitForTimeout(1000);
const read = () => page.evaluate(() => ({ res: window.__game.app.renderer.resolution, rendering: window.__game.app.canvas.style.imageRendering, cool: document.documentElement.classList.contains('lowPower') }));
const start = await read();
console.log('start', JSON.stringify(start));
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await page.evaluate(() => document.getElementById('fight').click());
let last = start;
for (let s = 0; s < 60; s++) {
  await page.waitForTimeout(1000);
  last = await read();
  if (last.cool) break;
}
console.log('end', JSON.stringify(last));
const ok = start.res === 3 && start.rendering === 'pixelated' && last.cool && last.res === 1.5 && last.rendering === 'pixelated';
console.log(ok ? 'ok: the stage starts at 3 and the automatic cool mode steps it down to 1.5' : 'FAIL');
await browser.close();
srv.close();
process.exit(ok ? 0 : 1);
