// WAVE-START (docs/notes/wave-start.md): what each frame costs as a run is entered part-way (as Continue does), when every finished section of the
// road behind the board has still to be made into its picture.
//
//   npm run web && node tools/march-stutter/enter.mjs [--army orcs] [--stage 7] [--seed 8887] [--check] [--profile] [--size 412x915]
//
// It prints every frame of more than 90 ms of script with what ran in it, the CPU slowed 4x. `--check` holds each section's picture, made a slice
// a frame, against the same section baked whole: the last number of each line is how many channel values differ (0).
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


const SEED = Number(opt('--seed','8887'));
for (const [army, stage, seed] of [[ARMY, STAGE, SEED]]) {
  // (the camp shown first as a player comes from it)
  await page.waitForTimeout(500); await throttle(4);
  if (PROFILE) await cdp.send('Profiler.start');
  await page.evaluate(([party, army, stage, seed]) => {
    const g = window.__game; const m = window.__mst; Object.assign(m, { on: true, frames: [], endB: g.b, deployAt: 0 });
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true; g.home.camp?.stop(); g.startRun(r); g.autoArrange(true);
  }, [OWNED.slice(0, 5), army, stage, seed]);
  await page.waitForTimeout(9000); await throttle(1); await page.waitForFunction(() => window.__game.boardView.toBake.length === 0, null, { timeout: 45000 }).catch(() => {});
  const prof = PROFILE ? (await cdp.send('Profiler.stop')).profile : null;
  await throttle(1);
  if (prof) writeFileSync(`${OUT}/first-${army}.cpuprofile`, JSON.stringify(prof));
  const f = await page.evaluate(() => { const m = window.__mst; m.on = false; return { f: m.frames, area: window.__game.b.board.area, n: window.__game.chain?.sections?.length }; });
  console.log(`== ${army} ${stage} ${seed} ${f.area}: ${f.f.length} frames, ticks over 100: ${f.f.filter((x) => x.tick > 100).length}, sum over 50: ${Math.round(f.f.reduce((a, x) => a + Math.max(0, x.tick - 50), 0))}`);
  for (const x of f.f.filter((x) => x.tick > 90).slice(0, 14)) console.log(`  +${x.since} ${Math.round(x.tick)} ms: ${Object.entries(x.work).sort((a, b) => b[1] - a[1]).filter(([k, v]) => v > 8 && !/all of it/.test(k)).slice(0, 6).map(([k, v]) => k + ' ' + Math.round(v)).join('; ')} ${JSON.stringify(x.big ?? '')}`);
}
if (args.includes('--check')) console.log(await page.evaluate(() => { const g = window.__game, bv = g.boardView, out = [];
  for (const sc of bv.scenesWanted) { const a = bv.baked.get(sc.board); if (!a) continue; const pa = g.app.renderer.extract.pixels(a.tex); bv.baked.delete(sc.board); bv.bake(sc); const b = bv.baked.get(sc.board); if (a.tex.source.resolution !== b.tex.source.resolution) { out.push('res differs ' + a.tex.source.resolution + ' ' + b.tex.source.resolution); }
    const pb = g.app.renderer.extract.pixels(b.tex); let d = 0; for (let i = 0; i < Math.min(pa.pixels.length, pb.pixels.length); i++) if (pa.pixels[i] !== pb.pixels[i]) d++; out.push([pa.width, pa.height, a.x, a.y, pb.width, pb.height, b.x, b.y, d].join(' ')); }
  return out.join('\n') + ' pending ' + bv.toBake.length; }));
await page.screenshot({ path: `${OUT}/first.png` });
await browser.close(); srv.close();
