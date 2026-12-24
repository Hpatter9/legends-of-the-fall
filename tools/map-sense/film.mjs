// MAP-SENSE: the party marching across a join of an army's road, filmed (the wave is won for it: its foes are left one breath of life):
//   node tools/map-sense/film.mjs <web dir> <out dir> <name> --army orcs --stage 3      writes <out dir>/<name>.webm
// (the rest as shots.mjs:) each land's battlefield stood back and whole, on the same three seeds and shapes (tools/living-fields/plan.mjs --shots):
//   node tools/map-sense/shots.mjs <web dir> <out dir> <tag> [--lands plains,forge] [--size 393x852] [--dsf 2] [--port 8140] [--one]
//   ... --army orcs [--stage 9] [--back]      an army's wave on its road (`--back`: the camera stood back over the whole road so far)
// Every card that hides the board (Close, Got it, Later) is clicked away before each picture; the fighters stay, so what hides them shows.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const flag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const [root, out, tag] = args;
const [w, h] = (flag('--size') ?? '393x852').split('x').map(Number);
const only = flag('--lands')?.split(',');
const army = flag('--army');
const stages = (flag('--stage') ?? '2').split(',').map(Number);
const port = +(flag('--port') ?? 8140);
mkdirSync(out, { recursive: true });
const plan = JSON.parse(spawnSync(process.execPath, ['tools/living-fields/plan.mjs', '--shots'], { encoding: 'utf8' }).stdout);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css', webp: 'image/webp', mp4: 'video/mp4' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(port);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let errors = 0;
const PARTY = ['knight', 'archer', 'cleric', 'paladin', 'wizard'];
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, recordVideo: { dir: out, size: { width: w, height: h } } })).newPage();
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
await page.addInitScript(([owned]) => {
  if (sessionStorage.getItem('ms-set')) return;
  sessionStorage.setItem('ms-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, stones: 30, unlocked: owned, party: owned, pulls: 0, dry: 0, dryMythic: 0, chapel: true, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, unlock: {}, stars: {}, xp: {}, bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'] }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
}, [PARTY]);
await page.goto(`http://localhost:${port}/`, { timeout: 180000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
await page.waitForTimeout(1500);
const away = async () => {
  for (let k = 0; k < 10; k++) {
    const hit = await page.evaluate(() => {
      const all = [...document.querySelectorAll('button, a, [role=button]')].filter((x) => x.offsetParent && getComputedStyle(x).visibility !== 'hidden');
      const say = (re) => all.find((x) => re.test(x.textContent.trim()));
      const b = say(/^Skip$/) ?? say(/^(Close|Got it|Later|Not now|Continue|Begin)$/i) ?? say(/^Skip tutorial$/);
      b?.click();
      return b?.textContent;
    });
    if (!hit) return;
    await page.waitForTimeout(700);
  }
};
await away();
await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
const born = Date.now();
await page.evaluate(([seed, party, army, stage]) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { mode: { kind: 'army', army }, tier: 0, stage, area: undefined, seed, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
}, [+(flag('--seed') ?? 4242), PARTY, army, stages[0]]);
for (let k = 0; k < 4; k++) { await page.waitForTimeout(700); await away(); }
await page.evaluate(() => window.__game.autoArrange(true));
await page.waitForTimeout(500);
await away();
await page.evaluate(() => document.getElementById('fight').click());
let from = 0;
let still = 0;
for (let k = 0; k < 400; k++) {
  const on = await page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units) if (u.side === 'foe' && u.alive && g.b.phase === 'fight') u.hp = 1;
    return { phase: g.b.phase, march: !!g.chain?.active, stage: g.run.stage };
  });
  await away();
  if (on.march && !from) from = (Date.now() - born) / 1000;
  if (from && !on.march && ++still > 18) break;
  await page.waitForTimeout(150);
}
const to = (Date.now() - born) / 1000;
const video = page.video();
await page.context().close();
const { renameSync } = await import('node:fs');
renameSync(await video.path(), `${out}/${tag}.webm`);
console.log(JSON.stringify({ march: from, end: to, errors }));
await browser.close();
srv.close();
