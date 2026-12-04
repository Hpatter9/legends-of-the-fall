// MARCH-STUTTER (docs/notes/march-stutter.md): what each frame costs through the hand-over between two waves. The owner (the 0.708 Android
// app, a Galaxy S21): "the game gets slow once the heroes are walking to the next section but only after they get to their spot and the
// king zooms to behind them. it stutters a bit."
//
//   npm run web && node tools/march-stutter/measure.mjs [--cpu 6] [--waves 4] [--size 412x915] [--dpr 3] [--speed 2]
//                                                       [--army wildwood] [--stage 6] [--out out/march-stutter/<name>] [--profile] [--film]
//
// It plays an army's waves as film.mjs (tools/march-stays/) does, on a real clock with the CPU throttled as a phone's is, and from each
// wave's last foe to four seconds into the next deploy keeps EVERY frame: its length (requestAnimationFrame to requestAnimationFrame),
// where the hand-over was (the march, the party standing, the deploy and how long since it opened), the page's own work in it by name (the
// next board's build, the fighters made, the page laid out, the bench refreshed, the march's step, the king on the field, the drawing
// ...: each wrapped and timed, the time not in any of them counted as the browser's own: style, layout, paint, collecting garbage), the
// pictures handed to the graphics card in it (how many, how large, how long), and the browser's long tasks. It prints each hand-over's
// sums over the window that matters (from the party's arrival on its tiles to the deploy settled) and the march's for comparison, the
// longest frames with what ran in them, and writes every frame to <out>/frames.json and a graph of the frame times to <out>/graph.png.
// `--profile` takes a CPU profile across each window too (use a plain build, `node build.mjs --plain --out out/web-plain` and
// `ROOT=out/web-plain`, for the functions' names); `--film` keeps the browser's screencast of each hand-over as <out>/handover-<n>.webm.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromiumPath } from '../lib/browser.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 8751);
const root = process.env.ROOT ?? 'out/web';
const CPU = Number(opt('--cpu', '6'));
const WAVES = Number(opt('--waves', '4'));
const [W, H] = opt('--size', '412x915').split('x').map(Number);
const DPR = Number(opt('--dpr', '3'));
const SPEED = Number(opt('--speed', '2'));
const ARMY = opt('--army', 'wildwood');
const STAGE = Number(opt('--stage', '6'));
const OUT = opt('--out', 'out/march-stutter/run');
const PROFILE = args.includes('--profile');
const FILM = args.includes('--film');
/** How long into the deploy the window runs: the camera's ease, the king's disc gliding in, the bench and the runes up. */
const AFTER_MS = Number(opt('--after', '4000'));
mkdirSync(OUT, { recursive: true });

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const PINNED = chromiumPath();
const browser = await chromium.launch({ ...(PINNED ? { executablePath: PINNED } : {}), args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const OWNED = ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'paladin', 'kraken', 'lancer', 'reaper', 'druid'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));

const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, serviceWorkers: 'block', ...(FILM ? { recordVideo: { dir: `${OUT}/.video`, size: { width: W, height: H } } } : {}) });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message)));
await page.addInitScript(([owned, xp, speed]) => {
  if (sessionStorage.getItem('mst-set')) return;
  sessionStorage.setItem('mst-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood'], ultAuto: true, spellAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])) }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed, quips: false }));
}, [OWNED, xpAt(32), SPEED]);
// (the browser's long tasks, from the page's first moment)
await page.addInitScript(() => {
  const m = (window.__mst = { tasks: [] });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) m.tasks.push({ at: e.startTime, ms: e.duration }); }).observe({ entryTypes: ['longtask'] });
  } catch { /* (no long-task timing) */ }
});
const cdp = await ctx.newCDPSession(page);
await page.goto(`http://localhost:${PORT}/`, { timeout: 600000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 600000 });
await page.waitForTimeout(2000);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
await page.mouse.click(4, 4);

