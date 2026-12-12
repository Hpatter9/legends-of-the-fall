// HORN-QUIET (docs/notes/horn-quiet.md): the War Horn on no menu, and in a fight only while it can be blown, at 393x852, 360x780 and
// 412x915 (SIZES=393 for one), with real taps. Shots into docs/samples/horn-quiet/:
//   1 camp-<w>      the camp (every tab checked): no horn
//   2 filling-<w>   a fight with the horn filling: no horn; Advance and the Auto switch in the horn's own place
//   3 ready-<w>     a fight that starts with the horn full: it has risen in; Advance and the Auto switch over it
//   4 called-<w>    after the call: the horn gone; Advance and the Auto switch back down
//   5 gallery-<w>   the Eidolon Shrine tapped on the Castle map, its card's Open the Pact Gallery: the horn's fill and who answers it
// Checks: no horn on a menu; hidden while filling; shown once ready, faded once blown; the dock moves over the horn and back without
// overlapping it; the gallery shows the horn's line and the choice; no sideways scroll; no page error.
//
//   npm run web && node tools/horn-quiet/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/horn-quiet';
const PORT = Number(process.env.PORT ?? 8281);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics', 'recruit', 'warband', 'mana'];
/** A save with Askel bound and chosen, the Shrine and the other gates standing, the horn at `horn`. */
const save = (horn) => ({
  seed: 7, crowns: 600, stones: 0, unlocked: PARTY, party: PARTY, xp: Object.fromEntries(PARTY.map((k) => [k, 40000])), bestStage: 10,
  armies: { orcs: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 7 }, first: 1, chests: [] }, undead: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 7 }, first: 1, chests: [] }, beasts: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 3 }, first: 1, chests: [] } },
  armySeen: ['orcs', 'undead', 'beasts'], opened: ['orcs', 'undead', 'beasts', 'castle'],
  castle: { treasury: 0, barracks: 0, armoury: 1, mageTower: 1, stable: 0, library: 0, sanctum: 1, heroHall: 1, shrine: 1 }, keep: { plots: { N2: 'mageTower', SW1: 'armoury', N1: 'shrine' } },
  tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true, gatesSettled: true, firstSteps: { done: [], ran: true, off: true },
  eidolons: { horn, bound: ['askel'], chosen: 'askel', confirmed: true, seen: ['askel'] },
  quests: { chains: { askel: { part: 9, progress: 0, bound: true } } },
});
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard, #tutorialCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 84 });
const hornUp = (page) => page.evaluate(() => [...document.querySelectorAll('.ehHorn')].some((e) => !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'));
/** Where the horn, Advance and the Auto switch stand (client boxes), for the dock checks. */
const boxes = (page) => page.evaluate(() => {
  const b = (sel) => { const e = document.querySelector(sel); const r = e?.getBoundingClientRect(); return r && r.height > 0 ? { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right) } : null; };
  return { horn: b('#panel > .ehFight:not([hidden])'), dock: b('#tacticDock'), ult: b('#ultDock') };
});
const overlap = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

async function open(w, h, meta) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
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
  await wait(page, 1200);
  return { ctx, page };
}
/** Into a fight of the second army (a run started as the War Council would), heroes placed, Fight! tapped. */
async function fight(page) {
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'undead' }, stage: 12, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 800));
    g.autoArrange(true);
    g.refresh?.();
  });
  await wait(page, 1000);
  await page.locator('#fight').click();
  await wait(page, 1600);
}

