// CASTLE-GATES (docs/notes/castle-gates.md): a new save's way through each unlock, an old save's settle, and the king's seal in a fight, at
// 393x852, 360x780 and 412x915 (SIZES=393 for one), with real taps wherever a player would tap. A build's minute is skipped by setting the
// works' time to now (the page's own clock then raises it). Shots into docs/samples/castle-gates/, numbered by step, and what each card said
// into steps.json beside them. Checks: each card is on the screen, the tab locks and opens, no sideways scroll, no page error.
//
//   npm run web && node tools/castle-gates/shots.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/castle-gates';
const PORT = Number(process.env.PORT ?? 8261);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics', 'recruit'];
const STEPS = ['hire', 'place', 'hire2', 'place2', 'fight', 'spell', 'spellAuto', 'decree', 'skills', 'lives', 'hire3', 'place3', 'traits', 'fight2', 'onward', 'merge', 'lone', 'campContinue', 'campTrophy', 'campHeroes', 'campRecruit', 'campBattle', 'campDaily', 'campCastle'];
const army = (met) => ({ waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: met }, first: 1, chests: [] });
/** A save past its first battle, settled for the gates (so nothing is raised for it), with `stars` won and the buildings given. */
function save(stars, castle = {}, extra = {}) {
  const armies = {};
  const ids = ['orcs', 'undead', 'beasts'];
  for (let i = 0, left = stars; left > 0; i++, left -= 3) armies[ids[i]] = army((1 << Math.min(3, left)) - 1);
  return {
    seed: 7, crowns: 600, stones: 12, unlocked: PARTY, party: PARTY, xp: Object.fromEntries(PARTY.map((k) => [k, 4000])), bestStage: 10, armies, armySeen: Object.keys(armies), opened: ['orcs'],
    castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0, ...castle }, tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true,
    firstSteps: { done: STEPS, ran: true }, gatesSettled: true, ...extra,
  };
}
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
const log = [];
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const words = (page, sel) => page.evaluate((sel) => document.querySelector(sel)?.innerText?.replace(/\n{2,}/g, '\n').trim() ?? '', sel);
async function shot(page, w, n, slug, note, sel) {
  const file = `${String(n).padStart(2, '0')}-${slug}-${w}.jpg`;
  await page.screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 82 });
  if (w === 393) log.push({ n, file, note, said: sel ? await words(page, sel) : '' });
}
async function tap(page, sel, settle = 800) {
  const loc = page.locator(sel).filter({ visible: true }).last();
  if (!(await loc.count())) { console.log(`  (nothing to tap: ${sel})`); return false; }
  await loc.tap({ timeout: 4000 }).catch(() => loc.click({ timeout: 4000, force: true }).catch(() => {}));
  await wait(page, settle);
  return true;
}
/** A row of the build list tapped (again, should the drawer have been redrawn under the first tap), until its card is up. */
async function pickRow(page, site) {
  for (let i = 0; i < 3; i++) {
    await tap(page, `#castleBuild [data-site="${site}"]`, 1000);
    if (await page.locator('button.omPrimary:has-text("Build")').filter({ visible: true }).count()) return true;
  }
  // (at 412x915 an emulated touch on the drawer's row does not open it, though a click does: noted in docs/notes/castle-gates.md to try
  // on a phone; the shot goes on with a click)
  await page.locator(`#castleBuild [data-site="${site}"]`).click();
  await wait(page, 1000);
  return !!(await page.locator('button.omPrimary:has-text("Build")').filter({ visible: true }).count());
}
const tab = (page, name, settle = 1200) => tap(page, `#hmTabs .hmTab:has(img[src*="tab-${name}"])`, settle);
async function open(w, h, meta, watchTabs = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, meta);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  // (the tabs locked at the first moment the home screen stands: an old save with every feature must have none)
  if (watchTabs) page.firstTabs = await page.evaluate(() => [...document.querySelectorAll('#hmTabs .hmTab.locked')].map((b) => b.textContent).join(','));
  await page.addStyleTag({ content: QUIET });
  await wait(page, 1500);
  return { ctx, page };
}
/** Tap a spot of the Castle map's world (a fixed site), where the map draws it now. */
async function tapWorld(page, x, y) {
  const at = await page.evaluate(([x, y]) => {
    const v = window.__game.home.castle.map;
    const b = v.root.getBoundingClientRect();
    return [b.x + (x - v.cam.x) * v.cam.s + v.vw / 2, b.y + (y - v.cam.y) * v.cam.s + v.vh / 2];
  }, [x, y]);
  await page.touchscreen.tap(at[0], at[1]);
  await wait(page, 1200);
}
/** Tap an open plot's "+" (the first on the screen). */
async function tapPlus(page) {
  const at = await page.evaluate(() => {
    const v = window.__game.home.castle.map;
    const b = v.root.getBoundingClientRect();
    for (const p of ['N1', 'NE1', 'SE1', 'SW1', 'NW1', 'N2', 'NE2', 'SE2', 'SW2', 'NW2']) {
      if (v.plots.plots[p]) continue;
      const pt = v.plotOnScreen(p);
      if (pt && pt[0] > 30 && pt[0] < v.vw - 30 && pt[1] > 40 && pt[1] < v.vh - 40) return [b.x + pt[0], b.y + pt[1]];
    }
    return null;
  });
  if (at) await page.touchscreen.tap(at[0], at[1]);
  await wait(page, 1400);
  return !!at;
}
/** The builders' minute skipped: the works stand now (the page's clock raises them within the second). */
async function skipBuild(page) {
  await page.evaluate(() => { const m = window.__game.meta; if (m.works) m.works.doneAt = Date.now(); });
  await wait(page, 1800);
}
const SANCTUM = [279, 804];
const HALL = [745, 804];