// (the recorder: every frame's length, where the hand-over was, and the page's own work in it by name. It only reads and times)
await page.evaluate(() => {
  const g = window.__game;
  const m = window.__mst;
  Object.assign(m, { on: false, frames: [], endB: null, deployAt: 0, cur: { work: {}, top: 0, tex: { n: 0, px: 0, ms: 0 }, big: [] }, depth: 0 });
  /** Wrap a method so its time is added to the frame's work under `label` (a call inside another wrapped one counts under both; only the
   *  outermost counts towards the frame's covered time). */
  const wrap = (obj, name, label) => {
    if (!obj || typeof obj[name] !== 'function') return;
    const real = obj[name];
    obj[name] = function (...a) {
      const t0 = performance.now();
      m.depth++;
      try {
        return real.apply(this, a);
      } finally {
        m.depth--;
        const dt = performance.now() - t0;
        m.cur.work[label] = (m.cur.work[label] ?? 0) + dt;
        if (m.depth === 0) m.cur.top += dt;
      }
    };
  };
  wrap(g, 'newBattle', 'newBattle (all of it)');
  wrap(g.boardView, 'build', 'the board built');
  wrap(g.boardView, 'prewarm', 'the next board prewarmed');
  wrap(g.boardView, 'layRim', 'the rim laid');
  wrap(g.life, 'build', 'the field\'s life built');
  wrap(g.life, 'frame', 'the field\'s life');
  wrap(g.life, 'step', 'the field\'s life');
  wrap(g, 'syncSprites', 'the fighters made/synced');
  wrap(g, 'syncChain', 'the road synced');
  wrap(g, 'layout', 'the page laid out');
  wrap(g, 'place', 'the camera placed');
  wrap(g, 'refresh', 'the page refreshed (bench, rows)');
  wrap(g, 'startIntro', 'the intro started');
  wrap(g, 'revealDestination', 'the destination revealed');
  wrap(g, 'showTheme', 'the theme shown');
  wrap(g, 'buildSpells', 'the spells built');
  wrap(g, 'placeSquad', 'the squad placed (sim)');
  wrap(g, 'queueTaunts', 'the taunts queued');
  wrap(g.chain, 'step', 'the march stepped');
  wrap(g.chain, 'finish', 'the march finished');
  wrap(g.chain, 'release', 'the standers released');
  wrap(g.chain, 'prewarm', 'the next section painted ahead');
  wrap(g.chain, 'begin', 'the march begun');
  wrap(g.kingField, 'frame', 'the king on the field');
  wrap(g.weather, 'set', 'the weather set');
  wrap(g.weather, 'resize', 'the weather resized');
  wrap(g.weather, 'frame', 'the weather');
  wrap(g.weather, 'step', 'the weather');
  wrap(g.runeFloat, 'tick', 'the runes\' row');
  wrap(g, 'orbitRunes', 'the runes\' orbits');
  wrap(g.fx, 'step', 'the effects');
  wrap(g, 'frame', 'the game\'s frame (all of it)');
  wrap(g.app.renderer, 'render', 'the drawing');
  // (the pictures handed to the graphics card)
  const gl = g.app.renderer.gl;
  if (gl) for (const name of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D']) {
    if (typeof gl[name] !== 'function') continue;
    const real = gl[name].bind(gl);
    gl[name] = (...a) => {
      const t0 = performance.now();
      const r = real(...a);
      const src = a[a.length - 1];
      const w = src?.width ?? src?.naturalWidth ?? (typeof a[3] === 'number' ? a[3] : 0);
      const h = src?.height ?? src?.naturalHeight ?? (typeof a[4] === 'number' ? a[4] : 0);
      const ms = performance.now() - t0;
      m.cur.tex.n++;
      m.cur.tex.px += w * h;
      m.cur.tex.ms += ms;
      if (w * h >= 250000 && m.cur.big.length < 6) m.cur.big.push(`${w}x${h}${src?.src ? ' ' + String(src.src).split('/').pop().slice(0, 40) : src?.constructor?.name ? ' ' + src.constructor.name : ''} ${ms.toFixed(1)}ms`);
      return r;
    };
  }
  let last = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    const dt = last ? now - last : 0;
    last = now;
    const c = m.cur;
    m.cur = { work: {}, top: 0, tex: { n: 0, px: 0, ms: 0 }, big: [] };
    if (!m.on) return;
    const b = g.b;
    const next = b !== m.endB;
    if (next && b.phase === 'deploy' && !m.deployAt) m.deployAt = now;
    const stage = next ? 'deploy' : g.chain.active ? 'march' : m.marched ? 'stand' : b.phase === 'fight' ? 'fight' : 'result';
    if (stage === 'march') m.marched = true;
    const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e5) / 10 : 0;
    m.frames.push({ t: Math.round(now), dt: Math.round(dt * 10) / 10, stage, since: m.deployAt ? Math.round(now - m.deployAt) : null, work: Object.fromEntries(Object.entries(c.work).map(([k, v]) => [k, Math.round(v * 10) / 10])), top: Math.round(c.top * 10) / 10, tex: { n: c.tex.n, mpx: Math.round(c.tex.px / 1e4) / 100, ms: Math.round(c.tex.ms * 10) / 10 }, big: c.big, heap });
  };
  requestAnimationFrame(loop);
});
// (the fights themselves run unthrottled, so a run takes minutes, not hours: the CPU is slowed from each wave's last foe to the window's end)
const throttle = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate });
if (PROFILE) {
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
}

