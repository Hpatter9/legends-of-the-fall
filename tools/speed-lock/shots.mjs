// SPEED-LOCK shots and checks (docs/notes/speed-lock-quest-wait.md). After `npm run web`:
//   node tools/speed-lock/shots.mjs         (ROOT=out/web, OUT=docs/samples/speed-lock-quest-wait, SIZES=393,360,412)
// At each size, a fight on a save under the stars (the speed button shut, wearing the painted lock; a tap says why and the speed stays ×1,
// though the settings had ×2 picked) and on one with seven stars (the unlock told once on the deploy screen, the button open, a tap going to ×2):
// the whole screen (speed-<locked|open>-<w>.png) and the top bar cropped (top-<locked|tapped|open>-<w>.png).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9061);
const root = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/speed-lock-quest-wait';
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
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) errors++; };
/** Tap through any notice card over the fight. */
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
/** Every toast shown so far (they show one at a time; the init script keeps each as it appears). */
const toasts = (page) => page.evaluate(() => window.__toasts ?? []);
/** Waits for a toast matching `re` to be the one on the screen (true), or gives up (false). */
const toastUp = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('.toast')].some((t) => new RegExp(src).test(t.textContent)), re.source, { timeout: 30000 }).then(() => true, () => false);

for (const [w, h] of SIZES) {
  for (const stars of [3, 7]) {
    const tag = stars >= 7 ? 'open' : 'locked';
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
    const page = await ctx.newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
    await page.addInitScript(([owned, stars]) => {
      window.__toasts = [];
      new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent.trim()); }).observe(document, { childList: true, subtree: true });
      if (sessionStorage.getItem('sl-set')) return;
      sessionStorage.setItem('sl-set', '1');
      localStorage.clear();
      // (the stars on Normal, three an army: a save from before the lock would have no `fastTold`; this one says it has not been told)
      const armies = {};
      let left = stars;
      for (const id of ['undead', 'beasts', 'orcs']) {
        const got = Math.min(3, left);
        if (got > 0) armies[id] = { best: 10, won: 10, clears: 1, stars: {}, met: { 0: (1 << got) - 1 } };
        left -= got;
      }
      localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies, armySeen: [], stash: [], opened: ['undead', 'beasts'], fastTold: false }));
      localStorage.setItem('lotf-tips-off', '1');
      // (×2 had been picked: under the stars the fight must still run at ×1)
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 2 }));
    }, [PARTY, stars]);
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
    await page.waitForTimeout(1500);
    await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
    const got = await page.evaluate(() => Object.values(window.__game.meta.armies).length);
    await page.evaluate((party) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      g.autoArrange(true);
    }, PARTY);
    await page.waitForTimeout(900);
    await clearNotes(page);
    if (stars >= 7) await toastUp(page, /Faster fights unlocked/);
    const told = await toasts(page);
    const fastTold = await page.evaluate(() => window.__game.meta.fastTold);
    if (stars >= 7) check(fastTold === true && told.some((t) => /Faster fights unlocked/.test(t)), `${w} open: the unlock told on the deploy screen (${told.join(' | ') || 'no toast'})`);
    else check(fastTold === false && !told.some((t) => /Faster fights/.test(t)), `${w} locked: nothing told (${got} armies on record)`);
    await page.evaluate(() => document.getElementById('fight').click());
    await page.waitForTimeout(600);
    await clearNotes(page);
    await page.waitForTimeout(4200);
    const read = () => page.evaluate(() => { const b = document.getElementById('speed'); const r = b.getBoundingClientRect(); return { speed: window.__game.speed, shown: b.dataset.speed, locked: b.hasAttribute('data-locked'), label: b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), after: getComputedStyle(b, '::after').backgroundImage }; });
    const top = await page.evaluate(() => { const r = document.getElementById('top').getBoundingClientRect(); return { x: 0, y: 0, width: innerWidth, height: Math.ceil(r.bottom + 46) }; });
    let s = await read();
    if (stars < 7) {
      check(s.speed === 1 && s.shown === '1' && s.locked && /lock\.webp/.test(s.after), `${w} locked: ×1 though ×2 was picked, the painted lock on the button (${s.label})`);
      check(s.w >= 40 && s.h >= 40 && s.right <= w, `${w} locked: the button a thumb's size and on the screen (${s.w}x${s.h}, right ${s.right})`);
      await page.screenshot({ path: `${OUT}/speed-locked-${w}.png` });
      await page.screenshot({ path: `${OUT}/top-locked-${w}.png`, clip: top });
      await page.evaluate(() => document.getElementById('speed').click());
      await page.evaluate(() => document.getElementById('speed').click());
      await toastUp(page, /Faster fights open/);
      await page.waitForTimeout(400);
      const said = await toasts(page);
      check(said.filter((t) => /Faster fights open/.test(t)).length === 1, `${w} locked: tapped twice, said once`);
      s = await read();
      check(s.speed === 1 && said.some((t) => /Faster fights open at 7 army stars \(you have 3\)/.test(t)), `${w} locked: a tap says why, and the speed stays ×1 (${said.join(' | ') || 'no toast'})`);
      await page.screenshot({ path: `${OUT}/top-tapped-${w}.png`, clip: top });
      // (the page's own setter, as a tool or auto-replay would call it)
      const forced = await page.evaluate(() => { window.__game.setSpeed(3); return window.__game.speed; });
      check(forced === 1, `${w} locked: nothing sets a faster speed`);
    } else {
      check(s.speed === 2 && s.shown === '2' && !s.locked && s.after === 'none', `${w} open: the picked ×2 is back, no lock (${s.label})`);
      await page.screenshot({ path: `${OUT}/speed-open-${w}.png` });
      await page.screenshot({ path: `${OUT}/top-open-${w}.png`, clip: top });
      await page.evaluate(() => document.getElementById('speed').click());
      s = await read();
      // (orcs' Normal is cleared on this save, so ×3 is open: its own rule, unchanged)
      check(s.speed === 3, `${w} open: a tap goes on to ×3 on a tier already cleared (${s.speed})`);
    }
    await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(errors ? `${errors} problem(s)` : 'all good');
process.exit(errors ? 1 : 0);
