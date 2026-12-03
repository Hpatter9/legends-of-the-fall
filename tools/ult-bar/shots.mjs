// ULT-BAR look round and checks (docs/notes/ult-bar.md). After `npm run web`:
//   node tools/ult-bar/shots.mjs            (ROOT=out/web, OUT=docs/samples/ult-bar, SIZES=393,360,412, TAG=after, STYLE=bar|ring)
// A fight held still (as a cinematic holds it) with the five heroes' ultimates at 30%, 55%, 85%, 95% and full: the rows cropped
// (rows-<tag>-<w>.png) and the whole screen (screen-<tag>-<w>.png).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9047);
const root = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/ult-bar';
const TAG = process.env.TAG ?? 'after';
const STYLE = process.env.STYLE ?? '';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const SHARES = [0.3, 0.55, 0.85, 0.95, 1];
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) errors++; };
/** Tap through any notice card ("Got it", "Got it · next", "Close") over the fight. */
async function clearNotes(page) {
  for (let i = 0; i < 8; i++) {
    const hit = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Close|OK|Continue)/.test(x.textContent.trim()) && x.closest('.om, [role=dialog], .omRoot, .omWrap'));
      if (!b) return false;
      b.click();
      return true;
    });
    if (!hit) return;
    await page.waitForTimeout(400);
  }
}

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, party, xp]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('ub-set')) return;
    sessionStorage.setItem('ub-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, autoUlt: false }));
  }, [PARTY, PARTY, xpAt(32)]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(700);
  await clearNotes(page);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(600);
  await clearNotes(page);
  await page.waitForTimeout(2500);
  await page.evaluate(([shares, style]) => {
    const g = window.__game;
    g.sceneHold = 1;
    if (style) document.getElementById('fightHud')?.classList.add(style === 'ring' ? 'uRing' : 'uBar');
    const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.alive);
    hs.forEach((u) => { u.charge2 = 100; u.ultOrder = undefined; });
    g.hud.refresh(g.b);
  }, [SHARES, STYLE]);
  await page.waitForTimeout(600);
  // (each ultimate has its own cost: read it back from the row's meter at a known charge, then set each share of it)
  await page.evaluate((shares) => {
    const g = window.__game;
    const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.alive);
    hs.forEach((u, i) => {
      const row = document.querySelector(`#fightHud .fhRow[data-unit="${u.id}"]`);
      const m = Number(row?.style.getPropertyValue('--ult')) || 1;
      u.charge2 = Math.ceil((100 / m) * shares[i % shares.length]);
    });
    // (the fight is held, so its rows are written here)
    g.hud.refresh(g.b);
  }, SHARES);
  await page.waitForTimeout(2600);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#fightHud .fhRow')].map((r) => `${r.className.replace('fhRow', '').trim() || '-'}:${r.style.getPropertyValue('--ult')}`));
  const lv = await page.evaluate(() => window.__game.b.units.filter((u) => u.side === 'hero' && u.owner === undefined).map((u) => u.level));
  console.log(`     rows ${rows.join(' ')} levels ${lv.join(',')}`);
  const box = await page.evaluate(() => {
    const r = document.getElementById('fightHud').getBoundingClientRect();
    return { x: 0, y: Math.max(0, r.top - 6), width: innerWidth, height: Math.min(innerHeight - Math.max(0, r.top - 6), r.height + 12) };
  });
  await page.screenshot({ path: `${OUT}/rows-${TAG}-${w}.png`, clip: box });
  await page.screenshot({ path: `${OUT}/screen-${TAG}-${w}.png` });
  console.log(`ok   ${TAG} ${w}: rows at ${Math.round(box.y)}px, ${Math.round(box.height)}px tall`);
  // (the pause while a hero is inspected: the held fight let go, a row whose ultimate is not full tapped, the clock still, then closed)
  if (process.env.PAUSE !== '0') {
    await page.evaluate(() => { const g = window.__game; g.sceneHold = 0; });
    await page.waitForTimeout(800);
    const tapped = await page.evaluate(() => {
      const row = [...document.querySelectorAll('#fightHud .fhRow')].find((r) => !r.classList.contains('ready'));
      row.click();
      return Number(row.dataset.unit);
    });
    await page.waitForTimeout(400);
    const t0 = await page.evaluate(() => window.__game.b.t);
    await page.waitForTimeout(1500);
    const st = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused'), picked: window.__game.hud.picked }));
    check(st.paused && st.picked === tapped && st.t === t0, `pause ${w}: the stats open, the board dimmed and "Paused", the clock still (${t0} → ${st.t})`);
    await page.screenshot({ path: `${OUT}/paused-${w}.png` });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Skills/.test(b.textContent) && b.offsetParent)?.click());
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused'), picked: window.__game.hud.picked }));
    check(!after.paused && after.picked === null && after.t > st.t, `pause ${w}: "‹ Skills" closes them and the fight goes on (${st.t} → ${after.t})`);
  }
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page errors` : 'all ok');
process.exit(errors ? 1 : 0);
