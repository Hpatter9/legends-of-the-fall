// NEW-PLAYER-REVIEW 3 (docs/notes/new-player-review-3.md): relics traced end to end as a new player, with real taps at 393x852.
// Each step is a numbered shot in docs/samples/new-player-3/, and what each screen said is written beside them (journey.json), so the
// review's diary quotes the game's own words. Two saves: a new-ish one (the first army beaten on Normal, its first-clear chest unopened,
// the Castle still shut) and a later one (the Castle open), for the Reliquary's building. Reads the game only; it changes no code.
//
//   npm run web && node tools/new-player-3/journey.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/new-player-3';
const PORT = Number(process.env.PORT ?? 8251);
const [W, H] = [393, 852];
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
// (every tutorial a player has met by now but the Relics one; the guided first run over)
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'autoRunes', 'nemesis', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const beaten = (met) => ({ waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: met }, first: 1, chests: [] });
const META_EARLY = {
  seed: 7, crowns: 700, stones: 14, unlocked: PARTY, party: PARTY, xp: Object.fromEntries(PARTY.map((k) => [k, 4000])), bestStage: 10,
  armies: { orcs: beaten(7) }, armySeen: ['orcs'], stash: [{ army: 'orcs', at: 3, tier: 0, seed: 991, first: true }],
  tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true, firstSteps: { done: ['hire','place','hire2','place2','fight','spell','spellAuto','decree','skills','lives','hire3','place3','traits','fight2','onward','merge','lone','campContinue','campTrophy','campHeroes','campRecruit','campBattle','campDaily','campCastle'], ran: true },
};
const META_LATER = { ...META_EARLY, stash: [], crowns: 4000, stones: 3, opened: ['orcs', 'undead', 'castle'], armies: { orcs: beaten(7), undead: beaten(7) }, tutorials: [...TUTORIALS, 'relics', 'castle'] };
// (the camp tour and the guided run are done in both saves, so no coach card stands over the page)
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
const log = [];
let n = 0;
let errors = 0;
const wait = (page, ms) => page.waitForTimeout(ms);

/** What the top-most open card or sheet says (or the page's visible text when none is open), trimmed. */
const words = (page) => page.evaluate(() => {
  const open = [...document.querySelectorAll('.omVeil, .omSheet, .omDrawer, #tutorialCard')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
  const top = open.filter((e) => !e.hidden && getComputedStyle(e).display !== 'none').pop();
  return (top?.innerText ?? '').replace(/\s+\n/g, '\n').replace(/\n{2,}/g, '\n').trim().slice(0, 1400);
});
async function shot(page, slug, note) {
  n++;
  const file = `${String(n).padStart(2, '0')}-${slug}-393.jpg`;
  await page.screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 82 });
  const said = await words(page);
  log.push({ n, file, note, said });
  console.log(`${file}: ${note}`);
}
/** A real tap on the first visible match; false when there is none. */
async function tap(page, sel, settle = 700) {
  const loc = page.locator(sel).filter({ visible: true }).first();
  if (!(await loc.count())) { console.log(`  (nothing to tap: ${sel})`); return false; }
  await loc.tap({ timeout: 4000 }).catch(async () => loc.click({ timeout: 4000, force: true }).catch(() => {}));
  await wait(page, settle);
  return true;
}
const tab = (page, name, settle = 1200) => tap(page, `#hmTabs .hmTab:has(img[src*="tab-${name}"])`, settle);
const tapText = (page, sel, re, settle) => tap(page, `${sel} >> text=${re}`, settle);

async function open(meta) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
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
  await page.addStyleTag({ content: QUIET });
  await wait(page, 1500);
  return { ctx, page };
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? '{}').reliquary ?? null);
const live = (page) => page.evaluate(() => window.__game.meta.reliquary ?? null);

