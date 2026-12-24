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
// (IPHONE-MEMORY: UA=iphone plays as an iPhone's Safari says it is, so the game takes its paths for a device short of memory)
const IPHONE_UA = process.env.UA === 'iphone' ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' } : {};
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
/** Every tutorial seen (as `combat-king/cost.mjs` has them), so none pauses a fight it would open on. */
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));

const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, serviceWorkers: 'block', ...IPHONE_UA, ...(FILM ? { recordVideo: { dir: `${OUT}/.video`, size: { width: W, height: H } } } : {}) });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message)));
await page.addInitScript(([owned, xp, speed, tutorials]) => {
  if (sessionStorage.getItem('mst-set')) return;
  sessionStorage.setItem('mst-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood'], ultAuto: true, spellAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), tutorials, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'] }));
  localStorage.setItem('lotf-tips-off', '1');
  // (IPHONE-SAVES' one-time Add to Home Screen tip, which an iPhone's user agent (UA=iphone) brings up, marked seen)
  localStorage.setItem('legends.homeTip', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed, quips: false }));
}, [OWNED, xpAt(32), SPEED, TUTORIALS]);
// (the browser's long tasks, from the page's first moment)
await page.addInitScript(() => {
  const m = (window.__mst = { tasks: [], loaf: [] });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) m.tasks.push({ at: e.startTime, ms: e.duration }); }).observe({ entryTypes: ['longtask'] });
  } catch { /* (no long-task timing) */ }
  // (the browser's long animation frames: the main thread's whole frame of 50 ms or more, its script by source, its style and layout)
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) m.loaf.push({ at: e.startTime, ms: e.duration, block: e.blockingDuration, render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0, style: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0, scripts: (e.scripts ?? []).map((x) => ({ ms: Math.round(x.duration), what: `${x.invoker ?? ''}${x.sourceFunctionName ? ' ' + x.sourceFunctionName : ''}`.slice(0, 80), forced: Math.round(x.forcedStyleAndLayoutDuration ?? 0) })).filter((x) => x.ms >= 5) });
    }).observe({ type: 'long-animation-frame', buffered: true });
  } catch { /* (no long-animation-frame timing) */ }
});
const cdp = await ctx.newCDPSession(page);
const say = (x) => { if (args.includes('--debug')) console.log(`[${new Date().toISOString().slice(11, 19)}] ${x}`); };
say('loading');
await page.goto(`http://localhost:${PORT}/`, { timeout: 600000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 600000 });
await page.waitForTimeout(2000);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
await page.mouse.click(4, 4);
say('loaded');

