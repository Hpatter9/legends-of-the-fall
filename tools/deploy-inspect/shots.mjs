// DEPLOY-INSPECT's check and photographs (docs/notes/deploy-inspect.md), on the real page at each upright size. A beasts army's wave 5,
// the five placed and two on the bench; the knight wears two runes, the samurai is a fresh level 1 (its second and third skills and its
// ultimate still locked), the rest are past level 30.
//   runes     a tap on the knight: its stats over the bench, its moves, its two runes; the ring and chevron on it
//   locked    a tap on the samurai: the panel moves to it, its locked moves dimmed with the level each opens at
//   bench     a tap on a bench card: the same panel for a hero not on the board
// Checks: the panel opens on a tap and in the bench's place (the board above it does not move), "‹ Back" on it, no fight tally and no
// ▲/▼, the runes worn listed, the locked ultimate saying "Opens at Lv 30"; the same hero tapped again, "‹ Back" and a tap on the empty board
// each close it; a drag still moves a hero (and the panel stays shut through it); no sideways scroll and no page error. Exits 1 on a fail.
//
//   npm run web && node tools/deploy-inspect/shots.mjs     (SIZES=393 picks some; CLIP=1 also films the 393 walk-through as an mp4)
import { mkdirSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/deploy-inspect';
const PORT = Number(process.env.PORT ?? 8191);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
const CLIP = !!process.env.CLIP;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
// (the samurai a fresh level 1: everything but its first skill locked)
const XP = Object.fromEntries(PARTY.map((k) => [k, k === 'samurai' ? 0 : 999999]));
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: XP, eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 85 });

async function open(w, h, video) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: video ? 1 : 2, hasTouch: true, ...(video ? { recordVideo: { dir: `${OUT}/raw`, size: { width: w, height: h } } } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1200);
  await page.addStyleTag({ content: QUIET });
  // (a beasts army's wave 5, the five placed and a knight and an archer on the bench, of two stars so a tap on one never merges it; the knight
  // wears two runes)
  await page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: [...party, 'knight', 'archer'].map((kind, i) => ({ id: 100 + i, kind, grade: i < 5 ? 1 : 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
    g.run.runes = { bag: [], worn: { knight: [{ id: 1, kind: 'bulwark', lv: 2 }, { id: 2, kind: 'ember', lv: 3 }] }, next: 3 };
    g.refitRunes(['knight']);
    await new Promise((res) => setTimeout(res, 800));
  }, PARTY);
  return { ctx, page };
}

