// Screenshots of FIRST-HOUR-3 (docs/notes/first-hour-3.md): the camp tour under the Castle's gates, one step a save, at 393x852, 360x780
// and 412x915 (SIZES=393 for one): the Sanctum's call, the first summon, the Hall's tab, the Mage Tower's tab. Writes
// docs/samples/first-hour-3/tour-<step>-<w>.jpg, and checks each coach card is the one wanted and points at no locked tab.
//
//   npm run web && node tools/first-hour-3/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch, SIZES } from '../calmap/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/first-hour-3';
mkdirSync(OUT, { recursive: true });
const sizes = process.env.SIZES ? SIZES.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : SIZES;
const BAND = ['paladin', 'inquisitor', 'cleric'];
const RUN = ['hire', 'place', 'hire2', 'place2', 'fight', 'lives', 'hire3', 'place3', 'traits', 'fight2', 'skills', 'onward'];
const army = (met) => ({ waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: met }, first: 1, chests: [] });
/** A save just past its guided run: the Orc Warband beaten for `stars`, the buildings given, the tour's steps already done. */
const save = (stars, castle, done, stones = 3) => ({
  seed: 7, crowns: 400, stones, unlocked: BAND, party: BAND, xp: Object.fromEntries(BAND.map((k) => [k, 900])), bestStage: 15,
  armies: { orcs: army((1 << stars) - 1) }, armySeen: ['orcs', 'undead'], opened: ['orcs'], king: { owned: ['iron_stag'], chosen: 'iron_stag' },
  castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0, ...castle }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true,
  firstSteps: { done: [...RUN, ...done], ran: true }, gatesSettled: true, runsBegun: 1,
});
const SCENES = [
  ['sanctum', save(1, {}, [], 0), 'Raise the Sanctum'],
  ['recruit', save(1, { sanctum: 1 }, ['campCastle', 'campTrophy']), 'Your first summon'],
  ['heroes', save(1, { sanctum: 1, heroHall: 1 }, ['campCastle', 'campTrophy', 'campRecruit']), 'Your heroes'],
  ['spells', save(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes']), "Your king's spells"],
];
const srv = serve();
const browser = await launch();
let bad = 0;
for (const [w, h] of sizes) {
  for (const [name, meta, want] of SCENES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
    await page.goto('http://localhost:8139/?x=1');
    await page.evaluate((m) => { localStorage.clear(); localStorage.setItem('lotf-tips-off', '1'); localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false })); localStorage.setItem('legends.meta', JSON.stringify(m)); }, meta);
    await page.goto('http://localhost:8139/');
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    // (any card the save brings first (a reveal, a tutorial) answered, until the coach's card shows)
    for (let i = 0; i < 12; i++) {
      const up = await page.evaluate(() => document.querySelector('#coachCard .omTitle')?.textContent ?? null);
      if (up) break;
      await page.evaluate(() => { document.querySelector('#tutorialCard .omPrimary, .omVeil:not(#coachCard) .omPrimary')?.click(); });
      if (await page.evaluate(() => document.body.classList.contains('revealUp'))) await page.touchscreen.tap(w / 2, h - 60);
      await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(800);
    const got = await page.evaluate(() => document.querySelector('#coachCard .omTitle')?.textContent ?? '');
    const locked = await page.evaluate(() => { const ring = document.querySelector('#coach .coRing')?.getBoundingClientRect(); if (!ring) return false; const at = document.elementFromPoint(ring.left + ring.width / 2, ring.top + ring.height / 2); return !!at?.closest('.hmTab.locked'); });
    const ok = got === want && !locked;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}-${w}: "${got}"${locked ? ' (points at a locked tab)' : ''}`);
    await page.screenshot({ path: `${OUT}/tour-${name}-${w}.jpg`, type: 'jpeg', quality: 82 });
    await ctx.close();
  }
}
await browser.close();
srv.close();
process.exit(bad ? 1 : 0);
