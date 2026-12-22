// FOES-TIRE (docs/notes/foes-tire.md): a fight in the built page held past its first minute with a foe that heals, at the three phones: the line
// that says the foes tire, once; then the clock run out with no life left, and the last card saying so. Fails if either is missing.
//   node tools/foes-tire/shots.mjs [--root out/web] [--out out/foes-tire]
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const root = arg('--root', 'out/web'), out = arg('--out', 'out/foes-tire'); mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => { const f = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`; if (!existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise((ok) => server.once('listening', ok));
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const meta = { seed: 7, crowns: 900, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armies: {}, armySeen: [], achievements: [], lecternGone: true, castle: { treasury: 1, barracks: 1 } };
const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const page = await ctx.newPage(); const faults = [];
    page.on('pageerror', (e) => faults.push(String(e)));
    await page.addInitScript((m) => { localStorage.setItem('legends.meta', JSON.stringify(m)); localStorage.setItem('lotf-tips-off', '1'); localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' })); }, meta);
    await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1200);
    await page.evaluate((party) => {
      document.getElementById('tipSkip')?.click();
      const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      g.autoArrange(true);
    }, party);
    await page.waitForTimeout(900);
    const clear = async () => { for (let i = 0; i < 4; i++) { const b = page.locator('button:visible', { hasText: /^\s*(Got it.*|Later|Close)\s*$/ }).first(); if (!(await b.count())) return; await b.click({ timeout: 1500 }).catch(() => undefined); await page.waitForTimeout(350); } };
    await clear();
    await page.evaluate(() => document.getElementById('fight').click());
    await page.waitForTimeout(700); await clear(); await page.waitForTimeout(900); await clear();
    await page.waitForFunction(() => window.__game.b?.phase === 'fight', null, { timeout: 30000 });
    // (nobody can win or fall; a wounded foe has a cabbage at its feet, the plainest healing there is; and the clock put on to the minute)
    const hold = () => page.evaluate(() => { const b = window.__game.b; for (const u of b.units) { if (!u.alive) continue; u.maxHp = 1e7; u.hp = Math.max(u.hp, 5e6); } });
    await hold(); await page.evaluate(() => { const b = window.__game.b; b.t = 59800; const f = b.units.find((u) => u.side === 'foe' && u.alive); window.__feed = setInterval(() => { b.cabbages = b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => ({ u: u.u, v: u.v })); }, 60); void f; });
    await page.waitForFunction(() => /foes tire/.test(document.querySelector('.reviveLine')?.textContent ?? ''), null, { timeout: 20000 }); await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/tire-${w}.jpg`, type: 'jpeg', quality: 80 });
    await page.evaluate(() => { clearInterval(window.__feed); const b = window.__game.b; if (b.lives) b.lives.left = 0; b.t = (b.timeLimit ?? 120000) - 300; });
    await page.waitForFunction(() => /Time ran out/.test(document.getElementById('summary')?.textContent ?? ''), null, { timeout: 30000 }); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/card-${w}.jpg`, type: 'jpeg', quality: 80 });
    const said = await page.evaluate(() => document.getElementById('summary').textContent); assert.deepEqual(faults, []); console.log(w, said); await ctx.close();
  }
} finally { await browser.close(); server.close(); }
