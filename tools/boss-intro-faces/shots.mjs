// BOSS-INTRO-FACES (docs/notes/foe-hires.md): the boss's intro card, as a boss's wave is set up, for three bosses without a
// painting of their own (the orcs', the undead's and the beasts' first bosses), at 393x852, 360x780 and 412x915 at a device pixel ratio of 3.
//   npm run web && node tools/boss-intro-faces/shots.mjs [prefix]      (ROOT=<another build> for the "before")
// Writes docs/samples/boss-intro-faces/<prefix>-<boss>-<w>.webp and checks the card shows the painting (or, before, the sprite).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9041);
const root = process.env.ROOT ?? 'out/web';
const prefix = process.argv[2] ?? 'after';
const OUT = 'docs/samples/boss-intro-faces';
const BOSSES = [['orcs', 8, 'orcChieftain'], ['undead', 8, 'boneCaptain'], ['beasts', 8, 'alphaWolf']];
const SIZES = [[393, 852], [360, 780], [412, 915]];
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
let errors = 0;

for (const [w, h] of SIZES) {
  for (const [army, stage, boss] of BOSSES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true });
    const page = await ctx.newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
    await page.addInitScript(([owned]) => {
      if (sessionStorage.getItem('bi-set')) return;
      sessionStorage.setItem('bi-set', '1');
      localStorage.clear();
      localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'] }));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
    }, [PARTY]);
    await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    const clear = async () => { for (let i = 0; i < 8; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it.*|Skip tutorial|Skip)$/.test(x.textContent.trim())); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(400); } };
    await page.evaluate(([party, army, stage]) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => {});
      g.startRun(r);
      g.autoArrange(true);
    }, [PARTY, army, stage]);
    // (the card plays as the boss's wave is set up, at the deploy: `startIntro`)
    try {
      await page.waitForFunction(() => { const c = document.getElementById('bossCard'); return c && !c.hidden && c.querySelector('canvas, .bossIntroArt'); }, null, { timeout: 20000, polling: 50 });
      await page.waitForTimeout(700);
      const what = await page.evaluate(() => { const c = document.getElementById('bossCard'); const f = c.querySelector('canvas, .bossIntroArt'); const b = f.getBoundingClientRect(); return { kind: f.className || f.tagName, box: [b.x, b.y, b.width, b.height].map(Math.round), loaded: f.tagName !== 'IMG' || f.complete }; });
      const png = `${OUT}/${prefix}-${boss}-${w}.png`;
      await page.screenshot({ path: png });
      execFileSync('python3', ['-c', `from PIL import Image; import os; Image.open(${JSON.stringify(png)}).save(${JSON.stringify(png.replace('.png', '.webp'))}, quality=82, method=6); os.remove(${JSON.stringify(png)})`]);
      console.log(boss, `${w}x${h}`, JSON.stringify(what));
    } catch (e) {
      errors++;
      console.log('FAILED', boss, w, String(e.message).split('\n')[0]);
    }
    await ctx.close();
  }
}
console.log('page errors:', errors);
await browser.close();
srv.close();
process.exit(errors ? 1 : 0);