if (args.includes('--check-board')) await page.evaluate(() => (window.__checkBoard = true));
// (the recorder: every frame's length, where the hand-over was, and the page's own work in it by name. It only reads and times)
await page.evaluate(() => {
  const g = window.__game;
  const m = window.__mst;
  Object.assign(m, { on: false, frames: [], endB: null, deployAt: 0, cur: { work: {}, top: 0, tex: { n: 0, px: 0, ms: 0 }, big: [], tick: 0 }, depth: 0 });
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
  wrap(g.boardView, 'pump', 'the board pumped (bakes, painting ahead)');
  wrap(g.boardView, 'pumpWarm', 'the next board painted ahead');
  wrap(g.boardView, 'retire', 'the old section retired');
  wrap(g.boardView, 'stepRetire', 'the old section\'s picture, a slice');
  wrap(g.boardView, 'drawRetire', 'the old section drawn, a part');
  wrap(g.boardView, 'endRetire', 'the old section\'s picture taken in');
  wrap(g.boardView, 'emptyBin', 'the bin emptied');
  wrap(g.boardView, 'bake', 'a section baked whole');
  // (MARCH-STUTTER 2: how each deploy's board was come by (taken from what was made ahead, or made), and with `--check-board`, a board
  // taken checked against the same board made afresh, pixel for pixel, in the moment it is taken (before anything on it has moved))
  {
    const bv = g.boardView;
    const real = bv.build;
    const CHECK = window.__checkBoard;
    bv.build = function (b, look = {}, rot = 0, keepOld = false) {
      const r = real.call(this, b, look, rot, keepOld);
      if (!keepOld) {
        (m.builds ??= []).push(bv.lastBuild);
        if (CHECK && bv.lastBuild === 'taken') {
          try {
            const { Container } = window.__pixi ?? {};
            const C = Container ?? bv.root.constructor;
            const shot = (tiles) => {
              const c = new C();
              c.sortableChildren = true;
              const back = tiles.map((t) => [t, t.parent]);
              c.addChild(...tiles);
              const tex = g.app.renderer.generateTexture({ target: c, resolution: 1 });
              const px = g.app.renderer.extract.pixels(tex);
              tex.destroy(true);
              for (const [t, p] of back) if (p) p.addChild(t);
              c.destroy();
              return px;
            };
            const a = shot(bv.built.tiles);
            const fresh = bv.section(b, look, { rot, ou: 0, ov: 0, w: b.w, d: b.d });
            const bb = shot(fresh.tiles);
            for (const t of fresh.tiles) t.destroy({ children: true });
            for (const x of fresh.tex) x.release();
            let diff = 0;
            const n = Math.min(a.pixels.length, bb.pixels.length);
            for (let i = 0; i < n; i++) if (a.pixels[i] !== bb.pixels[i]) diff++;
            (m.boardChecks ??= []).push(`taken ${a.width}x${a.height}, made afresh ${bb.width}x${bb.height}: ${diff} of ${n} channel values differ`);
          } catch (err) {
            (m.boardChecks ??= []).push(`the check faulted: ${err}`);
          }
        }
      }
      return r;
    };
  }
  // (which section a whole bake was, against the road, and whether a retire was going on)
  {
    const bv = g.boardView;
    const real = bv.bake;
    bv.bake = function (sc) {
      const c = g.run && window.__chainOf ? null : null;
      (m.bakes ??= []).push({ t: Math.round(performance.now()), w: sc.board.w, d: sc.board.d, area: sc.board.area, ou: sc.ou, ov: sc.ov, retiring: !!bv.retiring, same: bv.retiring?.scene.board === sc.board, baked: bv.baked.size, wanted: bv.scenesWanted.length, inWanted: bv.scenesWanted.findIndex((x) => x.board === sc.board), stage: g.run.stage });
      return real.call(this, sc);
    };
  }
  wrap(g.boardView, 'step', 'the board\'s living land');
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
  // (the frame's whole script on the main thread: Pixi's ticker, which runs the game's frame and its drawing; the graphics card's own work
  // (here a software one, far slower than a phone's) is not in it)
  {
    const tk = g.app.ticker;
    const real = tk.update.bind(tk);
    tk.update = (...a) => { const t0 = performance.now(); try { return real(...a); } finally { m.cur.tick = (m.cur.tick ?? 0) + performance.now() - t0; } };
  }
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
    m.cur = { work: {}, top: 0, tex: { n: 0, px: 0, ms: 0 }, big: [], tick: 0 };
    if (!m.on) return;
    const b = g.b;
    const next = b !== m.endB;
    if (next && b.phase === 'deploy' && !m.deployAt) m.deployAt = now;
    const stage = next ? 'deploy' : g.chain.active ? 'march' : m.marched ? 'stand' : b.phase === 'fight' ? 'fight' : 'result';
    if (stage === 'march') m.marched = true;
    const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e5) / 10 : 0;
    m.frames.push({ t: Math.round(now), dt: Math.round(dt * 10) / 10, tick: Math.round((c.tick ?? 0) * 10) / 10, stage, since: m.deployAt ? Math.round(now - m.deployAt) : null, work: Object.fromEntries(Object.entries(c.work).map(([k, v]) => [k, Math.round(v * 10) / 10])), top: Math.round(c.top * 10) / 10, tex: { n: c.tex.n, mpx: Math.round(c.tex.px / 1e4) / 100, ms: Math.round(c.tex.ms * 10) / 10 }, big: c.big, heap });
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
  // (WAVE-START: and the camp's own drawing stopped, as the game does when it is left: it ran on under every frame measured)
  g.home.camp?.stop();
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
/** A window's sums of the main thread's script a frame (`tick`): frames, the mean and 95th, how many over 16.7, 33 and 50 ms, the worst, and
 *  the time past a 60 Hz frame's budget; and the frames' own spacing (`dt`), which here is set by the software graphics card. */
const statsOf = (fs) => {
  const d = fs.map((f) => f.tick ?? 0);
  const gaps = fs.map((f) => f.dt).filter((x) => x > 0);
  return { frames: d.length, ms: Math.round(sum(d)), mean: +(sum(d) / Math.max(1, d.length)).toFixed(1), p95: Math.round(pct(d, 95)), over16: d.filter((x) => x > 16.7).length, over33: d.filter((x) => x > 33.4).length, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, worst: Math.round(Math.max(0, ...d)), jank: Math.round(sum(d.map((x) => Math.max(0, x - 16.7)))), dtMean: Math.round(sum(gaps) / Math.max(1, gaps.length)), dtWorst: Math.round(Math.max(0, ...gaps)) };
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
  say(`wave ${wave}: arranging`);
  await page.evaluate(() => window.__game.autoArrange(true));
  await page.waitForTimeout(1200);
  say(`wave ${wave}: fight`);
  await page.evaluate((speed) => { document.getElementById('bossCard')?.click(); if (window.__game.b.phase === 'deploy') document.getElementById('fight').click(); window.__game.setSpeed?.(speed); }, SPEED);
  // (the fight: the window opens as its last foe is down to one)
  const began = Date.now();
  let slowed = false;
  let polls = 0;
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
    if (args.includes('--debug') && ++polls % 60 === 1) console.log(await page.evaluate(() => { const g = window.__game; const b = g.b; return JSON.stringify({ phase: b.phase, t: b.t, foes: b.units.filter((u) => u.side === 'foe' && u.alive).length, heroes: b.units.filter((u) => u.side === 'hero' && u.alive).length, paused: g.paused, intro: !!g.intro, hold: g.sceneHold, fps: Math.round(g.app.ticker.FPS) }); }));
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
  const { frames, land, tasks, loaf } = await page.evaluate(() => {
    const m = window.__mst;
    m.on = false;
    const f = m.frames;
    m.frames = [];
    const from = f.length ? f[0].t : 0;
    const tasks = m.tasks.filter((t) => t.at >= from).map((t) => ({ at: Math.round(t.at), ms: Math.round(t.ms) }));
    const loaf = m.loaf.filter((t) => t.at >= from).map((t) => ({ ...t, at: Math.round(t.at), ms: Math.round(t.ms), block: Math.round(t.block), render: Math.round(t.render), style: Math.round(t.style) }));
    m.tasks = [];
    m.loaf = [];
    return { frames: f, land: m.land, tasks, loaf };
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
  const longest = [...win].sort((a, b) => b.tick - a.tick).slice(0, 8).map((f) => ({ dt: f.tick, stage: f.stage, since: f.since, top: f.top, other: Math.round(f.tick - f.top), work: Object.fromEntries(Object.entries(f.work).filter(([k, v]) => v >= 2 && !/all of it/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 6)), tex: f.tex, big: f.big }));
  const winTasks = tasks.filter((t) => win.length && t.at >= win[0].t - 50);
  const winLoaf = loaf.filter((t) => win.length && t.at >= win[0].t - 50);
  // (each long animation frame named by where it fell in the hand-over)
  const whereAt = (at) => { let f = win[0]; for (const x of win) { if (x.t > at + 5) break; f = x; } return f ? `${f.stage}${f.since !== null ? ` +${f.since}` : ''}` : '?'; };
  const row = { wave, land, standMs, window: st, march: ms, work: workOf(win), tex: { n: sum(win.map((f) => f.tex.n)), mpx: +sum(win.map((f) => f.tex.mpx)).toFixed(2), ms: Math.round(sum(win.map((f) => f.tex.ms))) }, tasks: winTasks.map((t) => t.ms), loaf: winLoaf.map((x) => ({ ...x, where: whereAt(x.at) })), heap: win.length ? [win[0].heap, Math.max(...win.map((f) => f.heap)), win[win.length - 1].heap] : null, longest };
  rows.push(row);
  writeFileSync(`${OUT}/frames-${wave}.json`, JSON.stringify({ wave, land, frames }, null, 0));
  console.log(`\n== hand-over ${wave} > ${wave + 1} (${land}): stood ${standMs} ms on the tiles before the deploy opened`);
  console.log(`   the march, script a frame:      ${ms.frames} frames, mean ${ms.mean} ms, p95 ${ms.p95}, over 16.7 ms ${ms.over16}, over 33 ${ms.over33}, over 50 ${ms.over50}, worst ${ms.worst}, past budget ${ms.jank} ms (frames ${ms.dtMean} ms apart here)`);
  console.log(`   arrival to +${AFTER_MS / 1000} s, script a frame: ${st.frames} frames, mean ${st.mean} ms, p95 ${st.p95}, over 16.7 ms ${st.over16}, over 33 ${st.over33}, over 50 ${st.over50}, over 100 ${st.over100}, worst ${st.worst}, past budget ${st.jank} ms (frames ${st.dtMean} ms apart here, worst ${st.dtWorst})`);
  console.log(`   long tasks ${winTasks.length ? winTasks.map((t) => t.ms).join(', ') + ' ms' : 'none'}; long animation frames ${winLoaf.length}:`);
  for (const x of winLoaf.sort((a, b) => b.ms - a.ms).slice(0, 8)) console.log(`     ${String(x.ms).padStart(5)} ms (${whereAt(x.at)}): render ${x.render} ms, of it style and layout ${x.style}; scripts ${x.scripts.map((y) => `${y.what} ${y.ms}${y.forced ? ` (forced layout ${y.forced})` : ''}`).join('; ')}`);
  {
    const bs = await page.evaluate(() => { const m = window.__mst; const out = { builds: m.builds ?? [], checks: m.boardChecks ?? [] }; m.builds = []; m.boardChecks = []; return out; });
    console.log(`   the deploy's board: ${bs.builds.join(', ') || 'none built'}${bs.checks.length ? `; checked: ${bs.checks.join('; ')}` : ''}`);
    row.builds = bs.builds;
    row.checks = bs.checks;
  }
  if (args.includes('--debug')) console.log(`   whole bakes: ${JSON.stringify(await page.evaluate(() => { const b = window.__mst.bakes ?? []; window.__mst.bakes = []; return b; }))}`);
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
  // (`--check-bake`: the section walked off, made into its picture a slice a frame, against the same section baked the old way, in one
  // go: the two pictures must be the same, pixel for pixel)
  if (args.includes('--check-bake')) {
    const same = await page.evaluate(() => {
      const g = window.__game;
      const bv = g.boardView;
      const boards = [...bv.baked.keys()];
      if (!boards.length) return 'nothing baked';
      const board = boards[boards.length - 1];
      const scene = bv.scenesWanted.find((x) => x.board === board);
      if (!scene) return 'no scene for the last baked section';
      const a = bv.baked.get(board);
      const pa = g.app.renderer.extract.pixels(a.tex);
      bv.baked.delete(board);
      bv.bake(scene);
      const b = bv.baked.get(board);
      const pb = g.app.renderer.extract.pixels(b.tex);
      let diff = 0;
      let big = 0;
      const n = Math.min(pa.pixels.length, pb.pixels.length);
      for (let i = 0; i < n; i++) { const d = Math.abs(pa.pixels[i] - pb.pixels[i]); if (d) diff++; if (d > 8) big++; }
      return `sliced ${pa.width}x${pa.height} at (${Math.round(a.x)}, ${Math.round(a.y)}), whole ${pb.width}x${pb.height} at (${Math.round(b.x)}, ${Math.round(b.y)}): ${diff} of ${n} channel values differ, ${big} by more than 8`;
    });
    console.log(`   the bake checked: ${same}`);
  }
  await page.waitForTimeout(400);
}
writeFileSync(`${OUT}/summary.json`, JSON.stringify({ size: `${W}x${H}`, dpr: DPR, cpu: CPU, speed: SPEED, root, rows }, null, 1));
const all = rows.map((r) => r.window);
const lf = rows.flatMap((r) => r.loaf);
console.log(`\n${rows.length} hand-overs at ${W}x${H} x${DPR}, CPU x${CPU}, speed x${SPEED} (${root}): arrival to +${AFTER_MS / 1000} s, the main thread's script a frame over 16.7 ms ${sum(all.map((s) => s.over16))}, over 33 ${sum(all.map((s) => s.over33))}, over 50 ${sum(all.map((s) => s.over50))}, over 100 ${sum(all.map((s) => s.over100))}, worst ${Math.max(0, ...all.map((s) => s.worst))} ms, past budget ${sum(all.map((s) => s.jank))} ms; long animation frames ${lf.length} (worst ${Math.max(0, ...lf.map((x) => x.ms))} ms, total ${sum(lf.map((x) => x.ms))} ms); page errors ${errs.length}`);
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
  const Y = (ms) => 190 - Math.min(ms, 200) * 0.85;
  // (each frame's bar the main thread's script in it, as wide as the frame; a long animation frame's style, layout and paint stacked on)
  const lf = r.loaf;
  const bars = fs.map((f, i) => {
    const x0 = X(i ? fs[i - 1].t : f.t - f.dt);
    const w = Math.max(1, X(f.t) - x0 - 0.5);
    const extra = lf.filter((l) => f.t >= l.at && f.t <= l.at + l.ms + 5).reduce((a, l) => Math.max(a, l.render), 0);
    const v = f.tick;
    const col = f.stage === 'march' ? '#6b8fbf' : f.stage === 'stand' ? '#c9a54a' : v > 50 ? '#e0533d' : v > 16.7 ? '#e8a13a' : '#5fae6a';
    return `<rect x="${x0.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${w.toFixed(1)}" height="${(190 - Y(v)).toFixed(1)}" fill="${col}"/>${extra ? `<rect x="${x0.toFixed(1)}" y="${Y(v + extra).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(v) - Y(v + extra)).toFixed(1)}" fill="#a77bd6"/>` : ''}`;
  }).join('');
  const dep = fs.find((f) => f.stage === 'deploy');
  const marks = [16.7, 33.3, 50, 100].map((v) => `<line x1="50" x2="970" y1="${Y(v)}" y2="${Y(v)}" stroke="#555" stroke-dasharray="3 3"/><text x="44" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join('');
  return `<svg width="1000" height="215" font-family="sans-serif" font-size="10" fill="#ccc"><text x="50" y="14" font-size="12">hand-over ${r.wave} > ${r.wave + 1} (${r.land}): arrival to +${AFTER_MS / 1000} s, ${r.window.frames} frames, script a frame over 16.7 ms ${r.window.over16}, over 50 ${r.window.over50}, worst ${r.window.worst} ms, past budget ${r.window.jank} ms</text>${marks}${bars}${dep ? `<line x1="${X(dep.t)}" x2="${X(dep.t)}" y1="20" y2="190" stroke="#fff"/><text x="${X(dep.t) + 3}" y="28">deploy</text>` : ''}<text x="50" y="205">${(span / 1000).toFixed(1)} s shown · the main thread's script a frame (ms) · blue the march, gold standing, then the deploy: green under 16.7, amber over, red over 50; violet a long frame's style, layout and paint</text></svg>`;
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
