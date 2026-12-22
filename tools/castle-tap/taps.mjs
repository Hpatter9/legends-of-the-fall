// CASTLE-TAP (docs/notes/castle-tap.md): a finger's tap on the MIDDLE of every row, tile and paper of the lists that page, at the three
// upright phones, with real touch events: the mobile emulation (a touch screen, the phone's pixel ratio) and each tap made twice over, by
// Playwright's `touchscreen.tap` and by a raw sequence of the browser's own touch events (`Input.dispatchTouchEvent`: start, end).
//
//   castle     the Castle tab's build drawer (an open plot's "+"): a row's tap opens the building's card (its real effect, checked)
//   council    the War Council's grid of heroes, the one list that pages by a swipe (PARTY-LINE 2)
//   quests     the quest board's papers
//   road       the road page's choices
//   reliquary  the Reliquary's relics
//
// For each target the tool reads what lies under its middle (`elementFromPoint`: the target or a part of it, not something over it), taps
// there, and checks that the tap's click reached the target. Apart from the castle's rows (whose card opening is checked), the click is
// caught at the target and stopped there, so the screen stays as it is for the next tap. It fails on any tap missed, or a page error.
//
//   npm run web && node tools/castle-tap/taps.mjs [--sizes 412,393,360] [--screens castle,council,quests,road,reliquary] [--prove]
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { midSave } from '../hero-field/lib.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const root = process.env.ROOT ?? 'out/web';
const port = Number(process.env.PORT ?? 8772);
const SIZES = opt('--sizes', '412,393,360').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const SCREENS = opt('--screens', 'castle,council,quests,road,reliquary').split(',');
/** --prove: the tool's own check, that it sees a fault: a clear layer laid over the middle band of each target (as an overlay that
 *  swallowed a tap would be). Every tap must then be reported missed, and the run fails. */
const PROVE = args.includes('--prove');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', opus: 'audio/ogg', json: 'application/json', woff2: 'font/woff2', webmanifest: 'application/json' };
const server = createServer((q, r) => {
  const f = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(f));
}).listen(port);

// (a save with every army's tiers won, so the castle's buildings, the road and the Reliquary are all open, and crowns to build)
const WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 }, 3: { won: 15, clears: 1 }, 4: { won: 15, clears: 1 } } }]));
const save = { ...midSave(), crowns: 9000, armies: WON, castle: { treasury: 3, barracks: 4, armoury: 2, mageTower: 1, stable: 0, library: 2, chapel: 2, reliquary: 1 }, chapel: true, works: undefined, opened: ['castle'] };

/** Each screen: how it is opened (in the page), its targets' selector, and the castle's real effect. */
const SCREEN = {
  castle: { open: () => { window.__game.home.open(); window.__game.home.show('castle'); window.__game.home.openBuildList('SE1'); }, sel: '#castleBuild [data-site]:not([disabled])', effect: '#castleCard' },
  council: { open: () => { window.__game.party.open('start', () => {}, { army: 'orcs', tier: 0 }); }, sel: '#ptGrid .plTile' },
  quests: { open: () => { window.__game.home.open(); window.__game.home.show('battle'); window.__game.home.openQuests('board'); }, sel: '.qbPaper' },
  road: { open: () => { window.__game.home.open(); window.__game.openRoad(); }, sel: '#roadPage .omChoice:not([disabled])' },
  reliquary: { open: () => { window.__game.home.open(); window.__game.home.openReliquary(); }, sel: '#krReliquary .krCell, #krReliquary .krSocket' },
};

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let bad = 0;
let errors = 0;
const fail = (what) => { bad++; console.log(`FAIL ${what}`); };

