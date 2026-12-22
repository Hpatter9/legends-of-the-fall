// FIX-SPEED (docs/notes/fix-speed.md): memory over long play. One page plays whole army runs as tools/wave-delay/delays.mjs does (five heroes
// past level 30, both Auto switches on, the horn blown), on a real clock at x2 with the WebGL draws skipped, and between runs goes back to the camp
// and opens the tabs. After each wave (garbage collected first) it keeps: the JavaScript heap, the page's elements and event listeners (the
// browser's own counts), the pictures live on the graphics card (how many, and their megabytes at four bytes a pixel), the canvases on the
// page and their megabytes, and the timers and animation-frame loops running. Growth that never comes back shows as a line that climbs
// run after run.
//
//   npm run web && node tools/fix-speed/memory.mjs [--runs 3] [--waves 10] [--same] [--dump] [--json out.json]     ROOT=<another build> for the "before"
import { readFileSync, writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch, opt, args, MB } from './lib.mjs';
const RUNS = Number(opt('--runs', 3));
const WAVES = Number(opt('--waves', 10));
// (`--same`: the same army, party and seed every run, so anything that still grows is a leak and not a new army's pictures)
const SAME = args.includes('--same');
const srv = serve();
const browser = await launch();
const units = readFileSync('src/sim/units.ts', 'utf8');
const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const HEROES = [...new Set([...list('HEROES'), ...list('ALL_HEROES')])];
const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
let seed = 0x51ed270b;
const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;

