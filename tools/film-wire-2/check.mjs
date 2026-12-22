// FILM-WIRE-2 (docs/notes/film-wire-2.md): the story films' hooks in the game, at an upright phone (393 x 852 by default; `W=360 H=780`).
// It builds a copy of the game with a stand-in for the film not made yet (`intro.mp4`, a copy of the road's film, taken out again after
// the build) into out/film-check, and checks, on the default settings (Cinematics off: it governs the painted scenes alone):
// - the intro after the title card's Begin on a new save, then the king pick (with Cinematics on as well);
// - a warlord's film at his first meeting, then the short entrance; none the second time; under reduced motion its card with Watch, then
//   the full entrance; and the Golem Forge's (the last to land) in the real build;
// - an army's fall at its first clear's scene; the keep's film, then the Castle's map on the keep; the road's film at the first set-out,
//   then the War Council, and not at the second;
// - the ending's card for a save past all nine, its Watch playing the ruler's cut, and the Iron Stag's when the cut cannot be fetched.
// Writes docs/samples/film-wire-2/<shot>-<width>.jpg; fails on a page error or a check.     npm run web && node tools/film-wire-2/check.mjs
import { createRequire } from 'node:module';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve } from '../audit/lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const W = +(process.env.W ?? 393), H = +(process.env.H ?? 852);
const out = 'docs/samples/film-wire-2';
mkdirSync(out, { recursive: true });
// (a stand-in only for a film not in yet, and only the stand-ins made are taken out again)
const STANDINS = ['src/films/intro.mp4'].filter((f) => !existsSync(f));
// (ONLY=intro,warlord,reduced,every,fall,king,keep,road,ending runs those alone; REBUILD=0 keeps out/film-check as it is)
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);
if (process.env.REBUILD !== '0') {
  try {
    for (const f of STANDINS) copyFileSync('src/films/the-long-road.mp4', f);
    execFileSync(process.execPath, ['build.mjs', '--out', 'out/film-check'], { stdio: 'inherit' });
  } finally {
    for (const f of STANDINS) rmSync(f, { force: true });
  }
}
const check = serve('out/film-check');
const real = serve('out/web');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const ARMY_IDS = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
let fails = 0;
let errors = 0;
const ok = (good, what) => { console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}`); if (!good) fails++; };
const shot = (page, name) => page.screenshot({ path: `${out}/${name}-${W}.jpg`, type: 'jpeg', quality: 80 });

function meta(extra = {}) {
  return {
    seed: 7, crowns: 1200, unlocked: PARTY, party: PARTY, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 },
    shards: {}, stars: {}, xp: Object.fromEntries(PARTY.map((k) => [k, 40000])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [],
    stash: [], tutorials: ['decree', 'castle', 'runes', 'hall', 'trial'], opened: [...ARMY_IDS.slice(1), 'castle'], ...extra,
  };
}

async function open(srv, { save = meta(), settings = {}, reduced = false, block = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference', ...(block ? { serviceWorkers: 'block' } : {}) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  if (block) await page.route(block, (r) => r.fulfill({ status: 404, body: '' }));
  await page.addInitScript(([save, settings]) => {
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /running cooler/.test(n.textContent ?? '')) n.remove(); }).observe(document, { childList: true, subtree: true });
    if (sessionStorage.getItem('fw-set')) return;
    sessionStorage.setItem('fw-set', '1');
    localStorage.clear();
    if (save) localStorage.setItem('legends.meta', JSON.stringify(save));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, cineOff: true, ruler: 'iron_stag', ...settings }));
  }, [save, settings]);
  await page.goto(`http://localhost:${srv.address().port}/`);
  return { ctx, page };
}
const ready = async (page) => {
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
};
/** A film up: which one, once its video plays (or null if none comes within `ms`). */
const filmUp = (page, ms = 20000) =>
  page.waitForFunction(() => { const v = document.querySelector('#filmHost video'); return v && v.currentTime > 0.5 ? document.getElementById('filmHost').dataset.film : null; }, null, { timeout: ms, polling: 100 }).then((h) => h.jsonValue(), () => null);
