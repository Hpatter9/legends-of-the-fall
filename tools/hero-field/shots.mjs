// HERO-FIELD (docs/notes/hero-field.md): the shots and checks at the three upright phones. Run after `npm run web`.
//   node tools/hero-field/shots.mjs [DIR]     pictures into DIR (default docs/samples/hero-field), `<shot>-<width>.jpg`
// The field opened, panned to each end, zoomed in and back out; a hero's card and a statue's card (HERO-FIELD 2: no names over another
// hero, every owned hero tappable, no row of buttons; HERO-ROW: one row, a statue for each locked hero past its end, and the field with 60 owned at rest
// and panned to its far end); the war table with the quest board's bundle by the keep (WAR-TABLE-NOTES: no note for each quest) and the
// quest board's full list. Fails if a name covers a hero, a tap misses, or the page throws.
import { mkdirSync } from 'node:fs';
import { serve, openGame, toField, closeAll, playwright, chromiumPath, midSave, heroKinds } from './lib.mjs';
const dir = process.argv[2] || 'docs/samples/hero-field';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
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
/** The field's layout as the page has it: its size, its rows, and whether every statue stands past the row's end, in its line, with no statue's
 *  box over a hero's (HERO-FIELD 2). */
const layOf = () => {
  const f = window.__game.home.tavern;
  const top = Math.min(...f.heroes.map((h) => h.spot.y - h.spot.fig));
  const heroBox = (h) => ({ x0: h.spot.x - h.spot.fig / 3, x1: h.spot.x + h.spot.fig / 3, y0: h.spot.y - h.spot.fig, y1: h.spot.y });
  const stBox = (sp) => ({ x0: sp.x - sp.fig * 0.37, y0: sp.y - sp.fig * 1.2, x1: sp.x + sp.fig * 0.37, y1: sp.y });
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const end = Math.max(...f.heroes.map((h) => h.spot.x));
  const behind = f.statues.every((st) => st.spot.x > end && Math.abs(st.spot.y - (f.heroes[0]?.spot.y ?? st.spot.y)) <= 3 && !f.heroes.some((h) => hit(stBox(st.spot), heroBox(h))));
  void top;
  return { w: f.w, h: f.h, owned: f.heroes.length, blobs: f.statues.length, locked: f.locked, vw: f.vw, rows: new Set(f.heroes.map((h) => Math.round(h.spot.y / 8))).size, one: Math.max(...f.heroes.map((h) => h.spot.y)) - Math.min(...f.heroes.map((h) => h.spot.y)) <= 4, behind, first: f.heroes[0]?.spot.x };
};
/** Pan to an end with a finger (dragging until the field stops moving). */
const panToEnd = async (page, box, dir) => {
  for (let i = 0; i < 30; i++) {
    const was = await page.evaluate(() => window.__game.home.tavern.camNow().x);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let k = 1; k <= 12; k++) await page.mouse.move(cx + (dir * box.width * 0.9 * k) / 12, cy, { steps: 1 });
    await page.mouse.up();
    await page.waitForTimeout(350);
    if (Math.abs((await page.evaluate(() => window.__game.home.tavern.camNow().x)) - was) < 1) return;
  }
};
try {
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2 });
    const shot = async (name) => page.screenshot({ path: `${dir}/${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
    await toField(page);
    const field = () => page.evaluate(() => window.__game.home.tavern.camNow());
    const box = await page.locator('.hfCanvas').boundingBox();
    const tapField = async (x, y) => { await page.mouse.click(box.x + x, box.y + y); await page.waitForTimeout(500); };
    // (the field opened on the strongest heroes; HERO-ROW: the owned in one row, a statue for each hero locked past its end)
    const open = await field();
    const lay = await page.evaluate(layOf);
    check(`opens on the strongest heroes ${width}`, Math.abs(open.x - Math.max(lay.vw / 2, Math.min(lay.w - lay.vw / 2, lay.first))) < 1 && open.s === 1, JSON.stringify(open));
    check(`one row, a statue for each locked hero past its end, in its line ${width}`, lay.owned + lay.blobs === 70 && lay.blobs === lay.locked && lay.one && lay.behind && lay.w >= lay.vw, JSON.stringify(lay));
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
    await panToEnd(page, box, 1);
    const left = await field();
    check(`pans to the left end and no further ${width}`, Math.abs(left.x - box.width / 2) < 1, JSON.stringify(left));
    await shot('field-left');
    await panToEnd(page, box, -1);
    const right = await field();
    check(`pans to the right end and no further ${width}`, Math.abs(right.x - (lay.w - box.width / 2)) < 1, JSON.stringify(right));
    await shot('field-right');
    // (zoomed in on the row (HERO-ROW: to twice at most), then back out: the wheel stands in for the pinch, the same camera sums)
    await page.evaluate(() => window.__game.home.tavern.view('home'));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
    for (let k = 0; k < 8; k++) await page.mouse.wheel(0, -120);
    await page.waitForTimeout(500);
    const zin = await field();
    check(`zooms in, clamped ${width}`, zin.s > 1.8 && zin.s <= 2 && zin.y + box.height / 2 / zin.s <= lay.h + 0.5, JSON.stringify(zin));
    await shot('field-zoom-in');
    for (let k = 0; k < 4; k++) await page.mouse.wheel(0, 120);
    await page.waitForTimeout(400);
    await shot('field-zoom-mid');
    for (let k = 0; k < 10; k++) await page.mouse.wheel(0, 120);
    await page.waitForTimeout(400);
    const zout = await field();
    check(`zooms back out to the whole height, no edge showing ${width}`, zout.s === 1 && Math.abs(zout.y - lay.h / 2) < 0.5, JSON.stringify(zout));
    await shot('field-zoom-out');
    // (a hero's card: a tap on the strongest owned hero, at the row's left end)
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
    // (a statue's card: a tap on the first statue, the hero nearest to joining)
    await page.evaluate(() => window.__game.home.tavern.view({ x: window.__game.home.tavern.statues[0].spot.x, y: 0, s: 1 }));
    await page.waitForTimeout(400);
    const statue = await page.evaluate(() => {
      const f = window.__game.home.tavern;
      const c = f.camNow();
      const st = f.statues[0];
      return { at: [(st.spot.x - c.x) * c.s + f.vw / 2, (st.spot.y - st.spot.fig * 0.8 - c.y) * c.s + f.vh / 2], name: st.words.name };
    });
    await tapField(statue.at[0], statue.at[1]);
    up = await page.evaluate(upNow);
    const statueTitle = await page.evaluate(() => document.querySelector('#hfStatue .omTitle')?.textContent ?? '');
    check(`a tap on a statue opens its card ${width}`, up.includes('menu:hfStatue') && statueTitle === statue.name, `${up.join()} ${statueTitle}`);
    await shot('statue-card');
    await closeAll(page);
    await page.evaluate(() => window.__game.home.closeSheet?.());
    await page.evaluate(() => window.__game.home.tavern.view('home'));
    // (HERO-FIELD 2: the row of buttons is gone)
    check(`no row of buttons over the field ${width}`, !(await page.locator('.hfBar, .hfBtn').count()));
    // (the war table: the quest board's bundle by the keep, and no note for each quest (WAR-TABLE-NOTES))
    await page.evaluate(() => window.__game.home.openArmies());
    await page.waitForTimeout(1200);
    await closeAll(page);
    await page.waitForTimeout(500);
    await shot('table-quests');
    const notes = await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen());
    check(`the board's bundle alone on the table ${width}`, notes.length === 1 && notes[0].kind === 'board', notes.map((n) => n.kind).join());
    const tbox = await page.locator('.wtCanvas').boundingBox();
    // (the bundle: the quest board)
    await page.evaluate(() => { const t = document.querySelector('.wtRoot').table; const l = t.bundle; t.view({ x: l.x - 60, y: l.y, s: 1.2 }); });
    await page.waitForTimeout(400);
    await shot('table-quests-near');
    const board = (await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen())).find((n) => n.kind === 'board');
    await page.mouse.click(tbox.x + board.at[0], tbox.y + board.at[1]);
    await page.waitForTimeout(800);
    up = await page.evaluate(upNow);
    check(`a tap on the bundle opens the quest board ${width}`, up.includes('menu:questBoard'), up.join());
    await shot('quest-list');
    await closeAll(page);
    // (a tap on a camp still opens its army)
    check(`no page errors ${width}`, !errors.length, errors.join('; '));
    await context.close();
  }
  // (HERO-ROW: sixty owned: one row, the field many screens long, the statues past its end; at rest and at the far end)
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    const all = heroKinds();
    const save = midSave();
    save.unlocked = [...save.unlocked, ...all.filter((k) => !save.unlocked.includes(k))].slice(0, 60);
    save.xp = Object.fromEntries(save.unlocked.map((k, i) => [k, 30 * (64 - i) * (65 - i)]));
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2, save });
    await toField(page);
    const box = await page.locator('.hfCanvas').boundingBox();
    const lay = await page.evaluate(layOf);
    check(`60 owned: one row, many screens long, the statues past its end ${width}`, lay.owned === 60 && lay.one && lay.w > lay.vw * 8 && lay.behind, JSON.stringify(lay));
    await page.screenshot({ path: `${dir}/field60-rest-${width}.jpg`, type: 'jpeg', quality: 80 });
    await panToEnd(page, box, -1);
    const end = await page.evaluate(() => window.__game.home.tavern.camNow());
    check(`60 owned: pans to the far end ${width}`, Math.abs(end.x - (lay.w - box.width / 2)) < 1, JSON.stringify(end));
    await page.screenshot({ path: `${dir}/field60-far-${width}.jpg`, type: 'jpeg', quality: 80 });
    check(`no page errors, 60 owned ${width}`, !errors.length, errors.join('; '));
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
