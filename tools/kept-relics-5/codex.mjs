// KEPT-RELICS 5: the Codex's Legends tab with the gear gone, at 393x852, 360x780 and 412x915 (SIZES=393 for one): every named legend
// shown as story, its name and all four verses (no slot, power or renown). Writes docs/samples/kept-relics-5/codex-legends-<w>.jpg.
// Checks: every listed legend has its four verses, none says where it waits or its renown, and nothing scrolls sideways; no page error.
//
//   npm run web && node tools/kept-relics-5/codex.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/kept-relics-5';
const PORT = Number(process.env.PORT ?? 8243);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'quests', 'eidolonMarks'];
const META = {
  seed: 7, crowns: 1000, stones: 5, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), bestStage: 14,
  opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true,
};
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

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
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__game.home.openCodex());
  await page.waitForTimeout(800);
  await page.locator('.cxTab', { hasText: 'Legends' }).click();
  await page.waitForTimeout(700);
  // (the tabs at the top of the shot, the legends under them)
  await page.evaluate(() => document.querySelector('.cxTabs')?.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/codex-legends-${w}.jpg`, type: 'jpeg', quality: 85 });
  const rows = await page.evaluate(() => [...document.querySelectorAll('.cxGrid .scRow, .scList .scRow')].map((r) => ({ name: r.querySelector('b')?.textContent ?? '', verses: r.querySelectorAll('.cxVerse').length, text: r.textContent ?? '', locked: r.classList.contains('locked') })));
  check(rows.length >= 14, `${w}: the Legends tab lists the legends (${rows.length})`);
  check(rows.every((r) => r.verses === 4 && r.name && !r.locked), `${w}: each with its name and all four verses, none locked`);
  check(rows.every((r) => !/Waits in|Renown|next verse/.test(r.text) && !/[·(]/.test(r.name)), `${w}: no slot, power, renown or source words`);
  check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
