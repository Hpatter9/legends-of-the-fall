// FIX-SPEED 3 (docs/notes/fix-speed-3.md): one page played for a long time. Whole army runs of fifteen waves, a different army and party each,
// the War Horn blown in four waves of each (a different Eidolon each time, its film whole), between runs the camp and its pages; on a real clock at x2,
// the WebGL draws skipped (the pictures are still handed over and counted). After every fifth wave and at each camp, rubbish collected first, it keeps
// what the page holds: the JavaScript heap, elements and listeners, pictures on the graphics card, bitmaps alive, films' players, canvases, and
// the browser's own processes. The camps are the ones to compare: whatever climbs from camp to camp and does not come back is kept for good.
//   npm run web && node tools/fix-speed/long.mjs [--minutes 60] [--runs 1] [--same] [--waves 15] [--snap] [--iphone] [--json out.json]     ROOT=<another build>
import { readFileSync, writeFileSync } from 'node:fs';
import { serve, launch, phone, save, opt, args, MB } from './lib.mjs';
const MINUTES = Number(opt('--minutes', 0)), RUNS = Number(opt('--runs', 1)), SAME = args.includes('--same'), IPHONE = args.includes('--iphone'), WAVES = Number(opt('--waves', 15)), SNAP = args.includes('--snap');
const srv = serve();
const browser = await launch();
const units = readFileSync('src/sim/units.ts', 'utf8');
const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const HEROES = [...new Set([...list('HEROES'), ...list('ALL_HEROES')])];
const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
const EIDOLONS = ['askel', 'nivra', 'voltara', 'gorm', 'duchess', 'aurelan', 'vaelkhar'];
const { page, cdp, errors } = await phone(browser, { extra: { unlocked: HEROES, party: HEROES.slice(0, 5), xp: Object.fromEntries(HEROES.map((k) => [k, 180000])), ultAuto: true, eidolons: { horn: 1000, bound: EIDOLONS, chosen: 'askel', confirmed: true } } });
if (IPHONE) await page.addInitScript(() => { Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' }); });
await page.addInitScript(() => {
  for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (P?.[k]) P[k] = function () {};
  const live = (window.__bm = new Set()), make = window.createImageBitmap.bind(window), close = ImageBitmap.prototype.close;
  window.__bmMost = 0;
  const sum = () => { let n = 0; for (const r of live) { const b = r.deref(); if (b) n += b.width * b.height * 4; else live.delete(r); } return n; };
  window.__bmSum = sum;
  window.createImageBitmap = async (...a) => { const b = await make(...a); live.add(new WeakRef(b)); window.__bmMost = Math.max(window.__bmMost, sum()); return b; };
  ImageBitmap.prototype.close = function () { const r = close.call(this); return r; };
  const cv = (window.__cv = new Set()), vd = (window.__vd = new Set()), el = document.createElement.bind(document);
  document.createElement = (n, ...a) => { const e = el(n, ...a), k = String(n).toLowerCase(); if (k === 'canvas') cv.add(new WeakRef(e)); if (k === 'video') vd.add(new WeakRef(e)); return e; };
});
const sys = await browser.newBrowserCDPSession();
await cdp.send('Performance.enable');
const t0 = Date.now(), rows = [];
const sample = async (label) => {
  for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
  await page.evaluate(() => { for (const set of [window.__cv, window.__bm, window.__vd]) for (const r of set) if (!r.deref()) set.delete(r); });
  await page.waitForTimeout(400);
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const { processInfo } = await sys.send('SystemInfo.getProcessInfo');
  const of = (re) => Math.round(processInfo.filter((p) => re.test(p.type)).reduce((n, p) => n + Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${p.id}/smaps_rollup`, 'utf8'))?.[1] ?? 0), 0) / 1024);
  const p = await page.evaluate(() => {
    const all = (s) => [...s].map((r) => r.deref()).filter(Boolean);
    let card = 0, n = 0;
    for (const s of window.__game.app.renderer.texture.managedTextures) if (s && !s.destroyed && Object.values(s._gpuData ?? {}).some(Boolean)) { card += s.pixelWidth * s.pixelHeight * 4; n++; }
    const cv = all(window.__cv);
    return { card, textures: n, bitmaps: window.__bmSum(), most: window.__bmMost, canvases: cv.length, canvas: cv.reduce((x, c) => x + c.width * c.height * 4, 0), players: all(window.__vd).filter((v) => v.src).length };
  });
  const row = { at: label, min: +((Date.now() - t0) / 60000).toFixed(1), heapMB: MB(m.JSHeapUsedSize), nodes: m.Nodes, listeners: m.JSEventListeners, cardMB: MB(p.card), textures: p.textures, bitmapsMB: MB(p.bitmaps), mostBitmapsMB: MB(p.most), canvases: p.canvases, canvasMB: MB(p.canvas), players: p.players, pageMB: of(/renderer/i), gpuMB: of(/GPU/i) };
  rows.push(row);
  console.log(JSON.stringify(row));
};
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 240000 });
// (an iPhone is told of the Home Screen over the loading card: closed)
if (IPHONE) for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); if (await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^\s*Close\s*$/.test(x.textContent ?? '') && x.offsetParent); b?.click(); return !!b; })) break; }
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading') && (window.__sheets?.().behind ?? 0) === 0, null, { timeout: 240000 });
const tabs = async () => {
  for (const t of ['heroes', 'castle', 'recruit', 'spells', 'battle']) { await page.evaluate((t) => { document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__game.home.show(t); }, t); await page.waitForTimeout(1500); }
  await page.evaluate(() => window.__game.home.openArmies());
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__game.home.closeSub?.(); window.__game.home.show('battle'); });
  await page.waitForTimeout(11500);
};
await tabs();
await sample('camp, start');
/** `--snap`: what the heap holds by kind of object, and one way each kind is reached, after the second run and the last: what grew is printed. */
const snap = async () => {
  let text = '';
  const on = (e) => (text += e.chunk);
  for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
  cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
  const h = JSON.parse(text), M = h.snapshot.meta, F = M.node_fields, f = F.length, E = M.edge_fields.length;
  const [iT, iN, iS, iC] = ['type', 'name', 'self_size', 'edge_count'].map((k) => F.indexOf(k)), T = M.node_types[0], ET = M.edge_types[0];
  const kind = (i) => { const t = T[h.nodes[i + iT]]; return /string|number/.test(t) ? `(${t})` : `${t}:${String(h.strings[h.nodes[i + iN]]).slice(0, 50)}`; };
  const by = new Map(), from = new Map();
  let e = 0;
  for (let i = 0; i < h.nodes.length; i += f) {
    const k = kind(i), b = by.get(k) ?? { n: 0, b: 0 };
    b.n++; b.b += h.nodes[i + iS]; by.set(k, b);
    for (let j = 0; j < h.nodes[i + iC]; j++, e += E) {
      const t = ET[h.edges[e]]; if (t === 'weak' || t === 'internal') continue;
      const to = kind(h.edges[e + 2]), name = t === 'element' ? '[]' : String(h.strings[h.edges[e + 1]]).slice(0, 30), w = `${k}.${name}`;
      const m = from.get(to) ?? new Map(); m.set(w, (m.get(w) ?? 0) + 1); from.set(to, m);
    }
  }
  // (the longest lists and tables by themselves, each with the way it is held)
  const big = [];
  for (let i = 0; i < h.nodes.length; i += f) if (/^array/.test(kind(i)) && h.nodes[i + iS] > 150000) big.push(i);
  const held = new Map();
  let at = 0;
  for (let i = 0; i < h.nodes.length; i += f) for (let j = 0; j < h.nodes[i + iC]; j++, at += E) {
    const t = ET[h.edges[at]];
    if (t === 'weak') continue;
    const to = h.edges[at + 2], was = held.get(to);
    if (!was || (was.hidden && t !== 'internal')) held.set(to, { by: i, hidden: t === 'internal' && kind(i)[0] === '(', name: t === 'element' ? '[]' : String(h.strings[h.edges[at + 1]] ?? h.edges[at + 1]).slice(0, 40) });
  }
  const lists = big.sort((x, y) => h.nodes[y + iS] - h.nodes[x + iS]).slice(0, 14).map((i) => {
    const way = [];
    for (let x = i, n = 0; n < 7; n++) { const p = held.get(x); if (!p) break; way.push(`${kind(p.by)}.${p.name}`); x = p.by; }
    return `${(h.nodes[i + iS] / 1024).toFixed(0)} KB  ${way.join('  <  ')}`;
  });
  // (and every list, by what holds it)
  const lots = new Map();
  for (let i = 0; i < h.nodes.length; i += f) {
    if (!/^array:\(object elements/.test(kind(i))) continue;
    const p = held.get(i), q = p && held.get(p.by), r = q && held.get(q.by);
    const w = [p, q, r].filter(Boolean).map((x) => `${kind(x.by)}.${x.name}`).join(' < '), was = lots.get(w) ?? { n: 0, b: 0 };
    was.n++; was.b += h.nodes[i + iS]; lots.set(w, was);
  }
  return { by, from, lists, lots };
};
let snapA = null;
let calls = 0;
const until = (Date.now() + MINUTES * 60000);
for (let run = 1; MINUTES ? Date.now() < until : run <= RUNS; run++) {
  const k = SAME ? 0 : run - 1;
  const party = Array.from({ length: 5 }, (_, i) => HEROES[(k * 5 + i * 7) % HEROES.length]).filter((x, i, a) => a.indexOf(x) === i);
  const start = (stage) => page.evaluate(([party, army, seed, stage]) => {
    const g = window.__game;
    for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
    g.closeResult?.();
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200, livesLeft: 10 });
    g.home.go(() => g.startRun(r));
  }, [party, ARMIES[k % ARMIES.length], 1000 + k, stage]);
  await start(1);
  for (let wave = 1; wave <= WAVES; wave++) {
    await page.waitForFunction(() => window.__game.b.phase === 'deploy' && !window.__game.homeUp && !document.getElementById('loading'), null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); Object.assign(g.meta.eidolons, { horn: 1000, confirmed: true }); });
    await page.waitForTimeout(700);
    await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); window.__game.speed = 2; window.__endB = window.__game.b; });
    const horn = wave % 4 === 2 ? EIDOLONS[((SAME ? 1 : run) + (wave >> 2)) % EIDOLONS.length] : null;
    let blown = false;
    for (let i = 0; i < 200; i++) {
      await page.waitForTimeout(400);
      const s = await page.evaluate(([horn, blown]) => {
        const g = window.__game, b = g.b;
        document.getElementById('bossCard')?.click();
        [...document.querySelectorAll('button')].find((x) => /^Skip$/.test((x.textContent ?? '').trim()) && x.offsetParent && !x.closest('.ecLayer'))?.click();
        for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
        if (b.phase !== 'fight') return b.phase;
        // (no hero is lost, and a wave does not drag: its foes weaken once the horn has had its turn)
        for (const u of b.units) { if (u.side === 'hero' && u.alive) u.hp = u.maxHp; else if (u.side === 'foe' && (!horn || blown) && b.t > 6000) u.hp = Math.min(u.hp, 1); }
        if (horn && !blown && b.t > 1500 && !g.eid.p) { document.querySelector(`.hfNode[data-id='${horn}']`)?.click() ?? document.querySelector('.ehFight')?.click(); }
        return g.eid.p ? 'call' : 'fight';
      }, [horn, blown]);
      if (s === 'call' && !blown) { blown = true; calls++; }
      if (s !== 'fight' && s !== 'call') break;
    }
    let next = false;
    for (let i = 0; i < 80 && !next; i++) {
      await page.waitForTimeout(400);
      const at = await page.evaluate(() => {
        const g = window.__game;
        for (const el of document.querySelectorAll('.omVeil .omPrimary, .rvRow button:last-child')) el.click();
        const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
        if (g.b !== window.__endB && g.b.phase === 'deploy' && !(window.__screens?.() ?? []).length && !g.homeUp) return 'next';
        const r = document.getElementById('result');
        if (vis(r)) { r.dispatchEvent(new MouseEvent('click', { bubbles: true })); const n = document.getElementById('next'); if (vis(n) && !g.passing) n.click(); }
        return g.homeUp || ((g.run.over || g.run.cleared) && !vis(r)) ? 'over' : 'wait';
      });
      if (at === 'next') next = true;
      if (at === 'over') break;
    }
    if (wave % 5 === 0) await sample(`run ${run}, wave ${wave}`);
    if (!next && wave < WAVES) await start(wave + 1);
  }
  await page.evaluate(() => { const g = window.__game; for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click(); g.closeResult?.(); g.run.over = true; for (const k of ['legends.run']) localStorage.removeItem(k); g.home.open(); });
  await page.waitForTimeout(1000);
  await tabs();
  await sample(`camp after run ${run}, ${calls} calls`);
  if (SNAP && run === 2) snapA = await snap();
  if (SNAP && run === RUNS) {
    const b = await snap();
    const grew = [...b.by].map(([k, v]) => ({ k, n: v.n - (snapA.by.get(k)?.n ?? 0), b: v.b - (snapA.by.get(k)?.b ?? 0) })).sort((x, y) => y.b - x.b).slice(0, 26);
    console.log('LONGEST LISTS THEN\n  ' + snapA.lists.join('\n  ') + '\nAND NOW\n  ' + b.lists.join('\n  '));
    console.log('LISTS GROWN, BY HOLDER\n  ' + [...b.lots].map(([k, v]) => [k, v.b - (snapA.lots.get(k)?.b ?? 0), v.n - (snapA.lots.get(k)?.n ?? 0)]).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v, n]) => `${(v / 1024).toFixed(0)} KB, ${n} x ${k}`).join('\n  '));
    for (const g of grew) {
      const was = snapA.from.get(g.k) ?? new Map();
      const by = [...(b.from.get(g.k) ?? [])].map(([w, n]) => [w, n - (was.get(w) ?? 0)]).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([w, n]) => `${w} +${n}`);
      console.log(`GREW ${(g.b / 1024).toFixed(0)} KB, ${g.n} x ${g.k}   from ${by.join(' | ')}`);
    }
  }
}
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(rows, null, 1));
console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
srv.server.close();