for (const [w, h] of SIZES) {
  // ---- 1. the camp, every tab: no horn
  {
    const { ctx, page } = await open(w, h, save(1000));
    let anyHorn = false;
    for (const t of ['recruit', 'heroes', 'castle', 'spells', 'battle']) {
      await page.locator(`#hmTabs .hmTab:has(img[src*="tab-${t}"])`).click();
      await wait(page, 700);
      anyHorn ||= await hornUp(page);
    }
    await shot(page, 'camp', w);
    check(!anyHorn, `${w}: no horn on any tab of the camp, even full`);
    check(!(await page.evaluate(() => document.body.classList.contains('hornSpot'))), `${w}: no corner kept for it`);
    // ---- 5. the Eidolon Shrine on the Castle map: the Pact Gallery holds the horn's fill and its choice
    await page.locator('#hmTabs .hmTab:has(img[src*="tab-castle"])').click();
    await wait(page, 1500);
    const at = await page.evaluate(() => { const v = window.__game.home.castle.map; const b = v.root.getBoundingClientRect(); v.focusSite('shrine'); const p = v.plotOnScreen('N1'); return [b.x + p[0], b.y + p[1]]; });
    await wait(page, 600);
    const at2 = await page.evaluate(() => { const v = window.__game.home.castle.map; const b = v.root.getBoundingClientRect(); const p = v.plotOnScreen('N1'); return [b.x + p[0], b.y + p[1]]; });
    await page.touchscreen.tap(at2[0], at2[1] - 10);
    await wait(page, 1400);
    // (the Shrine's card: "Open the Pact Gallery")
    await page.locator('.krOpen:has-text("Pact Gallery")').click().catch(() => {});
    await wait(page, 1600);
    const gal = await page.evaluate(() => ({ open: !!document.getElementById('pactGallery'), horn: document.querySelector('#pactGallery .ecnHorn')?.textContent ?? '', eyebrow: document.querySelector('#pactGallery .omEyebrow')?.textContent ?? '' }));
    await shot(page, 'gallery', w);
    if (gal.open) await page.locator('#pactGallery .ecnAlcove.bound').first().click().catch(() => {});
    await wait(page, 600);
    check(gal.open && /Eidolon Shrine/i.test(gal.eyebrow), `${w}: the Shrine opens the Pact Gallery (${gal.eyebrow})`);
    check(/War Horn is full/.test(gal.horn), `${w}: the gallery shows the horn's fill (${gal.horn})`);
    check(await page.evaluate(() => /Answers the War Horn|Answer the horn/.test(document.querySelector('#pactGallery')?.textContent ?? '')), `${w}: and who answers it`);
    void at;
    await ctx.close();
  }
  // ---- 2. a fight while the horn fills: no horn, the dock in its place
  {
    const { ctx, page } = await open(w, h, save(400));
    await fight(page);
    const bx = await boxes(page);
    await shot(page, 'filling', w);
    check(!(await hornUp(page)), `${w}: no horn while it fills`);
    check(!!bx.dock, `${w}: Advance shows (${JSON.stringify(bx.dock)})`);
    await ctx.close();
  }
  // ---- 3. a fight that starts with the horn full: it rises in; 4. blown: it goes
  {
    const { ctx, page } = await open(w, h, save(1000));
    const before = await page.evaluate(() => 0);
    void before;
    await fight(page);
    const up = await hornUp(page);
    const bx = await boxes(page);
    await shot(page, 'ready', w);
    check(up, `${w}: the horn has risen in, full and ready`);
    check(!!bx.horn && !!bx.dock && bx.dock.b <= bx.horn.t + 1 && !overlap(bx.dock, bx.horn), `${w}: Advance stands over the horn, clear of it (${JSON.stringify(bx)})`);
    check(!bx.ult || (!overlap(bx.ult, bx.horn) && !overlap(bx.ult, bx.dock)), `${w}: the Auto switch clear of both`);
    // (blown: the horn tapped, the fan's Eidolon tapped)
    await page.locator('#panel > .ehFight').click();
    await wait(page, 700);
    await page.locator('.hfNode').first().click().catch(() => {});
    // (the call plays; then the horn has gone)
    await wait(page, 600);
    for (let t = 0; t < 200 && (await page.evaluate(() => !!window.__game.eid.playing)); t++) await wait(page, 150);
    await wait(page, 1500);
    const gone = !(await hornUp(page));
    const bx2 = await boxes(page);
    await shot(page, 'called', w);
    check(gone, `${w}: after the call the horn is gone`);
    check(!!bx2.dock && !!bx.dock && bx2.dock.b > bx.dock.b, `${w}: Advance back down in the horn's place (${bx.dock?.b} → ${bx2.dock?.b})`);
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
    await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
