// TAVERN-FIT (docs/notes/tavern-fit.md): opens the tavern (the Heroes tab) with a mid-game save at the three upright phone sizes, on
// both of its tabs and every page of Tavern services, and fails if anything shown scrolls: the tavern's page itself, or any visible
// element whose content is taller or wider than its box with scrolling on. Run after `npm run web`.
//   node tools/tavern-fit/check.mjs              the check
//   node tools/tavern-fit/check.mjs --shots DIR  also a picture of each tab at each size into DIR (`<tab>-<width>.png`)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = createRequire('/usr/lib/node_modules/')('playwright'); }
const root = 'out/web';
const shotsAt = process.argv.indexOf('--shots');
const shots = shotsAt > 0 ? process.argv[shotsAt + 1] : '';
if (shots) mkdirSync(shots, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', webmanifest: 'application/manifest+json' };
const server = createServer((q, r) => {
  let path = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (existsSync(path) && statSync(path).isDirectory()) path += '/index.html';
  if (!existsSync(path)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(path));
}).listen(0);
const port = server.address().port;
const browser = await playwright.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// A mid-game save: twelve heroes at mixed levels, a party, a castle, crowns and stones.
const owned = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'cleric', 'ranger', 'barbarian', 'paladin', 'druid', 'warlock', 'lancer'];
const save = { seed: 7, crowns: 4200, stones: 10, unlocked: owned, party: owned.slice(0, 5), pulls: 30, dry: 0, dryMythic: 0, castle: { treasury: 3, barracks: 2, armoury: 2, mageTower: 1, stable: 1, library: 1 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((kind, i) => [kind, 30 * (24 - i) * (25 - i)])), bestStage: 24, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead'] };
const failures = [];
let checks = 0;
const check = (name, ok, detail = '') => { checks++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) failures.push(name); };
// Every visible element under the tavern whose content overflows a box that scrolls (the page itself included).
const scrollers = () => {
  const out = [];
  const host = document.querySelector('.ptTavern');
  for (const node of [host, ...host.querySelectorAll('*')]) {
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height || node.closest('[hidden]') || node.closest('.omVeil')) continue;
    const s = getComputedStyle(node);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    const y = /(auto|scroll)/.test(s.overflowY) && node.scrollHeight > node.clientHeight + 1;
    const x = /(auto|scroll)/.test(s.overflowX) && node.scrollWidth > node.clientWidth + 1;
    if (x || y) out.push(`${node.tagName.toLowerCase()}.${[...node.classList].join('.')} ${node.scrollWidth}x${node.scrollHeight} in ${node.clientWidth}x${node.clientHeight}`);
  }
  return out;
};
// Everything the player can tap in the tavern lies inside the screen and above the bottom tab bar.
const offScreen = () => {
  const bar = document.getElementById('hmTabs')?.getBoundingClientRect();
  const floor = bar && bar.height ? bar.top : innerHeight;
  const out = [];
  for (const node of document.querySelectorAll('.ptTavern button, .ptTavern [role=tab]')) {
    if (node.closest('[hidden]') || node.closest('.omVeil') || node.classList.contains('ptGuest') || getComputedStyle(node).visibility === 'hidden') continue;
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.top < -1 || r.bottom > floor + 1 || r.left < -1 || r.right > innerWidth + 1) out.push(`${node.className}:${(node.textContent || '').trim().slice(0, 24)} ${Math.round(r.top)}-${Math.round(r.bottom)} (floor ${Math.round(floor)})`);
  }
  return out;
};
try {
  for (const [width, height] of [[360, 780], [393, 852], [412, 915]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: shots ? 2 : 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript((save) => {
      if (sessionStorage.getItem('tf-set')) return;
      sessionStorage.setItem('tf-set', '1');
      localStorage.clear();
      localStorage.setItem('legends.meta', JSON.stringify(save));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
    }, save);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('heroes'); });
    await page.waitForFunction(() => window.__game.home.tab === 'heroes' && !window.__game.home.slide, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    await page.locator('.ptTavern img').evaluateAll((images) => Promise.all(images.map((image) => image.decode().catch(() => {}))));
    // Close anything the game raised over the page (a notice, a tip).
    await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
    for (const [index, tab] of ['heroes', 'services'].entries()) {
      await page.locator(`#ptTab${index}`).click();
      await page.waitForTimeout(250);
      const pages = index === 1 ? await page.locator('.ptPagerDot').count() || 1 : 1;
      for (let at = 0; at < pages; at++) {
        if (at) { await page.locator('.ptPagerNext').click(); await page.waitForTimeout(350); }
        const name = `${tab}${pages > 1 ? ` page ${at + 1}` : ''} ${width}x${height}`;
        const over = await page.evaluate(scrollers);
        check(`nothing scrolls: ${name}`, !over.length, over.join('; '));
        const off = await page.evaluate(offScreen);
        check(`every button on screen, above the tab bar: ${name}`, !off.length, off.join('; '));
        if (shots && !at) await page.evaluate(() => { document.querySelector('.ptTavern').scrollTop = 0; });
        if (shots && !at) await page.screenshot({ path: `${shots}/${tab}-${width}.png` });
      }
    }
    check(`hero rows: five ${width}`, (await page.locator('.ptHeroPick').count()) === 5);
    check(`no page errors ${width}`, !errors.length, errors.join('; '));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`${checks - failures.length}/${checks} passed`);
if (failures.length) process.exit(1);
