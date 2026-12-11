// LOOSE-ENDS (docs/notes/loose-ends.md): every changed screen at the three upright phones (393x852, 360x780, 412x915), on the walk's
// mid-game save (tools/loose-ends/save.mjs), reached by taps from the camp. `node tools/loose-ends/shots.mjs [393 360 412] [--only a,b]`
// writes docs/samples/loose-ends/<screen>-<width>.webp, and fails on a page error.
import { serve, openGame, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { SAVE } from './save.mjs';
const OUT = 'docs/samples/loose-ends';
mkdirSync(OUT, { recursive: true });
const SIZES = { 393: 852, 360: 780, 412: 915 };
const widths = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7).split(',') : null;
const tab = (name) => `.hmTab:has-text("${name}")`;

/** Each screen: how to reach it from the camp (`h` is the page's height, for taps placed by the bottom). */
const SCREENS = {
  async castle({ tap, gotIt }) { await tap(tab('Castle'), 3000); await gotIt(); },
  async reliquary({ tap, gotIt, page }) {
    await tap(tab('Castle'), 3000); await gotIt();
    await page.evaluate(() => window.__game.home.openBuilding('armoury'));
    await page.waitForTimeout(1500);
  },
  async library({ tap, gotIt, page }) {
    await tap(tab('Castle'), 3000); await gotIt();
    await page.evaluate(() => window.__game.home.openBuilding('library'));
    await page.waitForTimeout(1500);
  },
  async spells({ tap, gotIt }) { await tap(tab('Spells'), 1800); await gotIt(); },
  async odds({ tap, gotIt }) { await tap(tab('Recruit'), 1800); await gotIt(); await tap('.hlOddsBtn', 1500); },
  async pacts({ tap, gotIt }) { await tap(tab('Recruit'), 1800); await gotIt(); await tap('.hlGallery', 1800); },
  async shop({ tap, gotIt }) { await tap(tab('Recruit'), 1800); await gotIt(); await tap('.hlShop', 1800); await gotIt(); },
  async council({ tap, gotIt }) { await tap('.cpPlate', 2000); await gotIt(); },
  async perks({ tap, gotIt }) { await tap('.cpPlate', 2000); await gotIt(); await tap('#ptBonds', 1500); },
  async codex({ tap, gotIt, page }) { await tap(tab('Castle'), 2500); await gotIt(); await tap((p) => p.getByText('Codex', { exact: true }), 1800); await gotIt(); },
  async codexHeroes({ tap, gotIt }) { await tap(tab('Castle'), 2500); await gotIt(); await tap((p) => p.getByText('Codex', { exact: true }), 1800); await gotIt(); await tap('.cxTab:has-text("Heroes")', 1200); },
  async codexTerrain({ tap, gotIt }) { await tap(tab('Castle'), 2500); await gotIt(); await tap((p) => p.getByText('Codex', { exact: true }), 1800); await gotIt(); await tap('.cxTab:has-text("Terrain")', 1200); },
  async trophies({ tap, gotIt }) { await tap(tab('Castle'), 2500); await gotIt(); await tap((p) => p.getByText('Trophies', { exact: true }), 1800); },
  async trophy({ tap, gotIt }) { await tap(tab('Castle'), 2500); await gotIt(); await tap((p) => p.getByText('Trophies', { exact: true }), 1800); await tap('.twPlaque', 1200); },
  async daily({ tap, gotIt }) { await tap('#hmDaily', 2000); await gotIt(); },
  async trial({ tap, gotIt }) { await tap('#hmTrial', 2000); await gotIt(); },
  async warRoom({ tap, gotIt }) { await tap('#hmBattle', 2500); await gotIt(); },
  async hero({ tap, gotIt, page }) {
    await page.evaluate(() => window.__game.home.openSheet('cleric'));
    await page.waitForTimeout(1800); await gotIt();
  },
  async heroDetails({ tap, gotIt, page }) {
    await page.evaluate(() => window.__game.home.openSheet('cleric'));
    await page.waitForTimeout(1800); await gotIt();
    await page.evaluate(() => { const d = document.querySelector('.dossierFold'); d.open = true; d.scrollIntoView({ block: 'start' }); });
    await page.waitForTimeout(600);
  },
  async awakening({ tap, gotIt, page }) {
    await page.evaluate(() => window.__game.home.openSheet('cleric'));
    await page.waitForTimeout(1800); await gotIt(); await tap('#hero-tab-progression', 1200);
    await page.evaluate(() => document.querySelector('.awPanel, .awakenPanel, [class*="aw"]')?.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(500);
  },
  async settingsSound({ tap }) { await tap('#hmGear', 1500); await tap('#settingsBody .setMenu[data-page="sound"]', 1200); },
  async settingsSave({ tap }) { await tap('#hmGear', 1500); await tap('#settingsBody .setMenu[data-page="data"]', 1200); },
  async about({ tap }) { await tap('#hmGear', 1500); await tap('#settingsBody .setMenu[data-page="about"]', 1200); },
  async hall({ tap, gotIt, page }) {
    await tap(tab('Castle'), 3000); await gotIt();
    await page.evaluate(() => window.__game.home.openHall());
    await page.waitForTimeout(1500);
  },
  async achievements({ tap }) { await tap('#hmTrophy', 1800); },
  async armyTiers({ tap, gotIt, page }) {
    await page.evaluate(() => window.__game.home.openArmies(undefined, { centre: 'wildwood' }));
    await page.waitForTimeout(2500); await gotIt();
    const box = await page.evaluate(() => { const v = document.querySelector('.wtTable, canvas'); return null; });
    await page.evaluate(() => window.__game.home.openArmies('wildwood'));
    await page.waitForTimeout(1800); await gotIt();
    await tap((p) => p.getByText('Tiers & rewards'), 1200);
  },
};

const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
let failed = false;
for (const w of widths.length ? widths : [393, 360, 412]) {
  for (const [name, reach] of Object.entries(SCREENS)) {
    if (only && !only.includes(name)) continue;
    const { page, errors, context } = await openGame(browser, port, { width: w, height: SIZES[w], save: SAVE });
    await page.waitForTimeout(5000);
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
      await reach({ page, tap, gotIt });
      await page.screenshot({ path: '/tmp/le.png' });
      execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=78)', '/tmp/le.png', `${OUT}/${name}-${w}.webp`]);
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
