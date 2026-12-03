// WAR-TABLE-FIX: every way out of an army's page, at the three upright phones (393x852, 360x780, 412x915). The owner's bug (0.673.0):
// Prepare Battle (or Continue) left the army's page up over the War Council, which opened behind it. This fails on that: after each way
// out, no army page is left on the page and the screen that should be on top is (the hit-test at the screen's middle says so).
//   Prepare Battle on each tier open -> the War Council on top, nothing of the army page left; its Back -> home, on the Battle tab (as
//   before WAR-TABLE).
//   A locked tier -> nothing leaves, the page stays.
//   Continue (a run of this army going), Auto-fight, Restart from wave 1 -> the page closes before the next screen.
//   The phone's Back (history back) and the page's own Back -> the page closes, the war table under it.
// Serves out/web and writes <out>/flow-<step>-<width>.jpg and flow.json.   node tools/war-table/flow.mjs [--out docs/samples/war-table]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/war-table');
const widths = arg('--widths', '393,360,412').split(',').map(Number);
const SIZES = { 393: 852, 360: 780, 412: 915 };
mkdirSync(out, { recursive: true });
const port = Number(process.env.PORT || 8782);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `out/web/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
// (the Orc Warband beaten with enough stars for Hard: two tiers open, three shut)
const won = { best: 20, won: 20, clears: 1, stars: {}, met: { 0: 7 } };
const save = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead'],
  armies: { orcs: won }, achievements: [], stash: [], opened: ['castle', 'tower', 'calamity', 'undead'],
  castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, smithy: 1 }, chapel: true,
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const results = [];
try {
  for (const width of widths) {
    const height = SIZES[width];
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((s) => {
      if (sessionStorage.getItem('wt-flow')) return;
      sessionStorage.setItem('wt-flow', '1');
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, save);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
    const shot = (name) => page.screenshot({ path: `${out}/flow-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
    const closeTips = async () => {
      for (let i = 0; i < 4; i++) {
        const got = page.locator('.omPrimary', { hasText: 'Got it' });
        if (!(await got.count())) break;
        await got.first().click();
        await page.waitForTimeout(300);
      }
    };
    /** What is on top at the screen's middle, and whether an army page is left anywhere on the page. */
    const state = () => page.evaluate(() => {
      const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      const where = top?.closest('#armyPage') ? 'armyPage' : top?.closest('#party') ? 'party' : top?.closest('.wtWrap') ? 'table' : top?.closest('.omVeil')?.id || top?.closest('[id]')?.id || '?';
      return { top: where, armyPage: !!document.getElementById('armyPage'), party: !document.getElementById('party').hidden, home: !document.getElementById('home').hidden, table: !!document.querySelector('.wtWrap')?.offsetParent };
    });
    const openArmies = async () => {
      await page.evaluate(() => window.__game.home.openArmies());
      await page.waitForSelector('.wtCanvas');
      await page.waitForTimeout(500);
      await closeTips();
    };
    const openPage = async (id) => {
      await page.evaluate((id) => document.querySelector('.wtRoot').open(id), id);
      await page.waitForSelector('#armyPage');
      await page.waitForTimeout(300);
    };
    const tierTab = () => page.locator('#armyPage [data-tab="tiers"]').click();
    const overviewTab = () => page.locator('#armyPage [data-tab="overview"]').click();
    const r = { width, steps: {} };

    // 1. Prepare Battle on each tier open: the War Council on top, no army page left; its Back: home, on the Battle tab
    await openArmies();
    for (const tier of [0, 1]) {
      await openPage('orcs');
      await tierTab();
      await page.locator('#armyPage .asTier').nth(tier).click();
      await overviewTab();
      await page.locator('#armyPage .asFight').click();
      await page.waitForTimeout(700);
      const s = await state();
      r.steps[`fight-${tier}`] = s;
      await shot(`fight-tier${tier}`);
      assert.ok(!s.armyPage, `tier ${tier}: the army page is gone once Prepare Battle is pressed (${JSON.stringify(s)})`);
      assert.ok(s.party && s.top === 'party', `tier ${tier}: the War Council is on top (${JSON.stringify(s)})`);
      await page.locator('#ptBack').click();
      await page.waitForTimeout(700);
      const back = await state();
      r.steps[`back-${tier}`] = back;
      if (tier === 0) await shot('back-home');
      // (as before WAR-TABLE: the War Council's Back is the home screen's, on the tab it was opened from; nothing of the army page)
      back.tab = await page.evaluate(() => window.__game.home.tab);
      assert.ok(!back.party && !back.armyPage && back.home && back.top === 'hmPages' && back.tab === 'battle', `tier ${tier}: Back from the War Council goes home to the Battle tab (${JSON.stringify(back)})`);
      await openArmies();
    }

    // 2. A locked tier: nothing leaves
    await openPage('orcs');
    await tierTab();
    // (a shut tier's button is disabled: tapped all the same, at its middle, nothing happens)
    const shut = await page.locator('#armyPage .asTier.shut').first().boundingBox();
    await page.mouse.click(shut.x + shut.width / 2, shut.y + shut.height / 2);
    r.lockedTier = await page.evaluate(() => [...document.querySelectorAll('#armyPage .asTier')].findIndex((b) => b.classList.contains('on')));
    await page.waitForTimeout(300);
    const locked = await state();
    r.steps.locked = locked;
    assert.ok(locked.armyPage && locked.top === 'armyPage' && !locked.party, `a locked tier leaves nothing (${JSON.stringify(locked)})`);
    assert.ok(r.lockedTier <= 1, `a locked tier is not picked (${r.lockedTier})`);
    await page.locator('#armyPage .omBack').click();
    await page.waitForSelector('#armyPage', { state: 'detached' });

    // 3. The phone's Back on an army page: it closes, the war table under it
    await openPage('undead');
    await page.evaluate(() => history.back());
    await page.waitForTimeout(600);
    const phone = await state();
    r.steps.phoneBack = phone;
    assert.ok(!phone.armyPage && phone.top === 'table', `the phone's Back closes the army page onto the table (${JSON.stringify(phone)})`);

    // 4. Continue (a run of this army going), Auto-fight and Restart: the page closes before the next screen (stood in for: the hooks
    //    are caught, so no run is started from this save)
    await page.evaluate(() => {
      const h = window.__game.home;
      window.__left = [];
      h.hooks.runInfo = () => ({ army: 'orcs', stage: 3, label: 'The Orc Warband' });
      h.hooks.onContinue = () => window.__left.push(['continue', !!document.getElementById('armyPage')]);
      h.hooks.onArmy = (id, tier, auto) => window.__left.push(['fight', !!document.getElementById('armyPage'), id, tier, auto ?? null]);
    });
    const goHome = () => page.evaluate(() => window.__game.home.open());
    await openArmies();
    await openPage('orcs');
    await page.locator('#armyPage .asFight').click();
    await page.waitForTimeout(400);
    r.steps.continue = await state();
    await shot('continue');
    await goHome();
    await openArmies();
    await openPage('orcs');
    await page.locator('#armyPage .armyAgain').click();
    await page.locator('#armyPage .armyAgain').click();
    await page.waitForTimeout(400);
    r.steps.restart = await state();
    await goHome();
    await openArmies();
    await openPage('orcs');
    // (Auto farms a tier already cleared: Normal)
    await tierTab();
    await page.locator('#armyPage .asTier').nth(0).click();
    await overviewTab();
    await page.locator('#armyPage .asAuto').click();
    await page.locator('#armyPage .asFight').click();
    await page.locator('#armyPage .asFight').click();
    await page.waitForTimeout(400);
    r.steps.auto = await state();
    r.left = await page.evaluate(() => window.__left);
    assert.deepEqual(r.left.map((x) => x[0]), ['continue', 'fight', 'fight'], `each way out reached its screen (${JSON.stringify(r.left)})`);
    for (const x of r.left) assert.equal(x[1], false, `the army page was closed before ${x[0]} (${JSON.stringify(x)})`);
    for (const k of ['continue', 'restart', 'auto']) assert.ok(!r.steps[k].armyPage, `${k}: no army page left (${JSON.stringify(r.steps[k])})`);
    assert.deepEqual(errors, [], 'no page errors');
    results.push(r);
    console.log(JSON.stringify({ width, left: r.left, top: Object.fromEntries(Object.entries(r.steps).map(([k, v]) => [k, v.top])) }));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
  writeFileSync(`${out}/flow.json`, JSON.stringify(results, null, 1));
}
