// ART-WIRE-7 (docs/notes/art-wire-7b.md): the art wired in, on the screens that show it, at the three upright phones (393x852, 360x780,
// 412x915): the title card and the king pick (a new save), a summon's reveal (a lucky one, so a whole hero lands on the dais), Hester's
// stall with the Gloaming Dealer, the Achievements page, the three gate buildings' cards (their own, the shut card and the "stands" card)
// and the Castle map. `node tools/art-wire-7/shots.mjs [393 360 412] [--only=a,b]` writes docs/samples/art-wire-7b/<screen>-<width>.webp
// and fails on a page error. The White Werewolf in a fight is FOE-HIRES's own tool: tools/foe-hires/wire-shots.mjs (the note says how).
import { serve, openGame, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { SAVE } from './save.mjs';
const OUT = process.env.OUT ?? 'docs/samples/art-wire-7b';
mkdirSync(OUT, { recursive: true });
const SIZES = { 393: 852, 360: 780, 412: 915 };
const widths = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7).split(',') : null;
const tab = (name) => `.hmTab:has-text("${name}")`;

/** A new save, on its first screen: no save in the browser at all. */
async function openNew(browser, port, w, h) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('aw-set')) return;
    sessionStorage.setItem('aw-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForSelector('#titleBeat', { timeout: 120000 });
  await page.waitForTimeout(1500);
  return { context, page, errors };
}

