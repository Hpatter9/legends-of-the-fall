// ROAD-BACK (docs/notes/road-back.md): every way onto the road page, then its "‹ Back", at the three upright phones. The owner: "Clicked
// the Long Road, then clicked Back. It put me back into the last battle I did, at the very end, and I wasn't able to back out."
//
// The routes, each on a fresh page:
//   fresh      a fresh load: the Overlook's signpost, then Back
//   won        an army's fight played to its end (every foe down), home, the signpost, then Back
//   left       an army's fight left part-way (home from the fight), the signpost, then Back
//   road       a road run's fight, home, the signpost (the run saved on the road), then Back
//   quest      a road quest's "Take me there", then Back
//   notice     the road's opening notice, "See the road", then Back
//   map        the signpost, a tap on the road's map (a mark), then Back
// After Back the home screen must be up on its Battle page (the Overlook) with the signpost there to press, nothing of the last fight in
// front, and no card over it without its own way out (the camp may raise a tutorial's or a reveal's card as it opens: each has its button). A shot of the screen after Back: docs/samples/road-back/<route>-<w>.webp. It fails on any route
// that does not land on the Overlook, or a page error.
//
//   npm run web && node tools/road-back/walk.mjs [--sizes 393,360,412] [--routes fresh,won,...]   (ROOT=<a build> walks another)
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { midSave } from '../hero-field/lib.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const root = process.env.ROOT ?? 'out/web';
const port = Number(process.env.PORT ?? 8781);
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const ROUTES = opt('--routes', 'fresh,won,left,road,quest,notice,map').split(',');
const OUT = opt('--out', 'docs/samples/road-back');
const TMP = 'out/road-back-shots';
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', opus: 'audio/ogg', json: 'application/json', woff2: 'font/woff2', webmanifest: 'application/json' };
const server = createServer((q, r) => {
  const f = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(f));
}).listen(port);

// (every army's tiers won: the road is open (15 stars and more), and the save has fought)
const WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 }, 3: { won: 15, clears: 1 }, 4: { won: 15, clears: 1 } } }]));
const save = { ...midSave(), armies: WON, longRoad: { told: true, best: 0, paid: 0 } };

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let bad = 0;
let errors = 0;
const fail = (what) => { bad++; console.log(`FAIL ${what}`); };
const wait = (page, ms) => page.waitForTimeout(ms);

/** Close every card the game raised on its own (the owed notices) until the home screen is quiet. */
async function quiet(page) {
  for (let calm = 0, i = 0; calm < 2 && i < 30; i++) {
    await wait(page, 400);
    const up = await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length);
    if (!up) calm++;
    else {
      calm = 0;
      await page.evaluate(() => { for (const v of document.querySelectorAll('.omVeil:not(#resultCard, #recap)')) { v.dispatchEvent(new Event('omclose')); v.remove(); } });
    }
  }
}