const skip = async (page) => { await page.click('#filmHost .efSkip'); await page.waitForFunction(() => !document.getElementById('filmHost'), null, { timeout: 10000 }); };
/** Close the cards over the page (one primary at a time) until `until` holds or `n` tries pass. */
async function closeCards(page, until, n = 12) {
  for (let i = 0; i < n; i++) {
    if (await until()) return true;
    await page.evaluate(() => { const b = [...document.querySelectorAll('.omVeil .omPrimary, .rvCard button')].filter((x) => x.offsetParent).pop(); b?.click(); });
    await page.waitForTimeout(900);
  }
  return until();
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')));
async function bossWave(page, army) {
  await page.evaluate(([party, army]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242 + army.length, mode: { kind: 'army', army }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: party.map((_, i) => 100 + i), nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY, army]);
}
const introMode = (page, ms = 30000) => page.waitForFunction(() => window.__game.intro?.mode ?? null, null, { timeout: ms, polling: 100 }).then((h) => h.jsonValue(), () => null);

// 1. The intro on a new save
if (want('intro')) {
  console.log('the intro');
  const { ctx, page } = await open(check, { save: null });
  await page.waitForSelector('#titleBeat .omPrimary');
  ok(!(await page.$('#filmHost')), 'no film before Begin');
  await page.click('#titleBeat .omPrimary');
  ok((await filmUp(page)) === 'intro', 'Begin plays the intro');
  await shot(page, 'intro');
  await skip(page);
  ok(!!(await page.waitForSelector('#kingPick', { timeout: 20000 }).catch(() => null)), 'then the king pick');
  ok((await saved(page))?.films?.includes('intro'), 'marked once in the save');
  await ctx.close();
  const on = await open(check, { save: null, settings: { cinematics: true } });
  await on.page.waitForSelector('#titleBeat .omPrimary');
  await on.page.click('#titleBeat .omPrimary');
  ok((await filmUp(on.page)) === 'intro', 'Cinematics on: the intro all the same');
  const off = on;
  await off.ctx.close();
}

// 2. A warlord's entrance
if (want('warlord')) {
  console.log('a warlord');
  const { ctx, page } = await open(check);
  await ready(page);
  await bossWave(page, 'orcs');
  ok((await filmUp(page, 60000)) === 'orcs-warlord', 'the Orc Warlord\u2019s film at his first meeting');
  await shot(page, 'warlord');
  ok(await page.evaluate(() => window.__game.b.phase === 'deploy'), 'the deploy waits under it');
  await skip(page);
  ok((await introMode(page)) === 'short', 'then the short entrance');
  const m = await saved(page);
  ok(m.films?.includes('orcs-warlord') && m.entrances?.length > 0, 'marked played and met');
  await page.waitForFunction(() => !window.__game.intro, null, { timeout: 60000, polling: 200 }).catch(() => undefined);
  await bossWave(page, 'orcs');
  ok((await filmUp(page, 8000)) === null, 'none the second time');
  await ctx.close();
}
if (want('warlord')) {
  const { ctx, page } = await open(real);
  await ready(page);
  await bossWave(page, 'golems');
  ok((await filmUp(page, 60000)) === 'golems-warlord', 'the real build: the Forge Titan\u2019s film');
  await skip(page);
  ok((await introMode(page)) === 'short', 'then his short entrance');
  await ctx.close();
}
// (SHADOW-PLAY: ONLY=every plays all nine warlords' films in the real build, each to its end, with a picture of its closing name at this phone's crop)
if (ONLY?.includes('every')) {
  console.log('every warlord');
  for (const army of ARMY_IDS) {
    const { ctx, page } = await open(real);
    await ready(page);
    await bossWave(page, army);
    ok((await filmUp(page, 60000)) === `${army}-warlord`, `${army}: the film`);
    const len = await page.evaluate(async () => { const v = document.querySelector('#filmHost video'); for (let i = 0; i < 100 && !(v.currentTime > 0.3); i++) await new Promise((r) => setTimeout(r, 100)); const l = v.currentTime > 0.3 ? v.duration : 0; v.currentTime = Math.max(0, l - 1.7); await new Promise((r) => { v.onseeked = r; setTimeout(r, 5000); }); return l; });
    ok(len > 13, `${army}: it plays (${len.toFixed(1)} s)`);
    await shot(page, `every-${army}`);
    ok((await introMode(page, 60000)) === 'short', `${army}: and at its end hands over to the short entrance`);
    await ctx.close();
  }
}
if (want('reduced')) {
  const { ctx, page } = await open(real, { reduced: true });
  await ready(page);
  await bossWave(page, 'undead');
  ok(!!(await page.waitForSelector('#storyFilm .om', { timeout: 60000 }).catch(() => null)), 'reduced motion: the card first');
  ok(!(await page.$('#filmHost')), 'with no film playing');
  ok(await page.evaluate(() => [...document.querySelectorAll('#storyFilm .omChoice')].some((b) => /Watch/.test(b.textContent))), 'and a Watch row');
  await shot(page, 'warlord-reduced');
  await page.click('#storyFilm .omPrimary');
  const mode = await introMode(page, 60000);
  ok(mode === 'full', `then the full entrance (${mode})`);
  await ctx.close();
}

// 3. An army's fall, the keep, the road, each on a page of its own
const camp = async () => {
  const o = await open(real);
  await ready(o.page);
  // (a scene the camp's opening played with Cinematics on (a bond's) is skipped first)
  for (let i = 0; i < 10 && (await o.page.$('#cutscene:not([hidden])')); i++) { await o.page.click('#cutscene .csSkip').catch(() => undefined); await o.page.waitForTimeout(800); }
  return o;
};
if (want('fall')) {
  console.log('an army\u2019s fall');
  const { ctx, page } = await camp();
  const due = page.evaluate(() => window.__game.playDue({ kind: 'armyClear', army: 'undead' }).then(() => true));
  ok((await filmUp(page)) === 'army-broken-undead', 'the Undead Legion\u2019s fall in place of its scene');
  await shot(page, 'army-broken');
  await skip(page);
  await page.waitForTimeout(1500);
  ok(!(await page.$('#cutscene:not([hidden])')), 'the old scene does not play after it');
  // (then the scene's end card (the next army's reveal), and the moment is over)
  const card = await page.waitForSelector('.omVeil .omPrimary, .rvCard button', { timeout: 6000 }).catch(() => null);
  if (card) await shot(page, 'army-broken-card');
  let over = false;
  void due.then(() => (over = true));
  ok(!!card && (await closeCards(page, async () => over)), 'its end card follows, and the moment ends');
  await ctx.close();
}
if (want('king')) {
  console.log('the kings\u2019 quests');
  for (const [king, ids] of [['frost_witch', 'kqWitch'], ['gilded_necromancer', 'kqNecro'], ['rose_duchess', 'kqRose'], ['storm_corsair', 'kqCorsair'], ['moon_oracle', 'kqOracle']]) {
    if (!existsSync(`out/web/films/king-${king}.mp4`)) { console.log(`  (no film yet for ${king})`); continue; }
    const { ctx, page } = await camp();
    // (the chain's last part in the log and done, handed in as the board does)
    const took = await page.evaluate((ids) => {
      const { home, meta: m } = window.__game;
      m.quests.done.push(`${ids}1`, `${ids}2`);
      m.quests.active = m.quests.active.filter((a) => !a.id.startsWith(ids));
      m.quests.active.push({ id: `${ids}3`, progress: 999, took: 20261201, more: [999, 999, 999] });
      return home.completeQuest(`${ids}3`);
    }, ids);
    ok(took, `${king}: the last part is handed in`);
    ok((await filmUp(page)) === `king-${king}`, `${king}: the tale plays first`);
    ok(!(await page.$('.qcCard, #questComplete:not([hidden])')), `${king}: the Quest complete card waits`);
    await page.evaluate(() => { const v = document.querySelector('#filmHost video'); v.currentTime = v.duration - 2.2; });
    await page.waitForTimeout(900);
    await shot(page, `king-${king}`);
    await page.waitForFunction(() => !document.getElementById('filmHost'), null, { timeout: 20000 });
    ok(!!(await page.waitForFunction(() => /quest complete/i.test(document.body.innerText), null, { timeout: 10000 }).catch(() => null)), `${king}: then the Quest complete card`);
    ok((await saved(page)).films?.includes(`king-${king}`), `${king}: marked once`);
    await ctx.close();
  }
}
if (want('keep')) {
  console.log('the keep');
  const { ctx, page } = await camp();

  // (the keep: a castle at stage 1 built to stage 2 through the page's own hook)
  await page.evaluate(() => {
    const g = window.__game;
    for (const k of Object.keys(g.meta.castle)) if (typeof g.meta.castle[k] === 'number') g.meta.castle[k] = 4;
    g.meta.keepFilm = 0;
    g.home.hooks.onBuilt('treasury');
  });
  const keep = await page.evaluate(() => window.__game.meta.keepFilm);
  ok(keep >= 1, `a build past a stage keeps it as told (stage ${keep})`);
  ok((await page.evaluate(() => window.__game.notices.owed[0])).kind === 'keepFilm', 'its film owed first among the notices');
  // (the gate cards the raised castle brought are closed; the film waits for them, as every notice does)
  await closeCards(page, async () => !!(await page.$('#filmHost')));
  ok((await filmUp(page)) === `keep-grows-${keep}`, `the keep\u2019s film for stage ${keep}`);
  await shot(page, 'keep-grows');
  await skip(page);
  await page.waitForTimeout(500);
  const cam = await page.evaluate(() => { const m = window.__game.home.castle.map; return { tab: window.__game.home.tab, x: m.cam.x, y: m.cam.y, s: m.cam.s, vw: m.vw }; });
  ok(cam.tab === 'castle' && Math.abs(cam.x - 512) < 1 && Math.abs(cam.y - 770) < 40 && Math.abs(cam.s - cam.vw / 360) < 0.05, `then the Castle\u2019s map on the keep (${JSON.stringify(cam)})`);
  await shot(page, 'keep-map');
  await page.evaluate(() => window.__game.home.hooks.onBuilt('treasury'));
  ok((await filmUp(page, 4000)) === null, 'no film for a build that leaves the stage');
  await ctx.close();
}
if (want('road')) {
  console.log('the road');
  const { ctx, page } = await camp();
  void page.evaluate(() => window.__game.setOutOnRoad({ id: 'start', from: 0 }));
  ok((await filmUp(page)) === 'the-long-road', 'the road\u2019s film at the first set-out');
  await shot(page, 'long-road');
  await skip(page);
  ok(!!(await page.waitForSelector('#party:not([hidden])', { timeout: 20000 }).catch(() => null)), 'then the War Council');
  ok((await saved(page)).longRoad?.filmed === true, 'its flag in the road\u2019s save');
  await page.evaluate(() => { document.getElementById('party').hidden = true; window.__game.setOutOnRoad({ id: 'start', from: 0 }); });
  ok((await filmUp(page, 4000)) === null, 'not at the second');
  await ctx.close();
}

// 4. The ending: a save past all nine, its card owed at the camp; Watch plays the ruler's cut, the Iron Stag's when it cannot be had
for (const block of want('ending') ? [null, '**/films/ending/*.mp4'] : []) {
  console.log(block ? 'the ending, its cut not to be had' : 'the ending');
  const won = { best: 15, won: 15, clears: 1, stars: {} };
  const { ctx, page } = await open(real, { save: meta({ armies: Object.fromEntries(ARMY_IDS.map((a) => [a, won])) }), settings: { ruler: 'sun_viper' }, block });
  await ready(page);
  ok((await page.evaluate(() => window.__game.notices.owed.some((n) => n.kind === 'ending'))), 'the ending\u2019s card owed at the camp');
  // (the gate cards the test's save brings are closed first; the notice waits for them, as every notice does)
  await closeCards(page, async () => !!(await page.$('#storyFilm .om')), 15);
  ok(!!(await page.waitForSelector('#storyFilm .om', { timeout: 30000 }).catch(() => null)), 'the ending\u2019s card shows');
  if (!block) await shot(page, 'ending-card');
  await page.evaluate(() => [...document.querySelectorAll('#storyFilm .omChoice')].find((b) => /Watch/.test(b.textContent))?.click());
  const film = await filmUp(page, 30000);
  ok(film === (block ? 'the-ending' : 'the-ending-sun_viper'), `Watch plays ${film}`);
  if (!block) await shot(page, 'ending');
  await skip(page);
  ok((await saved(page)).films?.includes('the-ending'), 'marked once');
  await ctx.close();
}

await browser.close();
check.close();
real.close();
console.log(fails || errors ? `${fails} failed, ${errors} page errors` : 'all good');
process.exit(fails || errors ? 1 : 0);
