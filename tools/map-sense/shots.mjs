// MAP-SENSE: each land's battlefield stood back and whole, on the same three seeds and shapes (tools/living-fields/plan.mjs --shots):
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
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(flag('--dsf') ?? 2) })).newPage();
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
const jobs = army ? stages.map((stage) => [`army-${army}`, { seed: +(flag('--seed') ?? 4242), layout: String(stage) }, stage]) : Object.entries(plan).filter(([l]) => !only || only.includes(l)).flatMap(([l, list]) => (args.includes('--one') ? list.slice(0, 1) : list).map((x) => [l, x, 3]));
for (const [land, { seed, layout }, stage] of jobs) {
  await page.evaluate(([area, seed, party, army, stage]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { ...(army ? { mode: { kind: 'army', army }, tier: 0, stage, area: undefined } : { mode: { kind: 'run' }, stage: 3, area }), seed, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
  }, [land, seed, PARTY, army, stage]);
  await page.waitForTimeout(900);
  await away();
  await page.evaluate(() => window.__game.autoArrange(true));
  await page.waitForTimeout(700);
  await away();
  const back = args.includes('--back');
  await page.evaluate((back) => {
    const g = window.__game;
    if (g.intro) g.endIntro();
    if (back) return void g.overview(true);
    g.manualCam = true;
    g.camTouchAt = performance.now() + 1e7;
    g.zoom = g.tzoom = g.minZoom();
    g.cx = g.tx = (g.bbox.x0 + g.bbox.x1) / 2;
    g.cy = g.ty = (g.bbox.y0 + g.bbox.y1) / 2;
    g.clampCam();
    g.place();
  }, back);
  await page.waitForTimeout(800);
  await away();
  if (back) for (let k = 0; k < 6; k++) { await page.waitForTimeout(2000); await away(); }
  await page.evaluate(() => document.querySelectorAll('.tut, #tut, #tutorial').forEach((x) => (x.hidden = true)));
  await page.screenshot({ path: `${out}/${tag}-${land}-${layout}${back ? '-road' : ''}.png` });
  console.log(land, layout);
}
console.log('page errors:', errors);
await browser.close();
srv.close();
