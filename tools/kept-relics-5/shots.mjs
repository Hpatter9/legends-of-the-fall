// KEPT-RELICS 5 (docs/notes/kept-relics-5.md): the screens phase 5 changed, at 393x852, 360x780 and 412x915 (SIZES=393 for one):
//   tutorial-<w>   the Relics tutorial, told as the War Council first opens after the guided first run
//   boons-<w>      a run's Boons on the wave-prep strip: the Burning's two new ones (stand-in paintings) beside the Siege Drum
//   boon-<w>       a Boon's card: "Boon" over its name (the Fire Warden's Bucket), its chapter's count
// (the Codex's Legends: tools/kept-relics-5/codex.mjs.) Checks: each is on the screen and does not scroll; the words say Boon, not relic;
// no sideways scroll; no page error.
//
//   npm run web && node tools/kept-relics-5/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/kept-relics-5';
const PORT = Number(process.env.PORT ?? 8244);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
// (every tutorial seen but the new one, and the guided first run over)
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = {
  seed: 7, crowns: 1000, stones: 5, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), bestStage: 14,
  opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true, firstSteps: { done: [], ran: true },
};
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 85 });
const scrolls = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return !!e && e.scrollHeight > e.clientHeight + 2; }, sel);
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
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
  await page.addStyleTag({ content: QUIET });
  await wait(page, 900);
  // ---- the Relics tutorial: the War Council opened
  await page.evaluate(() => { const g = window.__game; document.getElementById('home').hidden = true; g.party.open('start', () => {}, { army: 'orcs', tier: 0 }); });
  await page.waitForSelector('#tutorialCard', { timeout: 8000 }).catch(() => {});
  await wait(page, 700);
  await shot(page, 'tutorial', w);
  const tut = await page.evaluate(() => ({ title: document.querySelector('#tutorialCard .omTitle')?.textContent ?? '', text: document.querySelector('#tutorialCard')?.textContent ?? '' }));
  check(/Relics/.test(tut.title) && /three relics/.test(tut.text) && /Reliquary/.test(tut.text), `${w}: the Relics tutorial shows as the War Council opens ("${tut.title}")`);
  check(!(await scrolls(page, '#tutorialCard .omBody')), `${w}: the tutorial's card does not scroll`);
  await page.evaluate(() => document.querySelector('#tutorialCard .omPrimary, #tutorialCard .omBack')?.click());
  await wait(page, 500);
  check(await page.evaluate(() => (window.__game.meta.tutorials ?? []).includes('relics')), `${w}: it is marked seen, told once`);
  // ---- a run's Boons on the wave-prep strip, and a Boon's card
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200, relics: ['bellows', 'warDrum', 'fireBucket'] });
    document.getElementById('party').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    g.refresh?.();
  });
  await wait(page, 1200);
  await shot(page, 'boons', w);
  check((await page.evaluate(() => document.querySelectorAll('#relics .relic').length)) === 3, `${w}: the three Boons on the wave-prep strip`);
  await page.evaluate(() => [...document.querySelectorAll('#relics .relic')][2]?.click());
  await wait(page, 700);
  await shot(page, 'boon', w);
  const card = await page.evaluate(() => ({ eyebrow: document.querySelector('#relicCard .omEyebrow')?.textContent ?? '', title: document.querySelector('#relicCard .omTitle')?.textContent ?? '', text: document.querySelector('#relicCard')?.textContent ?? '' }));
  check(/Boon/.test(card.eyebrow) && /Fire Warden/.test(card.title), `${w}: a Boon's card says "Boon" over its name (${card.eyebrow} · ${card.title})`);
  check(/The Burning/.test(card.text) && /3\/4|2\/4/.test(card.text), `${w}: and its chapter, the Burning, with the count held`);
  check(!(await scrolls(page, '#relicCard .omBody')), `${w}: the card does not scroll`);
  check(!(await sideways(page)), `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
