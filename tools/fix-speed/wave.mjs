// FIX-SPEED 3 (docs/notes/fix-speed-3.md): whole waves on a throttled phone, frame by frame. A mid-game save, five heroes who swing; the first
// fight after a cold start (the deploy given the three seconds a player takes at the least), then a boss's wave at x2. For each: the page's own
// work a frame (middle, 95th, worst, and all of it past 50 ms a frame), and what was done in the middle of the fight that could have been done
// before it: pictures handed to the graphics card (a plain picture is decoded there and then) and eased attack frames made (`easedPose`).
// The WebGL draws are skipped: this machine's graphics card is software.
//   npm run web && node tools/fix-speed/wave.mjs [--cpu 4] [--runs 3] [--party a,b,c,d,e] [--army orcs] [--names]     ROOT=<another build> for the "before"
import { serve, launch, phone, opt, args, mid } from './lib.mjs';
const CPU = Number(opt('--cpu', 4)), RUNS = Number(opt('--runs', 3)), ARMY = opt('--army', 'orcs');
const PARTY = opt('--party', 'knight,samurai,barbarian,paladin,dragoon').split(',');
const NAMES = args.includes('--names');
const all = {};
for (let run = 0; run < RUNS; run++) {
  const srv = serve();
  const browser = await launch();
  const { page, cdp, errors } = await phone(browser, { extra: { unlocked: PARTY, party: PARTY, xp: Object.fromEntries(PARTY.map((k) => [k, 180000])) } });
  await page.addInitScript(() => {
    window.__work = [];
    window.__late = [];
    let cur = null, stamp = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => {
      if (t !== stamp) { stamp = t; cur = { at: performance.now(), ms: 0 }; window.__work.push(cur); }
      const s = performance.now();
      try { f(t); } finally { cur.ms += performance.now() - s; }
    });
    const fighting = () => window.__game?.b?.phase === 'fight' && !window.__game.homeUp;
    for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]) {
      if (!P) continue;
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (P[k]) P[k] = function () {};
      for (const k of ['texImage2D', 'texSubImage2D']) { const f = P[k]; P[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), x = a[a.length - 1]; if (fighting() && x instanceof HTMLImageElement) window.__late.push({ kind: 'handed', ms: performance.now() - t, what: `${(x.src.startsWith('data:') ? 'data' : x.src.split('/').slice(-2).join('/'))} ${x.width}x${x.height}`, t: window.__game.b.t }); return r; }; }
    }
    // (an eased attack frame: two reads of a canvas the size of one frame, a third of it across, each after a draw from the whole sheet)
    const C = CanvasRenderingContext2D.prototype, draw = C.drawImage;
    C.drawImage = function (x, ...a) { const t = performance.now(), r = draw.call(this, x, ...a), ms = performance.now() - t; if (fighting() && ms > 4) window.__late.push({ kind: 'drawn', ms, what: `${String(x.src ?? x.constructor.name).split('/').slice(-2).join('/').slice(0, 60)} ${x.width}x${x.height}`, t: window.__game.b.t }); return r; };
  });
  const t0 = Date.now();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 240000 });
  const up = Date.now() - t0;
  const fight = async (label, stage, speed, ms) => {
    await page.evaluate(([party, army, stage]) => {
      const g = window.__game;
      document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, roster: party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      window.__wasB = g.b;
      g.home.go(() => g.startRun(r));
    }, [PARTY, ARMY, stage]);
    const a = Date.now();
    await page.waitForFunction(() => window.__game.b !== window.__wasB && window.__game.b.phase === 'deploy' && !document.getElementById('loading') && !window.__game.homeUp, null, { timeout: 120000 });
    const ready = Date.now() - a;
    await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); });
    await page.waitForTimeout(3000);
    const owed = await page.evaluate(() => window.__eases?.() ?? null);
    await page.evaluate((x) => { const g = window.__game; document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); g.speed = x; }, speed);
    for (let i = 0; i < 60; i++) { const on = await page.evaluate(() => { document.getElementById('bossCard')?.click(); [...document.querySelectorAll('button')].find((b) => /^Skip$/.test((b.textContent ?? '').trim()) && b.offsetParent)?.click(); return window.__game.b.phase === 'fight' && !(window.__game.sceneHold > 0) && window.__game.b.t > 200; }); if (on) break; await page.waitForTimeout(150); }
    // (nobody falls: every fighter swings to the end)
    await page.evaluate((x) => { const g = window.__game; g.speed = x; for (const u of g.b.units) { u.maxHp *= 40; u.hp = u.maxHp; } window.__work.length = 0; window.__late.length = 0; }, speed);
    await page.waitForTimeout(ms);
    const w = await page.evaluate(() => ({ f: window.__work.map((x) => x.ms), late: window.__late, phase: window.__game.b.phase, foes: window.__game.b.units.filter((u) => u.side === 'foe').length }));
    const s = [...w.f].sort((x, y) => x - y), of = (k) => w.late.filter((x) => x.kind === k), sum = (l) => Math.round(l.reduce((n, x) => n + x.ms, 0));
    const row = { readyMs: ready, frames: s.length, middle: +mid(s).toFixed(1), p95: Math.round(s[Math.floor(s.length * 0.95)]), worst: Math.round(s[s.length - 1]), past50: Math.round(s.reduce((n, x) => n + Math.max(0, x - 50), 0)), handed: of('handed').length, handedMs: sum(of('handed')), drawn: of('drawn').length, drawnMs: sum(of('drawn')) };
    (all[label] ??= []).push(row);
    console.log(`run ${run + 1} ${label}:`, JSON.stringify(row), owed === null ? '' : `eased frames still owed at the horn: ${owed}`, w.phase, w.foes, 'foes');
    if (NAMES) for (const x of [...w.late].sort((p, q) => q.ms - p.ms).slice(0, 14)) console.log(`     ${x.kind} at ${x.t}: ${x.what} ${Math.round(x.ms)} ms`);
  };
  (all['the camp up'] ??= []).push({ ms: up });
  await fight('the first fight after a cold start', 3, 1, 12000);
  await page.evaluate(() => { const g = window.__game; g.b.phase = 'won'; g.closeResult?.(); g.home.open(); });
  await fight('a boss at x2', 15, 2, 12000);
  if (errors.length) console.log('page errors', errors.slice(0, 3).join(' | '));
  await browser.close();
  srv.server.close();
}
for (const [k, r] of Object.entries(all)) console.log('MIDDLE', k.padEnd(36), Object.keys(r[0]).map((f) => `${f} ${mid(r.map((x) => x[f]))}`).join('  '));