// ================= the new-ish save =================
{
  const { ctx, page } = await open(META_EARLY);
  const facts = {};
  facts.stars = await page.evaluate(() => document.querySelector('#hmTabs')?.innerText ?? '');
  facts.reliquaryAtStart = await live(page);
  await tab(page, 'battle');
  await shot(page, 'camp-chest', 'The camp after the first army is beaten: its first-clear chest waits on the stash.');
  // the first-clear chest
  await tap(page, '.csStash .csChest', 300);
  await page.waitForSelector('.chestShow .chestGo:not([hidden])', { timeout: 15000 }).catch(() => {});
  await wait(page, 600);
  await shot(page, 'chest-opened', 'The first-clear chest opened: its lines.');
  log[log.length - 1].said = await page.evaluate(() => document.querySelector('.chestShow')?.innerText ?? '');
  facts.afterChest = await live(page);
  await tap(page, '.chestShow .chestGo', 1200);
  // (does a relic's reveal follow the chest?)
  facts.revealAfterChest = await page.evaluate(() => !!document.querySelector('#krRevealCard'));
  if (facts.revealAfterChest) { await shot(page, 'chest-relic-reveal', 'A relic reveal after the chest.'); await tap(page, '#krRevealCard .omPrimary', 900); }
  await shot(page, 'camp-after-chest', 'Back on the camp. Has the game said "relic" yet?');
  facts.campSaysRelic = await page.evaluate(() => /relic/i.test(document.getElementById('home')?.innerText ?? ''));
  // the Castle tab, still shut
  await tab(page, 'castle');
  await shot(page, 'castle-shut', 'The Castle tab while it is shut (the tutorial will point here for the Reliquary).');
  await tab(page, 'battle');
  // the War Council: the Relics tutorial
  await tap(page, '#home .cpPlate', 1500);
  await page.waitForSelector('#tutorialCard', { timeout: 5000 }).catch(() => {});
  await wait(page, 600);
  await shot(page, 'relics-tutorial', 'The War Council opens: the Relics tutorial, the first word about relics.');
  await tap(page, '#tutorialCard .omPrimary', 900);
  await shot(page, 'war-council', 'The War Council: the relic sockets on the page.');
  facts.councilRelicRow = await page.evaluate(() => document.querySelector('#ptRelics')?.innerText ?? null);
  facts.relicRowBox = await page.evaluate(() => { const r = document.querySelector('#ptRelics')?.getBoundingClientRect(); return r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null; });
  // a socket: the picker
  await tap(page, '#ptRelics .krSocket[data-socket="2"]', 900);
  await shot(page, 'socket-picker', 'A socket tapped: the picker of relics held.');
  // set the gained relic (if one) into socket 3, then see whether the choice is saved
  const before = await saved(page);
  const picked = await tap(page, '#krPicker [data-relic]:not(.on):not(.locked)', 900);
  facts.socketPicked = picked;
  await wait(page, 600);
  await shot(page, 'socket-set', 'A relic chosen into a socket.');
  facts.socketsLive = (await live(page))?.set ?? null;
  facts.socketsSavedBefore = before?.set ?? null;
  facts.socketsSavedAfter = (await saved(page))?.set ?? null;
  // the Reliquary from the War Council's "Relics": the chest's relic news is shown only now
  await tap(page, '#ptRelics .krRowName', 1200);
  for (let i = 0; i < 4 && (await page.locator('#krRevealCard').count()); i++) {
    await shot(page, `reliquary-reveal-${i + 1}`, 'Opening the Reliquary: the reveal of what the chest gave, held back until now.');
    await tap(page, '#krRevealCard .omPrimary', 900);
  }
  await shot(page, 'reliquary-p1', 'The Reliquary, opened from the War Council\'s "Relics" (two taps from the camp).');
  await tap(page, '#krReliquary .krCell:not(.locked)', 900);
  await shot(page, 'relic-card', 'A relic held: its card.');
  await tap(page, '#krCard .omBack', 700);
  await tap(page, '#krReliquary .krCell.locked', 900);
  await shot(page, 'relic-card-locked', 'A relic not held: its card (where it is found).');
  await tap(page, '#krCard .omBack', 700);
  await tap(page, '#krReliquary .krPager button[aria-label="Next page"]', 700);
  await shot(page, 'reliquary-p2', 'The Reliquary, page 2.');
  await tap(page, '#krReliquary .krPager button[aria-label="Next page"]', 700);
  await shot(page, 'reliquary-p3', 'The Reliquary, page 3: the Legendaries and Uniques.');
  await tap(page, '#krReliquary .krCell.locked >> nth=-1', 900);
  await shot(page, 'unique-card', 'A Unique not held: its feat.');
  await tap(page, '#krCard .omBack', 700);
  // the Relic Altar from the Reliquary's foot
  await tap(page, '#krReliquary .omPrimary', 1000);
  await shot(page, 'altar', 'The Relic Altar, from the Reliquary\'s foot.');
  facts.stonesBefore = await page.evaluate(() => window.__game.meta.stones);
  await tap(page, '#krAltar .omPrimary', 2500);
  await shot(page, 'altar-pull', 'Pull ×10 at the Altar: what it shows.');
  for (let i = 0; i < 6 && (await page.locator('#krRevealCard').count()); i++) {
    if (i < 2) await shot(page, `altar-reveal-${i + 1}`, 'A relic\'s reveal after the pull.');
    await tap(page, '#krRevealCard .omPrimary', 900);
  }
  facts.altarLive = await live(page);
  facts.stonesAfter = await page.evaluate(() => window.__game.meta.stones);
  facts.stonesSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? '{}').stones);
  facts.altarSaved = await saved(page);
  await shot(page, 'after-altar', 'Where the Altar leaves you.');
  // back out of the War Council (Save company), and see what was kept
  for (let i = 0; i < 4; i++) if (!(await tap(page, '.omVeil .omBack', 600))) break;
  await tap(page, '#ptGo', 1200);
  facts.socketsSavedAfterLeaving = (await saved(page))?.set ?? null;
  await page.reload();
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.addStyleTag({ content: QUIET });
  await wait(page, 1500);
  facts.afterReload = { set: (await live(page))?.set, stones: await page.evaluate(() => window.__game.meta.stones), ranks: (await live(page))?.ranks };
  // march: Choose your battle, the next army's camp, Prepare Battle, the War Council, March to battle
  await tab(page, 'battle');
  await tap(page, '#hmBattle', 1800);
  await shot(page, 'war-table', 'Choose your battle: the war table.');
  const table = (fn, a) => page.evaluate(([fn, a]) => { const t = document.querySelector('.wtRoot').table; return new Function('t', 'a', fn)(t, a); }, [fn, a]);
  await table("t.view('home')");
  await wait(page, 400);
  const next = await table("return t.states.indexOf('next')");
  const [nx, ny] = await table('return t.campOnScreen(a)', next);
  const cv = await page.locator('.wtCanvas').boundingBox();
  await page.touchscreen.tap(cv.x + nx, cv.y + ny - 30);
  await wait(page, 1000);
  await shot(page, 'army-page', 'The next army\'s page: is a relic named among its rewards?');
  await tap(page, '#armyPage [data-tab="tiers"]', 600);
  await shot(page, 'army-tiers', 'Tiers & rewards: the first clears\' relic shards?');
  await tap(page, '#armyPage [data-tab="overview"]', 400);
  await tap(page, '#armyPage .asFight', 1800);
  await shot(page, 'council-march', 'Prepare Battle: the War Council again, with the relics in their row.');
  await tap(page, '#ptGo', 4000);
  for (let i = 0; i < 3; i++) if (!(await tap(page, '.omVeil .omPrimary', 1200))) break;
  await tap(page, '#summon', 1500);
  // (each hired hero dragged from the bench onto a free blue tile, as a player does)
  for (let k = 0; k < 2; k++) {
    const plan = await page.evaluate(() => {
      const g = window.__game;
      const card = document.querySelector('#bench .card:not(.placed)');
      if (!card) return null;
      const c = card.getBoundingClientRect();
      for (let y = 600; y > 150; y -= 6) for (let x = 40; x < 360; x += 6) {
        const t = g.tileAtScreen(x, y - 44);
        if (t && g.b.board && g.canPlaceHere?.(t) !== false && !g.unitAtScreen(x, y - 44)) {
          const ok = window.__isDeploy ? window.__isDeploy(t) : true;
          if (ok && (g.b.deployRows ? true : true) && t[1] >= (g.b.board?.d ?? 11) - 3) return { from: [c.x + c.width / 2, c.y + c.height / 2], to: [x, y] };
        }
      }
      return null;
    });
    if (!plan) break;
    await page.mouse.move(...plan.from);
    await page.mouse.down();
    for (let i = 1; i <= 14; i++) await page.mouse.move(plan.from[0] + ((plan.to[0] - plan.from[0]) * i) / 14, plan.from[1] + ((plan.to[1] - plan.from[1]) * i) / 14);
    await page.mouse.up();
    await wait(page, 700);
  }
  facts.placed = await page.evaluate(() => window.__game.b.units.filter((u) => u.side === 'hero').length);
  await shot(page, 'deploy', 'Marched: the deploy board. Anything about relics?');
  facts.deploySaysRelic = await page.evaluate(() => /relic/i.test(document.body.innerText));
  // a finger held on a placed hero: its card, the one place a carried relic is listed by name
  const spot = await page.evaluate(() => {
    const g = window.__game;
    for (let y = 150; y < 700; y += 8) for (let x = 20; x < 380; x += 8) { const u = g.unitAtScreen(x, y); if (u && u.side === 'hero') return [x, y]; }
    return null;
  });
  if (spot) {
    await page.mouse.move(spot[0], spot[1]);
    await page.mouse.down();
    await wait(page, 900);
    await page.mouse.up();
    await wait(page, 700);
    await shot(page, 'hero-card', 'A hero held on the board: its card.');
    facts.heroCardRelics = await page.evaluate(() => { const c = document.querySelector('.uiCard, #unitInfo, [class*=uiCard]'); const t = c?.innerText ?? document.body.innerText; const i = t.indexOf('Equipment'); return i < 0 ? null : t.slice(i, i + 260); });
    await tap(page, 'button:has-text("Close")', 900);
  }
  await tap(page, '#fight', 50);
  let caught = false;
  for (let t = 0; t < 60 && !caught; t++) {
    caught = await page.evaluate(() => !!document.querySelector('#relicFlourish .krFlourish'));
    if (!caught) await wait(page, 100);
  }
  await wait(page, 200);
  await shot(page, 'fight-flourish', `The fight starts: the relic flourish over the king (${caught ? 'seen' : 'not seen'}).`);
  facts.flourishSeen = caught;
  facts.flourishKinds = await page.evaluate(() => [...document.querySelectorAll('#relicFlourish .krFlourish')].map((e) => e.dataset.relic));
  facts.flourishBox = await page.evaluate(() => { const r = document.querySelector('#relicFlourish .krFlourish')?.getBoundingClientRect(); return r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null; });
  await wait(page, 2500);
  await shot(page, 'fight-mid', 'Mid-fight: where are the carried three now?');
  facts.fightSaysRelic = await page.evaluate(() => /relic/i.test(document.body.innerText));
  await ctx.close();
  // the Recruit tab: the Sanctum's Altar button, and Hester's stall
  const b = await open({ ...META_EARLY, stash: [], tutorials: [...TUTORIALS, 'relics'] });
  await tab(b.page, 'recruit');
  await shot(b.page, 'recruit', 'The Recruit tab: nothing says relic.');
  facts.recruitSaysRelic = await b.page.evaluate(() => /relic/i.test(document.getElementById('home')?.innerText ?? ''));
  await tap(b.page, '.hlOdds', 1200);
  await shot(b.page, 'sanctum', '"View heroes →" opens the Sanctum: the Relic Altar button.');
  await tap(b.page, '#relicAltarBtn', 1000);
  await shot(b.page, 'altar-from-sanctum', 'The Relic Altar from the Sanctum (three taps from the Recruit tab).');
  await b.page.evaluate(() => { for (const v of document.querySelectorAll('.omVeil, #gacha')) v.querySelector?.('.omBack')?.click(); });
  await wait(b.page, 600);
  await b.page.evaluate(() => { document.getElementById('gacha') && (document.getElementById('gacha').hidden = true); window.__game.home.show('battle'); });
  await wait(b.page, 800);
  await b.page.evaluate(() => window.__game.home.openShop());
  await wait(b.page, 1400);
  await shot(b.page, 'stall', "Hester's stall, as it opens.");
  await tapText(b.page, '.hsTabs button, .hsTabs [role=tab]', 'Relics', 1000);
  await shot(b.page, 'stall-relics', "Hester's Relics tab.");
  await b.ctx.close();
  log.push({ facts });
  console.log(JSON.stringify(facts, null, 1));
}

