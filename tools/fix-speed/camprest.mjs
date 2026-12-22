// CAMP-REST (docs/notes/camp-rest.md): what the game holds at the camp, and what it costs to go back to a fight from there. A mid-game save on
// a throttled phone, the WebGL draws skipped (this machine's graphics card is software), the pictures still handed over and counted.
// It reads, after half a minute at the camp each time: the decoded effect atlases (bitmaps made and not closed), the pictures on the
// graphics card by kind, and the browser's own processes; (1) before any run, (2) with a run under way, (3) with the run over. After each
// it goes to the board and keeps every frame of the next four seconds: Continue, then a new run and its first fight's first four.
//   npm run web && node tools/fix-speed/camprest.mjs [--cpu 4] [--rest 16] [--json out.json]     ROOT=<another build> for the "before"
//   --again 5: the cost alone, that many times over, and the middle of them (run both builds side by side)
//   --runs 10: ten runs one after another instead, two waves each, the camp between them (the most held, and at each camp)
import { readFileSync, writeFileSync } from 'node:fs';
import { serve, launch, phone, opt, MB } from './lib.mjs';
const CPU = Number(opt('--cpu', 4));
const REST = Number(opt('--rest', 16)) * 1000;
const RUNS = Number(opt('--runs', 0));
const AGAIN = Number(opt('--again', 0));
const srv = serve();
const browser = await launch();
const { page, cdp, errors } = await phone(browser);
const session = await browser.newBrowserCDPSession();
const pss = async () => {
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  const of = (re) => Math.round(processInfo.filter((p) => re.test(p.type)).reduce((n, p) => n + Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${p.id}/smaps_rollup`, 'utf8'))?.[1] ?? 0), 0) / 1024);
  return { page: of(/renderer/i), card: of(/GPU/i) };
};
await page.addInitScript(() => {
  // (the bitmaps alive: made and not closed)
  const live = (window.__bm = new Map());
  let most = 0;
  const make = window.createImageBitmap.bind(window);
  window.createImageBitmap = async (...a) => { const b = await make(...a); live.set(b, b.width * b.height * 4); most = Math.max(most, [...live.values()].reduce((x, y) => x + y, 0)); return b; };
  const close = ImageBitmap.prototype.close;
  ImageBitmap.prototype.close = function () { live.delete(this); return close.call(this); };
  window.__bmMost = () => most;
  window.__ups = [];
  for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]) {
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (P?.[k]) P[k] = function () {};
    if (!P) continue;
    const img = P.texImage2D;
    P.texImage2D = function (...a) { const t = performance.now(); const r = img.apply(this, a); const s = a[a.length - 1]; if (s && typeof s === 'object' && !ArrayBuffer.isView(s)) window.__ups.push({ at: t, ms: performance.now() - t }); return r; };
  }
  window.__frames = [];
  let last = 0;
  const raf = window.requestAnimationFrame.bind(window);
  const beat = (t) => { if (last) window.__frames.push([t, t - last]); last = t; if (window.__frames.length > 4000) window.__frames.shift(); raf(beat); };
  raf(beat);
  window.__held = () => {
    const by = {};
    const kindOf = (s) => {
      const r = s.resource;
      if (!r) return 'no picture (baked, or resting)';
      if (r instanceof ImageBitmap) return 'effect atlases';
      if (r instanceof HTMLCanvasElement || (window.OffscreenCanvas && r instanceof OffscreenCanvas)) return 'canvases';
      const u = String(r.src ?? '');
      if (u.startsWith('data:') || u.startsWith('blob:')) return 'pictures in the code';
      return /art\/units\//.test(u) ? "fighters' sheets" : /art\/([^/]+)/.exec(u)?.[1] ?? /\/([^/]+)\/[^/]+$/.exec(u)?.[1] ?? 'other';
    };
    let n = 0;
    for (const s of window.__game.app.renderer.texture.managedTextures) {
      if (!s || s.destroyed || !Object.keys(s._gpuData ?? {}).length) continue;
      const b = s.pixelWidth * s.pixelHeight * 4;
      n += b;
      const k = kindOf(s);
      by[k] = (by[k] ?? 0) + b;
    }
    let bm = 0;
    for (const v of live.values()) bm += v;
    const mb = (x) => Math.round(x / 1048576);
    return { cardMB: mb(n), bitmapsMB: mb(bm), by: Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, mb(v)]).filter(([, v]) => v)) };
  };
});
const out = {};
const held = async (label) => { out[label] = { ...(await page.evaluate(() => window.__held())), processesMB: await pss() }; console.log(label.padEnd(26), JSON.stringify(out[label])); };
/** Every frame of the `ms` after `act`: the longest, the time beyond 50 ms in all, and what was handed to the card. */
const frames = async (label, act, until, ms = 4000) => {
  const t0 = await page.evaluate(() => { window.__frames.length = 0; window.__ups.length = 0; return performance.now(); });
  await act();
  if (until) await page.waitForFunction(until, null, { timeout: 60000, polling: 16 });
  const ready = await page.evaluate((t0) => performance.now() - t0, t0);
  await page.waitForTimeout(ms);
  // (and the same from the moment the board is up, when a stop would be seen; the longest single hand-over then)
  const r = await page.evaluate((from) => { const f = window.__frames.map((x) => x[1]); const g = window.__frames.filter((x) => x[0] - x[1] > from + 100).map((x) => x[1]); return { upWorst: Math.round(Math.max(...g)), upOver50: Math.round(g.filter((x) => x > 50).reduce((a, x) => a + x - 50, 0)), upHand: Math.round(Math.max(0, ...window.__ups.filter((x) => x.at > from + 100).map((x) => x.ms))), worstMs: Math.round(Math.max(...f)), over50Ms: Math.round(f.filter((x) => x > 50).reduce((a, x) => a + x - 50, 0)), handed: window.__ups.length, handedMs: Math.round(window.__ups.reduce((a, x) => a + x.ms, 0)) }; }, t0 + ready);
  out[label] = { readyMs: Math.round(ready), ...r };
  console.log(label.padEnd(26), JSON.stringify(out[label]));
};
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 120000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 120000 });
await page.waitForFunction(() => !window.__sheets || window.__sheets().behind === 0, null, { timeout: 120000 });
const start = (army, seed) => page.evaluate(([army, seed]) => {
  const g = window.__game;
  document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed, mode: { kind: 'army', army }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, roster: g.meta.party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  window.__wasB = g.b;
  g.home.go(() => g.startRun(r));
}, [army, seed]);
const deployed = () => window.__game.b !== window.__wasB && window.__game.b.phase === 'deploy' && !document.getElementById('loading') && !window.__game.homeUp;
const wave = async () => {
  await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); g.setSpeed?.(2); g.speed = 2; });
  await page.waitForFunction(() => window.__game.b.phase === 'fight', null, { timeout: 20000 });
};
/** The fight played out (its foes weakened, so it is short), then on to the next wave's deploy as memory.mjs goes. */
const won = async () => {
  await page.evaluate(() => { window.__endB = window.__game.b; });
  for (let i = 0; i < 160; i++) {
    await page.waitForTimeout(400);
    if (await page.evaluate(() => {
      const g = window.__game;
      if (g.b === window.__endB && g.b.phase === 'fight') { for (const u of g.b.units) if (u.side === 'foe') u.hp = Math.min(u.hp, 1); document.getElementById('bossCard')?.click(); return false; }
      const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
      if (g.b !== window.__endB && g.b.phase === 'deploy' && !(window.__screens?.() ?? []).length && !g.homeUp) return true;
      for (const el of document.querySelectorAll('.omVeil .omPrimary, .rvRow button:last-child')) el.click();
      const r = document.getElementById('result');
      if (vis(r)) { r.dispatchEvent(new MouseEvent('click', { bubbles: true })); const next = document.getElementById('next'); if (vis(next) && !g.passing) next.click(); }
      return false;
    })) return true;
  }
  return false;
};
const camp = async (over) => { await page.evaluate((over) => { const g = window.__game; if (over) { g.run.over = true; for (const k of Object.keys(localStorage)) if (/^legends\.(run|road|quest|muster)/.test(k) && /"roster"/.test(localStorage.getItem(k))) localStorage.removeItem(k); } g.home.open(); }, over); await page.waitForTimeout(REST); };
if (AGAIN) {
  // (the cost alone, over and over: Continue and its fight, then the run over and a new one and its fight, after the camp has rested each time)
  const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'];
  const rows = {};
  const keep = async (k, ...a) => { await frames(k, ...a); (rows[k] ??= []).push(out[k]); };
  await start('orcs', 77);
  await page.waitForFunction(deployed, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  for (let i = 0; i < AGAIN; i++) {
    await camp(false);
    await keep('Continue', () => page.evaluate(() => window.__game.home.go(() => window.__game.resume())), () => !window.__game.homeUp && !document.getElementById('loading'));
    await keep("Continue's fight", wave, null);
    await won();
    await camp(true);
    await keep('a new run', () => start(ARMIES[(i + 1) % ARMIES.length], 78 + i), deployed);
    await keep("a new run's fight", wave, null);
    await won();
  }
  const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  for (const [k, r] of Object.entries(rows)) console.log('MIDDLE', k.padEnd(20), Object.keys(r[0]).map((f) => `${f} ${mid(r.map((x) => x[f]))}`).join('  '));
} else if (RUNS) {
  const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
  for (let i = 0; i < RUNS; i++) {
    await start(ARMIES[i % ARMIES.length], 100 + i);
    await page.waitForFunction(deployed, null, { timeout: 60000 });
    await page.waitForTimeout(1200);
    await wave();
    await page.waitForTimeout(3000);
    await won();
    await held(`run ${i + 1}, second deploy`);
    await camp(true);
    await held(`run ${i + 1}, camp after`);
  }
} else {
  await page.waitForTimeout(REST);
  await held('camp, before any run');
  await frames('first deploy', () => start('orcs', 77), deployed);
  await wave();
  await page.waitForTimeout(4000);
  await held('in the first fight');
  console.log('a wave won:', await won());
  await page.waitForTimeout(3000);
  await held('the second deploy');
  await wave();
  await page.waitForTimeout(3000);
  await held('in the second fight');
  await won();
  await camp(false);
  await held('camp, a run under way');
  await frames('Continue', () => page.evaluate(() => window.__game.home.go(() => window.__game.resume())), () => !window.__game.homeUp && !document.getElementById('loading'));
  await frames("Continue's fight", wave, null);
  await won();
  await camp(true);
  await held('camp, the run over');
  await frames('a new run', () => start('undead', 78), deployed);
  await frames("a new run's fight", wave, null);
}
console.log('most bitmaps held', await page.evaluate(() => Math.round(window.__bmMost() / 1048576)), 'MB; page errors', errors.length, errors.slice(0, 3).join(' | '));
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(out, null, 1));
await browser.close();
srv.server.close();
