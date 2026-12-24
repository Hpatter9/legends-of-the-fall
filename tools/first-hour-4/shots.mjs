// FIRST-HOUR-4: the screens the change touched, at the three phones: the camp's call for achievements, Settings with its count, the
// Tutorials page, and the quest board's line. From the save the quick player left (SAVE=log folder's save.json) or a small made one.
//   npm run web && node tools/first-hour-4/shots.mjs [out]
import { mkdirSync } from 'node:fs';
import { serve } from '../lib/shots.mjs';
import { launchChromium } from '../lib/browser.mjs';
const OUT = process.argv[2] ?? 'out/first-hour-4/shots';
mkdirSync(OUT, { recursive: true });
const PORT = 8474;
const server = serve(process.env.WEB ?? 'out/web', PORT);
const browser = await launchChromium({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${w}: ${e.message}`));
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.meta || !!document.querySelector('#titleBeat .omPrimary'), null, { timeout: 120000 });
  // (a save just past its first win: the starter band chosen, the first army beaten, the Rookery raised, deeds and a chest waiting)
  await page.evaluate(() => {
    const raw = Object.entries(localStorage).find(([k]) => k === 'legends.meta')?.[1];
    const m = raw ? JSON.parse(raw) : {};
    const xp = { paladin: 900, inquisitor: 900, cleric: 900 };
    Object.assign(m, { king: { xp: 0, owned: ['iron_stag'] }, starter: { ...(m.starter ?? {}), pick: 0 }, unlocked: ['paladin', 'inquisitor', 'cleric'], party: ['paladin', 'inquisitor', 'cleric'], xp, crowns: 40, stones: 1, pulls: 1,
      firstSteps: { done: ['hire', 'place', 'hire2', 'fight', 'hire3', 'campCastle'], ran: true }, tutorials: [], achievements: ['firstWin', 'perfect'], claimed: [], armies: { orcs: { best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } } });
    m.castle = { ...(m.castle ?? {}), sanctum: 1, heroHall: 1, mageTower: 1, armoury: 1 };
    localStorage.setItem('legends.meta', JSON.stringify(m));
    addEventListener('pagehide', () => localStorage.setItem('legends.meta', JSON.stringify(m)));
  });
  await page.reload();
  await page.waitForFunction(() => { const g = window.__game; return !!g?.meta && !document.getElementById('home').hidden; }, null, { timeout: 120000 }).catch(() => errors.push(`${w}: the camp did not open`));
  await page.waitForTimeout(5000);
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}-${w}x${h}.jpg`, type: 'jpeg', quality: 85 });
  await shot('camp');
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox({ timeout: 4000 }).catch(() => null); if (!b) return errors.push(`${w}: no ${sel}`); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1200); };
  await tap('#hmGear');
  await shot('settings');
  await tap('[data-page="tutorials"]');
  await shot('tutorials');
  await tap('.tuRow.unread');
  await shot('one-read');
  await tap('#tutorialCard .omPrimary');
  await shot('after');
  await ctx.close();
}
console.log(errors.join('\n') || 'no errors');
await browser.close();
server.close();