/** A run's fight: a run started (an army's, or the road's from its beginning), the heroes set out, Fight pressed. */
async function fight(page, road) {
  await page.evaluate((road) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    const party = g.meta.party;
    Object.assign(r, { seed: 4242, mode: road ? { kind: 'road', leg: 1, from: 0 } : { kind: 'army', army: 'orcs' }, stage: road ? 1 : 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, road);
  await wait(page, 1800);
  await page.evaluate(() => document.getElementById('fight')?.click());
  await wait(page, 1500);
}

/** The Overlook's signpost pressed (the home screen opened on its Battle page first). */
async function signpost(page) {
  await page.evaluate(() => { if (document.getElementById('home').hidden) window.__game.home.open(); window.__game.home.show('battle'); });
  await quiet(page);
  await page.evaluate(() => document.getElementById('hmRoad').click());
  await wait(page, 1500);
}

/** Where the screen stands now: the home screen and its page, the signpost, the road page, any card, the fight's controls. */
const where = (page) => page.evaluate(() => {
  const home = document.getElementById('home');
  const sign = document.getElementById('hmRoad');
  const shown = (e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none';
  return {
    homeUp: !home.hidden,
    tab: window.__game.home.tab,
    sign: shown(sign),
    road: !!document.getElementById('roadPage'),
    cards: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].map((v) => v.id || v.className),
    // (a card the home screen raised as it opened (a tutorial, a reveal) is fine over it, so long as it has its own way out)
    stuck: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((v) => !v.querySelector('.omBack, .omPrimary, button')).map((v) => v.id || v.className),
    phase: document.body.dataset.phase ?? '',
  };
});

for (const [W, H] of SIZES)
  for (const route of ROUTES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => { errors++; console.log(`PAGE ERROR ${W} ${route}: ${e.message}`); });
    await page.addInitScript(([s, notice]) => {
      if (sessionStorage.getItem('rb-set')) return;
      sessionStorage.setItem('rb-set', '1');
      localStorage.clear();
      // (the notice's route: the road not yet told, so its opening notice is owed)
      localStorage.setItem('legends.meta', JSON.stringify(notice ? { ...s, longRoad: undefined } : s));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
    }, [save, route === 'notice']);
    await page.goto(`http://localhost:${port}/`, { timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    await wait(page, 2000);
    try {
      if (route === 'fresh') await signpost(page);
      else if (route === 'won' || route === 'left' || route === 'road') {
        await fight(page, route === 'road');
        if (route === 'won') {
          // (every foe down: the wave is won and its end shows; the player goes home from there)
          await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') { u.hp = 0; u.alive = false; } });
          await wait(page, 3000);
        } else await wait(page, 1500);
        await page.evaluate(() => window.__game.goHome());
        await wait(page, 1200);
        await signpost(page);
      } else if (route === 'quest') {
        await quiet(page);
        await page.evaluate(() => window.__game.home.questGoto({ to: 'road' }));
        await wait(page, 1500);
      } else if (route === 'notice') {
        // (the camp raises the road's notice as it opens; "See the road" opens the page)
        // (the cards ahead of it in the queue, a tutorial's, are closed as they come)
        for (let i = 0; i < 40 && !(await page.locator('#roadOpen').count()); i++) {
          await page.evaluate(() => { for (const v of document.querySelectorAll('.omVeil:not(#roadOpen)')) { v.dispatchEvent(new Event('omclose')); v.remove(); } });
          await wait(page, 500);
        }
        await page.waitForSelector('#roadOpen', { timeout: 5000 });
        await page.locator('#roadOpen .omPrimary').click();
        await wait(page, 1500);
      } else if (route === 'map') {
        await signpost(page);
        const box = await page.locator('#roadPage .roadMap canvas').boundingBox();
        if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.7);
        await wait(page, 600);
      }
      const open = await where(page);
      if (!open.road) fail(`${W} ${route}: the road page did not open (${JSON.stringify(open)})`);
      await page.locator('#roadPage .omBack').click();
      await wait(page, 1200);
      const after = await where(page);
      const ok = after.homeUp && after.tab === 'battle' && after.sign && !after.road && !after.stuck.length;
      if (!ok) fail(`${W} ${route}: Back did not land on the Overlook (${JSON.stringify(after)})`);
      else console.log(`${W} ${route}: Back landed on the Overlook`);
      const p = `${TMP}/${route}-${W}.png`;
      await page.screenshot({ path: p });
      execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(p)}).convert('RGB').save(${JSON.stringify(`${OUT}/${route}-${W}.webp`)}, quality=80, method=6)`]);
    } catch (e) {
      fail(`${W} ${route}: ${String(e).split('\n')[0]}`);
    }
    await ctx.close();
  }
await browser.close();
server.close();
if (errors) fail(`${errors} page errors`);
console.log(bad ? `${bad} failed` : 'every route\'s Back landed on the Overlook');
process.exit(bad ? 1 : 0);