/** A placed hero's body on the screen, by its kind. */
const heroAt = (page, kind) => page.evaluate((k) => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.side === 'hero' && x.tag !== undefined && x.u >= 0 && g.run.roster.find((h) => h.id === x.tag)?.kind === k);
  const sp = g.sprites.get(u.id).root;
  const c = g.app.canvas.getBoundingClientRect();
  const s = c.width / g.app.renderer.screen.width;
  const p = sp.toGlobal({ x: 0, y: -24 });
  return { x: c.left + p.x * s, y: c.top + p.y * s, tile: [u.u, u.v], id: u.id };
}, kind);
/** A point on a hero's body clear of the runes circling it (RUNE-FLOAT: a tap on a circling stone opens the hero's sockets instead). */
const clearOfRunes = (page, p) => page.evaluate(({ x, y }) => {
  const g = window.__game;
  for (const dy of [0, -6, 6, -12, 12, -18, 18]) if (g.runeOrbit.hit(x, y + dy) === undefined && g.heroAtScreen(x, y + dy)) return { x, y: y + dy };
  return { x, y };
}, p);
/** The same, once the camera has stopped gliding (two reads a fifth of a second apart agree), so a tap lands on the body. */
const heroStill = async (page, kind) => {
  let a = await heroAt(page, kind);
  for (let i = 0; i < 40; i++) {
    await wait(page, 200);
    const b = await heroAt(page, kind);
    if (Math.hypot(a.x - b.x, a.y - b.y) < 0.5) return { ...b, ...(await clearOfRunes(page, b)) };
    a = b;
  }
  return a;
};
/** A tap on a placed hero's body, found clear of its circling runes and pressed in the same moment (the stones turn between frames). */
const tapHero = async (page, kind) => {
  await heroStill(page, kind);
  await page.evaluate((k) => {
    const g = window.__game;
    const u = g.b.units.find((x) => x.side === 'hero' && x.tag !== undefined && x.u >= 0 && g.run.roster.find((h) => h.id === x.tag)?.kind === k);
    const c = g.app.canvas.getBoundingClientRect();
    const s = c.width / g.app.renderer.screen.width;
    const p = g.sprites.get(u.id).root.toGlobal({ x: 0, y: -24 });
    let x = c.left + p.x * s;
    let y = c.top + p.y * s;
    // (somewhere on the body clear of the stones: the nearest such point to its middle)
    let best = null;
    for (let dy = -30; dy <= 24; dy += 3) for (let dx = -14; dx <= 14; dx += 3) {
      if (g.runeOrbit.hit(x + dx, y + dy) !== undefined || g.heroAtScreen(x + dx, y + dy) !== String(u.tag)) continue;
      const d = Math.hypot(dx, dy);
      if (!best || d < best.d) best = { dx, dy, d };
    }
    if (best) { x += best.dx; y += best.dy; }
    const ev = (type) => new PointerEvent(type, { clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true });
    g.app.canvas.dispatchEvent(ev('pointerdown'));
    const mid = { drag: g.drag && { id: g.drag.id, pan: !!g.drag.pan }, touches: g.touches.size, pinch: !!g.pinch };
    g.app.canvas.dispatchEvent(ev('pointerup'));
    return { x, y, tag: u.tag, at: g.heroAtScreen(x, y), orbit: g.runeOrbit.hit(x, y), mid, chosen: g.chosen, cards: [...document.querySelectorAll('.om')].filter((e) => e.offsetParent).map((e) => e.closest('[id]')?.id) };
  }, kind).then((r) => process.env.DEBUG && console.log('tap', kind, JSON.stringify(r)));
  await wait(page, 350);
};
const tap = async (page, p) => {
  await page.mouse.move(p.x, p.y);
  // (down and up at once: this container draws in software, and a slow frame between the two can outlast UNIT-INFO's long press)
  await page.mouse.down();
  await page.mouse.up();
  await wait(page, 350);
};
/** The panel as the page shows it. */
const panel = (page) => page.evaluate(() => {
  const el = document.getElementById('deployLive');
  const vis = !!el && getComputedStyle(el).display !== 'none' && !el.hidden;
  const box = el?.getBoundingClientRect();
  const btn = document.getElementById('buttons').getBoundingClientRect();
  const g = window.__game;
  const picked = [...g.sprites.values()].filter((s) => s.picked).map((s) => s.unit.tag);
  return {
    vis,
    name: el?.querySelector('.fhlWho b')?.textContent,
    back: el?.querySelector('.fhlBack')?.textContent,
    fight: !!el && getComputedStyle(el.querySelector('.fhlFight')).display !== 'none',
    marks: el ? el.querySelectorAll('.fhlStats dd.up, .fhlStats dd.down').length : 0,
    power: el?.querySelector('.fhlStats dd.power')?.textContent,
    moves: [...(el?.querySelectorAll('.fhlMove') ?? [])].map((m) => ({ slot: m.querySelector('.fhlSlot').textContent, name: m.querySelector('b').textContent, locked: m.querySelector('.fhlLock')?.textContent ?? '' })),
    runes: [...(el?.querySelectorAll('.fhlRune b') ?? [])].map((b) => b.textContent),
    box: box && [box.top, box.bottom],
    aboveButtons: !!box && box.bottom <= btn.top + 1,
    bench: getComputedStyle(document.getElementById('benchWrap')).display,
    picked,
    chosen: g.chosen,
    wide: document.documentElement.scrollWidth > innerWidth,
  };
});
const boardTop = (page) => page.evaluate(() => document.getElementById('panel').getBoundingClientRect().top);

