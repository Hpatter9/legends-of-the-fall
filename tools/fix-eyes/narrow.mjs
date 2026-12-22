// FIX-EYES (docs/notes/fix-eyes.md): the most used screens on a phone whose display is set larger, or whose browser zooms its pages: the page
// is given fewer CSS pixels (a 360 phone at 130% has 277). Pictures each screen and counts the layout's faults (FIX-UI's `audit`).
//   npm run web && node tools/fix-eyes/narrow.mjs [out folder] [277x600 317x704 ...]      (FIXUI_ROOT=out/web-base for an older build)
import { mkdirSync } from 'node:fs';
import { audit, base, browser, clear, saveOf, done } from '../fix-ui/lib.mjs';
const OUT = process.argv[2] ?? 'out/fix-eyes/narrow';
const sizes = process.argv.length > 3 ? process.argv.slice(3) : ['277x600', '317x704'];
mkdirSync(OUT, { recursive: true });
await Promise.all(sizes.map(async (size) => {
  const [w, h] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(size, 'PAGE ERROR', e.message));
  await page.addInitScript((m) => {
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ruler: 'iron_stag' }));
  }, saveOf('late'));
  await page.goto(base, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await clear(page);
  const look = async (name) => {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${name}-${size}.png` });
    const bad = (await audit(page)).filter((f) => !/small|emoji|scrolls$/.test(f[0]));
    const at = await page.evaluate(() => `${innerWidth}x${innerHeight}`);
    console.log(`${size} (${at}) ${name}: ${bad.length} faults${bad.length ? `: ${bad.slice(0, 5).map((f) => f.slice(0, 3).join(' ')).join(' | ')}` : ''}`);
  };
  await look('1-overlook');
  for (const [i, t] of ['recruit', 'heroes', 'castle', 'spells'].entries()) { await page.evaluate((t) => window.__game.home.show(t), t); await clear(page, 4); await look(`${i + 2}-${t}`); }
  await page.evaluate(() => { const t = window.__game.home.tavern; (t.hooks ?? Object.values(t).find((v) => v?.onPick)).onPick('knight'); });
  await look('6-hero');
  await page.evaluate(() => { window.__game.home.show('battle'); window.__game.home.openArmies('undead'); });
  await look('7-army');
  await page.evaluate(() => document.querySelector('#armyPage .asFight').click());
  await look('8-party');
  await page.evaluate(() => document.getElementById('ptGo').click());
  await page.waitForTimeout(3000);
  for (let i = 0; i < 4; i++) if (await page.locator('.efSkip').isVisible().catch(() => false)) { await page.locator('.efSkip').click().catch(() => {}); await page.waitForTimeout(900); }
  await clear(page, 6);
  await look('9-deploy');
  await page.evaluate(() => { window.__game.autoArrange?.(true); document.getElementById('fight').click(); });
  await page.waitForTimeout(1500);
  await look('10-fight');
}));
await done();
process.exit(0);