// ================= a later save: the Castle open =================
{
  const { ctx, page } = await open(META_LATER);
  await tab(page, 'castle', 2000);
  await shot(page, 'castle-open', 'The Castle open: is the Reliquary anywhere on the map?');
  // (the plot's "+" a player sees nearest the keep, tapped where the map draws it)
  const ids = ['N1', 'NE1', 'SE1', 'SW1', 'NW1'];
  const plus = await page.evaluate((ids) => {
    const v = window.__game.home.castle.map;
    const box = v.root.getBoundingClientRect();
    for (const p of ids) { const pt = v.plotOnScreen(p); if (pt && !v.plots.plots[p]) return [box.x + pt[0], box.y + pt[1]]; }
    return null;
  }, ids);
  const said = [];
  if (plus) {
    await page.touchscreen.tap(plus[0], plus[1]);
    await wait(page, 1600);
    await shot(page, 'castle-build-list', 'An open plot tapped: the build list.');
    said.push(await page.evaluate(() => document.body.innerText));
    for (let k = 0; k < 3 && !/Reliquary/.test(said.at(-1)); k++) {
      if (!(await tap(page, '[aria-label="Next page"]', 800))) break;
      said.push(await page.evaluate(() => document.body.innerText));
    }
    if (said.length > 1 && /Reliquary/.test(said.at(-1))) await shot(page, 'castle-build-reliquary', 'The build list\'s page with the Reliquary.');
  }
  const t = said.join('\n');
  const at = t.indexOf('Reliquary');
  log.push({ facts: { plus, buildSaysReliquary: at >= 0, reliquaryRow: at >= 0 ? t.slice(Math.max(0, at - 60), at + 240) : null } });
  await ctx.close();
}

