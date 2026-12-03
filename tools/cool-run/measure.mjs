// COOL-RUN (docs/notes/cool-run.md): what the game costs a phone, screen by screen. A 120 Hz screen is played (the page's
// requestAnimationFrame is driven at HZ frames a second, 120 by default, as a Galaxy S21's is), the page's CPU is throttled four
// times, the window is 412x915 at a device pixel ratio of 3. For each screen the tool keeps, over a few seconds:
//   - frames drawn a second: the screen's turns in which any canvas on the page was drawn (a WebGL draw or a 2D canvas paint);
//   - the main thread's busy ms a second (the browser's own TaskDuration, throttled as the phone is);
//   - canvas pixels filled a second: each drawn canvas's backing store (its resolution times its size) for each frame it is drawn.
// The screens: the camp idle, the Heroes tab (the tavern), the War Room, a normal fight wave, a fight with ultimates and an
// Eidolon's call, and a paused fight.
//
//   npm run web && node tools/cool-run/measure.mjs [--hz 120] [--cpu 4] [--secs 5] [--saver] [--nodraw] [--only deploy,camp,fight] [--profile] [--json out.json]
//   (`deploy`, RUNE-FLOAT 2: the deploy screen with a full bag of six runes over the board; every screen also gives its frames' mean and worst gap)
//   ROOT=<another build's folder> measures another build (an older one, for the "before").
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const HZ = Number(opt('--hz', 120));
const CPU = Number(opt('--cpu', 4));
const SECS = Number(opt('--secs', 5));
const SAVER = args.includes('--saver');
// (`--nodraw`: the WebGL draws are counted but not run. A software graphics card (this machine's) is far slower than a phone's, and
// the main thread waits on it: with the draws skipped, the frames and busy time are the game's own, as on a phone whose graphics
// card keeps up; the pixels a second are what such a card would fill)
const NODRAW = args.includes('--nodraw');
const JSON_OUT = opt('--json', '');
const ONLY = opt('--only', '');
const PROFILE = args.includes('--profile');
// (`--runs n`: the whole set n times, each number the median of the runs: one run on a shared machine wanders by a third)
const RUNS = Number(opt('--runs', 1));
const PORT = Number(process.env.PORT ?? 9181);
const root = process.env.ROOT ?? 'out/web';
const W = 412, H = 915, DPR = 3;
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css', svg: 'image/svg+xml' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];

/** The page's instruments, laid before any of its own code runs. */
function instruments([hz, owned, xp, saver, nodraw]) {
  // (a screen of `hz` frames a second: the page's frame callbacks are run on that beat, as a phone's display would run them)
  const queue = new Map();
  let nextId = 1;
  const m = (window.__cool = { ticks: 0, drawn: 0, pixels: 0, marks: new Set() });
  const period = 1000 / hz;
  const beat = () => {
    // (the turn just over: was anything drawn in it, and how many canvas pixels)
    if (m.marks.size) { m.drawn++; for (const c of m.marks) m.pixels += c.width * c.height; m.marks.clear(); }
    m.ticks++;
    const now = performance.now();
    const due = [...queue.values()];
    queue.clear();
    for (const fn of due) { try { fn(now); } catch (e) { setTimeout(() => { throw e; }); } }
    setTimeout(beat, Math.max(0, period - (performance.now() % period)));
  };
  window.requestAnimationFrame = (fn) => { const id = nextId++; queue.set(id, fn); return id; };
  window.cancelAnimationFrame = (id) => { queue.delete(id); };
  setTimeout(beat, period);
  // (a canvas on the page drawn in this turn: WebGL's draws, a 2D canvas's paints; a canvas off the page is a picture being made)
  const mark = (c) => { if (c && c.isConnected) m.marks.add(c); };
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) {
    const f = P[k]; if (!f) continue; P[k] = function (...a) { mark(this.canvas); return nodraw && k !== 'clear' ? undefined : f.apply(this, a); };
  }
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ['drawImage', 'fillRect', 'clearRect', 'fill', 'stroke', 'putImageData', 'fillText', 'strokeText']) { const f = C[k]; C[k] = function (...a) { mark(this.canvas); return f.apply(this, a); }; }
  if (sessionStorage.getItem('cool-set')) return;
  sessionStorage.setItem('cool-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'], eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true } }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(saver ? { saver: true } : {}) }));
}

