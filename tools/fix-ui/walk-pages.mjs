// FIX-UI: the walk of the home screen's pages (the Overlook, the War Room and each army's page, the quest board, the Long Road, the
// king's page, the codex, Settings, the trophies), each pictured at one phone size with a save of a kind.
//
//   FIXUI_ROOT=out/web-base FIXUI_OUT=out/fix-ui/pages timeout 280 node tools/fix-ui/walk-pages.mjs [scene ...] [--w 393] [--list]
import * as esbuild from 'esbuild';
import { open, shot, clear, finish, SIZES } from './lib.mjs';

await esbuild.build({ entryPoints: ['tools/fix-ui/pages-saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/fixUiPagesSaves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const RICH = await import('../../out/shots/fixUiPagesSaves.mjs');

const args = process.argv.slice(2);
const wAt = args.indexOf('--w');
const W = wAt >= 0 ? Number(args[wAt + 1]) : 393;
const H = SIZES.find((s) => s[0] === W)?.[1] ?? 852;
const only = args.filter((a, i) => !a.startsWith('--') && i !== wAt + 1 || (wAt < 0 && !a.startsWith('--')));
const DUMP = args.includes('--dump');

const g = (page, fn, a) => page.evaluate(([fn, a]) => new Function('g', 'h', 'a', fn)(window.__game, window.__game.home, a), [fn, a]);
const wait = (page, ms) => page.waitForTimeout(ms);
/** The buttons on show in the topmost thing, for finding the way (with --dump). */
const dump = async (page, sel = 'body') => {
  if (!DUMP) return;
  console.log(await page.evaluate((sel) => [...document.querySelectorAll(sel + ' button, ' + sel + ' [role=button], ' + sel + ' [data-tab]')].filter((e) => e.checkVisibility?.()).map((e) => { const r = e.getBoundingClientRect(); return `  ${e.tagName}#${e.id}.${String(e.className).replace(/\s+/g, '.')} "${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}" ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join('\n'), sel));
};
/** A real tap at an element's middle. */
const tap = async (page, sel, nth = 0) => {
  const l = page.locator(sel).nth(nth);
  await l.waitFor({ state: 'visible', timeout: 6000 });
  await l.scrollIntoViewIfNeeded();
  const b = await l.boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await wait(page, 450);
};
const tapText = async (page, scope, text, exact = false) => {
  const l = page.locator(scope).filter({ hasText: exact ? new RegExp(`^\\s*${text}\\s*$`) : text }).first();
  await l.waitFor({ state: 'visible', timeout: 6000 });
  const b = await l.boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await wait(page, 450);
};

export const SCENES = {};
const scene = (name, kind, opts, run) => (SCENES[name] = { kind, opts, run });

// ---------------------------------------------------------------- the Overlook
scene('overlook-late', 'late', {}, async (page, s) => {
  await s('overlook-late');
  await dump(page, '#home');
});
scene('overlook-mid', 'mid', {}, async (page, s) => {
  await s('overlook-mid');
});

// ---------------------------------------------------------------- Settings
scene('settings', 'late', {}, async (page, s) => {
  await tap(page, '#hmGear');
  await s('settings-top');
  const rows = await page.locator('#settingsBody .setMenu').count();
  for (let i = 0; i < rows; i++) {
    const name = (await page.locator('#settingsBody .setMenu b').nth(i).textContent()).trim().split(/\s+/)[0].toLowerCase();
    await tap(page, '#settingsBody .setMenu', i);
    await wait(page, 300);
    await s(`settings-${i}-${name}`);
    await dump(page, '#settings, .omVeil');
    // (a long page: its foot too)
    const more = await page.evaluate(() => { const e = document.getElementById('settings'); const o = [...document.querySelectorAll('.omVeil .omBody')].pop(); const sc = o && o.scrollHeight > o.clientHeight + 8 ? o : e; if (sc.scrollHeight > sc.clientHeight + 8) { sc.scrollTop = sc.scrollHeight; return true; } return false; });
    if (more) await s(`settings-${i}-${name}-foot`);
    // (back: the submenu's own, or a standard page's)
    const om = page.locator('.omVeil .omBack');
    if (await om.count()) await om.last().click();
    else if (await page.locator('#settings .setBack').count()) await page.locator('#settings .setBack').click();
    await wait(page, 300);
  }
});


/** The day the fixed clock reads (lib's WEEK, seven hours behind UTC). */
const DAY = 20261021;
const QUESTS = {
  active: [{ id: 'cartersWheels', progress: 3, took: DAY, v: 1 }, { id: 'quietHands', progress: 0, took: DAY, v: 1 }, { id: 'roundForTheHouse', progress: 2, took: DAY, v: 1, unread: true }],
  offers: [{ id: 'wantedChieftain', giver: 'notice', day: DAY }, { id: 'twosCompany', giver: 'gwen', day: DAY }, { id: 'boneCollector', giver: 'gwen', day: DAY }],
  board: ['cartersWheels', 'quietHands', 'roundForTheHouse', null, null, null],
  done: [], day: DAY,
};
const STASH = [{ army: 'orcs', at: 3, tier: 0, seed: 1001 }, { army: 'orcs', at: 5, tier: 1, seed: 1002 }, { army: 'undead', at: 10, tier: 2, seed: 1003 }, { army: 'golems', at: 10, tier: 3, seed: 1004 }];

// ---------------------------------------------------------------- the Overlook's places
/** Whether the topmost standard card's body scrolls, and whether the card stands whole on the screen (the "never scrolls" rules). */
const fitOf = (page, sel) => page.evaluate((sel) => {
  const root = [...document.querySelectorAll(sel)].pop();
  const b = root?.querySelector('.omBody'), c = root?.querySelector('.om')?.getBoundingClientRect();
  return b && c ? { over: b.scrollHeight - b.clientHeight, top: Math.round(c.top), bottom: Math.round(innerHeight - c.bottom) } : null;
}, sel);
const noteFit = async (page, sel, what) => {
  const f = await fitOf(page, sel);
  if (f && (f.over > 1 || f.top < 0 || f.bottom < 0)) console.log(`  SCROLLS ${what}-${W}: ${JSON.stringify(f)}`);
};
const closeTop = async (page) => {
  await page.evaluate(() => { const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].pop(); (v?.querySelector('.omBack') ?? v?.querySelector('.omPrimary'))?.click(); });
  await wait(page, 350);
};

scene('overlook-taps', 'late', { extra: { stash: STASH, quests: QUESTS } }, async (page, s) => {
  await s('ov-rich');
  // (the Daily's card)
  await tap(page, '#hmDaily');
  await wait(page, 600);
  await s('ov-daily');
  await noteFit(page, '#dailyCard', 'ov-daily');
  await closeTop(page);
  // (the tracked quest's chip: the board on its paper)
  await tap(page, '#hmQuest');
  await wait(page, 900);
  await s('ov-quest-chip');
  await g(page, 'h.open()');
  await wait(page, 500);
  // (the stash: one chest, then Open all)
  await tap(page, '.csStash .csChest');
  await wait(page, 700);
  await s('ov-chest-0', { wait: 0 });
  await wait(page, 2600);
  await s('ov-chest-1');
  await page.touchscreen.tap(W / 2, H / 2);
  await wait(page, 2600);
  await s('ov-chest-2');
  const go = page.locator('.chestGo');
  if (await go.count()) await go.first().click();
  await wait(page, 800);
  await clear(page);
  if (await page.locator('.csAll').count()) {
    await tap(page, '.csAll');
    for (let i = 0; i < 8 && !(await page.locator('.chestGo').count()); i++) { await page.touchscreen.tap(W / 2, H / 2); await wait(page, 1500); }
    await wait(page, 1200);
    await s('ov-chest-all');
    await page.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 8 && x.closest('#chestCard, .chest, [class*=chest]')).pop(); if (e) e.scrollTop = e.scrollHeight; });
    await s('ov-chest-all-foot');
  }
});
scene('overlook-daily-done', 'late', { extra: { daily: { [DAY]: { cleared: true, plays: 2, best: 10, stars: 3 } }, stash: [{ army: 'orcs', at: 3, tier: 0, seed: 5 }] } }, async (page, s) => {
  await s('ov-daily-done-camp');
  await tap(page, '#hmDaily');
  await wait(page, 600);
  await s('ov-daily-done');
  await noteFit(page, '#dailyCard', 'ov-daily-done');
});
scene('overlook-mid-taps', 'mid', {}, async (page, s) => {
  await s('ov-mid');
  // (the road's signpost, shut below 15 stars)
  const r = await page.locator('#hmRoad').boundingBox();
  if (r) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  await wait(page, 700);
  await s('ov-mid-road-shut');
  await tap(page, '#hmDaily');
  await wait(page, 700);
  await s('ov-mid-daily');
  await closeTop(page);
  for (const t of ['recruit', 'heroes', 'spells']) {
    await g(page, 'h.open(); h.show(a)', t);
    await wait(page, 900);
    await s(`ov-mid-tab-${t}`);
    await clear(page);
  }
});

// ---------------------------------------------------------------- achievements, trophies, the Pact Gallery
scene('achievements', 'late', () => ({ extra: RICH.collector() }), async (page, s) => {
  await s('ach-camp');
  await tap(page, '#hmTrophy');
  await s('achievements');
  for (const [i, f] of [0.33, 0.66, 1].entries()) {
    await page.evaluate((f) => { for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) if (e.scrollHeight > e.clientHeight + 4) e.scrollTop = (e.scrollHeight - e.clientHeight) * f; }, f);
    await s(`achievements-${i + 1}`);
  }
  // (a claim)
  await page.evaluate(() => { for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) e.scrollTop = 0; });
  const claim = page.locator('#hmSub button', { hasText: /Claim/ }).first();
  if (await claim.count()) { await claim.click(); await s('achievements-claimed', { wait: 900 }); }
});
scene('achievements-none', 'mid', {}, async (page, s) => {
  await tap(page, '#hmTrophy');
  await s('achievements-none');
});
scene('trophies', 'late', () => ({ extra: RICH.collector() }), async (page, s) => {
  await g(page, "h.show('castle')");
  await wait(page, 1500);
  await clear(page);
  await s('castle');
  await tap(page, '.crTrophies');
  await wait(page, 700);
  await s('trophies');
  await page.evaluate(() => { const b = document.querySelector('#trophyWall .omBody'); b.scrollTop = b.scrollHeight; });
  await s('trophies-foot');
  await page.evaluate(() => { const b = document.querySelector('#trophyWall .omBody'); b.scrollTop = 0; });
  const n = await page.locator('#trophyWall .twPlaque').count();
  for (const i of [0, 1, 6, 12, n - 1]) {
    await page.locator('#trophyWall .twPlaque').nth(i).click();
    await wait(page, 500);
    await s(`trophy-${i}`);
    await noteFit(page, '#trophyDetail', `trophy-${i}`);
    await closeTop(page);
  }
});
scene('trophies-none', 'mid', {}, async (page, s) => {
  await g(page, "h.show('castle')");
  await wait(page, 1500);
  await clear(page);
  await s('castle-mid');
  await tap(page, '.crTrophies');
  await wait(page, 700);
  await s('trophies-none');
  await page.locator('#trophyWall .twPlaque').first().click();
  await wait(page, 500);
  await s('trophy-locked');
});
scene('gallery', 'late', { extra: { eidolons: { horn: 620, bound: ['askel', 'nivra', 'gorm'], chosen: 'askel', confirmed: true, seen: ['askel'] } } }, async (page, s) => {
  await g(page, 'h.openGallery()');
  await wait(page, 1200);
  await s('gallery');
  await dump(page, 'body > :not(#home):not(#app)');
  await page.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 8 && x.checkVisibility() && !x.closest('#home')).pop(); if (e) e.scrollTop = e.scrollHeight; });
  await s('gallery-foot');
});
scene('gallery-none', 'late', {}, async (page, s) => {
  await g(page, 'h.openGallery()');
  await wait(page, 1200);
  await s('gallery-none');
});

// ---------------------------------------------------------------- the codex
scene('codex', 'late', () => ({ extra: { ...RICH.collector(), longRoad: { best: 64, paid: 6, told: true, got: [], boons: [] } } }), async (page, s) => {
  await g(page, 'h.openCodex()');
  await wait(page, 900);
  const tabs = await page.locator('.cxTab').count();
  for (let i = 0; i < tabs; i++) {
    const name = (await page.locator('.cxTab').nth(i).textContent()).trim().split(/\s+/)[0].toLowerCase();
    await page.locator('.cxTab').nth(i).click();
    await wait(page, 700);
    await s(`codex-${name}`);
    await page.evaluate(() => { for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) if (e.scrollHeight > e.clientHeight + 4) e.scrollTop = e.scrollHeight; });
    await s(`codex-${name}-foot`);
    await page.evaluate(() => { for (const e of [document.getElementById('hmSubBody'), document.getElementById('hmSub')]) e.scrollTop = 0; });
    // (an entry of the tab: its sheet; a boss's too in the bestiary)
    const cards = page.locator('#hmSub .cxCard:not(.dark):not(.secret)');
    const n = await cards.count();
    for (const [k, at] of (n ? [...new Set([0, Math.min(n - 1, 14), n - 1])] : []).entries()) {
      await cards.nth(at).scrollIntoViewIfNeeded();
      await cards.nth(at).click();
      await wait(page, 700);
      if (!(await page.locator('.cxOverlay, .omVeil').count())) break;
      await s(`codex-${name}-entry${k}`);
      const long = await page.evaluate(() => { const b = document.querySelector('.cxSheet .omBody'); if (b && b.scrollHeight > b.clientHeight + 6) { b.scrollTop = b.scrollHeight; return true; } return false; });
      if (long) await s(`codex-${name}-entry${k}-foot`);
      await page.evaluate(() => { const o = document.querySelector('.cxOverlay'); if (o) [...o.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Close')?.click(); else { const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].pop(); v?.querySelector('.omBack')?.click(); } });
      await wait(page, 300);
    }
  }
});
scene('codex-mid', 'mid', {}, async (page, s) => {
  await g(page, 'h.openCodex()');
  await wait(page, 900);
  const tabs = await page.locator('.cxTab').count();
  for (let i = 0; i < tabs; i++) {
    const name = (await page.locator('.cxTab').nth(i).textContent()).trim().split(/\s+/)[0].toLowerCase();
    await page.locator('.cxTab').nth(i).click();
    await wait(page, 600);
    await s(`codexmid-${name}`);
  }
});

// ---------------------------------------------------------------- Hester's Stall
scene('shop', 'late', {}, async (page, s) => {
  await g(page, "h.show('castle')");
  await wait(page, 1200);
  await clear(page);
  await tap(page, '.crShop');
  await wait(page, 900);
  await clear(page);
  const tabs = await page.locator('.hsTab').count();
  for (let i = 0; i < tabs; i++) {
    await page.locator('.hsTab').nth(i).click();
    await wait(page, 600);
    const name = (await page.locator('.hsTab').nth(i).textContent()).trim().toLowerCase();
    await s(`stall-${name}`);
    const more = await page.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 8 && x.checkVisibility() && !x.closest('#home')).pop(); if (e) { e.scrollTop = e.scrollHeight; return true; } return false; });
    if (more) { await s(`stall-${name}-foot`); await page.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollTop > 0 && !x.closest('#home')).pop(); if (e) e.scrollTop = 0; }); }
    const wares = page.locator('.hsWare');
    const n = await wares.count();
    for (const [k, at] of (n ? [...new Set([0, n - 1])] : []).entries()) {
      await wares.nth(at).click();
      await wait(page, 700);
      if (await page.locator('#stallSheet').count()) {
        await s(`stall-${name}-ware${k}`);
        await noteFit(page, '#stallSheet', `stall-${name}-ware${k}`);
        await closeTop(page);
      } else await s(`stall-${name}-tap${k}`);
    }
  }
});

// ---------------------------------------------------------------- the Long Road
scene('road-late', 'late', {}, async (page, s) => {
  await tap(page, '#hmRoad');
  await wait(page, 1500);
  await clear(page);
  await s('road-fresh');
  await noteFit(page, '#roadPage', 'road-fresh');
});
scene('road-walked', 'late', { extra: { longRoad: { best: 47, paid: 4, told: true, got: [], boons: [] } } }, async (page, s) => {
  await s('road-walked-camp');
  await tap(page, '#hmRoad');
  await wait(page, 1500);
  await clear(page);
  await s('road-walked');
  await noteFit(page, '#roadPage', 'road-walked');
  await dump(page, '#roadPage');
  // (the map panned to the furthest and pinched out)
  const m = await page.locator('#roadPage .roadMap').boundingBox();
  if (m) {
    await page.mouse.move(m.x + m.width / 2, m.y + m.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(m.x + m.width / 2, m.y + m.height * 0.9, { steps: 6 });
    await page.mouse.up();
    await s('road-walked-panned');
    await page.mouse.wheel(0, 600);
    await s('road-walked-out', { wait: 600 });
  }
  const pick = page.locator('#roadPage .omChoice');
  console.log('  road choices', await pick.count());
});
scene('road-far', 'late', { extra: { longRoad: { best: 231, paid: 23, told: true, got: [], boons: [] } } }, async (page, s) => {
  await tap(page, '#hmRoad');
  await wait(page, 1500);
  await clear(page);
  await s('road-far');
  await noteFit(page, '#roadPage', 'road-far');
});
scene('road-open-notice', 'late', { extra: { longRoad: undefined } }, async (page, s) => {
  // (the road's opening, told once: the save has its stars and has not been told)
  await s('road-open-notice');
});

// ---------------------------------------------------------------- the quest board
scene('quests', 'late', { extra: { quests: QUESTS } }, async (page, s) => {
  await g(page, "h.openQuests('board')");
  await wait(page, 1200);
  await s('qb-board');
  await noteFit(page, '#questBoard', 'qb-board');
  for (const [name, sel] of [['sealed', '.qbPaper.s-unread'], ['going', '.qbPaper.s-going'], ['wanted', '.qbPaper.k-wanted'], ['long', '.qbPaper.k-parchment']]) {
    const p = page.locator(sel).first();
    if (!(await p.count())) continue;
    await p.click();
    await s(`qb-${name}-opening`, { wait: 250 });
    await wait(page, 1600);
    await s(`qb-${name}`);
    await noteFit(page, '#questBoard', `qb-${name}`);
    await dump(page, '#questBoard');
    await page.locator('#questBoard .omBack').click();
    await wait(page, 500);
  }
  await page.locator('.qbPaper.s-complete').first().click();
  await wait(page, 1200);
  await s('qb-complete');
  await noteFit(page, '#questBoard', 'qb-complete');
  await page.locator('#questBoard .omPrimary').click();
  await wait(page, 1200);
  await s('qb-claimed-card');
  await clear(page);
  await wait(page, 800);
  await s('qb-after-claim');
  // (the Ledger)
  const led = page.locator('#questBoard button', { hasText: 'Ledger' });
  if (await led.count()) await led.first().click();
  else await g(page, "h.openQuests('done')");
  await wait(page, 800);
  await s('ql-done');
  await dump(page, '#questLog');
  for (const t of ['Eidolons', 'Done']) {
    const b = page.locator('#questLog button', { hasText: t }).first();
    if (!(await b.count())) { console.log('  no ledger tab ' + t); continue; }
    await b.click();
    await wait(page, 600);
    await s(`ql-tab-${t.toLowerCase()}`);
    await page.evaluate(() => { for (const e of document.querySelectorAll('#questLog .omBody, #questLog .qlList')) e.scrollTop = e.scrollHeight; });
    await s(`ql-tab-${t.toLowerCase()}-foot`);
    await dump(page, '#questLog');
  }
});
scene('quests-empty', 'mid', {}, async (page, s) => {
  await g(page, "h.openQuests('board')");
  await wait(page, 1200);
  await s('qb-mid');
  await clear(page);
  await s('qb-mid-clear');
  await g(page, "h.openQuests('done')");
  await wait(page, 700);
  await s('ql-mid-done');
  await g(page, "h.openQuests('eidolons')");
  await wait(page, 700);
  await s('ql-mid-eidolons');
});
scene('giver', 'late', { extra: { quests: QUESTS } }, async (page, s) => {
  for (const k of ['gwen', 'notice']) {
    await g(page, "h.show('heroes'); h.openGiver(a)", k);
    await wait(page, 900);
    await s(`giver-${k}`);
    await dump(page, 'body > :not(#home)');
    await g(page, "h.openGiver(a, 'cartersWheels')", k);
    await wait(page, 700);
    await s(`giver-${k}-quest`);
  }
});

// ---------------------------------------------------------------- the War Room
const tableOf = (page, fn, a) => page.evaluate(([fn, a]) => { const t = document.querySelector('.wtRoot').table; return new Function('t', 'a', fn)(t, a); }, [fn, a]);
const warRoom = async (page) => {
  await tap(page, '#hmBattle');
  await page.waitForSelector('.wtCanvas', { timeout: 20000 });
  await page.waitForFunction(() => { const t = document.querySelector('.wtRoot').table; return t.frames > 2 && [...t.pics.values()].every(Boolean); }, null, { timeout: 60000 }).catch(() => {});
  await wait(page, 900);
  await clear(page);
};
const armyPages = async (page, s, tag, ids) => {
  for (const id of ids) {
    await page.evaluate((id) => document.querySelector('.wtRoot').open(id), id);
    await wait(page, 700);
    await s(`army-${tag}-${id}-overview`);
    await noteFit(page, '#armyPage', `army-${tag}-${id}-overview`);
    const tiers = page.locator('#armyPage [data-tab="tiers"]');
    if (await tiers.count()) {
      await tiers.click();
      await wait(page, 500);
      await s(`army-${tag}-${id}-tiers`);
      await noteFit(page, '#armyPage', `army-${tag}-${id}-tiers`);
    }
    await page.locator('#armyPage .omBack').click();
    await wait(page, 400);
  }
};
scene('war-table-late', 'late', () => ({ extra: { ...RICH.armies(9, 3), quests: QUESTS } }), async (page, s) => {
  await warRoom(page);
  await s('wt-rest');
  await tableOf(page, "t.view('whole')");
  await s('wt-whole', { wait: 700 });
  await tableOf(page, 't.view({ x: 750, y: 1150, s: 1.6 })');
  await s('wt-in', { wait: 700 });
  await tableOf(page, 't.view({ x: 750, y: 1150, s: 3 })');
  await s('wt-in-most', { wait: 700 });
  await dump(page, '#hmSub');
});
scene('war-table-mid', 'mid', {}, async (page, s) => {
  await warRoom(page);
  await s('wt-mid-rest');
  await tableOf(page, "t.view('whole')");
  await s('wt-mid-whole', { wait: 700 });
  const states = await tableOf(page, 'return t.states');
  console.log('  states', states.join(','));
  await armyPages(page, s, 'mid', RICH.armyIds.slice(0, 4));
});
scene('armies-late', 'late', () => ({ extra: RICH.armies(9, 3) }), async (page, s) => {
  await warRoom(page);
  await armyPages(page, s, 'late', W === 393 ? RICH.armyIds : ['orcs', 'wildwood', 'labyrinth', 'yokai', 'golems']);
});
scene('armies-fresh', 'late', {}, async (page, s) => {
  // (every army cleared once, no stars: the tiers shut)
  await warRoom(page);
  await armyPages(page, s, 'fresh', W === 393 ? RICH.armyIds : ['orcs', 'yokai', 'infernal']);
});
scene('army-parts', 'late', () => ({ extra: RICH.armies(9, 3) }), async (page, s) => {
  await warRoom(page);
  await page.evaluate(() => document.querySelector('.wtRoot').open('yokai'));
  await wait(page, 700);
  await dump(page, '#armyPage');
  // (each tier picked on its page, and what the Overview then says)
  await page.locator('#armyPage [data-tab="tiers"]').click();
  const n = await page.locator('#armyPage .asTier').count();
  for (let i = 0; i < n; i++) {
    await page.locator('#armyPage [data-tab="tiers"]').click();
    await page.locator('#armyPage .asTier').nth(i).click({ force: true });
    await wait(page, 400);
    await s(`army-yokai-tiers-tier${i}`);
    await noteFit(page, '#armyPage', `army-yokai-tiers-tier${i}`);
    await page.locator('#armyPage [data-tab="overview"]').click();
    await s(`army-yokai-tier${i}`);
    await noteFit(page, '#armyPage', `army-yokai-tier${i}`);
  }
  await page.locator('#armyPage .asTier').nth(0).click({ force: true }).catch(() => {});
  const auto = page.locator('#armyPage .asAuto');
  if (await auto.count()) { await auto.first().click(); await wait(page, 400); await s('army-yokai-auto'); await noteFit(page, '#armyPage', 'army-yokai-auto'); await dump(page, '#armyPage'); }
  const sug = page.locator('#armyPage .wrSuggest');
  if (await sug.count()) { await sug.first().click(); await s('army-yokai-suggested'); }
});
scene('war-table-part', 'mid', () => ({ extra: { ...RICH.armies(4, 2), quests: QUESTS } }), async (page, s) => {
  await warRoom(page);
  await s('wt-part-rest');
  await tableOf(page, "t.view('whole')");
  await s('wt-part-whole', { wait: 700 });
  const states = await tableOf(page, 'return t.states');
  console.log('  states', states.join(','));
  await armyPages(page, s, 'part', ['orcs', 'wildwood', 'labyrinth', 'ogres', 'golems']);
  // (the quest bundle by the keep: a real tap)
  const at = await tableOf(page, 'return t.bundleOnScreen ? t.bundleOnScreen() : null').catch(() => null);
  console.log('  bundle', JSON.stringify(at));
});

// ---------------------------------------------------------------- the king's page
const kingPage = async (page) => {
  await tap(page, '#hmKing');
  await wait(page, 1000);
  await clear(page);
};
const kingNodes = async (page, s, tag, spells, every) => {
  for (const [i, id] of spells.entries()) {
    // (the tree panned so the node is on the screen, then a real tap)
    const node = page.locator(`.kgNode[data-spell="${id}"]`);
    if (!(await node.count())) { console.log('  no node ' + id); continue; }
    await node.evaluate((e) => e.scrollIntoView({ inline: 'center', block: 'nearest' }));
    await wait(page, 200);
    await node.click();
    await wait(page, 450);
    const f = await fitOf(page, '#kgNodeCard');
    const bad = !f || f.over > 1 || f.top < 0 || f.bottom < 0;
    if (bad) console.log(`  SCROLLS king-${tag}-${id}-${W}: ${JSON.stringify(f)}`);
    if (every || bad || i % 3 === 0) await s(`king-${tag}-${String(i).padStart(2, '0')}-${id}`);
    await closeTop(page);
  }
};
scene('king-mid', 'late', () => ({ extra: RICH.kingMid() }), async (page, s) => {
  await kingPage(page);
  await s('king-mid');
  await dump(page, '#home .hmPage:not([hidden])');
  // (the tree's far end)
  for (let i = 0; i < 4 && (await page.locator('.kgPanR').isVisible().catch(() => false)); i++) { await page.locator('.kgPanR').click(); await s(`king-mid-pan${i + 1}`, { wait: 600 }); }
  await kingNodes(page, s, 'mid', RICH.schoolSpells.iron_stag, true);
});
for (const school of ['iron_stag', 'ash_empress', 'sun_viper', 'frost_witch', 'storm_corsair', 'rose_duchess', 'moon_oracle', 'gilded_necromancer'])
  scene(`king-${school}`, 'late', () => ({ extra: RICH.king(2), settings: { ruler: school } }), async (page, s) => {
    await kingPage(page);
    await s(`king-${school}`);
    await kingNodes(page, s, school, RICH.schoolSpells[school], W !== 412);
  });
scene('king-parts', 'late', () => ({ extra: RICH.king(2) }), async (page, s) => {
  await kingPage(page);
  // (a passive of the tree, a keystone, the Decree, a slot, the respec)
  for (const [name, sel] of [['passive', '.kgPassive'], ['key', '.kgKey'], ['decree', '.kgDecree'], ['slot', '.kgSlot'], ['respec', '.kgRespec']]) {
    const e = page.locator(sel).first();
    if (!(await e.count())) { console.log('  none: ' + sel); continue; }
    await e.evaluate((x) => x.scrollIntoView({ inline: 'center', block: 'nearest' }));
    await e.click();
    await wait(page, 600);
    await s(`king-part-${name}`);
    await dump(page, '.omVeil');
    await page.evaluate(() => { const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].pop(); v?.querySelector('.omBack')?.click(); });
    await wait(page, 300);
  }
  // (a passive chosen on a node, and a Rank up)
  await page.locator('.kgNode[data-spell="shieldBash"]').click();
  await wait(page, 400);
  const pass = page.locator('#kgNodeCard .kgPass').nth(1);
  if (await pass.count()) { await pass.click(); await s('king-part-passive-chosen'); }
  const rank = page.locator('#kgNodeCard .kgAct', { hasText: /Rank up/ }).first();
  if (await rank.count()) { await rank.click(); await s('king-part-ranked'); }
});
scene('rulers', 'late', () => ({ extra: RICH.king(2) }), async (page, s) => {
  await tap(page, '#hmGear');
  await tapText(page, '#settingsBody .setMenu', 'Ruler and Duchess');
  const n = await page.locator('#settingsBody button').count();
  for (let i = 0; i < n; i++) {
    const b = page.locator('#settingsBody button').nth(i);
    const word = (await b.textContent()).trim().replace(/\W+/g, '').toLowerCase();
    await b.click();
    await wait(page, 600);
    await s(`ruler-${i}-${word}`);
    await dump(page, '#settings, .omVeil');
    const more = await page.evaluate(() => { const e = [...document.querySelectorAll('.spList, .setPicker, [role=dialog] *')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 8).pop(); if (e) { e.scrollTop = e.scrollHeight; return true; } return false; });
    if (more) await s(`ruler-${i}-${word}-foot`);
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.evaluate(() => { const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].pop(); v?.querySelector('.omBack')?.click(); });
    await wait(page, 300);
  }
});

// ---------------------------------------------------------------- the run
const names = Object.keys(SCENES);
if (args.includes('--list')) { console.log(names.join('\n')); process.exit(0); }
const todo = only.length ? names.filter((n) => only.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1))))) : names;
try {
  for (const n of todo) {
    const sc = SCENES[n];
    let ctx;
    try {
      const o = await open(W, H, sc.kind, typeof sc.opts === 'function' ? await sc.opts() : sc.opts);
      ctx = o.ctx;
      await sc.run(o.page, (name, opt) => shot(o.page, name, opt));
      console.log('ok   ' + n);
    } catch (e) {
      console.log('FAIL ' + n + ': ' + String(e.message).split('\n')[0]);
    } finally {
      await ctx?.close().catch(() => {});
    }
  }
} finally {
  await finish(`pages-${W}${only.length ? '-' + only.join('+').replace(/\*/g, '') : ''}`);
}
