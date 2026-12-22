// EIDOLON-RESTAGE: what a film call costs where its film hands over to the board, and what it holds. In a real fight on a throttled page, the
// horn blown again and again for one Eidolon, its call told by its film (whatever `CALL_STYLE` says): the page's own work in the strike's
// frame and the two after it, by name, the middle of the runs; the longest frame's work from the strike to a second on; and the memory
// before the call, half way through its film, and some seconds after it: the browser's own processes, the pictures on the graphics card, the
// films' players alive and the pictures kept of them.
//   npm run web && node tools/eidolon-restage/join.mjs [--pick askel] [--runs 5] [--cpu 4] [--short] [--style film] [--shots <dir>]
//   --end: the strike ends the wave (the page behind it settles too); else its foes outlive it.
//   ROOT=<another build> for the "before"; ROOT=out/web-plain with --profile names the functions inside the strike's frame and the cut's.
import { readFileSync, mkdirSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch, opt, args, mid } from '../fix-speed/lib.mjs';
const PICK = opt('--pick', 'askel'), RUNS = Number(opt('--runs', 5)), CPU = Number(opt('--cpu', 4)), SHORT = args.includes('--short'), STYLE = opt('--style', 'film'), PROFILE = args.includes('--profile'), SHOTS = opt('--shots', '');
const END = args.includes('--end');
const srv = serve();
const browser = await launch();
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const sys = await browser.newBrowserCDPSession();
const pss = async () => {
  const { processInfo } = await sys.send('SystemInfo.getProcessInfo');
  const of = (re) => Math.round(processInfo.filter((p) => re.test(p.type)).reduce((n, p) => n + Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${p.id}/smaps_rollup`, 'utf8'))?.[1] ?? 0), 0) / 1024);
  return { page: of(/renderer/i), card: of(/GPU/i) };
};
await page.addInitScript(([owned, xp, id, short, parts]) => {
  window.__work = [];
  // (the shaders built while a call has the screen: there should be none)
  window.__late = [];
  { const P = WebGL2RenderingContext.prototype, f = P.linkProgram; P.linkProgram = function (p) { const e = window.__game?.eid?.p; if (e) window.__late.push(Math.round(e.t - e.m.STRIKE)); return f.call(this, p); }; }
  let cur = null;
  window.__named = (o, k, name) => {
    const f = o[k];
    if (typeof f !== 'function') return;
    o[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { if (cur) cur.by[name] = (cur.by[name] ?? 0) + performance.now() - t; } };
  };
  const raf = window.requestAnimationFrame.bind(window);
  let stamp = 0;
  window.requestAnimationFrame = (f) => raf((t) => {
    if (t !== stamp) { stamp = t; const e = window.__game?.eid; cur = { t, start: performance.now(), ms: 0, clock: e?.p ? e.p.t : -1, blown: !!e?.p?.blown, by: {} }; window.__work.push(cur); if (window.__work.length > 3000) window.__work.shift(); }
    const s = performance.now();
    f(t);
    cur.ms += performance.now() - s;
    const e = window.__game?.eid;
    cur.blownAfter = !!e?.p?.blown;
  });
  const vids = (window.__vids = new Set());
  const make = document.createElement.bind(document);
  document.createElement = (n, ...a) => { const el = make(n, ...a); if (String(n).toLowerCase() === 'video') vids.add(new WeakRef(el)); return el; };
  if (sessionStorage.getItem('j')) return;
  sessionStorage.setItem('j', '1');
  localStorage.clear();
  const castle = { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 };
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), eidolons: { horn: 1000, bound: [id], chosen: id, confirmed: true, ...(short ? { seen: [id] } : {}) } }, parts)));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, music: 0, effects: 0, ...(short ? { eidolonFull: false } : { eidolonFull: true }) }));
}, [PARTY, xpAt(40), PICK, SHORT, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 120000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading') && (window.__sheets?.().behind ?? 0) === 0, null, { timeout: 120000 });
await page.evaluate(([s, id]) => { window.__game.eid.style = s; return s === 'film' && window.__game.eid.warmShadow(id); }, [STYLE, PICK]);
/** A new fight: the horn answers once in each. */
const fight = async (seed) => {
await page.evaluate(([party, seed, stage]) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed, mode: { kind: 'army', army: 'orcs' }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  window.__wasB = g.b;
  Object.assign(g.meta.eidolons, { horn: 1000, confirmed: true });
  g.home.go(() => g.startRun(r));
}, [PARTY, seed, END ? 6 : 15]);
await page.waitForFunction(() => window.__game.b !== window.__wasB && window.__game.b?.phase === 'deploy' && !window.__game.homeUp, null, { timeout: 60000 });
await page.evaluate(() => window.__game.autoArrange(true));
await page.waitForTimeout(4000);
await page.evaluate(() => {
  const g = window.__game;
  document.getElementById('fight').click();
  // (the work by name)
  if (window.__namedAll) return;
  window.__namedAll = true;
  for (const [k, n] of [['startBlow', 'the blow made'], ['dropFilm', 'the film put away'], ['stepBlow', 'the blow stepped'], ['frame', 'the call (all of it)'], ['release', 'the strike let go'], ['land', 'the strike landed']]) window.__named(g.eid, k, n);
  for (const [k, n] of [['refresh', 'the page refreshed'], ['syncSprites', 'the fighters synced'], ['noteFoesDown', 'the fallen counted'], ['frame', "the game's frame"]]) window.__named(g, k, n);
  window.__named(g.app.renderer, 'render', 'the drawing');
});
for (let i = 0; i < 40; i++) { const up = await page.evaluate(() => { document.getElementById('bossCard')?.click(); [...document.querySelectorAll('button')].find((x) => /^Skip$/.test((x.textContent ?? '').trim()) && x.offsetParent)?.click(); return window.__game.sceneHold > 0; }); if (!up && i > 6) break; await page.waitForTimeout(250); }
await page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 1500, null, { timeout: 60000 });
};
const cdp = await ctx.newCDPSession(page);
const held = async () => { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); return { ...(await page.evaluate(() => {
  let card = 0, n = 0;
  for (const s of window.__game.app.renderer.texture.managedTextures) if (s && !s.destroyed) { card += s.pixelWidth * s.pixelHeight * 4; n++; }
  const live = [...window.__vids].map((r) => r.deref()).filter((v) => v && v.src);
  let kept = 0;
  for (const c of window.__game.eid.lasts?.values() ?? []) kept += c.width * c.height * 4;
  return { cardMB: +(card / 1048576).toFixed(1), textures: n, players: live.length, lastsMB: +(kept / 1048576).toFixed(1) };
})), MB: await pss() }; };
await page.evaluate((e) => { window.__end = e; window.__loaf = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__loaf.push([e.startTime, e.duration]); }).observe({ type: 'long-animation-frame' }); } catch { /* none */ } }, END);
const rows = [];
if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); }
for (let i = 0; i < RUNS; i++) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await fight(4242 + i);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.evaluate(() => { const g = window.__game; for (const u of g.b.units) { u.maxHp *= 50; u.hp = window.__end && u.side === 'foe' ? 1 : u.maxHp; } document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__work.length = 0; });
  await page.waitForTimeout(600);
  const before = i === 0 || i === RUNS - 1 ? await held() : null;
  await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.querySelector('.ehFight')?.click(); });
  await page.waitForTimeout(700);
  await page.evaluate((id) => document.querySelector(`.hfNode[data-id='${id}']`)?.click(), PICK);
  await page.waitForFunction(() => !!window.__game.eid.p, null, { timeout: 15000 });
  const strike = await page.evaluate(() => window.__game.eid.p.m.STRIKE);
  await page.waitForFunction((at) => !window.__game.eid.p || window.__game.eid.p.t > at, strike * 0.5, { timeout: 30000, polling: 30 });
  const during = i === 0 || i === RUNS - 1 ? await held() : null;
  await page.waitForFunction((at) => !window.__game.eid.p || window.__game.eid.p.t > at, strike - 350, { timeout: 30000, polling: 16 });
  if (PROFILE) { await cdp.send('Profiler.start'); }
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); for (const at of [120, 500, 1200]) { await page.waitForFunction((x) => !window.__game.eid.p || window.__game.eid.p.t > x, strike + at, { polling: 10 }); await page.screenshot({ path: `${SHOTS}/${PICK}-${i}-${at}.png` }); } }
  await page.waitForFunction((at) => !window.__game.eid.p || window.__game.eid.p.t > at, strike + 1000, { timeout: 30000, polling: 30 });
  const prof = PROFILE ? (await cdp.send('Profiler.stop')).profile : null;
  const w = await page.evaluate((at) => {
    const f = window.__work.filter((x) => x.clock >= 0);
    const k = f.findIndex((x) => x.blownAfter);
    // (the strike's frame is the one before the cut's, or the cut's own when both fall in one)
    const near = f.slice(Math.max(0, k - 2), k + 2);
    const say = (x) => ({ clock: Math.round(x.clock), start: x.start, ms: +x.ms.toFixed(1), by: Object.fromEntries(Object.entries(x.by).map(([a, b]) => [a, +b.toFixed(1)]).filter((e) => e[1] >= 1)) });
    const long = f.slice(Math.max(0, k - 3)).reduce((a, x) => (x.ms > a.ms ? x : a));
    return { cut: say(f[k]), near: near.map(say), join: +near.slice(1, 3).reduce((a, x) => a + x.ms, 0).toFixed(1), long: say(long), other: mid(f.slice(k + 3).map((x) => x.ms)), phase: window.__game.b.phase, whole: Math.round(Math.max(0, ...window.__loaf.filter((x) => x[0] + x[1] > f[k - 1].start - 20 && x[0] < f[k + 1].start).map((x) => x[1]))), over50: Math.round(f.slice(k - 1).reduce((a, x) => a + Math.max(0, x.ms - 50), 0)) };
    function mid(a) { return +[...a].sort((x, y) => x - y)[Math.floor(a.length / 2)].toFixed(1); }
  }, strike);
  rows.push(w);
  console.log(`run ${i + 1}: strike and cut ${w.join} ms, the longest frame's work ${w.long.ms} ms at ${w.long.clock - strike} ms from the strike, an ordinary frame of the blow ${w.other} ms`);
  console.log('   ', w.near.map((x) => `${x.clock - strike}: ${x.ms}`).join(' | '), JSON.stringify(w.long.by));
  if (prof) {
    const node = new Map(prof.nodes.map((n) => [n.id, n]));
    const up = new Map();
    for (const n of prof.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    // (the two clocks lined up on the work itself: the shift at which the most of the profile's busy samples fall in the frames' work)
    const spans = await page.evaluate(() => window.__work.map((x) => [x.start, x.start + x.ms]));
    const busy = [];
    let at = prof.startTime;
    prof.samples.forEach((s, j) => { at += prof.timeDeltas[j]; const f = node.get(s).callFrame.functionName; if (!/^\((idle|program|root)\)$/.test(f)) busy.push([at / 1000, s, (prof.timeDeltas[j + 1] ?? 0) / 1000]); });
    const inSpan = (t) => spans.some(([a, b]) => t >= a && t <= b);
    const end = (await page.evaluate(() => performance.now())) - prof.endTime / 1000;
    let shift = end, best = -1;
    for (let d = end - 1500; d <= end + 200; d += 2) { let n = 0; for (let q = 0; q < busy.length; q += 7) if (inSpan(busy[q][0] + d)) n++; if (n > best) { best = n; shift = d; } }
    const total = {}, self = {};
    for (const [bt, s, d] of busy) {
      const t = bt + shift;
      if (!w.near.slice(1, 3).some((x) => t >= x.start && t <= x.start + x.ms)) continue;
      const name = (n) => `${n.callFrame.functionName || '?'}:${n.callFrame.lineNumber}`;
      self[name(node.get(s))] = (self[name(node.get(s))] ?? 0) + d;
      const seen = new Set();
      for (let x = s; x !== undefined; x = up.get(x)) { const k = name(node.get(x)); if (!seen.has(k)) { seen.add(k); total[k] = (total[k] ?? 0) + d; } }
    }
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
    console.log('    under: ' + top(total, 34));
    console.log('    in: ' + top(self, 16));
  }
  await page.waitForFunction(() => !window.__game.eid.p, null, { timeout: 30000 });
  await page.waitForTimeout(before ? 5000 : 1500);
  if (before) console.log(`    memory, before ${JSON.stringify(before)}\n            during ${JSON.stringify(during)}\n            after  ${JSON.stringify(await held())}`);
}
console.log(`MIDDLE ${PICK}${SHORT ? ' short' : ''}: strike and cut ${mid(rows.map((r) => r.join))} ms, longest ${mid(rows.map((r) => r.long.ms))} ms, ordinary ${mid(rows.map((r) => r.other))} ms, the longest whole frame there ${mid(rows.map((r) => r.whole))} ms, work past 50 ms a frame from the strike on ${mid(rows.map((r) => r.over50))} ms (${rows.map((r) => r.phase).join(' ')}); shaders built during a call at [${(await page.evaluate(() => window.__late)).join(', ')}] ms from the strike; page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
await browser.close();
srv.server.close();
