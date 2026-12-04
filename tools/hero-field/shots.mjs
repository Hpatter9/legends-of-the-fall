// HERO-FIELD (docs/notes/hero-field.md): the shots and checks at the three upright phones. Run after `npm run web`.
//   node tools/hero-field/shots.mjs [DIR]     pictures into DIR (default docs/samples/hero-field), `<shot>-<width>.jpg`
// The field opened, panned to each end, zoomed in and back out; a hero's card and the blobs' card (HERO-FIELD 2: no names over another
// hero, every owned hero tappable, no row of buttons); the war table with its quest notes (new and ready), a note's card and the quest
// board's full list. Fails if a name covers a hero, a tap misses, or the page throws.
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
    // (the field opened, centred; HERO-FIELD 2: the owned in a clump, one blob for each hero locked, the field one to two screens wide)
    const open = await field();
    const lay = await page.evaluate(() => { const f = window.__game.home.tavern; return { w: f.w, h: f.h, owned: f.heroes.length, blobs: f.blobs.length, locked: f.locked, vw: f.vw }; });
    check(`opens centred ${width}`, Math.abs(open.x - lay.w / 2) < 1 && open.s === 1, JSON.stringify(open));
    check(`one blob for each locked hero, the field one to two screens wide ${width}`, lay.owned + lay.blobs === 70 && lay.blobs === lay.locked && lay.w >= lay.vw && lay.w <= lay.vw * 2, JSON.stringify(lay));
    await shot('field-open');
    // (no name lies over another hero or another name, and none is under the tab bar or a head under the title)
    const fit = await page.evaluate(() => {
      const f = window.__game.home.tavern;
      const c = f.camNow();
      const root = f.root.getBoundingClientRect();
      const tabs = document.getElementById('hmTabs').getBoundingClientRect().top - root.top;
      const head = document.querySelector('.hfHead h2').getBoundingClientRect().bottom - root.top;
      const sc = (x, y) => [(x - c.x) * c.s + f.vw / 2, (y - c.y) * c.s + f.vh / 2];
      const plates = f.heroes.map((h) => { const [x, y] = sc(h.spot.x, h.spot.y); const w = Math.max(44, Math.min(84, Math.floor((h.spot.slot * 0.9 * c.s - 4) / 4) * 4)); return { x0: x - w / 2, x1: x + w / 2, y0: y + 1, y1: y + 21, kind: h.kind }; });
      const bodies = f.heroes.map((h) => { const [x, y] = sc(h.spot.x, h.spot.y); const half = h.spot.fig * c.s * 0.3; return { x0: x - half, x1: x + half, y0: y - h.spot.fig * c.s, y1: y, kind: h.kind }; });
      const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      const bad = [];
      plates.forEach((p, i) => {
        bodies.forEach((b, j) => { if (i !== j && hit(p, b)) bad.push(`${p.kind} over ${b.kind}`); });
        plates.forEach((q, j) => { if (j > i && hit(p, q)) bad.push(`${p.kind} and ${q.kind}`); });
      });
      return { bad, low: Math.max(...plates.map((p) => p.y1)), tabs, high: Math.min(...bodies.map((b) => b.y0)), head };
    });
    check(`no name lies over another hero or name ${width}`, !fit.bad.length, fit.bad.join('; '));
    check(`the front row clear of the tab bar, the heads under the title ${width}`, fit.low <= fit.tabs - 2 && fit.high >= fit.head, JSON.stringify(fit));
    // (every owned hero is tappable: a tap at the middle of each opens its own sheet)
    const heroes = await page.evaluate(() => { const f = window.__game.home.tavern; return f.heroes.map((h) => ({ kind: h.kind, at: f.heroOnScreen(h.kind), fig: h.spot.fig })); });
    const missed = [];
    // (the hero a tap opened, read as the home screen opens its sheet: the roster's "last viewed" went with it, HERO-FIELD 2)
    await page.evaluate(() => { const hm = window.__game.home; const o = hm.openSheet.bind(hm); hm.openSheet = (k, t) => { window.__sheetKind = k; return o(k, t); }; });
    for (const h of heroes) {
      if (h.at[0] < 4 || h.at[0] > box.width - 4) continue;
      await page.mouse.click(box.x + h.at[0], box.y + h.at[1] - h.fig * 0.5);
      await page.waitForTimeout(250);
      const kind = await page.evaluate(() => window.__sheetKind);
      const sheet = await page.evaluate(() => !document.getElementById('hmSheet').hidden);
      if (!sheet || kind !== h.kind) missed.push(`${h.kind}${sheet ? ` opened ${kind}` : ' opened nothing'}`);
      await page.evaluate(() => window.__game.home.closeSheet?.());
      await closeAll(page);
      await page.waitForTimeout(150);
    }
    check(`every owned hero on the screen opens its own sheet ${width}`, !missed.length, missed.join('; '));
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
    // (the blobs' card: a tap on the blob nearest the middle of the clump)
    const blob = await page.evaluate(() => {
      const f = window.__game.home.tavern;
      const c = f.camNow();
      // (one of the back blobs near the middle, clear of every hero in front)
      const back = Math.min(...f.blobs.map((b) => b.y));
      const b = [...f.blobs].filter((x) => x.y < back + 30).sort((p, q) => Math.abs(p.x - c.x) - Math.abs(q.x - c.x))[0];
      // (its upper half, clear of the heroes in front)
      return [(b.x - c.x) * c.s + f.vw / 2, (b.y - b.size * 0.75 - c.y) * c.s + f.vh / 2];
    });
    await tapField(blob[0], blob[1]);
    up = await page.evaluate(upNow);
    const blobTitle = await page.evaluate(() => document.querySelector('#hfLocked .omTitle')?.textContent ?? '');
    check(`a tap on a blob says how many are still to unlock ${width}`, up.includes('menu:hfLocked') && blobTitle === `${lay.locked} heroes still to unlock`, `${up.join()} ${blobTitle}`);
    await shot('blob-card');
    await closeAll(page);
    await page.evaluate(() => window.__game.home.closeSheet?.());
    await page.evaluate(() => window.__game.home.tavern.view('home'));
    // (HERO-FIELD 2: the row of buttons is gone)
    check(`no row of buttons over the field ${width}`, !(await page.locator('.hfBar, .hfBtn').count()));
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
