// Compare the same staged events on two web builds using each build's own board, fighters and Fx.
// ROOT=out/web OUT=out/trial node tools/painted-battle/capture.mjs
import { record } from './scene.mjs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(process.env.ROOT ?? 'out/web'), out = process.env.OUT ?? 'out/trial';
mkdirSync(out, { recursive: true });
const mime = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', css: 'text/css' };
const srv = createServer((req, res) => {
  const file = resolve(root, req.url.split('?')[0].slice(1) || 'index.html');
  if (!file.startsWith(root + sep) || !existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': mime[file.split('.').pop()] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const party = process.env.FINALE ? ['samurai', 'cleric', 'lightningMage'] : ['samurai', 'wizard', 'knight'];
  await page.addInitScript((owned) => {
    let z = 42;
    Math.random = () => ((z = Math.imul(1664525, z) + 1013904223 | 0) >>> 0) / 4294967296;
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, xp: Object.fromEntries(owned.map((k) => [k, 50000])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'], scenes: ['opening'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, music: 0, effects: 0, quips: false }));
  }, party);
  await page.goto('http://127.0.0.1:' + srv.address().port + '/', { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: process.env.FINALE || process.env.HEROES ? 720000 : 360000 });
  console.log('Loaded');
  await page.evaluate(({ party, elements }) => {
    const g = window.__game;
    g.watchLoop = () => {
    };
    document.getElementById('tipSkip')?.click();
    document.getElementById('home').hidden = true;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    // The army map sits above Earthquake's maximum height. Seed 77 has open, low ground.
    if (elements) {
      r.seed = 77;
      delete r.mode;
    }
    g.startRun(r);
    g.autoArrange(true);
    g.app.ticker.stop();
    g.fx.show(g.b, []);
  }, { party, elements: !!(process.env.ELEMENTS || process.env.FINALE || process.env.HEROES) });
  await page.waitForTimeout(2000);
  console.log(await page.evaluate(() => {
    const g = window.__game;
    g.app.ticker.stop();
    return [g.b.board.w, g.b.board.d, g.b.units.map((u) => [u.def, u.id, u.u, u.v]), window.__bfxMem()];
  }));
  const magic = !!(process.env.MAGIC || process.env.FIELDS || process.env.WALLS || process.env.RISING || process.env.ILLUSIONS || process.env.ELEMENTS || process.env.FINALE);
  if (process.env.HEROES) await (await import("./heroes.mjs")).heroes(page, out);
  else if (process.env.PHONES !== 'only') await record(page, out, 'all', magic);
  if (!process.env.HEROES && process.env.PHONES) await record(page, out, 'phones', magic);
  if (errors.length) throw Error(errors.join('\n'));
} finally {
  await browser.close();
  srv.close();
}
