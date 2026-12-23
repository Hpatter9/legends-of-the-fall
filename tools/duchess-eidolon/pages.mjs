// DUCHESS-EIDOLON's pages at the three upright phones (docs/notes/duchess-eidolon.md): the Pact Gallery with her place bare (one Eidolon bound, and all six) and
// filled, and the horn's fan of seven. Her switch is put on by `?seventh`, which the page reads under automation only.
//   npm run web && OUT=<folder> node tools/duchess-eidolon/pages.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const OUT = process.env.OUT ?? 'out/duchess-eidolon';
const PORT = Number(process.env.PORT ?? 9091);
const root = process.env.ROOT ?? 'out/web';
mkdirSync(OUT, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css', mp4: 'video/mp4' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) return void r.writeHead(404).end();
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' }).end(readFileSync(p));
}).listen(PORT);
const SIX = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let faults = 0;
async function shoot([W, H], name, bound, on = true) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => (faults++, console.log('PAGE ERROR', name, e.message)));
  page.on('response', (r) => r.status() === 404 && (faults++, console.log('404', r.url())));
  const save = { seed: 7, crowns: 1200, unlocked: PARTY, party: PARTY, pulls: 0, castle: { treasury: 1, barracks: 1 }, shards: {}, stars: {}, xp: Object.fromEntries(PARTY.map((k) => [k, 180000])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'], eidolons: { horn: 1000, bound, chosen: bound.at(-1), confirmed: true } };
  await page.addInitScript((m) => {
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, { ...save, ...settled(save) });
  await page.goto(`http://localhost:${PORT}/${on ? '?seventh=1' : ''}`, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.__game.home.openGallery());
  await page.waitForSelector('#pactGallery .ecnAlcove');
  await page.waitForTimeout(900);
  await page.evaluate(() => (document.querySelector('.ecnSeventh') ?? [...document.querySelectorAll('.ecnAlcove')].at(-1)).scrollIntoView({ block: 'end' }));
  await page.waitForTimeout(300);
  const cut = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.ecnAlcove *')].some((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible'));
  if (cut) faults++;
  await page.screenshot({ path: `${OUT}/${name}-${W}.png` });
  if (await page.evaluate(() => (document.querySelector('.ecnSeventh')?.click(), !!document.querySelector('.ecnSeventh')))) {
    await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector('.ecnDetail').scrollIntoView({ block: 'end' }));
    await page.screenshot({ path: `${OUT}/${name}-tapped-${W}.png` });
  }
  console.log(name, W, cut ? 'CUT' : 'ok');
  await ctx.close();
}
for (const size of [[360, 780], [393, 852], [412, 915]]) {
  await Promise.all([
    shoot(size, 'off', ['askel'], false),
    shoot(size, 'bare', ['askel']),
    shoot(size, 'six', SIX),
    shoot(size, 'filled', [...SIX, 'duchess']),
  ]);
}
await browser.close();
srv.close();
console.log(faults ? `${faults} FAULTS` : 'no faults');
process.exit(faults ? 1 : 0);
