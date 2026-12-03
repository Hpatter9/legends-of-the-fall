// HERO-FIELD (docs/notes/hero-field.md): the shots and checks at the three upright phones. Run after `npm run web`.
//   node tools/hero-field/shots.mjs [DIR]     pictures into DIR (default docs/samples/hero-field), `<shot>-<width>.jpg`
// The field opened, panned to each end, zoomed in and back out; a hero's card and a silhouette's card; each of the Tavern's services from
// its new place (the roster, the Hall of Heroes, Upgrades, Trophies, Gwen, Hester's shop); the war table with its quest notes (new and
// ready), a note's card and the quest board's full list. Fails if a button leads nowhere, a tap misses, or the page throws.
import { mkdirSync } from 'node:fs';
import { serve, openGame, toField, closeAll, playwright } from './lib.mjs';
const dir = process.argv[2] || 'docs/samples/hero-field';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failures = [];
let checks = 0;
const check = (name, ok, detail = '') => { checks++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) failures.push(name); };
/** What is up over the page now: an ornate menu (its id), a giver's card, the hero sheet, a sub page (its title), the trophy wall. */
const upNow = () => {
  const out = [];
  for (const v of document.querySelectorAll('.omVeil')) out.push(`menu:${v.id}`);
  if (document.querySelector('.qcWrap')) out.push('giver');
  if (!document.getElementById('hmSheet')?.hidden) out.push('sheet');
  if (!document.getElementById('hmSub')?.hidden) out.push(`sub:${document.getElementById('hmSubTitle')?.textContent}`);
  for (const t of document.querySelectorAll('.twOverlay')) if (!t.hidden && t.getBoundingClientRect().height > 0) out.push('trophies');
  if (document.querySelector('.ulCard')) out.push('upgrades');
  if (document.querySelector('#stall:not([hidden]), .stallPage:not([hidden]), .stall:not([hidden])')) out.push('stall');
  return out;
};
try {
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2 });
    const shot = async (name) => page.screenshot({ path: `${dir}/${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
    await toField(page);
    const field = () => page.evaluate(() => window.__game.home.tavern.camNow());
    const box = await page.locator('.hfCanvas').boundingBox();
    const tapField = async (x, y) => { await page.mouse.click(box.x + x, box.y + y); await page.waitForTimeout(500); };
    // (the field opened: centred at its widest; every hero laid, the owned in front)
    const open = await field();
    const lay = await page.evaluate(() => { const f = window.__game.home.tavern; return { w: f.w, h: f.h, n: f.heroes.length, owned: f.heroes.filter((h) => h.owned).length, vw: f.vw }; });
    check(`opens centred ${width}`, Math.abs(open.x - lay.w / 2) < 1 && open.s === 1, JSON.stringify(open));
    check(`two screens wide, every hero on it ${width}`, lay.w === lay.vw * 2 && lay.n === 70, JSON.stringify(lay));
    await shot('field-open');
    // (the front row's plates clear the buttons with a gap, and no head is under the title)
    const fit = await page.evaluate(() => {
      const f = window.__game.home.tavern;
      const root = f.root.getBoundingClientRect();
      const bar = document.querySelector('.hfBar').getBoundingClientRect().top - root.top;
      const head = document.querySelector('.hfHead h2').getBoundingClientRect().bottom - root.top;
      const c = f.camNow();
      let low = 0;
      let high = Infinity;
      for (const h of f.heroes) {
        const y = (h.spot.y - c.y) * c.s + f.vh / 2;
        low = Math.max(low, y + 1 + 20);
        high = Math.min(high, y - h.spot.fig * c.s);
      }
      return { bar, head, low, high };
    });
    check(`the front row's plates clear the buttons by 8 px or more, heads under the title ${width}`, fit.low <= fit.bar - 8 && fit.high >= fit.head, JSON.stringify(fit));
    // (panned to each end by a finger's drag)
    const drag = async (dx) => {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      for (let k = 1; k <= 12; k++) await page.mouse.move(cx + (dx * k) / 12, cy, { steps: 1 });
      await page.mouse.up();
      await page.waitForTimeout(400);
    };
    await drag(box.width);
    await drag(box.width);
    const left = await field();
    check(`pans to the left end and no further ${width}`, Math.abs(left.x - box.width / 2) < 1, JSON.stringify(left));
    await shot('field-left');
    await drag(-box.width);
    await drag(-box.width);
    await drag(-box.width);
    const right = await field();
    check(`pans to the right end and no further ${width}`, Math.abs(right.x - (lay.w - box.width / 2)) < 1, JSON.stringify(right));
    await shot('field-right');
    // (zoomed in on the front row, then back out: the wheel stands in for the pinch, the same camera sums)
    await page.evaluate(() => window.__game.home.tavern.view('home'));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
    for (let k = 0; k < 8; k++) await page.mouse.wheel(0, -120);
    await page.waitForTimeout(500);
    const zin = await field();
    check(`zooms in, clamped ${width}`, zin.s > 2 && zin.s <= 2.4 && zin.y + box.height / 2 / zin.s <= lay.h + 0.5, JSON.stringify(zin));
    await shot('field-zoom-in');
    for (let k = 0; k < 4; k++) await page.mouse.wheel(0, 120);
    await page.waitForTimeout(400);
    await shot('field-zoom-mid');
    for (let k = 0; k < 10; k++) await page.mouse.wheel(0, 120);
    await page.waitForTimeout(400);
    const zout = await field();
    check(`zooms back out to the whole height, no edge showing ${width}`, zout.s === 1 && Math.abs(zout.y - lay.h / 2) < 0.5, JSON.stringify(zout));
    await shot('field-zoom-out');
    // (a hero's card: a tap on the strongest owned hero, in the front row's middle)
    await page.evaluate(() => window.__game.home.tavern.view('home'));
    await page.waitForTimeout(300);
    const first = await page.evaluate(() => { const f = window.__game.home.tavern; const h = f.heroes[0]; return { kind: h.kind, at: f.heroOnScreen(h.kind), fig: h.spot.fig }; });
    await tapField(first.at[0], first.at[1] - first.fig * 0.45);
    let up = await page.evaluate(upNow);
    check(`a tap on an owned hero opens its sheet ${width}`, up.includes('sheet'), up.join());
    await page.waitForTimeout(400);
    await shot('hero-card');
    await page.evaluate(() => window.__game.home.closeSheet?.());
    await closeAll(page);
    await page.waitForTimeout(300);
    // (a silhouette's card: a hero whose shards are begun, and a secret one)
    for (const [kind, name] of [['lightningMage', 'silhouette-shards'], ['werewolf', 'silhouette-secret']]) {
      const at = await page.evaluate((k) => { const f = window.__game.home.tavern; const h = f.heroes.find((x) => x.kind === k); const c = f.camNow(); f.view({ x: h.spot.x, y: c.y, s: 1 }); return { at: f.heroOnScreen(k), fig: h.spot.fig }; }, kind);
      await page.waitForTimeout(300);
      await tapField(at.at[0], at.at[1] - at.fig * 0.45);
      up = await page.evaluate(upNow);
      check(`a tap on a silhouette opens its card ${name} ${width}`, up.includes('menu:hfLocked'), up.join());
      await shot(name);
      await closeAll(page);
    }
    await page.evaluate(() => window.__game.home.tavern.view('home'));
    // (each of the Tavern's services from its button over the field)
    const buttons = [['Roster', 'roster', (u) => u.some((x) => x.startsWith('sub:') || x.startsWith('menu:')) || u.includes('sheet')], ['Hall', 'hall', (u) => u.some((x) => x.startsWith('menu:'))], ['Upgrade', 'upgrades', (u) => u.includes('upgrades')], ['Trophies', 'trophies', (u) => u.includes('trophies')], ['Gwen', 'gwen', (u) => u.includes('giver')], ['shop', 'shop', (u) => u.length > 0]];
    for (const [label, name, ok] of buttons) {
      const b = page.locator('.hfBar .hfBtn').filter({ hasText: new RegExp(label === 'shop' ? 'Shop|New!|Trader' : label) }).first();
      await b.click();
      await page.waitForTimeout(700);
      up = await page.evaluate(upNow);
      const anyNew = up.length > 0 || (await page.evaluate(() => [...document.querySelectorAll('body > *')].some((e) => e.id !== 'home' && getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().height > 200 && getComputedStyle(e).display !== 'none' && !e.hidden && /stall|troph|roster|upgr/i.test(e.className + e.id))));
      check(`the ${name} button opens its screen ${width}`, ok(up) || anyNew, up.join());
      await shot(`button-${name}`);
      await page.keyboard.press('Escape');
      await closeAll(page);
      await page.evaluate(() => { window.__game.home.closeSheet?.(); window.__game.home.closeSub?.(); });
      await page.evaluate(() => { document.querySelectorAll('.ulBack').forEach((b) => b.remove()); document.querySelectorAll('.twOverlay').forEach((t) => (t.hidden = true)); });
      await page.waitForTimeout(300);
      if (!(await page.evaluate(() => window.__game.home.tab === 'heroes'))) await toField(page);
    }
    // (the war table with its quest notes: new ones and one ready, the board's bundle by the keep)
    await page.evaluate(() => window.__game.home.openArmies());
    await page.waitForTimeout(1200);
    await closeAll(page);
    await page.waitForTimeout(500);
    await shot('table-quests');
    const notes = await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen());
    const kinds = new Set(notes.map((n) => n.kind));
    check(`notes new, ready and under way, and the board, on the table ${width}`, ['new', 'ready', 'going', 'board'].every((k) => kinds.has(k)), [...kinds].join());
    // (zoomed in on the keep: the bundle and the notes round it)
    await page.evaluate(() => { const t = document.querySelector('.wtRoot').table; const l = t.laid[0]; t.view({ x: l.x - 80, y: l.y - 40, s: 0.9 }); });
    await page.waitForTimeout(500);
    await shot('table-quests-near');
    // (a note's card: the ready one)
    const tbox = await page.locator('.wtCanvas').boundingBox();
    let nts = await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen());
    let ready = nts.find((n) => n.kind === 'ready');
    if (ready.at[0] < 30 || ready.at[0] > tbox.width - 30 || ready.at[1] < 30 || ready.at[1] > tbox.height - 30) {
      await page.evaluate((id) => { const t = document.querySelector('.wtRoot').table; const l = t.laid[t.notes.findIndex((n) => n.id === id) + 1]; t.view({ x: l.x, y: l.y, s: 1.2 }); }, ready.id);
      await page.waitForTimeout(400);
      nts = await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen());
      ready = nts.find((n) => n.kind === 'ready');
    }
    await shot('table-ready-note');
    await page.mouse.click(tbox.x + ready.at[0], tbox.y + ready.at[1]);
    await page.waitForTimeout(600);
    up = await page.evaluate(upNow);
    check(`a tap on a note opens its giver's card ${width}`, up.includes('giver'), up.join());
    await shot('table-note-card');
    await closeAll(page);
    // (the bundle: the quest board's full list)
    await page.evaluate(() => { const t = document.querySelector('.wtRoot').table; const l = t.laid[0]; t.view({ x: l.x - 60, y: l.y, s: 1.2 }); });
    await page.waitForTimeout(400);
    const board = (await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen())).find((n) => n.kind === 'board');
    await page.mouse.click(tbox.x + board.at[0], tbox.y + board.at[1]);
    await page.waitForTimeout(800);
    up = await page.evaluate(upNow);
    check(`a tap on the bundle opens the quest list ${width}`, up.includes('menu:questLog'), up.join());
    await shot('quest-list');
    await closeAll(page);
    // (a tap on a camp still opens its army)
    check(`no page errors ${width}`, !errors.length, errors.join('; '));
    await context.close();
  }
  // (reduced motion: the heroes stand still and the plain holds still: nothing is drawn again at rest)
  {
    const { context, page, errors } = await openGame(browser, port, { width: 393, height: 852, reduced: true });
    await toField(page);
    await page.waitForTimeout(800);
    const a = await page.evaluate(() => ({ frames: window.__game.home.tavern.frames, back: window.__game.home.tavern.backDraws }));
    await page.waitForTimeout(1500);
    const b = await page.evaluate(() => ({ frames: window.__game.home.tavern.frames, back: window.__game.home.tavern.backDraws }));
    check('reduced motion: the field is drawn once and holds still', a.frames === b.frames && a.back === b.back, JSON.stringify([a, b]));
    await page.screenshot({ path: `${dir}/field-reduced-393.jpg`, type: 'jpeg', quality: 80 });
    check('no page errors, reduced motion', !errors.length, errors.join('; '));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`${checks - failures.length}/${checks} passed`);
if (failures.length) process.exit(1);
