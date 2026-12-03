// KING-FIRST 4 shots and checks (docs/notes/king-first-4.md). For each upright size, a brand-new save (the opening's film off, as the test
// pages have it):
//   king-<w>     the first screen: "Choose your king", the three starting kings; the Ash Empress chosen,
//   group-<w>    then "Who answers your call?": the three groups of one family (KING-FIRST 7: the Holy, the Frontier, the Knightly); the Frontier chosen,
//   deploy-<w>   the first wave's deploy with the group's three, the ruler set to the king chosen,
//   rulers-<w>   Settings, Ruler: only the king owned can be taken; the others locked with how each is won.
// Exits 1 on a failed check.
//
//   npm run web && node tools/king-first/shots4.mjs          (SIZES=393 for one size)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-4';
const PORT = 8174;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const fits = (page, sel) => page.evaluate((sel) => {
  const root = document.querySelector(sel);
  const card = root?.querySelector('.om');
  const body = root?.querySelector('.omBody');
  const b = card?.getBoundingClientRect();
  return { shown: !!root && !root.hidden, inside: !!b && b.top >= 0 && b.bottom <= innerHeight + 1, scroll: body ? body.scrollHeight - body.clientHeight : -1 };
}, sel);

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('#kingPick .kpKing', { timeout: 60000 });
  await page.waitForTimeout(800);
  const kings = await page.evaluate(() => [...document.querySelectorAll('#kingPick .kpKing')].map((c) => c.dataset.king));
  check(kings.join() === 'iron_stag,ash_empress,sun_viper', `king-${w}: the three starting kings (${kings.join(', ')})`);
  const kf = await fits(page, '#kingPick');
  check(kf.shown && kf.inside, `king-${w}: the sheet is on the screen (inner scroll ${kf.scroll}px)`);
  await page.evaluate(() => document.querySelector('#kingPick .kpKing[data-king="ash_empress"]').click());
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/king-${w}.png` });
  await page.evaluate(() => document.querySelector('#kingPick .kpGo').click());
  await page.waitForSelector('#starter .stPack', { timeout: 60000 });
  await page.waitForTimeout(800);
  const packs = await page.evaluate(() => [...document.querySelectorAll('#starter .stPack > b')].map((b) => b.firstChild.textContent.trim()));
  check(packs.join('|') === 'The Holy|The Frontier|The Knightly', `group-${w}: the three groups (${packs.join(', ')})`);
  const gf = await fits(page, '#starter');
  check(gf.shown && gf.inside, `group-${w}: the sheet is on the screen (inner scroll ${gf.scroll}px)`);
  // (every word on a card clear of its gilded frame: 10 px at the least from the card's edge)
  const clear = await page.evaluate(() => {
    let worst = 99;
    for (const card of document.querySelectorAll('#starter .stPack')) {
      const c = card.getBoundingClientRect();
      const words = [card.querySelector(':scope > b'), card.querySelector(':scope > b i'), ...card.querySelectorAll('.stHero b, .stHero em, .stChips span')];
      for (const el of words) {
        if (!el) continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        for (const r of range.getClientRects()) if (r.width > 0) worst = Math.min(worst, r.left - c.left, c.right - r.right);
      }
    }
    return Math.round(worst);
  });
  check(clear >= 10, `group-${w}: every card's words clear of its frame (${clear}px at the closest)`);
  await page.evaluate(() => document.querySelectorAll('#starter .stPack')[1].click());
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/group-${w}.png` });
  await page.evaluate(() => document.querySelector('#starter .stGo').click());
  await page.waitForFunction(() => !!window.__game?.meta?.party?.length, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  const after = await page.evaluate(() => ({ party: window.__game.meta.party, owned: window.__game.meta.king.owned, ruler: JSON.parse(localStorage.getItem('legends.settings')).ruler }));
  check(after.party.join() === 'beastmaster,mercenary,ranger', `deploy-${w}: the Frontier join (${after.party.join(', ')})`);
  check(after.owned.join() === 'ash_empress' && after.ruler === 'ash_empress', `deploy-${w}: the Ash Empress owned and ruling`);
  await page.screenshot({ path: `${OUT}/deploy-${w}.png` });
  // the ruler picker (Settings, Ruler and Duchess, Change)
  await page.evaluate(() => { document.getElementById('home').hidden = false; window.__game.home.show?.('battle'); });
  await page.waitForTimeout(400);
  await page.locator('#hmGear').click();
  await page.waitForTimeout(500);
  if (!(await page.locator('.rulerOpen').count())) await page.locator('.setMenu[data-page="ruler"]').click();
  await page.locator('.rulerOpen').click();
  await page.waitForTimeout(700);
  const picker = await page.evaluate(() => [...document.querySelectorAll('.rulerChoice')].map((c) => ({ label: c.getAttribute('aria-label'), locked: c.classList.contains('locked') || c.getAttribute('aria-disabled') === 'true' })));
  const witch = picker.find((p) => /^Frost Witch/.test(p.label ?? ''));
  check(picker.length >= 8, `rulers-${w}: the picker lists the rulers (${picker.length})`);
  check(!!witch && witch.locked && /Clear the Wildwood, then answer her summons at the tavern/.test(witch.label), `rulers-${w}: the Frost Witch locked, with how she is won (${witch?.label})`);
  check(picker.filter((p) => !p.locked).length === 1, `rulers-${w}: only the king owned can be taken (${picker.filter((p) => !p.locked).map((p) => p.label).join('; ')})`);
  await page.screenshot({ path: `${OUT}/rulers-${w}.png` });
  await ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
