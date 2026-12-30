// Screenshots of FIRST-HOUR-2: node tools/first-hour-2/shots.mjs [scene...]  (run `npm run web` first; SIZES=393,360,412 by default)
// Writes docs/samples/first-hour-2/<scene>-<w>.jpg: the title card, the starter pick's roles and classes, the first coach card (Next loud,
// Skip quiet), the camp's Overmatched warning, the army page's risk box and second button, the War Council after Auto-pick, and the first
// rune's card at a deploy. The play-through by touch is `tools/new-player/play.mjs` (`OUT=docs/samples/first-hour-2/393`).
import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { serve, launch, SIZES } from '../lib/shots.mjs';
import { lightThree } from '../lib/chapel.mjs';
const OUT = process.env.OUT ?? 'docs/samples/first-hour-2';
mkdirSync(OUT, { recursive: true });
mkdirSync('out/shots', { recursive: true });
await esbuild.build({ entryPoints: ['tools/first-hour-2/saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/firstHour2Saves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const S = await import('../../out/shots/firstHour2Saves.mjs');
const srv = serve();
const browser = await launch();
const sizes = process.env.SIZES ? SIZES.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : SIZES;
const only = process.argv.slice(2);
const want = (name) => !only.length || only.includes(name);

async function open(w, h, meta, run) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto('http://localhost:8139/?x=' + Math.random());
  await page.evaluate(([m, r]) => {
    localStorage.clear();
    if (m) localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false }));
    if (r) localStorage.setItem('legends.run', JSON.stringify(r));
  }, [meta ?? null, run ?? null]);
  await page.goto('http://localhost:8139/');
  return { ctx, page };
}
const shoot = async (page, name, w) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 82 });
  console.log(`${name}-${w}`);
};
/** Tap through any hero's reveal the save brings up (a hero joining shows once). */
const clearReveals = async (page, w, h) => {
  for (let i = 0; i < 12; i++) {
    const up = await page.evaluate(() => document.body.classList.contains('revealUp') || !!document.querySelector('#revealHost > *'));
    if (!up) return;
    await page.touchscreen.tap(w / 2, h - 60);
    await page.waitForTimeout(1500);
  }
};
const tapSel = async (page, sel) => {
  const b = await page.locator(sel).filter({ visible: true }).first().boundingBox({ timeout: 20000 });
  await page.touchscreen.tap(b.x + b.width / 2, b.y + Math.min(b.height / 2, 40));
};

for (const [w, h] of sizes) {
  if (want('opening')) {
    const { ctx, page } = await open(w, h);
    await page.waitForSelector('#titleBeat', { timeout: 120000 });
    await page.waitForTimeout(1200);
    await shoot(page, 'title', w);
    await tapSel(page, '#titleBeat .omPrimary');
    await page.waitForSelector('#kingPick .kpKing', { timeout: 30000 });
    await tapSel(page, '#kingPick .kpKing');
    await tapSel(page, '#kingPick .omPrimary');
    await page.waitForSelector('#starter .stWin', { timeout: 30000 });
    await page.waitForTimeout(800);
    await shoot(page, 'starter', w);
    await lightThree(page);
    await tapSel(page, '#starter .omPrimary');
    await page.waitForSelector('#coachCard .om', { timeout: 60000 });
    await page.waitForTimeout(1200);
    await shoot(page, 'coach', w);
    await ctx.close();
  }
  if (want('camp') || want('army') || want('council')) {
    const { ctx, page } = await open(w, h, S.meta());
    await page.waitForFunction(() => window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await clearReveals(page, w, h);
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    if (want('camp')) await shoot(page, 'camp', w);
    await page.evaluate(() => window.__game.home.openArmies('undead'));
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('.asRisk')?.scrollIntoView({ block: 'center' }));
    if (want('army')) await shoot(page, 'army', w);
    if (want('council')) {
      await tapSel(page, '.asFightRisk');
      await page.waitForTimeout(2500);
      await shoot(page, 'council', w);
      const auto = page.getByText('Auto-pick', { exact: false }).filter({ visible: true }).first();
      if (await auto.count()) { await auto.click(); await page.waitForTimeout(800); await shoot(page, 'council-auto', w); }
    }
    await ctx.close();
  }
  if (want('campcards')) {
    const { ctx, page } = await open(w, h, S.meta(false, true));
    await page.waitForFunction(() => window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await page.waitForTimeout(1500);
    await clearReveals(page, w, h);
    await page.waitForSelector('#tutorialCard', { timeout: 15000 }).catch(() => console.log('  (no camp card)'));
    await shoot(page, 'camp-pause', w);
    await tapSel(page, '#tutorialCard .omPrimary');
    await page.waitForTimeout(800);
    await shoot(page, 'camp-daily', w);
    await ctx.close();
  }
  if (want('warband')) {
    const { ctx, page } = await open(w, h, S.meta(false, false, true));
    await page.waitForFunction(() => window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await clearReveals(page, w, h);
    await page.evaluate(() => window.__game.home.openArmies('orcs'));
    await page.waitForTimeout(1500);
    await tapSel(page, '.asFight');
    await page.waitForSelector('#tutorialCard', { timeout: 15000 }).catch(() => console.log('  (no warband card)'));
    await shoot(page, 'warband-card', w);
    await tapSel(page, '#tutorialCard .omPrimary');
    await page.waitForTimeout(1200);
    await shoot(page, 'warband', w);
    await ctx.close();
  }
  if (want('rune')) {
    const { ctx, page } = await open(w, h, S.meta(true), S.run());
    await page.waitForFunction(() => window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await clearReveals(page, w, h);
    await tapSel(page, '.hmCont');
    await page.waitForTimeout(4000);
    await shoot(page, 'rune', w);
    await ctx.close();
  }
}
await browser.close();
srv.close();
