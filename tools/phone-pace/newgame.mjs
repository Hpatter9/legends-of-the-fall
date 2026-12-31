// PHONE-PACE (docs/notes/phone-pace.md): what a new game's first ten minutes cost a sharp 120 Hz phone, part by part: the losing fight's waves, the
// king's pick, the dark chapel at rest and as its windows are lit, and the player's own first deploy and fight.
// For each part: the board's frames a second and its canvas's pixels, WebGL draws and passes a frame, the main thread's busy share, the frames' gaps.
//   node tools/phone-pace/newgame.mjs [--cpu 4] [--hz 120] [--draw] [--profile <dir>]   ROOT=<another build>
// Without --draw the WebGL draws are counted and not run (this machine has no graphics card), so the times are the game's own work.
import { writeFileSync, mkdirSync } from 'node:fs';
import { serve, launch, opt, args } from '../fix-speed/lib.mjs';
const CPU = Number(opt('--cpu', 4));
const HZ = Number(opt('--hz', 120));
const PROF = opt('--profile', '');
const srv = serve();
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 3.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.addInitScript(([hz, draw]) => {
  const m = (window.__pp = { frames: 0, draws: 0, passes: 0, tex: 0, texPx: 0, gaps: [], board: 0, boardPx: 0, links: 0 });
  // (the phone's own beat: the page's frame callbacks at `hz` a second, as this machine's screen has 60)
  const q = new Map();
  let id = 1, last = 0;
  const beat = () => {
    const now = performance.now();
    if (last) m.gaps.push(now - last);
    last = now;
    m.frames++;
    const due = [...q.values()];
    q.clear();
    for (const f of due) { try { f(now); } catch (e) { setTimeout(() => { throw e; }); } }
    const p = 1000 / hz;
    setTimeout(beat, Math.max(0, p - (performance.now() % p)));
  };
  window.requestAnimationFrame = (f) => (q.set(id, f), id++);
  window.cancelAnimationFrame = (n) => void q.delete(n);
  setTimeout(beat, 8);
  const P = WebGL2RenderingContext.prototype;
  const on = (c) => c && c.width * c.height > 4e5;
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[k]; P[k] = function (...a) { if (on(this.canvas)) { m.draws++; m.live = this.canvas; } if (draw || !on(this.canvas)) return f.apply(this, a); }; }
  const bf = P.bindFramebuffer; P.bindFramebuffer = function (...a) { m.passes++; return bf.apply(this, a); };
  const lp = P.linkProgram; P.linkProgram = function (...a) { m.links++; return lp.apply(this, a); };
  for (const k of ['texImage2D', 'texSubImage2D']) { const f = P[k]; P[k] = function (...a) { m.tex++; const s = a.at(-1); m.texPx += s?.width ? s.width * s.height : (typeof a[3] === 'number' && typeof a[4] === 'number' ? a[3] * a[4] : 0); return f.apply(this, a); }; }
}, [HZ, args.includes('--draw')]);
const t0 = Date.now();
await page.goto(`http://localhost:${srv.port()}/?fall=1&nocool`, { timeout: 240000 });
await page.locator('#titleBeat button').last().click({ timeout: 240000 });
const skip = () => page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? '') && !b.classList.contains('fallSkip'))?.click());
const until = async (fn, ms = 300000, each = async () => undefined) => { const end = Date.now() + ms; for (;;) { if (await page.evaluate(fn).catch(() => false)) return; if (Date.now() > end) throw new Error(`waited too long: ${fn}`); await each(); await page.waitForTimeout(200); } };
const rows = [];
async function part(name, ms, during) {
  if (PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  await cdp.send('Performance.enable');
  const busy = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const a = await busy();
  await page.evaluate(() => { const m = window.__pp; Object.assign(m, { frames: 0, draws: 0, passes: 0, tex: 0, texPx: 0, links: 0, gaps: [] }); const t = window.__game?.app?.ticker; m.t0 = window.__game?.b?.t; if (window.__game && !window.__ppc) { window.__ppc = { n: 0 }; const r = window.__game.app.renderer, f = r.render; r.render = function (...x) { window.__ppc.n++; return f.apply(this, x); }; } if (window.__ppc) window.__ppc.n = 0; });
  const at = Date.now();
  const wait = page.waitForTimeout(ms);
  if (during) await during();
  await wait;
  const got = await page.evaluate(() => { const m = window.__pp, c = window.__game?.app?.canvas; return { ...m, live: undefined, board: window.__ppc?.n ?? 0, w: c?.width, h: c?.height, fought: (window.__game?.b?.t ?? 0) - (m.t0 ?? 0) }; });
  const secs = (Date.now() - at) / 1000;
  const b = await busy();
  const g = got.gaps.sort((x, y) => x - y);
  const per = (n) => +(n / Math.max(1, got.board)).toFixed(0);
  const row = { part: name, boardFps: +(got.board / secs).toFixed(1), board: `${got.w}x${got.h}`, drawsAFrame: per(got.draws), passesAFrame: per(got.passes), busy: +((b.TaskDuration - a.TaskDuration) / secs).toFixed(2), script: +((b.ScriptDuration - a.ScriptDuration) / secs).toFixed(2), style: +((b.RecalcStyleDuration + b.LayoutDuration - a.RecalcStyleDuration - a.LayoutDuration) / secs).toFixed(3), gap: [0.5, 0.95, 1].map((k) => Math.round(g[Math.min(g.length - 1, Math.floor(g.length * k))] ?? 0)).join('/'), texMpx: +(got.texPx / 1e6).toFixed(1), links: got.links, fightPace: +(got.fought / 1000 / secs).toFixed(2) };
  rows.push(row);
  console.log(JSON.stringify(row));
  if (PROF) { mkdirSync(PROF, { recursive: true }); const { profile } = await cdp.send('Profiler.stop'); writeFileSync(`${PROF}/${name.replace(/\W+/g, '-')}.json`, JSON.stringify(profile)); }
}
const fightOn = () => page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('fight').click(); });
if (!args.includes('--own')) {
  await until(() => !!document.querySelector('.fallRoot'), 300000, skip);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await part('lost deploy', 4000);
  await fightOn();
  await page.waitForTimeout(1500);
  await part('lost wave 1', 8000);
  await until(() => window.__game.run.stage === 2 && window.__game.b.phase === 'deploy');
  await page.waitForTimeout(5000);
  await fightOn();
  await page.waitForTimeout(1500);
  await part('lost wave 2', 14000);
  await page.evaluate(() => document.querySelector('.fallSkip').click());
} else {
  await until(() => !!document.querySelector('.fallRoot'), 300000, skip);
  await page.evaluate(() => document.querySelector('.fallSkip').click());
}
await until(() => !!document.querySelector('#kingPick'), 300000, () => page.evaluate(() => [...document.querySelectorAll('#filmHost button, .efSkip')].find((b) => /skip/i.test(b.textContent))?.click()));
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await page.waitForTimeout(3000);
await part('king pick', 4000);
await until(() => !!document.querySelector('#starter .stWin'), 300000, async () => { await page.evaluate(() => { const k = document.querySelector('#kingPick'); if (k) { k.querySelector('.kpKing')?.click(); k.querySelector('.omPrimary')?.click(); } }); await skip(); });
const t1 = Date.now(); await part("chapel opening", 4000);
await page.waitForTimeout(3000);
await part('chapel at rest', 4000);
await part('chapel windows lit', 5000, async () => { for (const i of [0, 4, 8]) { await page.locator('#starter .stWin').nth(i).tap(); await page.waitForTimeout(1400); } });
await page.locator('#starter .stGo').tap();
await until(() => window.__game?.b?.phase === 'deploy' && !window.__game.fall && window.__game.run.stage === 1 && !document.querySelector('#starter'), 300000, skip);
await until(() => !document.querySelector('#filmHost') , 300000, skip);
await page.waitForTimeout(6000);
await part('own deploy', 4000);
await fightOn();
await page.waitForTimeout(1000);
if (!(await page.evaluate(() => window.__game.b.phase === 'fight'))) { console.log('fight not begun', await page.evaluate(() => [...document.querySelectorAll('.omVeil,.coach')].map((e) => e.id + e.className).join())); await fightOn(); }
await part('own wave 1', 8000);
console.log('errors', errs.slice(0, 3), ((Date.now() - t0) / 1000).toFixed(0), 's');
if (opt('--shot', '')) await page.screenshot({ path: opt('--shot', '') });
await browser.close();
process.exit(0);
