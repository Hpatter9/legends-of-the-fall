// PARTY-LINE: the War Council at the three upright phone sizes, and a frame strip of the line on the bar (a hero marching in, a
// removal, the trait link, the five-strong "Ready!", a weak-to glow):
//   node tools/party-line/shots.mjs [web dir] [out dir] [--tag=after] [--sizes=393,360,412] [--strip] [--calm] [--poses]
// (`--poses`, PARTY-LINE 2: at 393, a party of every class set and its ready poses filmed, then a drag across the grid checked)
// (`--calm`: with reduced motion asked for)
// Checks as it goes: no page errors, nothing on the page wider than it, nothing in the screen that scrolls.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 8853);
const [root = 'out/web', out = 'docs/samples/party-line'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
mkdirSync(out, { recursive: true });
const arg = (k) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0];
const sizes = (arg('sizes') ?? '393,360,412').split(',').map(Number);
const tag = arg('tag') ?? 'after';
const strip = process.argv.includes('--strip');
const calm = process.argv.includes('--calm');
const poses = process.argv.includes('--poses');
// (`--dpr=2`: the page at two device pixels to the CSS pixel, as a phone shows it; the pictures are then twice the size)
const dpr = Number(arg('dpr') ?? 1);
const H = { 393: 852, 360: 780, 412: 915 };
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const HEROES = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'peasant', 'ninjaMonk', 'wanderer', 'lightningMage', 'kitsune', 'karasu', 'yamabushi', 'werewolf', 'minotaur', 'satyr', 'gorgon', 'samuraiCommander', 'paladin', 'cleric', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger'];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let problems = 0;
for (const w of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] ?? 852 }, deviceScaleFactor: dpr, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => (problems++, console.log('PAGE ERROR', e.message)));
  // (at three device pixels the software renderer is slow to take a picture while the line moves)
  page.setDefaultTimeout(120000);
  await page.goto(`http://localhost:${PORT}/?seed=7`);
  await page.evaluate(() => localStorage.setItem('lotf-tips-off', '1'));
  await page.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  // (a save with a good roster and the Golem Forge open: every hero's weakness mark has something to say)
  await page.evaluate((heroes) => {
    const g = window.__game;
    const m = g.meta;
    m.unlocked = [...new Set([...m.unlocked, ...heroes])];
    m.party = [];
    for (const k of heroes) m.xp[k] = 4000 + heroes.indexOf(k) * 700;
    for (const a of ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']) m.armies[a] = m.armies[a] ?? { best: 10, won: 10, clears: 1, stars: { 1: 3 } };
    document.querySelectorAll('.omVeil, #cutscene').forEach((e) => e.remove?.());
    g.party.open('start', () => {}, { army: 'golems', tier: 1 });
  }, HEROES);
  await page.waitForTimeout(1200);
  const check = async (name) => {
    const bad = await page.evaluate(() => {
      const p = document.getElementById('party');
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push('wider than the page');
      for (const e of p.querySelectorAll('*')) {
        if (e.closest('#ptSheet') || e.offsetParent === null) continue;
        const s = getComputedStyle(e);
        if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2) out.push(`scrolls: ${e.id || e.className}`);
      }
      if (p.scrollHeight > p.clientHeight + 2) out.push('the page scrolls');
      return out;
    });
    if (bad.length) (problems += bad.length, console.log(w, name, bad.join('; ')));
  };
  const shot = async (name) => {
    await check(name);
    await page.screenshot({ path: `${out}/${tag}-${name}-${w}.png` });
  };
  await shot('empty');
  // three heroes, then a full five
  await page.evaluate(() => document.getElementById('ptSuggest').click());
  await page.waitForTimeout(3600);
  await shot('full');
  if (poses && w === 393) {
    // PARTY-LINE 2: the ready poses: a guardian, a fighter, an archer, a mage and a healer; clear, then fill to the ready beat
    await page.evaluate(() => { const p = window.__game.party; p.picked = []; p.draw(); });
    await page.waitForTimeout(4500);
    await page.evaluate(() => document.querySelector('.plReady')?.classList.remove('on'));
    await page.evaluate(() => { for (const k of ['knight', 'samurai', 'archer', 'wizard', 'cleric']) window.__game.party.toggle(k); });
    await page.waitForFunction(() => document.querySelector('.plReady.on'), null, { timeout: 9000 });
    await page.waitForTimeout(1400);
    const stage = await page.evaluate(() => { const r = document.getElementById('plStage').getBoundingClientRect(); return { x: 0, y: Math.round(r.top) - 4, width: innerWidth, height: Math.round(r.height) + 8 }; });
    for (let i = 0; i < 6; i++) {
      await page.screenshot({ path: `${out}/poses-${i + 1}.png`, clip: stage });
      await page.waitForTimeout(170);
    }
    const phases = await page.evaluate(() => window.__game.party.line.actors.map((a) => `${a.kind}:${a.phase}`).join(' '));
    if (!/knight:poised/.test(phases) || !/wizard:poised/.test(phases)) (problems++, console.log('not poised:', phases));
    await page.screenshot({ path: `${out}/poses-page.png` });
    // a finger dragged left across the grid turns it a page, and the strip settles there
    const box = await page.locator('#ptGrid').boundingBox();
    const before = await page.evaluate(() => window.__game.party.page);
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + box.width * (0.8 - i * 0.06), box.y + box.height / 2 + i);
    await page.screenshot({ path: `${out}/drag-mid.png` });
    await page.mouse.up();
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => window.__game.party.page);
    if (after !== before + 1) (problems++, console.log('the drag did not turn the page', before, after));
    await page.screenshot({ path: `${out}/drag-settled.png` });
  }
  if (strip && w === 393) {
    // the strip: clear the line, then add heroes one at a time and film each beat
    const frames = async (name, n, gap) => {
      for (let i = 0; i < n; i++) {
        await page.screenshot({ path: `${out}/strip-${name}-${i + 1}.png`, clip: await page.evaluate(() => { const r = document.getElementById('plStage').getBoundingClientRect(); return { x: 0, y: r.top - 6, width: innerWidth, height: r.height + 30 }; }) });
        await page.waitForTimeout(gap);
      }
    };
    await page.evaluate(() => (() => { const p = window.__game.party; p.picked = []; p.draw(); })());
    await page.waitForTimeout(4500);
    await page.evaluate(() => window.__game.party.toggle('knight'));
    await frames('march', 6, 90);
    await page.evaluate(() => window.__game.party.toggle('paladin'));
    await page.waitForTimeout(2200);
    await frames('link', 1, 10);
    await page.evaluate(() => window.__game.party.toggle('wizard'));
    await page.waitForTimeout(2200);
    await frames('weak', 1, 10);
    await page.evaluate(() => window.__game.party.toggle('paladin'));
    await frames('remove', 6, 150);
    await page.evaluate(() => document.querySelector('.plReady')?.classList.remove('on'));
    await page.evaluate(() => { for (const k of ['paladin', 'archer', 'cleric']) window.__game.party.toggle(k); });
    await page.waitForFunction(() => document.querySelector('.plReady.on'), null, { timeout: 8000 });
    await frames('ready', 5, 140);
    await page.screenshot({ path: `${out}/strip-ready-page.png` });
  }
  await ctx.close();
}
await browser.close();
srv.close();
console.log(problems ? `${problems} problem(s)` : 'no problems');