async function page0() {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(instruments, [HZ, PARTY, xpAt(40), SAVER, NODRAW]);
  // (`?nocool`: this software graphics card is slow enough to turn the automatic cool mode on; the full rate is what is measured)
  await page.goto(`http://localhost:${PORT}/?nocool`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  return { ctx, page, cdp, errors };
}

const gotIt = async (page) => { for (let i = 0; i < 10; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it|Close|Continue|OK)\b/.test(x.textContent?.trim() ?? '') && x.offsetParent && x.closest('.omVeil, .tipCard, .tip, [role=dialog]')); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(450); } };

/** A screen's few seconds under the throttle: frames drawn, busy ms and canvas pixels, each a second. */
async function measure({ page, cdp }, secs = SECS) {
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.waitForTimeout(800);
  // (RUNE-FLOAT 2: the gaps between the page's frames as it draws them, for the mean and the worst frame)
  await page.evaluate(() => { const gaps = (window.__gaps = []); let last = performance.now(); const step = (t) => { gaps.push(t - last); last = t; if (window.__gaps === gaps) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  const a = await page.evaluate(() => ({ t: performance.now(), ticks: __cool.ticks, drawn: __cool.drawn, pixels: __cool.pixels }));
  const ma = await metric();
  if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
  await page.waitForTimeout(secs * 1000);
  let hot;
  if (PROFILE) {
    // (`--profile`, best with `node build.mjs --plain`: the functions with the most time in them)
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(profile.nodes.map((x) => [x.id, x]));
    const self = new Map();
    profile.samples.forEach((id, i) => { const f = byId.get(id).callFrame; const nm = f.functionName || '(anonymous)'; if (nm === '(idle)') return; const k = `${nm}${f.url ? ` ${f.url.split('/').pop()}:${f.lineNumber + 1}` : ''}`; self.set(k, (self.get(k) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000); });
    hot = [...self].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${Math.round(v)} ms ${k}`);
  }
  const b = await page.evaluate(() => ({ t: performance.now(), ticks: __cool.ticks, drawn: __cool.drawn, pixels: __cool.pixels }));
  const gaps = await page.evaluate(() => { const g = window.__gaps.slice(2); window.__gaps = null; return g; });
  const mb = await metric();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const s = (b.t - a.t) / 1000;
  return {
    fps: +((b.drawn - a.drawn) / s).toFixed(1),
    busy: Math.round(((mb.TaskDuration - ma.TaskDuration) * 1000) / s),
    script: Math.round(((mb.ScriptDuration - ma.ScriptDuration) * 1000) / s),
    style: Math.round((((mb.RecalcStyleDuration ?? 0) - (ma.RecalcStyleDuration ?? 0) + (mb.LayoutDuration ?? 0) - (ma.LayoutDuration ?? 0)) * 1000) / s),
    mpx: +((b.pixels - a.pixels) / s / 1e6).toFixed(1),
    mean: gaps.length ? +(gaps.reduce((x, y) => x + y, 0) / gaps.length).toFixed(1) : 0,
    worst: gaps.length ? +Math.max(...gaps).toFixed(1) : 0,
    res: await page.evaluate(() => window.__game?.app?.renderer?.resolution ?? null),
    ...(hot ? { hot } : {}),
  };
}

const want = (k) => !ONLY || ONLY.split(',').includes(k);

// ---- the menus: the camp, the Heroes tab, the War Room
async function once() {
  const results = {};
  if (want('camp') || want('heroes') || want('war')) {
    const p = await page0();
    await p.page.evaluate(() => window.__game.home.show('battle'));
    await p.page.waitForTimeout(1500);
    await gotIt(p.page);
    if (want('camp')) results.camp = await measure(p);
    if (want('heroes')) {
      await p.page.evaluate(() => window.__game.home.show('heroes'));
      await p.page.waitForTimeout(2000);
      await gotIt(p.page);
      results.heroes = await measure(p);
    }
    if (want('war')) {
      await p.page.evaluate(() => { window.__game.home.show('battle'); window.__game.home.openArmies(); });
      await p.page.waitForTimeout(2000);
      await gotIt(p.page);
      results.war = await measure(p);
    }
    if (p.errors.length) console.log('menu errors', p.errors.slice(0, 5));
    await p.ctx.close();
  }

  // ---- RUNE-FLOAT 2: the deploy screen with a full bag of six runes floating over the board
  if (want('deploy')) {
    const p = await page0();
    await p.page.mouse.click(206, 300);
    await p.page.evaluate(async ([party]) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => {});
      g.startRun(r);
      g.autoArrange(true);
      await new Promise((res) => setTimeout(res, 500));
      const bag = [['ember', 1], ['bulwark', 2], ['arcana', 3], ['gale', 4], ['wellspring', 5], ['hawk', 1]];
      g.run.runes = { bag: bag.map(([kind, lv], i) => ({ id: i + 1, kind, lv })), worn: {}, next: 7 };
      g.refitRunes([]);
      g.refresh?.();
    }, [PARTY]);
    await p.page.waitForTimeout(3500);
    await gotIt(p.page);
    results.deploy = await measure(p);
    results.deploy.runes = await p.page.evaluate(() => document.querySelectorAll('#runeBand .rfRune').length);
    if (p.errors.length) console.log('deploy errors', p.errors.slice(0, 5));
    await p.ctx.close();
  }

  // ---- the fights: a normal wave, a wave with ultimates and an Eidolon's call, a paused fight
  if (want('fight') || want('ult') || want('paused')) {
    const p = await p0fight();
    if (want('fight')) results.fight = await measure(p);
    if (want('ult')) {
      // (every hero's ultimate full, and the War Horn blown: the shows and the call fall inside the measure)
      await p.page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'hero') u.charge2 = 100; });
      const go = p.page.evaluate(() => new Promise((ok) => setTimeout(() => { document.querySelector('.ehFight')?.click(); ok(); }, 2500)));
      results.ult = await measure(p, Math.max(SECS, 8));
      await go;
    }
    if (want('paused')) {
      await p.page.waitForTimeout(1500);
      await p.page.evaluate(() => document.getElementById('pause')?.click());
      await p.page.waitForTimeout(800);
      results.paused = await measure(p);
    }
    if (p.errors.length) console.log('fight errors', p.errors.slice(0, 5));
    await p.ctx.close();
  }
  return results;
}

const runs = [];
for (let r = 0; r < RUNS; r++) runs.push(await once());
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : +((s[s.length / 2 - 1] + s[s.length / 2]) / 2).toFixed(1); };
const results = {};
for (const k of Object.keys(runs[0])) {
  const all = runs.map((x) => x[k]);
  results[k] = { ...all[0], ...Object.fromEntries(['fps', 'busy', 'script', 'style', 'mpx', 'mean', 'worst'].map((m) => [m, median(all.map((x) => x[m]))])), ...(RUNS > 1 ? { busyRuns: all.map((x) => x.busy) } : {}) };
}

async function p0fight() {
  const p = await page0();
  await p.page.mouse.click(206, 300);
  await p.page.evaluate(([party]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY]);
  await p.page.waitForTimeout(1500);
  await gotIt(p.page);
  await p.page.waitForTimeout(1500);
  await p.page.evaluate(() => document.getElementById('fight').click());
  await p.page.waitForTimeout(800);
  await gotIt(p.page);
  // (both sides outlast the measures: the wave must not end under them)
  await p.page.evaluate(() => { for (const u of window.__game.b.units) { u.maxHp *= 60; u.hp = u.maxHp; } });
  await p.page.waitForTimeout(1500);
  return p;
}

const NAMES = { deploy: 'Deploy, six runes', camp: 'Camp (idle)', heroes: 'Heroes tab', war: 'War Room', fight: 'Fight wave', ult: 'Ultimates + Eidolon', paused: 'Paused fight' };
console.log(`${root} at ${HZ} Hz,${RUNS > 1 ? ` median of ${RUNS} runs,` : ''} CPU x${CPU}, ${W}x${H} @${DPR}${SAVER ? ', saver' : ''}${NODRAW ? ', WebGL draws skipped' : ''}`);
console.log('screen                 frames/s  busy ms/s (script, style+layout)  canvas Mpx/s  stage res  frame mean / worst ms');
for (const [k, v] of Object.entries(results)) console.log(`${NAMES[k].padEnd(22)} ${String(v.fps).padStart(8)}  ${String(v.busy).padStart(9)} (${v.script}, ${v.style})${' '.repeat(14)}${String(v.mpx).padStart(8)}  ${v.res}  ${v.mean} / ${v.worst}${v.runes !== undefined ? `  (${v.runes} runes)` : ''}`);
for (const [k, v] of Object.entries(results)) if (v.hot) console.log(`${k}:\n  ${v.hot.join('\n  ')}`);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ hz: HZ, cpu: CPU, saver: SAVER, nodraw: NODRAW, root, results }, null, 1));
await browser.close();
srv.close();