/** Each screen: a new save's (`fresh`) or the mid-game save's, and how to reach it. */
const SCREENS = {
  title: { fresh: true, async go() {} },
  kingPick: { fresh: true, async go({ page, tap }) { await tap('#titleBeat button.primary', 2500); await page.waitForTimeout(800); } },
  reveal: {
    async go({ page, tap, gotIt }) {
      await page.evaluate(() => (window.__forceLucky = true));
      await tap(tab('Recruit'), 1800); await gotIt();
      await tap((p) => p.getByText('Use 1 stone'), 1000);
      // (a draw's card is turned first; then the new hero's reveal plays)
      for (let i = 0; i < 6 && !(await page.locator('.tarotReveal').count()); i++) {
        const card = page.locator('.tarotTurn, [class*="tarotTurn"]').filter({ visible: true }).first();
        if (await card.count()) { const b = await card.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
        await page.waitForTimeout(1500);
      }
      // (through the reveal's stages to the hero standing on the dais)
      await page.waitForFunction(() => document.querySelector('.tarotReveal')?.dataset.stage === '4', null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1200);
    },
  },
  dealer: {
    dealer: true,
    async go({ tap, gotIt }) { await tap(tab('Castle'), 2500); await gotIt(); await tap((p) => p.getByText('Shop', { exact: true }), 1800); await gotIt(); await tap('.hsTab:has-text("Gloaming")', 1500); },
  },
  achievements: { async go({ tap }) { await tap('#hmTrophy', 1800); } },
  // (ART-WIRE-7c: a few earned, some claimed and some waiting to be, so the lit medals and the dim ones sit side by side)
  achievementsEarned: {
    save: { achievements: ['firstWin', 'flawless', 'perfect', 'stage10', 'level10', 'daily', 'duchessCrown'], claimed: ['firstWin', 'flawless', 'perfect', 'level10'] },
    async go({ tap }) { await tap('#hmTrophy', 1800); },
  },
  // (ART-WIRE-7c: the map as far out as it goes, where the plates crowd closest)
  castleFar: {
    async go({ page, tap, gotIt }) {
      await tap(tab('Castle'), 3500); await gotIt();
      const vw = page.viewportSize().width;
      for (let i = 0; i < 8; i++) { await page.mouse.move(vw / 2, 500); await page.mouse.wheel(0, 300); await page.waitForTimeout(120); }
      await page.waitForTimeout(1500);
    },
  },
  sanctum: { async go({ page }) { await page.evaluate(() => window.__game.home.openBuilding('sanctum')); await page.waitForTimeout(1500); } },
  heroHall: { async go({ page }) { await page.evaluate(() => window.__game.home.openBuilding('heroHall')); await page.waitForTimeout(1500); } },
  shrine: { async go({ page }) { await page.evaluate(() => window.__game.home.openBuilding('shrine')); await page.waitForTimeout(1500); } },
  shutSanctum: { async go({ page }) { await page.evaluate(() => window.__game.home.shutCard('summoning')); await page.waitForTimeout(1200); } },
  shutShrine: { async go({ page }) { await page.evaluate(() => window.__game.home.shutCard('eidolons')); await page.waitForTimeout(1200); } },
  standsHall: { async go({ page }) { await page.evaluate(() => window.__game.home.gateBuilt('heroes')); await page.waitForTimeout(1200); } },
  castle: { async go({ tap, gotIt }) { await tap(tab('Castle'), 3500); await gotIt(); } },
  // (the map zoomed in on the gate buildings: the Sanctum and the Hall of Heroes either side of the keep, the Shrine on its plot)
  // (and the east side, with the Hall of Heroes)
  castleEast: {
    async go({ page, tap, gotIt }) {
      await tap(tab('Castle'), 3500); await gotIt();
      const vw = page.viewportSize().width;
      for (let i = 0; i < 3; i++) { await page.mouse.move(vw / 2, 500); await page.mouse.wheel(0, -200); await page.waitForTimeout(150); }
      await page.mouse.move(300, 600); await page.mouse.down(); await page.mouse.move(110, 560, { steps: 12 }); await page.mouse.up();
      await page.waitForTimeout(1500);
    },
  },
  castleNear: {
    async go({ page, tap, gotIt }) {
      await tap(tab('Castle'), 3500); await gotIt();
      const vw = page.viewportSize().width;
      for (let i = 0; i < 3; i++) { await page.mouse.move(vw / 2, 500); await page.mouse.wheel(0, -200); await page.waitForTimeout(150); }
      // (then across to the west side, so the Sanctum, the keep and the Shrine's corner are in view)
      await page.mouse.move(110, 600); await page.mouse.down(); await page.mouse.move(300, 560, { steps: 12 }); await page.mouse.up();
      await page.waitForTimeout(1500);
    },
  },
};

const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
let failed = false;
for (const w of widths.length ? widths : [393, 360, 412]) {
  for (const [name, s] of Object.entries(SCREENS)) {
    if (only && !only.includes(name)) continue;
    if (s.dealer) process.env.DEALER = '1';
    const save = s.dealer ? { ...SAVE, stall: { day: 0, sold: {}, spent: 0, dealerDue: true } } : s.save ? { ...SAVE, ...s.save } : SAVE;
    const { page, errors, context } = s.fresh ? await openNew(browser, port, w, SIZES[w]) : await openGame(browser, port, { width: w, height: SIZES[w], save });
    if (!s.fresh) await page.waitForTimeout(5000);
    const tap = async (sel, wait = 900) => {
      const loc = typeof sel === 'string' ? page.locator(sel).filter({ visible: true }).first() : sel(page).filter({ visible: true }).first();
      const box = await loc.boundingBox({ timeout: 8000 });
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(wait);
    };
    const gotIt = async () => {
      for (let i = 0; i < 3; i++) {
        const b = page.locator('button:has-text("Got it")').filter({ visible: true }).first();
        if (!(await b.count())) return;
        const box = await b.boundingBox();
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(700);
      }
    };
    try {
      await s.go({ page, tap, gotIt });
      await page.screenshot({ path: '/tmp/aw7.png' });
      execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=78)', '/tmp/aw7.png', `${OUT}/${name}-${w}.webp`]);
      console.log(`${name}-${w}`);
    } catch (e) {
      failed = true;
      console.log(`FAILED ${name}-${w}: ${e.message.split('\n')[0]}`);
    }
    if (errors.length) { failed = true; console.log(`  page errors on ${name}-${w}:`, errors.slice(0, 3)); }
    await context.close();
  }
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