for (const [W, H] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log(`PAGE ERROR ${e.message}`); });
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('ct-set')) return;
    sessionStorage.setItem('ct-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, save);
  await page.goto(`http://localhost:${port}/`, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.waitForTimeout(2000);
  const cdp = await ctx.newCDPSession(page);
  // (every menu the game raised on its own (an owed notice, a tip) is closed first, and again before each screen)
  const shut = () => page.evaluate(() => { for (const v of document.querySelectorAll('.omVeil:not(#resultCard, #recap)')) { v.dispatchEvent(new Event('omclose')); v.remove(); } });
  for (const name of SCREENS) {
    const s = SCREEN[name];
    let taps = 0;
    const missed = [];
    const reopen = async () => {
      await shut();
      await page.evaluate(() => document.querySelectorAll('.ctProve').forEach((d) => d.remove()));
      await page.evaluate(s.open);
      // (the drawer and the sheets slide in: the tap waits for them to come to rest, as a finger would)
      await page.waitForTimeout(1100);
      // (a notice the game raised over the screen meanwhile (a gate settled) is closed: it is not what is being tapped)
      await page.evaluate((sel) => { for (const v of document.querySelectorAll('.omVeil:not(#resultCard, #recap)')) if (!v.querySelector(sel)) { v.dispatchEvent(new Event('omclose')); v.remove(); } }, s.sel);
      for (let k = 0; k < page0; k++) await page.evaluate(() => document.getElementById('plNext')?.click());
      if (page0) await page.waitForTimeout(500);
      if (PROVE) await page.evaluate((sel) => { for (const e of document.querySelectorAll(sel)) { const b = e.getBoundingClientRect(); const d = document.createElement('div'); Object.assign(d.style, { position: 'fixed', left: `${b.left + b.width * 0.3}px`, top: `${b.top + b.height * 0.3}px`, width: `${b.width * 0.4}px`, height: `${b.height * 0.4}px`, zIndex: 99999 }); d.className = 'ctProve'; document.body.append(d); } }, s.sel);
    };
    // (the council's grid pages: its tiles are tapped a page at a time, the page turned by its arrow)
    let page0 = 0;
    await reopen();
    const n = await page.evaluate((sel) => document.querySelectorAll(sel).length, s.sel);
    if (!n) { fail(`${W} ${name}: nothing to tap (${s.sel})`); continue; }
    /** The targets on the page in view (the council's other pages sit beside it, off the screen). */
    const inView = () => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e, i) => { const b = e.getBoundingClientRect(); const x = b.left + b.width / 2; return x > 0 && x < innerWidth ? i : -1; }).filter((i) => i >= 0), s.sel);
    const todo = [];
    for (let guard = 0; guard < 12; guard++) {
      const here = (await inView()).filter((i) => !todo.some((t) => t.i === i));
      todo.push(...here.map((i) => ({ i, page: page0 })));
      const more = await page.evaluate(() => { const b = document.getElementById('plNext'); return !!b && b.offsetParent !== null && !b.disabled; });
      if (name !== 'council' || !more) break;
      page0++;
      await reopen();
    }
    if (todo.length < n) fail(`${W} ${name}: ${n - todo.length} targets never came into view`);
    for (const { i, page: pg } of todo)
      for (const how of ['tap', 'touch']) {
        if (s.effect || pg !== page0) {
          page0 = pg;
          await reopen();
        }
        // (the target's middle, what lies there, and a catch on the target for its click)
        const at = await page.evaluate(([sel, i, stop]) => {
          const e = document.querySelectorAll(sel)[i];
          if (!e) return null;
          const b = e.getBoundingClientRect();
          const x = b.left + b.width / 2;
          const y = b.top + b.height / 2;
          const top = document.elementFromPoint(x, y);
          window.__ctHit = false;
          e.addEventListener('click', (ev) => { window.__ctHit = true; if (stop) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, { capture: true, once: true });
          return { x, y, under: top ? `${top.tagName}.${top.className}` : 'nothing', mine: !!top && e.contains(top), label: e.dataset.site ?? e.textContent.trim().slice(0, 24) };
        }, [s.sel, i, !s.effect]);
        if (!at) continue;
        taps++;
        if (how === 'tap') await page.touchscreen.tap(at.x, at.y);
        else {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] });
          await page.waitForTimeout(70);
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        }
        await page.waitForTimeout(s.effect ? 450 : 150);
        const hit = await page.evaluate(() => window.__ctHit);
        const done = s.effect ? (await page.locator(s.effect).count()) > 0 : true;
        if (!at.mine || !hit || !done) missed.push(`${at.label} by ${how} (under its middle: ${at.under}${at.mine ? '' : ', not the target'}; click ${hit ? 'arrived' : 'missed'}${s.effect ? `; ${done ? 'opened' : 'opened nothing'}` : ''})`);
      }
    console.log(`${W} ${name}: ${taps} taps on ${n} targets' middles, ${missed.length} missed`);
    for (const m of missed) fail(`${W} ${name}: ${m}`);
  }
  await ctx.close();
}
await browser.close();
server.close();
if (errors) fail(`${errors} page errors`);
console.log(bad ? `${bad} failed` : 'every tap on a middle landed');
process.exit(bad ? 1 : 0);
