// FIRST-STEPS 2 (docs/notes/first-steps.md): the "A lone copy" mark in place. A save past the guided run starts an army run with a grade-2
// knight, an archer and a grade-1 knight; the first two are set out, so the grade-1 knight waits on the bench, neither placeable (one of
// each) nor mergeable. The mark is photographed and checked (on the card, the card clear of it and on the screen), then Next.
//
//   npm run web && node tools/first-steps/lone.mjs     (docs/samples/first-steps/lone-<w>.jpg at 393x852, 360x780 and 412x915)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9081);
const root = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/first-steps';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css', svg: 'image/svg+xml', jpg: 'image/jpeg' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
const RUN_ORDER = [...readFileSync('src/firstStepsRules.ts', 'utf8').matchAll(/^    id: '(\w+)',\n    part: 'run',/gm)].map((m) => m[1]);
const fails = [];
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fails.push(`${w}: page error: ${e.message}`));
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate((done) => {
    localStorage.clear();
    const party = ['knight', 'archer', 'samurai'];
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 300, stones: 0, unlocked: party, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: { knight: 400, archer: 400, samurai: 400 }, bestStage: 3, tower: 0, daily: {}, bosses: [], achievements: [], claimed: [], armies: {}, armySeen: ['orcs'], stash: [], tutorials: [], firstSteps: { done: [...done, 'campTrophy', 'campHeroes', 'campRecruit', 'campBattle', 'campDaily'], ran: true } }));
    localStorage.setItem('legends.tips', JSON.stringify(['home', 'deploy', 'fight', 'mana', 'skill', 'summon', 'retry', 'crowns', 'recycle', 'runes']));
  }, RUN_ORDER);
  await page.reload();
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 180000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 20, event: undefined, roster: [{ id: 100, kind: 'knight', grade: 2, paid: 60 }, { id: 101, kind: 'archer', grade: 1, paid: 30 }, { id: 102, kind: 'knight', grade: 1, paid: 30 }], squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  });
  await page.waitForFunction(() => !!document.querySelector('#coachCard .om'), null, { timeout: 30000 }).catch(() => fails.push(`${w}: no mark`));
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => {
    const card = document.querySelector('#coachCard .om');
    if (!card) return null;
    const ring = document.querySelector('#coach .coRing').getBoundingClientRect();
    const lone = [...document.querySelectorAll('#bench .card:not(.placed)')].map((c) => c.getBoundingClientRect())[0];
    const c = card.getBoundingClientRect();
    return { title: card.querySelector('.omTitle').textContent, line: card.querySelector('.coLine').textContent, ring: [ring.left, ring.top, ring.width, ring.height], lone: lone && [lone.left, lone.top, lone.width, lone.height], card: [c.left, c.top, c.width, c.height] };
  });
  await page.screenshot({ path: `${OUT}/lone-${w}.jpg`, type: 'jpeg', quality: 82 });
  if (s) {
    const [rx, ry, rw, rh] = s.ring;
    const [lx, ly, lw, lh] = s.lone ?? [0, 0, 0, 0];
    const [cx, cy, cw, ch] = s.card;
    if (s.title !== 'A lone copy') fails.push(`${w}: the mark is "${s.title}"`);
    if (!(lx + lw / 2 > rx && lx + lw / 2 < rx + rw && ly + lh / 2 > ry && ly + lh / 2 < ry + rh)) fails.push(`${w}: the ring is not on the lone card`);
    if (cx < rx + rw && rx < cx + cw && cy < ry + rh && ry < cy + ch) fails.push(`${w}: the card covers the lit thing`);
    if (cx < 0 || cy < 0 || cx + cw > w + 0.5 || cy + ch > h + 0.5) fails.push(`${w}: the card runs off the screen`);
    console.log(`${w}: "${s.title}": ${s.line}`);
  }
  await ctx.close();
}
await browser.close();
srv.close();
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
console.log('all checks passed');
