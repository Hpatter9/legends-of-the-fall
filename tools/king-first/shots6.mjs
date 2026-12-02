// KING-FIRST 6 (docs/notes/king-first-6.md): Settings' "Pause while aiming" row at the three upright phones (393 x 852, 360 x 780,
// 412 x 915), with no sideways scroll and no page error. The fan's own checks (no Auto spells switch, the quarter pace) are THUMB-HUD's
// `tools/thumb-hud/shots.mjs`.
//
//   npm run web && node tools/king-first/shots6.mjs [out]
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';
const PORT = 8765;
const srv = serve('out/web', PORT);
const browser = await launch();
const OUT = process.argv[2] ?? 'docs/samples/king-first-6';
mkdirSync(OUT, { recursive: true });
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  let errs = 0; page.on('pageerror', (e) => { errs++; console.log('ERR', e.message); });
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => {
    const P = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 0, unlocked: P, party: P, xp: {}, armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {} } }, king: { xp: 0, told: 1, converted: true, owned: ['iron_stag', 'ash_empress', 'sun_viper'] }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'castle'], tutorials: ['pause'] }));
  });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 }); await page.waitForTimeout(800);
  // (open Settings at its gameplay page through the page's own button)
  await page.evaluate(() => (document.getElementById('gear') ?? document.getElementById('hmGear'))?.click());
  await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-page="gameplay"]')?.click());
  await page.waitForTimeout(800);
  const row = await page.evaluate(() => { const r = [...document.querySelectorAll('.setting')].find((x) => /Pause while aiming/.test(x.textContent)); if (!r) return null; r.scrollIntoView({ block: 'center' }); const b = r.getBoundingClientRect(); return { w: b.width, right: b.right, text: r.textContent.slice(0, 120) }; });
  await page.waitForTimeout(300);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log(w, JSON.stringify(row), 'sideways', sideways, 'errors', errs);
  await page.screenshot({ path: `${OUT}/settings-${w}.png` });
  await ctx.close();
}
await browser.close(); srv.close();
