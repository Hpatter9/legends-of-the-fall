// COOL-RUN (docs/notes/cool-run.md): the same fight and the same menu, before and after, at the three upright phone sizes, at three
// device pixels to a CSS pixel (as a Galaxy S21 or an iPhone draws), so the canvas's drop from three to two can be seen for blur.
// Each picture is the build's own screenshot; `pair.py` beside it lays a before and an after side by side, with a close-up of the
// board's words (names and damage numbers), into docs/samples/cool-run/.
//
//   npm run web && cp -r out/web /tmp/after && ROOT_BEFORE=<the old build> ROOT_AFTER=/tmp/after node tools/cool-run/shots.mjs <out dir>
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const OUT = process.argv[2] ?? 'cool-shots';
mkdirSync(OUT, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', css: 'text/css', svg: 'image/svg+xml' };
const serve = (root, port) => createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(port);
const builds = { before: [process.env.ROOT_BEFORE, 9201], after: [process.env.ROOT_AFTER ?? 'out/web', 9202] };
const servers = Object.values(builds).map(([root, port]) => serve(root, port));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const xp = Math.round(30 * 39 * 40 * 4);
/** The first-time cards ("Got it", "Got it · next") cleared, so the picture is the screen itself. */
const clear = async (page) => { for (let i = 0; i < 12; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Got it/.test(x.textContent?.trim() ?? '') && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(450); } };

for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  for (const [name, [, port]] of Object.entries(builds)) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.addInitScript(([owned, xp]) => {
      if (sessionStorage.getItem('shot-set')) return;
      sessionStorage.setItem('shot-set', '1');
      localStorage.clear();
      localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'] }));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
    }, [PARTY, xp]);
    await page.goto(`http://localhost:${port}/?nocool`, { timeout: 240000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
    await page.waitForTimeout(3000);
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    // (the menu: the War Room, a standard ornate menu over the camp)
    await page.evaluate(() => { window.__game.home.show('battle'); window.__game.home.openArmies(); });
    await page.waitForTimeout(1500);
    await clear(page);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${OUT}/menu-${w}-${name}.png` });
    // (the fight: the Orc Warband's fifteenth wave, a few seconds in, the battle's clock then held so both builds show the same moment)
    await page.mouse.click(w / 2, 300);
    await page.evaluate(([party]) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => {});
      g.startRun(r);
      g.autoArrange(true);
    }, [PARTY]);
    await page.waitForTimeout(1500);
    await clear(page);
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.getElementById('fight').click());
    await page.waitForTimeout(800);
    await clear(page);
    await page.waitForTimeout(3700);
    await clear(page);
    await page.screenshot({ path: `${OUT}/fight-${w}-${name}.png` });
    await ctx.close();
    console.log(`${w}x${h} ${name}`);
  }
}
await browser.close();
for (const s of servers) s.close();