const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message)));
await page.addInitScript(() => {
  // (the pictures on the graphics card: each made and each deleted, with the pixels last given to it)
  const live = (window.__tex = new Map());
  let bound = null;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    const p = C.prototype;
    const mk = p.createTexture, del = p.deleteTexture, bind = p.bindTexture, img = p.texImage2D, sto = p.texStorage2D;
    p.createTexture = function () { const t = mk.call(this); live.set(t, 0); return t; };
    p.deleteTexture = function (t) { live.delete(t); return del.call(this, t); };
    p.bindTexture = function (a, t) { bound = t; return bind.call(this, a, t); };
    p.texImage2D = function (...a) {
      const s = a[a.length - 1];
      const w = a.length >= 9 ? a[3] : (s?.width ?? s?.videoWidth ?? 0), h = a.length >= 9 ? a[4] : (s?.height ?? s?.videoHeight ?? 0);
      if (bound && a[1] === 0 && live.has(bound)) live.set(bound, w * h * 4);
      return img.apply(this, a);
    };
    if (sto) p.texStorage2D = function (...a) { if (bound && live.has(bound)) live.set(bound, a[3] * a[4] * 4); return sto.apply(this, a); };
  }
  // (timers and animation-frame loops)
  window.__ivals = new Set();
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = (...a) => { const id = si(...a); window.__ivals.add(id); return id; };
  window.clearInterval = (id) => { window.__ivals.delete(id); return ci(id); };
  window.__raf = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { window.__raf++; f(t); });
  // (the WebGL draws are not run, as tools/fix-speed/fight.mjs: this machine's software graphics card would take an hour over thirty waves;
  //  the pictures are still handed to the card, which is what is counted)
  for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { if (P?.[k]) P[k] = function () {}; }
});
await page.addInitScript(([owned, xp, settledParts]) => {
  if (sessionStorage.getItem('fs-set')) return;
  sessionStorage.setItem('fs-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'castle'], ultAuto: true, spellAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true } }, settledParts)));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 2, quips: false, music: 0, effects: 0 }));
}, [HEROES, xpAt(34), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(1500);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
const rows = [];
const sample = async (label) => {
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const r0 = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(500);
  const p = await page.evaluate(() => {
    let cv = 0;
    const all = [...document.querySelectorAll('canvas')];
    for (const c of all) cv += c.width * c.height * 4;
    let tx = 0;
    for (const v of window.__tex.values()) tx += v;
    return { canvases: all.length, canvasBytes: cv, tex: window.__tex.size, texBytes: tx, ivals: window.__ivals.size, raf: window.__raf, imgs: document.images.length };
  });
  const row = { label, heapMB: MB(m.JSHeapUsedSize), nodes: m.Nodes, listeners: m.JSEventListeners, tex: p.tex, texMB: MB(p.texBytes), canvases: p.canvases, canvasMB: MB(p.canvasBytes), timers: p.ivals, rafPerS: (p.raf - r0) * 2 };
  rows.push(row);
  console.log(JSON.stringify(row));
  // (--dump: where the page's elements and canvases are, to find what grows)
  if (args.includes('--dump') && label.startsWith('camp')) {
    console.log('   ', JSON.stringify(await page.evaluate(() => {
      const name = (e) => (e.id ? `#${e.id}` : `.${String(e.className?.baseVal ?? e.className).split(' ')[0]}`);
      const by = {};
      for (const c of document.body.children) by[name(c)] = (by[name(c)] ?? 0) + c.querySelectorAll('*').length + 1;
      const cv = {};
      for (const c of document.querySelectorAll('canvas')) { const k = `${name(c.parentElement?.parentElement ?? c)} > ${name(c.parentElement ?? c)} > ${name(c)} ${c.width}x${c.height}`; cv[k] = (cv[k] ?? 0) + 1; }
      return { nodes: Object.fromEntries(Object.entries(by).filter(([, v]) => v > 40).sort((a, b) => b[1] - a[1])), canvases: Object.fromEntries(Object.entries(cv).filter(([, v]) => v > 1)) };
    })));
  }
};
/** `--snap`: the heap by kind of object (how many, their bytes), from the browser's own snapshot; taken after the second run and the last, and
 *  what grew between them printed. */
const snap = async () => {
  let text = '';
  const on = (e) => (text += e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
  const h = JSON.parse(text);
  const f = h.snapshot.meta.node_fields;
  const [iType, iName, iSize] = [f.indexOf('type'), f.indexOf('name'), f.indexOf('self_size')];
  const types = h.snapshot.meta.node_types[0];
  const by = new Map();
  for (let i = 0; i < h.nodes.length; i += f.length) {
    const type = types[h.nodes[i + iType]];
    const k = `${type}:${type === 'string' || type === 'concatenated string' || type === 'sliced string' || type === 'number' ? '' : String(h.strings[h.nodes[i + iName]]).slice(0, 60)}`;
    const e = by.get(k) ?? { n: 0, b: 0 };
    e.n++;
    e.b += h.nodes[i + iSize];
    by.set(k, e);
  }
  return by;
};
let snapA = null;
await page.evaluate(() => window.__game.home.open());
await page.waitForTimeout(1500);
await sample('camp, start');
const tabs = async () => {
  for (const t of ['heroes', 'castle', 'recruit', 'spells', 'battle']) {
    await page.evaluate((t) => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__game.home.show(t); }, t);
    await page.waitForTimeout(1500);
  }
  await page.evaluate(() => { window.__game.home.openArmies(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__game.home.closeSub?.(); window.__game.home.openCodex(); });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { for (let i = 0; i < 3; i++) document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__game.home.show('battle'); });
  await page.waitForTimeout(1500);
};
await tabs();
await sample('camp, tabs seen');
let n = 0;
for (let run = 1; run <= RUNS; run++) {
  let waves = 0;
  let fresh = true;
  while (waves < WAVES) {
    if (fresh) {
      const party = [];
      while (party.length < 5) { const k = HEROES[Math.floor(rnd() * HEROES.length)]; if (!party.includes(k)) party.push(k); }
      await page.evaluate((o) => {
        const g = window.__game;
        for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
        g.closeResult?.();
        if (g.meta.eidolons) Object.assign(g.meta.eidolons, { horn: 1000, confirmed: true });
        const r = JSON.parse(JSON.stringify(g.run));
        Object.assign(r, { seed: o.seed, mode: { kind: 'army', army: o.army }, stage: o.stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: o.party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
        document.getElementById('home').hidden = true;
        g.startRun(r);
      }, SAME ? { party: HEROES.slice(0, 5), army: 'orcs', stage: 1, seed: 4242 } : { party, army: ARMIES[n % ARMIES.length], stage: 1 + ((n * 3) % 4), seed: 1000 + Math.floor(rnd() * 1e6) });
      n++;
      await page.waitForTimeout(300);
    }
    await page.evaluate(() => { window.__game.autoArrange(true); document.getElementById('bossCard')?.click(); });
    await page.waitForTimeout(600);
    await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); window.__game.speed = 2; });
    for (let i = 0; i < 300; i++) {
      await page.waitForTimeout(500);
      const phase = await page.evaluate(() => {
        const g = window.__game;
        const b = g.b;
        if (b.phase !== 'fight') return b.phase;
        document.getElementById('bossCard')?.click();
        for (const el of document.querySelectorAll('.omVeil .omPrimary')) el.click();
        for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
        if (b.t > 4000 && !g.eid.p) { const h = document.querySelector('.ehFight'); if (h && !h.hidden) h.click(); }
        return b.phase;
      });
      if (phase !== 'fight') break;
    }
    waves++;
    await page.evaluate(() => { window.__endB = window.__game.b; });
    let on = false;
    for (let i = 0; i < 60 && !on; i++) {
      await page.waitForTimeout(500);
      const at = await page.evaluate(() => {
        const g = window.__game;
        for (const el of document.querySelectorAll('.omVeil .omPrimary')) el.click();
        const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
        if (g.b !== window.__endB && g.b.phase === 'deploy' && !(window.__screens?.() ?? []).length && !g.homeUp) return 'next';
        for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
        const r = document.getElementById('result');
        if (vis(r)) {
          r.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          const next = document.getElementById('next');
          if (vis(next) && !g.passing) next.click();
        }
        return g.homeUp || ((g.run.over || g.run.cleared) && !vis(r)) ? 'over' : 'wait';
      });
      if (at === 'next') on = true;
      if (at === 'over') break;
    }
    fresh = !on;
    if (waves === 1 || waves === Math.ceil(WAVES / 2) || waves === WAVES) await sample(`run ${run}, wave ${waves}`);
  }
  // (back to the camp, as a player ends a run, and round the tabs)
  await page.evaluate(() => {
    const g = window.__game;
    for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
    g.closeResult?.();
    g.home.open();
  });
  await page.waitForTimeout(1500);
  await tabs();
  await sample(`camp after run ${run}`);
  if (args.includes('--snap') && run === 2) snapA = await snap();
  if (args.includes('--snap') && run === RUNS && snapA) {
    const b = await snap();
    const grew = [...b].map(([k, v]) => ({ k, n: v.n - (snapA.get(k)?.n ?? 0), b: v.b - (snapA.get(k)?.b ?? 0) })).sort((x, y) => y.b - x.b).slice(0, 30);
    console.log(`what grew on the heap from after run 2 to after run ${RUNS} (objects, kB):`);
    for (const g of grew) console.log(`  ${String(g.n).padStart(8)}  ${String(Math.round(g.b / 1024)).padStart(7)} kB  ${g.k}`);
  }
}
const pageErrs = await page.evaluate(() => window.__errs ?? []);
console.log('errors', errs.length + pageErrs.length, [...errs, ...pageErrs].slice(0, 4));
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(rows, null, 1));
await browser.close();
srv.server.close();
