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
for (const [w, h] of process.env.FIGHT_ONLY ? [] : sizes) {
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
    // (a fight's canvas can keep the headless screenshot waiting: noted, not fatal)
    await page.screenshot({ path: `${OUT}/tour-${name}-${w}.jpg`, type: 'jpeg', quality: 82, timeout: 60000 }).catch(() => console.log(`(no shot: tour-${name}-${w})`));
    await ctx.close();
  }
}
// ---- in a fight: the Decree alone before the Mage Tower; the spell's mark while a spell is aimed (FIRST-HOUR-3)
for (const [w, h] of sizes) {
  for (const [name, castle, done] of [['aiming', { sanctum: 1, heroHall: 1, mageTower: 1 }, ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes', 'campSpells']], ['decree-only', { sanctum: 1, heroHall: 1 }, ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes', 'spell']]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
    const meta = { ...save(3, castle, done), pulls: 1 };
    await page.goto('http://localhost:8139/?x=1');
    await page.evaluate((m) => { localStorage.clear(); localStorage.setItem('lotf-tips-off', '1'); localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false })); localStorage.setItem('legends.meta', JSON.stringify(m)); }, meta);
    await page.goto('http://localhost:8139/');
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    const answer = async () => { for (let i = 0; i < 6; i++) { await page.evaluate(() => document.querySelector('#tutorialCard .omPrimary')?.click()); await page.waitForTimeout(500); } };
    await answer();
    // (a run begun the game's own way: the war table, Prepare Battle, March; heroes hired and set by the page's own placing)
    await page.evaluate(() => window.__game.home.openArmies('orcs'));
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('.asFight')?.click());
    await page.waitForTimeout(2000);
    await answer();
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /March (to battle|with this warband)/.test(b.textContent))?.click());
    await page.waitForTimeout(4000);
    await answer();
    for (let i = 0; i < 3; i++) { await page.evaluate(() => document.getElementById('summon')?.click()); await page.waitForTimeout(500); }
    await page.evaluate(() => window.__game.autoArrange(true));
    await page.waitForTimeout(800);
    await answer();
    await page.evaluate(() => document.getElementById('fight')?.click());
    if (name === 'decree-only') {
      await page.waitForTimeout(3000);
      const st = await page.evaluate(() => ({ book: getComputedStyle(document.getElementById('spellBtn')).visibility, only: document.getElementById('spellFan')?.classList.contains('decreeOnly'), crown: !!document.querySelector('.sfNodes.decreeOnly .sfDecree') }));
      const ok = st.book === 'hidden' && st.only && st.crown;
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} decree-only-${w}: ${JSON.stringify(st)}`);
    } else {
      await page.waitForFunction(() => /magic/.test(document.querySelector('#coachCard .omTitle')?.textContent ?? ''), null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${OUT}/tour-spell-card-${w}.jpg`, type: 'jpeg', quality: 82, timeout: 60000 }).catch(() => console.log(`(no shot: tour-spell-card-${w})`));
      const tapAt = async (sel) => { const b = await page.locator(sel).filter({ visible: true }).first().boundingBox().catch(() => null); if (b) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); return !!b; };
      await tapAt('#spellBtn');
      await page.waitForTimeout(900);
      await tapAt('.sfNode:not(.sfDecree):not(.dim)');
      await page.waitForTimeout(1200);
      const at = await page.evaluate(() => { const c = document.querySelector('#coachCard .om')?.getBoundingClientRect(); const r = document.querySelector('#coach .coRing')?.getBoundingClientRect(); return { card: c ? [Math.round(c.top), Math.round(c.bottom)] : null, ring: r ? [Math.round(r.width), Math.round(r.height)] : null, wait: document.querySelector('#coachCard .coWait')?.textContent ?? '' }; });
      const ok = !!at.card && (at.card[0] >= innerHeightOf(h) * 0.62 || at.card[1] <= h * 0.3) && !!at.ring && at.ring[0] > 70 && at.wait === 'Cast to go on';
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} aiming-${w}: ${JSON.stringify(at)}`);
    }
    await page.screenshot({ path: `${OUT}/tour-${name}-${w}.jpg`, type: 'jpeg', quality: 82, timeout: 120000 });
    await ctx.close();
  }
}
function innerHeightOf(h) { return h; }
await browser.close();
srv.close();
process.exit(bad ? 1 : 0);
