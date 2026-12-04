// NO-BONDS (docs/notes/no-bonds.md): the three places the hero bonds showed, photographed at 393x852 on a save that has bonds (the knight
// and the peasant Sworn, the knight and the tyrant rivals, the Barracks at level 3 with its Sparring Yard):
//   deploy    an army run's deploy row, the knight, peasant and tyrant placed (the Bonds chip was at the end of the trait strip)
//   hero      the knight's hero page (its Bonds rows: partners and rivals)
//   barracks  the Barracks' card (its Rooms and the Sparring Yard)
// Checks with BONDS off (the default; AFTER=0 for a build from before, which only photographs): no Bonds chip, no Bonds rows, no Sparring
// Yard, and the trait strip's "Bonds of battle" is not what went (it is the War Council's, not this). No page error.
//
//   npm run web && node tools/no-bonds/shots.mjs            (ROOT=<a build> TAG=before- AFTER=0 for a build from before)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/no-bonds';
const TAG = process.env.TAG ?? '';
const AFTER = process.env.AFTER !== '0';
const PORT = Number(process.env.PORT ?? 8197);
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'peasant', 'tyrant', 'wizard', 'cleric'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'quests', 'eidolonMarks'];
const META = {
  seed: 7, crowns: 5000, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), armies: ARMIES_WON, bestStage: 14,
  featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS,
  bonds: { 'knight|peasant': 150, 'knight|wizard': 45, 'cleric|knight': 12 }, bondScenes: ['bond:knight|peasant:2', 'bond:knight|peasant:3'],
};
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name) => page.screenshot({ path: `${OUT}/${TAG}${name}-393.jpg`, type: 'jpeg', quality: 85 });

const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
await page.goto(`http://localhost:${PORT}/?x=1`);
await page.evaluate((meta) => {
  localStorage.clear();
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  localStorage.setItem('legends.meta', JSON.stringify(meta));
}, META);
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
await wait(page, 1500);
await page.addStyleTag({ content: QUIET });
// (the castle's Barracks at level 3, its Sparring Yard's level, as the save holds it)
await page.evaluate(() => { const g = window.__game; g.meta.castle.barracks = 3; });

// ---- the deploy row: an army run with the three placed ----
await page.evaluate(async (party) => {
  const g = window.__game;
  const r = g.home.armyRunFor ? null : null;
  void r;
  g.home.close?.();
  const run = JSON.parse(JSON.stringify(g.run));
  Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 2, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200, bonds: undefined });
  document.getElementById('home').hidden = true;
  g.startRun(run);
  await new Promise((res) => setTimeout(res, 700));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 900));
}, PARTY);
const strip = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#traits .trait')].map((c) => c.className + ': ' + c.textContent.trim().slice(0, 40)), runBonds: window.__game.run.bonds ?? null }));
console.log('strip', JSON.stringify(strip));
// (the trait strip scrolled to its end, where the Bonds chip stood)
await page.evaluate(() => { const s = document.getElementById('traits'); s.scrollLeft = s.scrollWidth; });
await wait(page, 300);
await shot(page, 'deploy');
if (AFTER) {
  check(!strip.chips.some((c) => /\bbonds\b/.test(c)), 'no Bonds chip on the deploy row');
  check(strip.runBonds === null, 'no bonds snapshot taken for the run');
}

// ---- the knight's hero page ----
await page.evaluate(() => { const g = window.__game; g.home.open(); g.home.show('heroes'); g.home.openSheet('knight'); });
await wait(page, 1500);
const hero = await page.evaluate(() => ({ bonds: !!document.querySelector('.dossierBonds'), rows: [...document.querySelectorAll('.bondRow')].map((r) => r.textContent.trim()) }));
console.log('hero', JSON.stringify(hero));
// (the bonds sat low on the overview: scrolled into view where they are)
// (the overview scrolled to its "Explore skills", which the Bonds rows followed)
await page.evaluate(() => { const b = [...document.querySelectorAll('.dossierSkillsLink')].find((e) => /Explore skills/.test(e.textContent ?? '')); b?.scrollIntoView({ block: 'center' }); });
await wait(page, 300);
await shot(page, 'hero');
if (AFTER) check(!hero.bonds && hero.rows.length === 0, 'no Bonds rows on the hero page');

// ---- the Barracks' card ----
await page.evaluate(() => { const g = window.__game; document.querySelector('.heroBack')?.click(); g.home.open(); g.home.show?.('castle'); });
await wait(page, 800);
await page.evaluate(() => window.__game.home.openBuilding('barracks'));
await wait(page, 900);
const card = await page.evaluate(() => ({ text: document.querySelector('.om')?.textContent ?? '' }));
console.log('barracks', card.text.slice(0, 300));
await page.evaluate(() => { const s = [...document.querySelectorAll('.om *')].find((e) => /Sparring Yard|Rooms/.test(e.textContent ?? '') && e.children.length < 3); s?.scrollIntoView({ block: 'center' }); });
await wait(page, 300);
await shot(page, 'barracks');
if (AFTER) check(!/Sparring/.test(card.text) && !/bond/i.test(card.text), 'no Sparring Yard (or bond words) on the Barracks card');

await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