for (const [w, h] of SIZES) {
  const film = CLIP && w === 393;
  const { ctx, page } = await open(w, h, film);
  const roster = await page.evaluate(() => Object.fromEntries(window.__game.run.roster.map((x) => [x.kind + (window.__game.b.units.some((u) => u.tag === x.id) ? '' : '-bench'), x.id])));
  await heroStill(page, 'knight');
  const top0 = await boardTop(page);

  // ---- runes: a tap on the knight ----
  const kn = await heroStill(page, 'knight');
  if (process.env.DEBUG) console.log('cards', await page.evaluate(() => [...document.querySelectorAll('.om')].filter((e) => e.offsetParent).map((e) => (e.closest('[id]')?.id ?? '') + ': ' + e.textContent.slice(0, 100)).join(' | ')));
  if (process.env.DEBUG) console.log('at knight', JSON.stringify(await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); const chain = []; for (let n = e; n && chain.length < 5; n = n.parentElement) chain.push(n.tagName + '#' + n.id + '.' + String(n.className).slice(0, 40)); return { chain, phase: window.__game.b.phase, home: !document.getElementById('home').hidden }; }, kn)));
  await tapHero(page, 'knight');
  let p = await panel(page);
  if (process.env.DEBUG) console.log(JSON.stringify(p));
  check(p.vis && p.name && /knight/i.test(p.name + (await page.evaluate(() => window.__game.run.roster.find((x) => x.id === Number(window.__game.chosen))?.kind))), `${w}: a tap on the knight opens its stats (${p.name})`);
  check(p.back === '‹ Back', `${w}: the panel says "‹ Back" (${p.back})`);
  check(!p.fight && p.marks === 0, `${w}: no fight tally and no ▲/▼ on the deploy screen`);
  check(!!p.power, `${w}: its power shows (${p.power})`);
  check(p.runes.length === 2 && p.runes.some((r) => /Bulwark rune II/.test(r)) && p.runes.some((r) => /Ember rune III/.test(r)), `${w}: its two runes listed (${p.runes.join(', ')})`);
  check(p.moves.some((m) => m.slot === 'Skill 1') && p.moves.some((m) => m.slot === 'Ultimate' && !m.locked) && p.moves.some((m) => m.slot === 'Passive') && p.moves.some((m) => m.slot === 'Trait'), `${w}: its moves: skills, an open ultimate, passive, traits (${p.moves.map((m) => m.slot).join(', ')})`);
  check(p.aboveButtons && p.bench === 'none', `${w}: in the bench's place, above the buttons`);
  check(Math.abs((await boardTop(page)) - top0) <= 2, `${w}: the board above does not move (panel top ${top0.toFixed(0)} → ${(await boardTop(page)).toFixed(0)})`);
  check(p.picked.length === 1 && String(p.picked[0]) === p.chosen, `${w}: the knight wears the picked ring and chevron`);
  await shot(page, 'runes', w);
  // (a tap on one of the stones circling the knight: its stats, not the sockets card; the Runes heading's Sockets opens the card)
  await tap(page, await heroStill(page, 'samurai'));
  const stone = await page.evaluate(() => {
    const g = window.__game;
    for (let y = 120; y < innerHeight - 260; y += 2) for (let x = 4; x < innerWidth - 4; x += 2) if (g.runeOrbit.hit(x, y) !== undefined) {
      const ev = (type) => new PointerEvent(type, { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true });
      g.app.canvas.dispatchEvent(ev('pointerdown'));
      window.dispatchEvent(ev('pointerup'));
      return { x, y };
    }
    return null;
  });
  await wait(page, 400);
  p = await panel(page);
  const sockOpen = () => page.evaluate(() => !!document.querySelector('#runeSockets .om, #runeSockets.om') || [...document.querySelectorAll('.om')].some((e) => e.offsetParent && e.closest('#runeSockets')));
  check(!!stone && p.vis && p.runes.length === 2 && !(await sockOpen()), `${w}: a tap on a stone circling the knight opens its stats, not the sockets card`);
  await page.evaluate(() => { const el = document.getElementById('deployLive'); el.scrollTop = el.scrollHeight; });
  await wait(page, 150);
  const sk = await page.evaluate(() => { const b = document.querySelector('#deployLive .fhlSockets')?.getBoundingClientRect(); return b && { x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height }; });
  if (sk) await page.mouse.click(sk.x, sk.y);
  await wait(page, 400);
  check(!!sk && (await sockOpen()), `${w}: the Runes heading's Sockets opens the knight's Rune sockets card`);
  await shot(page, 'sockets', w);
  await page.evaluate(() => { const m = [...document.querySelectorAll('.om')].find((e) => e.closest('#runeSockets')); m?.querySelector('.omBack')?.click(); });
  await wait(page, 400);
  await page.evaluate(() => { document.getElementById('deployLive').scrollTop = 0; });
  // (the panel scrolled to its runes, for the record)
  await page.evaluate(() => { const el = document.getElementById('deployLive'); el.scrollTop = el.scrollHeight; });
  await wait(page, 200);
  await shot(page, 'runes-scrolled', w);
  await page.evaluate(() => { document.getElementById('deployLive').scrollTop = 0; });

  // ---- locked: a tap on the samurai, level 1 ----
  const sam = await heroStill(page, 'samurai');
  await tapHero(page, 'samurai');
  p = await panel(page);
  const ult = p.moves.find((m) => m.slot === 'Ultimate');
  check(p.vis && ult && /Opens at Lv 30/.test(ult.locked), `${w}: a tap on another hero moves the panel to it: the samurai's ultimate locked (${ult?.locked})`);
  check(p.moves.filter((m) => m.slot.startsWith('Skill') && m.locked).length >= 1, `${w}: its later skills locked with their levels (${p.moves.filter((m) => m.locked).map((m) => `${m.slot}: ${m.locked}`).join('; ')})`);
  await shot(page, 'locked', w);
  // (the same hero again closes it, and leaves it where it stands)
  await tapHero(page, 'samurai');
  p = await panel(page);
  check(!p.vis && p.bench !== 'none' && (await heroAt(page, 'samurai')).tile.join() === sam.tile.join(), `${w}: the same hero tapped again closes it; the samurai stays on its tile`);

  // ---- bench: a tap on a bench card ----
  const card = await page.evaluate((id) => { const c = document.querySelector(`#bench .card[data-id="${id}"]`); const b = c?.getBoundingClientRect(); return b && { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, roster['archer-bench']);
  if (card) {
    await tap(page, card);
    p = await panel(page);
    check(p.vis && p.moves.length > 0 && p.runes.length === 0, `${w}: a tap on a bench card opens that hero's stats (${p.name})`);
    await shot(page, 'bench', w);
    const back = await page.evaluate(() => { const b = document.querySelector('#deployLive .fhlBack').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await tap(page, back);
    p = await panel(page);
    check(!p.vis && p.chosen === null, `${w}: "‹ Back" closes it`);
  } else check(false, `${w}: no bench card for the spare archer`);

  // ---- a tap on the empty board closes it ----
  await tapHero(page, 'knight');
  const sky = await page.evaluate(() => { const c = document.getElementById('panel').getBoundingClientRect(); return { x: 30, y: Math.max(140, c.top * 0.25) }; });
  await tap(page, sky);
  p = await panel(page);
  check(!p.vis, `${w}: a tap on the empty board closes it`);

  // ---- a drag still moves a hero ----
  const from = await heroStill(page, 'wizard');
  const to = await page.evaluate(([u0, v0]) => {
    const g = window.__game;
    // (a free tile of the heroes' rows next to it)
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, 1]]) {
      const u = u0 + du;
      const v = v0 + dv;
      if (g.canPut(String(g.b.units.find((x) => x.u === u0 && x.v === v0).tag), [u, v])) {
        const c = g.app.canvas.getBoundingClientRect();
        const s = c.width / g.app.renderer.screen.width;
        const t = g.tileCentre ? g.tileCentre(u, v) : null;
        return { u, v, t, s, l: c.left, top: c.top };
      }
    }
    return null;
  }, from.tile);
  if (to) {
    // (the tile's middle on the screen: found by sweeping the finger until the page says the tile under it is the one wanted)
    const pt = await page.evaluate(({ u, v }) => {
      const g = window.__game;
      // (the tile's top face: the highest points the page reads as that tile, as its column's side below it may read so too)
      const hits = [];
      for (let y = 80; y < innerHeight - 200; y += 3) for (let x = 4; x < innerWidth - 4; x += 3) { const t = g.tileAtScreen(x, y); if (t && t[0] === u && t[1] === v) hits.push([x, y]); }
      if (!hits.length) return null;
      const top = Math.min(...hits.map((h) => h[1]));
      const face = hits.filter((h) => h[1] <= top + 18);
      return { x: face.reduce((a, h) => a + h[0], 0) / face.length, y: face.reduce((a, h) => a + h[1], 0) / face.length };
    }, to);
    if (process.env.DEBUG) console.log('drag', JSON.stringify({ from, to, pt, top: await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); const host = e.closest('[id]'); return e.tagName + '.' + e.className + ' in #' + host?.id + ': ' + (host?.textContent ?? '').slice(0, 120); }, from) }));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    let mid = false;
    // (past the drag's 8 px at once, before UNIT-INFO's long press can count it a rest on a slow software frame)
    const len = Math.hypot(pt.x - from.x, pt.y + 44 - from.y);
    await page.mouse.move(from.x + ((pt.x - from.x) * 14) / len, from.y + ((pt.y + 44 - from.y) * 14) / len);
    if (process.env.DEBUG) console.log('started', JSON.stringify(await page.evaluate(() => { const d = window.__game.drag; return d && { id: d.id, moved: d.moved, pan: !!d.pan }; })));
    for (let i = 1; i <= 14; i++) {
      await page.mouse.move(from.x + ((pt.x - from.x) * i) / 14, from.y + ((pt.y + 44 - from.y) * i) / 14);
      await wait(page, 30);
      if (i === 7) mid = !(await panel(page)).vis;
    }
    if (process.env.DEBUG) console.log('end', JSON.stringify(await page.evaluate(({ x, y }) => { const g = window.__game; const d = g.drag; const t = g.tileAtScreen(x, y - 44); return { d: d && { id: d.id, moved: d.moved, fromBoard: d.fromBoard, pan: !!d.pan, snap: d.snap }, t, can: d?.id && t ? g.canPut(d.id, t) : null, hover: g.hover }; }, { x: pt.x, y: pt.y + 44 })));
    await page.mouse.up();
    await wait(page, 400);
    const now = (await page.evaluate(() => window.__game.b.units.some((x) => x.side === 'hero' && x.u >= 0 && window.__game.run.roster.find((h) => h.id === x.tag)?.kind === 'wizard'))) ? await heroAt(page, 'wizard') : { tile: ['bench'] };
    p = await panel(page);
    check(mid && !p.vis, `${w}: the panel stays shut through a drag`);
    check(now.tile.join() !== from.tile.join(), `${w}: a drag still moves the wizard (${from.tile} → ${now.tile})`);
  } else check(false, `${w}: no free tile beside the wizard to drag to`);
  check(!p.wide, `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
if (CLIP) {
  const raw = readdirSync(`${OUT}/raw`).filter((f) => f.endsWith('.webm'));
  if (raw.length) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${OUT}/raw/${raw[0]}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', `${OUT}/deploy-inspect-393.mp4`]);
    console.log(`${OUT}/deploy-inspect-393.mp4`);
  }
  rmSync(`${OUT}/raw`, { recursive: true, force: true });
}
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
