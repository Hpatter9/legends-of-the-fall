// FIX-UI: the pages walk's proposed CSS fixes tried by injection (throwaway pictures, `try-<name>-<w>.png`), and a few boxes measured.
//   FIXUI_ROOT=out/web-base FIXUI_OUT=out/fix-ui/pages timeout 280 node tools/fix-ui/try-pages.mjs [name ...] [--w 360]
import * as esbuild from 'esbuild';
import { open, shot, clear, finish, SIZES } from './lib.mjs';
await esbuild.build({ entryPoints: ['tools/fix-ui/pages-saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/fixUiPagesSaves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const RICH = await import('../../out/shots/fixUiPagesSaves.mjs');
const args = process.argv.slice(2);
const wAt = args.indexOf('--w');
const W = wAt >= 0 ? Number(args[wAt + 1]) : 393;
const H = SIZES.find((s) => s[0] === W)?.[1] ?? 852;
const only = args.filter((a, i) => !a.startsWith('--') && (wAt < 0 || i !== wAt + 1));
const want = (n) => !only.length || only.includes(n);
const wait = (page, ms) => page.waitForTimeout(ms);
const DAY = 20261021;
const QUESTS = { active: [{ id: 'quietHands', progress: 0, took: DAY, v: 1 }], offers: [], board: ['quietHands', null, null, null, null, null], done: [], day: DAY };
const box = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility()).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return `${sel}: ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} lh ${c.lineHeight} of ${c.overflow} bi ${c.borderImageSource.slice(-30)} sh ${e.scrollHeight}/${e.clientHeight}`; }).join('\n'), sel);
const TRY = {
  // the Settings header no longer squeezed when the list is long
  settings: { kind: 'late', css: '#settings header { flex: none; }', run: async (page, s) => {
    await page.locator('#hmGear').click(); await wait(page, 400);
    console.log(await box(page, '#settings header')); await s('settings-top');
  } },
  // the Overlook's plates: the Daily's label whole, its done state with one frame, the road's shut plate readable
  camp: { kind: 'mid', opts: { extra: { daily: { [DAY]: { cleared: true, plays: 2, best: 10, stars: 3 } }, quests: QUESTS } }, css: `
.hm-battle .cpSlot.cpDailySlot .cpTag { overflow: visible; }
.hm-battle .cpDailySlot .cpPlace, .hm-battle .cpCouncilSlot .cpPlace.council { padding-bottom: 8px; }
.hm-battle .cpSlot.cpDailySlot .cpPlace.done .cpTag { border-image: none; }
.hm-battle .cpSlot.cpRoadSlot .cpPlace.locked .cpTag, .hm-battle .cpSlot.cpRoadSlot .cpPlace:disabled .cpTag { border-image: none; }`, run: async (page, s, before) => {
    if (before) { console.log(await box(page, '#hmDaily')); console.log(await box(page, '#hmDaily .cpTag')); console.log(await box(page, '#hmDaily .cpTag b')); console.log(await box(page, '#hmRoad .cpTag')); console.log(await box(page, '#hmRoad .cpTag small')); console.log(await box(page, '.cpWrap')); }
    await s('camp');
  } },
  // an achievement's Claim on a row of its own
  ach: { kind: 'late', opts: () => ({ extra: RICH.collector() }), css: '.brow.ach { flex-wrap: wrap; } .brow.ach > div { flex: 1 1 60%; } .brow.ach > button { flex: 1 1 100%; }', run: async (page, s) => {
    await page.locator('#hmTrophy').click(); await wait(page, 500); await s('ach');
  } },
  // an army's page: the last two chests of the star track apart, Prepare Battle on one line, the relic's icon inside its row
  army: { kind: 'late', opts: () => ({ extra: RICH.armies(9, 3) }), css: `
.wtPage .asStarCol:nth-last-child(-n+2) .asChest { width: 26px; }
.wtPage .asStarCol:nth-last-child(-n+2) .asChest .chestPic { max-width: 26px; }
.wtPage .asStarCol:nth-last-child(2) .asChest { left: auto; right: 50%; transform: translateX(35%); }
.wtPage .asGo .asFight { font-size: 16px; white-space: nowrap; padding-left: 6px; padding-right: 6px; }
.asRelic .krIcon { margin: 3px 4px; }
.wtPage .asCounts button { min-width: 44px; min-height: 44px; border: 1px solid #9b8050; border-image: none; border-radius: 6px; background: #1b2e23; color: #f1e2be; }
.wtPage .asCounts button.on { background: linear-gradient(#6b4d18, #3e2c0c); border-color: #ffd98a; color: #fff3c8; }`, run: async (page, s, before) => {
    await page.locator('#hmBattle').click(); await page.waitForSelector('.wtCanvas'); await wait(page, 1500); await clear(page);
    await page.evaluate(() => document.querySelector('.wtRoot').open('yokai')); await wait(page, 600);
    if (before) { console.log(await box(page, '#armyPage .asFight')); console.log(await box(page, '#armyPage .asAuto')); }
    await s('army-overview');
    await page.locator('#armyPage .asAuto').click(); await wait(page, 400);
    if (before) console.log(await box(page, '#armyPage .asCounts button'));
    console.log('auto', await page.evaluate(() => { const b = document.querySelector('#armyPage .omBody'); return `over ${b.scrollHeight - b.clientHeight}`; }));
    await s('army-auto');
    await page.locator('#armyPage [data-tab="tiers"]').click(); await wait(page, 400);
    if (before) { console.log(await box(page, '#armyPage .asChest')); console.log(await box(page, '#armyPage .asTier small')); }
    await s('army-tiers');
  } },
  // the king's page: the level's words readable on the full bar, the node card's buttons a finger's size
  king: { kind: 'late', opts: () => ({ extra: RICH.king(2) }), css: `
.kgPlate .kgLevel { text-shadow: 0 0 2px #000, 0 0 2px #000, 0 1px 2px #000, 0 0 4px #000, 0 0 4px #000; }
.kgNodeCard .kgAct, .kgAct { min-height: 44px; }`, run: async (page, s, before) => {
    await page.locator('#hmKing').click(); await wait(page, 900); await clear(page);
    if (before) { console.log(await box(page, '.kgLevel')); console.log(await box(page, '.kgDecree')); console.log(await box(page, '.kgNode.kgShut small, .kgNode.kgShut i, .kgNode.kgShut span')); }
    await s('king');
    for (const id of ['shieldBash', 'rally']) {
      await page.locator(`.kgNode[data-spell="${id}"]`).click(); await wait(page, 400);
      console.log(id, await page.evaluate(() => { const b = document.querySelector('#kgNodeCard .omBody'), c = document.querySelector('#kgNodeCard .om').getBoundingClientRect(); return `over ${b.scrollHeight - b.clientHeight} top ${Math.round(c.top)} bottom ${Math.round(innerHeight - c.bottom)}`; }));
      await s('king-' + id);
      await page.evaluate(() => document.querySelector('#kgNodeCard .omBack').click()); await wait(page, 300);
    }
  } },
  // a chest's loot: a relic's icon inside its row
  chest: { kind: 'late', opts: { extra: { stash: [{ army: 'golems', at: 10, tier: 3, seed: 1004 }, { army: 'undead', at: 10, tier: 2, seed: 1003 }] } }, css: '.lootCard .krIcon { width: 36px !important; height: 36px !important; margin: 5px 6px; }', run: async (page, s, before) => {
    const b = await page.locator('.csStash .csChest').first().boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(page, 800); await page.touchscreen.tap(W / 2, H / 2); await wait(page, 1500);
    if (before) { console.log(await box(page, '.lootCard')); console.log(await box(page, '.lootCard .krIcon')); console.log(await box(page, '.chestLoot')); }
    await s('chest');
  } },
  // the castle's head: the title on one line
  castle: { kind: 'late', css: '.crHead h2 { font-size: 18px; white-space: nowrap; } .crHead .crUtilities { gap: 2px; }', run: async (page, s, before) => {
    await page.evaluate(() => window.__game.home.show('castle')); await wait(page, 1200); await clear(page);
    if (before) { console.log(await box(page, '.crHead h2')); console.log(await box(page, '.crHeading')); console.log(await box(page, '.crUtilities')); console.log(await box(page, '.crHeading small, .crHeading span, .crHeading p')); }
    await s('castle');
  } },
};
try {
  for (const [name, t] of Object.entries(TRY)) {
    if (!want(name)) continue;
    for (const fix of [false, true]) {
      let ctx;
      try {
        const o = await open(W, H, t.kind, typeof t.opts === 'function' ? t.opts() : t.opts ?? {});
        ctx = o.ctx;
        if (fix) await o.page.addStyleTag({ content: t.css });
        await t.run(o.page, (n) => shot(o.page, `try-${n}-${fix ? 'fix' : 'was'}`, { check: false }), !fix);
        console.log('ok   ' + name + (fix ? ' fixed' : ' as it is'));
      } catch (e) { console.log('FAIL ' + name + ': ' + String(e.message).split('\n')[0]); } finally { await ctx?.close().catch(() => {}); }
    }
  }
} finally { await finish(`try-pages-${W}`); }