await page.evaluate(([party, army, stage]) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
}, [OWNED.slice(0, 5), ARMY, STAGE]);
await page.waitForTimeout(3000);

/** The functions with the most time of their own in a profile, and the page's functions by the time in and under them. */
function tops(profile, n = 16) {
  const self = new Map();
  const under = new Map();
  const byId = new Map(profile.nodes.map((x) => [x.id, x]));
  const parent = new Map();
  for (const x of profile.nodes) for (const c of x.children ?? []) parent.set(c, x.id);
  const dts = profile.timeDeltas ?? [];
  profile.samples.forEach((id, i) => {
    const f = byId.get(id).callFrame;
    const dt = (dts[i] ?? 0) / 1000;
    const name = f.functionName || '(anonymous)';
    if (name === '(idle)' || name === '(program)') return;
    const key = `${name}${f.url ? ` ${f.url.split('/').pop()}:${f.lineNumber + 1}` : ''}`;
    self.set(key, (self.get(key) ?? 0) + dt);
    const seen = new Set();
    for (let at = parent.get(id); at !== undefined; at = parent.get(at)) {
      const cf = byId.get(at).callFrame;
      const nm = cf.functionName;
      if (!nm || nm === '(root)' || seen.has(nm) || !cf.url) continue;
      seen.add(nm);
      under.set(nm, (under.get(nm) ?? 0) + dt);
    }
  });
  const fmt = (mp) => [...mp].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${String(Math.round(v)).padStart(6)} ms  ${k}`);
  return { self: fmt(self), under: fmt(under) };
}

const sum = (xs) => xs.reduce((a, x) => a + x, 0);
const pct = (xs, p) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };
/** A window's sums: frames, the mean and 95th frame, how many over 33 and 50 ms, the worst, and the jank (the time past 16.7 ms a frame). */
const statsOf = (fs) => {
  const d = fs.map((f) => f.dt).filter((x) => x > 0);
  return { frames: d.length, ms: Math.round(sum(d)), mean: +(sum(d) / Math.max(1, d.length)).toFixed(1), p95: Math.round(pct(d, 95)), over33: d.filter((x) => x > 33.4).length, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, worst: Math.round(Math.max(0, ...d)), jank: Math.round(sum(d.map((x) => Math.max(0, x - 16.7)))) };
};
const workOf = (fs) => {
  const w = {};
  for (const f of fs) for (const [k, v] of Object.entries(f.work)) w[k] = (w[k] ?? 0) + v;
  return Object.fromEntries(Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v)]));
};

const rows = [];
for (let wave = 1; wave <= WAVES; wave++) {
  await page.evaluate(() => { for (const el of document.querySelectorAll('button')) if (el.offsetParent !== null && /^(Leave|Continue)/.test(el.textContent ?? '')) el.click(); });
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__game.autoArrange(true));
  await page.waitForTimeout(1200);
  await page.evaluate((speed) => { document.getElementById('bossCard')?.click(); if (window.__game.b.phase === 'deploy') document.getElementById('fight').click(); window.__game.setSpeed?.(speed); }, SPEED);
  // (the fight: the window opens as its last foe is down to one)
  const began = Date.now();
  let slowed = false;
  let phase = 'fight';
  while (Date.now() - began < 300000) {
    phase = await page.evaluate(() => {
      const g = window.__game;
      const b = g.b;
      const m = window.__mst;
      document.getElementById('bossCard')?.click();
      if (!m.on && (b.phase !== 'fight' || b.units.filter((u) => u.side === 'foe' && u.alive).length <= 1)) Object.assign(m, { on: true, frames: [], endB: b, deployAt: 0, marched: false });
      if (b.phase !== 'fight' && b.phase !== 'deploy') { m.endB = b; m.land = b.board.area; }
      if (g.run.event) g.run.event = undefined;
      return b.phase;
    });
    if (phase !== 'fight') break;
    if (!slowed && (await page.evaluate(() => window.__mst.on))) { slowed = true; await throttle(CPU); }
    await page.waitForTimeout(100);
  }
  if (!slowed) await throttle(CPU);
  if (phase !== 'won') { console.log(`wave ${wave}: the fight ended ${phase}: no hand-over to measure`); break; }
  if (PROFILE) await cdp.send('Profiler.start');
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const st = await page.evaluate(() => { const g = window.__game; const m = window.__mst; if (g.run.event) g.run.event = undefined; return { deployAt: m.deployAt, now: performance.now() }; });
    if (st.deployAt && st.now - st.deployAt > AFTER_MS) break;
    await page.waitForTimeout(100);
  }
  const prof = PROFILE ? (await cdp.send('Profiler.stop')).profile : null;
  await throttle(1);
  const { frames, land, tasks } = await page.evaluate(() => {
    const m = window.__mst;
    m.on = false;
    const f = m.frames;
    m.frames = [];
    const from = f.length ? f[0].t : 0;
    const tasks = m.tasks.filter((t) => t.at >= from).map((t) => ({ at: Math.round(t.at), ms: Math.round(t.ms) }));
    m.tasks = [];
    return { frames: f, land: m.land, tasks };
  });
  // (the window that matters: from the party's arrival on its tiles (the march's last frame) to AFTER_MS into the deploy)
  const lastMarch = frames.map((f) => f.stage).lastIndexOf('march');
  const arrive = lastMarch >= 0 ? lastMarch + 1 : frames.findIndex((f) => f.stage === 'deploy');
  const win = frames.slice(Math.max(0, arrive));
  const march = frames.filter((f) => f.stage === 'march');
  const deployIdx = frames.findIndex((f) => f.stage === 'deploy');
  const standMs = deployIdx >= 0 && arrive >= 0 ? frames[deployIdx].t - frames[Math.min(arrive, deployIdx)].t : 0;
  const st = statsOf(win);
  const ms = statsOf(march);
  const longest = [...win].sort((a, b) => b.dt - a.dt).slice(0, 6).map((f) => ({ dt: f.dt, stage: f.stage, since: f.since, top: f.top, other: Math.round(f.dt - f.top), work: Object.fromEntries(Object.entries(f.work).filter(([k, v]) => v >= 2 && !/all of it/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 6)), tex: f.tex, big: f.big }));
  const winTasks = tasks.filter((t) => win.length && t.at >= win[0].t - 50);
  const row = { wave, land, standMs, window: st, march: ms, work: workOf(win), tex: { n: sum(win.map((f) => f.tex.n)), mpx: +sum(win.map((f) => f.tex.mpx)).toFixed(2), ms: Math.round(sum(win.map((f) => f.tex.ms))) }, tasks: winTasks.map((t) => t.ms), heap: win.length ? [win[0].heap, Math.max(...win.map((f) => f.heap)), win[win.length - 1].heap] : null, longest };
  rows.push(row);
  writeFileSync(`${OUT}/frames-${wave}.json`, JSON.stringify({ wave, land, frames }, null, 0));
  console.log(`\n== hand-over ${wave} > ${wave + 1} (${land}): stood ${standMs} ms on the tiles before the deploy opened`);
  console.log(`   the march:      ${ms.frames} frames, mean ${ms.mean} ms, p95 ${ms.p95}, over 33 ms ${ms.over33}, over 50 ${ms.over50}, worst ${ms.worst}, jank ${ms.jank} ms`);
  console.log(`   arrival to +${AFTER_MS / 1000} s: ${st.frames} frames, mean ${st.mean} ms, p95 ${st.p95}, over 33 ms ${st.over33}, over 50 ${st.over50}, over 100 ${st.over100}, worst ${st.worst}, jank ${st.jank} ms; long tasks ${winTasks.length ? winTasks.map((t) => t.ms).join(', ') + ' ms' : 'none'}`);
  console.log(`   pictures to the graphics card: ${row.tex.n} (${row.tex.mpx} M px, ${row.tex.ms} ms); heap ${row.heap?.join(' > ')} MB`);
  console.log(`   the page's work in the window (ms, inclusive): ${Object.entries(row.work).slice(0, 14).map(([k, v]) => `${k} ${v}`).join('; ')}`);
  for (const l of longest) console.log(`   ${String(Math.round(l.dt)).padStart(5)} ms frame (${l.stage}${l.since !== null ? ` +${l.since}` : ''}): named ${l.top} ms, the browser's own ${l.other} ms; ${Object.entries(l.work).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')}${l.tex.n ? `; ${l.tex.n} pictures ${l.tex.mpx} Mpx ${l.tex.ms} ms${l.big.length ? ` [${l.big.join('; ')}]` : ''}` : ''}`);
  if (prof) {
    const tp = tops(prof);
    writeFileSync(`${OUT}/profile-${wave}.cpuprofile`, JSON.stringify(prof));
    console.log('   -- the profile, time of their own:');
    for (const l of tp.self) console.log(`   ${l}`);
    console.log('   -- the page\'s functions, in and under:');
    for (const l of tp.under) console.log(`   ${l}`);
  }
  await page.waitForTimeout(400);
}
writeFileSync(`${OUT}/summary.json`, JSON.stringify({ size: `${W}x${H}`, dpr: DPR, cpu: CPU, speed: SPEED, root, rows }, null, 1));
const all = rows.map((r) => r.window);
console.log(`\n${rows.length} hand-overs at ${W}x${H} x${DPR}, CPU x${CPU}, speed x${SPEED} (${root}): arrival to +${AFTER_MS / 1000} s, frames over 33 ms ${sum(all.map((s) => s.over33))}, over 50 ${sum(all.map((s) => s.over50))}, over 100 ${sum(all.map((s) => s.over100))}, worst ${Math.max(0, ...all.map((s) => s.worst))} ms, jank ${sum(all.map((s) => s.jank))} ms; page errors ${errs.length}`);
for (const e of errs.slice(0, 5)) console.log(`  ${e}`);