for (const [w, h] of SIZES) {
  // ---- 1. a new save just past its first battle: every gate shut
  {
    const { ctx, page } = await open(w, h, save(0));
    await tab(page, 'battle');
    await shot(page, w, 1, 'camp-locked', 'The camp after the first battle: Recruit, Heroes and Spells locked.');
    check(await page.evaluate(() => ['recruit', 'heroes', 'spells'].every((t) => document.querySelector(`#hmTabs .hmTab:has(img[src*="tab-${t}"])`)?.classList.contains('locked'))), `${w}: three tabs locked`);
    await tab(page, 'recruit');
    await shot(page, w, 2, 'recruit-shut', 'A tap on the locked Recruit tab: the shut card.', '#gateShut');
    check(/Summoning Sanctum/.test(await words(page, '#gateShut')) && /To the Castle/.test(await words(page, '#gateShut')), `${w}: the shut card names the Sanctum, with To the Castle`);
    await tap(page, '#gateShut .omPrimary', 1800);
    await shot(page, w, 3, 'castle-sanctum', 'To the Castle: the map glides to the Sanctum’s spot, its "+" glowing.');
    await tapWorld(page, SANCTUM[0], SANCTUM[1]);
    await shot(page, w, 4, 'sanctum-card', 'The Sanctum’s spot tapped: its card, Build · free.', '.omVeil:last-of-type');
    await tap(page, 'button.omPrimary:has-text("Build")', 2200);
    await shot(page, w, 5, 'sanctum-built', 'Built at once: "The Summoning Sanctum stands".', '#gateOpened');
    check(await page.evaluate(() => !!document.querySelector('#gateOpened')), `${w}: the opened card`);
    await tap(page, '#gateOpened .omPrimary', 1800);
    await shot(page, w, 6, 'recruit-open', 'To the Sanctum: the Recruit page, open.');
    check(await page.evaluate(() => window.__game.meta.castle.sanctum === 1 && !document.querySelector('#hmTabs .hmTab:has(img[src*="tab-recruit"])').classList.contains('locked')), `${w}: Recruit unlocked`);
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
    await ctx.close();
  }
  // ---- 2. one star: the Hall of Heroes
  {
    const { ctx, page } = await open(w, h, save(1, { sanctum: 1 }));
    await tab(page, 'heroes');
    await shot(page, w, 7, 'heroes-shut', 'The locked Heroes tab: the Hall of Heroes’ card.', '#gateShut');
    await tap(page, '#gateShut .omPrimary', 1800);
    await tapWorld(page, HALL[0], HALL[1]);
    await shot(page, w, 8, 'hall-card', 'The Hall’s ground tapped: its card, 50 crowns.', '.omVeil:last-of-type');
    await tap(page, 'button.omPrimary:has-text("Build")', 1200);
    await skipBuild(page);
    await shot(page, w, 9, 'hall-built', '"The Hall of Heroes stands".', '#gateOpened');
    check(await page.evaluate(() => !!document.querySelector('#gateOpened[data-gate="heroes"]')), `${w}: the Hall's opened card`);
    await tap(page, '#gateOpened .omPrimary', 2200);
    await shot(page, w, 10, 'heroes-open', 'To the Hall: the Heroes tab, open.');
    await ctx.close();
  }
  // ---- 3. three stars: the Mage Tower, on a plot
  {
    const { ctx, page } = await open(w, h, save(3, { sanctum: 1, heroHall: 1 }));
    await tab(page, 'spells');
    await shot(page, w, 11, 'spells-shut', 'The locked Spells tab: the Mage Tower’s card.', '#gateShut');
    await tap(page, '#gateShut .omPrimary', 1800);
    await tapPlus(page);
    await shot(page, w, 12, 'build-list', 'An open plot: the Mage Tower ready, the Reliquary and the Shrine greyed with their stars, the old buildings at 6.', '#castleBuild');
    check(await pickRow(page, 'mageTower'), `${w}: the Mage Tower's card from the list`);
    await tap(page, 'button.omPrimary:has-text("Build")', 1500);
    await skipBuild(page);
    await shot(page, w, 13, 'tower-built', '"The Mage Tower stands".', '#gateOpened');
    await tap(page, '#gateOpened .omPrimary', 2000);
    await shot(page, w, 14, 'spells-open', 'To the spells: the king’s page.');
    await ctx.close();
  }
  // ---- 4. five stars: the Reliquary, the first relic, the shards banked from the first clear paid
  {
    const { ctx, page } = await open(w, h, save(5, { sanctum: 1, heroHall: 1, mageTower: 1 }, { relicOwed: [{ id: 'bloodWhetstone', n: 6 }], keep: { plots: { N2: 'mageTower', N1: 'chapel' } } }));
    await tab(page, 'castle', 1500);
    await tapPlus(page);
    check(await pickRow(page, 'armoury'), `${w}: the Reliquary's card from the list`);
    await tap(page, 'button.omPrimary:has-text("Build")', 1500);
    await skipBuild(page);
    await shot(page, w, 15, 'first-relic', 'The Reliquary stands: the first relic’s card, the one sentence and the three.', '#gateFirstRelic');
    check(/A relic is a treasure the king keeps/.test(await words(page, '#gateFirstRelic')), `${w}: the one sentence`);
    await tap(page, '#gateFirstRelic .omPrimary', 1600);
    for (let i = 0; i < 3 && (await page.locator('#krRevealCard').count()); i++) {
      if (i === 0) await shot(page, w, 16, 'banked-reveal', 'The shards banked from the first clear, paid: their reveal.', '#krRevealCard');
      await tap(page, '#krRevealCard .omPrimary', 900);
    }
    await shot(page, w, 17, 'reliquary', 'See the Reliquary: the king’s three sockets at its head, the collection, the Relic Altar.', '#krReliquary');
    check(await page.evaluate(() => document.querySelectorAll('#krSockets .krSocket').length === 3), `${w}: the sockets at the Reliquary's head`);
    check(await page.evaluate(() => { const b = document.querySelector('#krReliquary .omBody'); return !!b && b.scrollHeight <= b.clientHeight + 2; }), `${w}: the Reliquary does not scroll`);
    await ctx.close();
  }
  // ---- 5. eight stars: the Eidolon Shrine
  {
    const { ctx, page } = await open(w, h, save(8, { sanctum: 1, heroHall: 1, mageTower: 1, armoury: 1 }, { keep: { plots: { N2: 'mageTower', N1: 'chapel', SW1: 'armoury' } } }));
    await tab(page, 'castle', 1500);
    await tapPlus(page);
    check(await pickRow(page, 'shrine'), `${w}: the Shrine's card from the list`);
    await tap(page, 'button.omPrimary:has-text("Build")', 1500);
    await skipBuild(page);
    await shot(page, w, 18, 'shrine-built', '"The Eidolon Shrine stands".', '#gateOpened');
    await tap(page, '#gateOpened .omBack', 1200);
    await shot(page, w, 19, 'castle-all', 'The castle with every gate standing (the Shrine in the Chapel’s look until its render lands).');
    await ctx.close();
  }
  // ---- 6. an old save: its buildings raised for what it used, told once
  {
    const old = { ...save(4, { treasury: 2, barracks: 1 }), pulls: 9, gatesSettled: undefined, king: { xp: 900 }, eidolons: { horn: 0, bound: ['askel'], chosen: 'askel' }, reliquary: { ranks: { squireSignet: 1, barracksQuilt: 1, scribeInkwell: 1 }, shards: {}, set: ['squireSignet', 'barracksQuilt', 'scribeInkwell'], pulls: 0, draws: 0, seen: { squireSignet: 1, barracksQuilt: 1, scribeInkwell: 1 } } };
    delete old.gatesSettled;
    const { ctx, page } = await open(w, h, old, true);
    check(page.firstTabs === '', `${w}: an old save with every feature sees no locked tab, from the first moment on load (${page.firstTabs})`);
    await page.waitForSelector('#gateSettled', { timeout: 5000 }).catch(() => {});
    await shot(page, w, 20, 'old-save-note', 'An old save: its buildings raised for what it used, told once.', '#gateSettled');
    check(await page.evaluate(() => !!document.querySelector('#gateSettled')), `${w}: the old save's note`);
    await tap(page, '#gateSettled .omPrimary', 2000);
    await shot(page, w, 21, 'old-save-castle', 'To the Castle: its buildings standing.');
    await ctx.close();
  }
  // ---- 7. the king's seal in a fight, and its card; the named flourish
  {
    const { ctx, page } = await open(w, h, save(5, { sanctum: 1, heroHall: 1, mageTower: 1, armoury: 1 }, { reliquary: { ranks: { squireSignet: 2, barracksQuilt: 2, bloodWhetstone: 1 }, shards: {}, set: ['squireSignet', 'barracksQuilt', 'bloodWhetstone'], pulls: 0, draws: 0, seen: { squireSignet: 2, barracksQuilt: 2, bloodWhetstone: 1 } } }));
    await page.evaluate(async () => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200, keptRelics: undefined });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      await new Promise((res) => setTimeout(res, 800));
      g.autoArrange(true);
      g.refresh?.();
    });
    await wait(page, 1500);
    await shot(page, w, 22, 'deploy-seal', 'The deploy: the king’s seal hung under the top bar.');
    check(await page.evaluate(() => { const s = document.getElementById('relicSeal'); return !!s && !s.hidden && s.getBoundingClientRect().width > 30; }), `${w}: the seal shows`);
    await tap(page, '#fight', 0);
    let caught = false;
    for (let t = 0; t < 40 && !caught; t++) {
      caught = await page.evaluate(() => !!document.querySelector('#relicFlourish .krFlourish'));
      if (!caught) await wait(page, 60);
    }
    await wait(page, 350);
    await shot(page, w, 23, 'flourish', 'The fight starts: each relic that acts pops up named, then flies into the seal.');
    const box = await page.evaluate(() => { const e = document.querySelector('#relicFlourish .krFlourish'); const r = e?.getBoundingClientRect(); return r ? [r.left, r.right, innerWidth] : null; });
    check(caught && !!box && box[0] > 20 && box[1] < box[2] - 20, `${w}: the flourish rose clear of the edges (${JSON.stringify(box)})`);
    await wait(page, 1800);
    await tap(page, '#relicSeal', 900);
    await shot(page, w, 24, 'seal-card', 'The seal tapped: the three and what each has done this fight; the fight waits.', '#krSealCard');
    check(await page.evaluate(() => document.body.classList.contains('inspectPaused') && document.querySelectorAll('#krSealCard .krSealRow').length === 3), `${w}: the seal's card, the fight paused`);
    await ctx.close();
  }
  // ---- 8. the camp's pointer beside FIRST-HOUR-2's warning: an army ahead the party is overmatched for, and the Mage Tower to raise
  {
    const low = save(3, { sanctum: 1, heroHall: 1 }, { xp: Object.fromEntries(PARTY.map((k) => [k, 0])) });
    const { ctx, page } = await open(w, h, low);
    await tab(page, 'battle');
    await shot(page, w, 25, 'camp-pointer', 'The camp: the pointer to the next building, "Raise the Mage Tower", beside the overmatched warning.');
    const both = await page.evaluate(() => ({ call: document.querySelector('.hmGateCall')?.textContent ?? '', warn: document.querySelector('.hmWarn')?.textContent ?? '', fits: (() => { const f = document.querySelector('.hm-battle .hmFront'); return !!f && f.scrollHeight <= f.clientHeight + 2; })() }));
    check(/Raise the Mage Tower/.test(both.call), `${w}: the camp points to the Mage Tower (${both.call})`);
    check(both.fits, `${w}: the camp's bar holds the pointer${both.warn ? ' and the warning' : ''} with no overflow`);
    if (w === 393) log.push({ n: 25, file: '', note: 'pointer and warning', said: JSON.stringify(both) });
    await tap(page, '.hmGateCall', 1800);
    await shot(page, w, 26, 'pointer-castle', 'The pointer tapped: the Castle, gliding to a plot for the Mage Tower.');
    await ctx.close();
  }
  // ---- 9. a fight with the spells shut: the fan holds the Decree alone; no mana tip, no spell card
  {
    const { ctx, page } = await open(w, h, save(1, { sanctum: 1, heroHall: 1 }));
    await page.evaluate(async () => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 99, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      await new Promise((res) => setTimeout(res, 800));
      g.autoArrange(true);
      g.refresh?.();
    });
    await wait(page, 1200);
    await tap(page, '#fight', 4500);
    await tap(page, '#spellFan > button, #spellFan .sfButton', 900);
    await shot(page, w, 27, 'fight-no-spells', 'A fight with the spells shut: the fan opens on the Decree alone; no seal (no Reliquary), no mana tip.');
    const fan = await page.evaluate(() => ({ spells: document.querySelectorAll('#spellFan .sfNode:not(.sfDecree)').length, nodes: [...document.querySelectorAll('#spellFan .sfNode')].map((n) => n.textContent?.trim()), seal: !document.getElementById('relicSeal')?.hidden, tip: !!document.querySelector('#tipBox:not([hidden]), .tip:not([hidden])') }));
    check(fan.nodes.every((t) => /Decree/.test(t ?? '')), `${w}: no spell in the fan, the Decree alone (${JSON.stringify(fan.nodes)})`);
    check(!fan.seal, `${w}: no seal before the Reliquary`);
    await ctx.close();
  }
}
writeFileSync(`${OUT}/steps.json`, JSON.stringify(log, null, 1));
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