// ================= the Reliquary built on the Castle map =================
{
  const { ctx, page } = await open({ ...META_LATER, castle: { treasury: 0, barracks: 0, armoury: 1, mageTower: 0, stable: 0, library: 0 }, keep: { plots: { SW1: 'armoury' } } });
  await tab(page, 'castle', 2000);
  const spot = await page.evaluate(() => {
    const v = window.__game.home.castle.map;
    const box = v.root.getBoundingClientRect();
    const p = Object.entries(v.plots.plots).find(([, id]) => id === 'armoury')?.[0];
    const pt = p ? v.plotOnScreen(p) : null;
    return pt ? [box.x + pt[0], box.y + pt[1]] : null;
  });
  await shot(page, 'castle-built', 'The Reliquary built: which one is it on the map?');
  if (spot) {
    await page.touchscreen.tap(spot[0], spot[1]);
    await wait(page, 1400);
    await shot(page, 'castle-reliquary-card', 'The Reliquary building tapped: its card.');
    await tap(page, '.krOpen', 1400);
    for (let i = 0; i < 4 && (await page.locator('#krRevealCard').count()); i++) await tap(page, '#krRevealCard .omPrimary', 800);
    await shot(page, 'castle-reliquary-open', '"Open the Reliquary" from the building (three taps from the camp once built).');
  }
  log.push({ facts: { builtSpot: spot } });
  // the king's own pages: the Spells tab, and the king's portrait in the top bar (the king carries the relics: is either a home for them?)
  for (let i = 0; i < 3; i++) if (!(await tap(page, '.omVeil .omBack', 500))) break;
  await tap(page, '#hmKing', 1500);
  await shot(page, 'spells-tab', 'The king\'s portrait in the top bar opens the Spells tab, the king\'s page: no word of the relics the king carries.');
  await ctx.close();
}

writeFileSync(`${OUT}/journey.json`, JSON.stringify(log, null, 1));
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