// (the graph: each hand-over's frame times from its arrival, the deploy's opening marked)
const graph = await browser.newPage({ viewport: { width: 1000, height: 220 * rows.length + 40 } });
const svgs = rows.map((r) => {
  const { frames } = JSON.parse(readFileSync(`${OUT}/frames-${r.wave}.json`, 'utf8'));
  const lastMarch = frames.map((f) => f.stage).lastIndexOf('march');
  const from = Math.max(0, lastMarch - 30);
  const fs = frames.slice(from);
  const t0 = fs.length ? fs[0].t : 0;
  const span = fs.length ? fs[fs.length - 1].t - t0 : 1;
  const X = (t) => 50 + ((t - t0) / span) * 920;
  const Y = (ms) => 190 - Math.min(ms, 200) * 0.9;
  const bars = fs.map((f) => `<rect x="${X(f.t - f.dt).toFixed(1)}" y="${Y(f.dt).toFixed(1)}" width="${Math.max(1, X(f.t) - X(f.t - f.dt) - 0.5).toFixed(1)}" height="${(190 - Y(f.dt)).toFixed(1)}" fill="${f.stage === 'march' ? '#6b8fbf' : f.stage === 'stand' ? '#c9a54a' : f.dt > 50 ? '#e0533d' : f.dt > 33.4 ? '#e8a13a' : '#5fae6a'}"/>`).join('');
  const dep = fs.find((f) => f.stage === 'deploy');
  const marks = [16.7, 33.3, 50, 100].map((v) => `<line x1="50" x2="970" y1="${Y(v)}" y2="${Y(v)}" stroke="#555" stroke-dasharray="3 3"/><text x="44" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join('');
  return `<svg width="1000" height="215" font-family="sans-serif" font-size="10" fill="#ccc"><text x="50" y="14" font-size="12">hand-over ${r.wave} > ${r.wave + 1} (${r.land}): arrival to +${AFTER_MS / 1000} s, ${r.window.frames} frames, over 33 ms ${r.window.over33}, over 50 ${r.window.over50}, worst ${r.window.worst} ms, jank ${r.window.jank} ms</text>${marks}${bars}${dep ? `<line x1="${X(dep.t)}" x2="${X(dep.t)}" y1="20" y2="190" stroke="#fff"/><text x="${X(dep.t) + 3}" y="28">deploy</text>` : ''}<text x="50" y="205">${(span / 1000).toFixed(1)} s shown · blue the march, gold standing, then the deploy: green under 33 ms, amber over, red over 50</text></svg>`;
}).join('');
await graph.setContent(`<body style="margin:0;background:#16181c;padding:10px">${`<div style="color:#eee;font:13px sans-serif;margin:0 0 6px 50px">${W}x${H} x${DPR}, CPU x${CPU} · ${root}</div>`}${svgs}</body>`);
await graph.screenshot({ path: `${OUT}/graph.png`, fullPage: true });
await graph.close();
const video = page.video();
await ctx.close();
if (FILM && video) {
  const src = await video.path();
  try {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '40', '-an', `${OUT}/run.webm`]);
  } catch { /* (the raw film kept below) */ }
  if (!existsSync(`${OUT}/run.webm`)) writeFileSync(`${OUT}/run.webm`, readFileSync(src));
  for (const f of readdirSync(`${OUT}/.video`)) rmSync(`${OUT}/.video/${f}`);
}
await browser.close();
srv.close();
