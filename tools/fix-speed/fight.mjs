// FIX-SPEED (docs/notes/fix-speed.md): whole waves on a throttled phone. One page (393x852 at two device pixels, the CPU slowed 4 times by
// default, a real clock) plays an army's waves with five heroes past level 30, both Auto switches on (their ultimates and the king's
// spells go off as they fill) and the War Horn blown once a fight (an Eidolon's call). Every frame's gap is kept, in two windows: the
// fight (Fight! to the last foe; the WebGL draws skipped, see below), and the hand-over (the last foe, the march, to two seconds into the next deploy); and the browser's
// long tasks in each. It prints, for each window over all the waves: frames, the mean, the 95th percentile and the worst gap, how many
// were over 50 and over 100 ms, and the long tasks (how many, their sum).
//
//   npm run web && node tools/fix-speed/fight.mjs [--cpu 4] [--waves 3] [--army orcs] [--stage 6] [--json out.json]   ROOT=<another build>
import { readFileSync, writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch, opt } from './lib.mjs';
const CPU = Number(opt('--cpu', 4));
const WAVES = Number(opt('--waves', 3));
const srv = serve();
const browser = await launch();
const units = readFileSync('src/sim/units.ts', 'utf8');
const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const HEROES = [...new Set([...list('HEROES'), ...list('ALL_HEROES')])];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message)));
await page.addInitScript(([owned, xp, settledParts]) => {
  // (the WebGL draws are not run: this machine's software graphics card is far slower than a phone's and the main thread waits on it; with
  //  them skipped the frames are the game's own work, as on a phone whose graphics card keeps up. tools/cool-run/measure.mjs does the same)
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { if (P[k]) P[k] = function () {}; }
  window.__long = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push({ at: e.startTime, ms: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch { /* none */ }
  // (every frame's gap, under the window it fell in)
  window.__win = '';
  window.__gaps = { fight: [], hand: [] };
  window.__marks = [];
  let last = 0;
  const tick = (t) => { if (window.__win && last) window.__gaps[window.__win].push(t - last); last = t; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  window.__to = (w) => { window.__marks.push({ at: performance.now(), win: w }); window.__win = w; };
  if (sessionStorage.getItem('fs-set')) return;
  sessionStorage.setItem('fs-set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'castle'], ultAuto: true, spellAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true } }, settledParts)));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, music: 0, effects: 0 }));
}, [HEROES, xpAt(34), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(4000);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
await page.evaluate((o) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 777, mode: { kind: 'army', army: o.army }, stage: o.stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: o.party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
}, { party: ['knight', 'wizard', 'cleric', 'archer', 'samurai'], army: opt('--army', 'orcs'), stage: Number(opt('--stage', 6)) });
await page.waitForTimeout(3000);
await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: CPU });
let waves = 0;
const casts = { ults: 0, horn: 0 };
for (; waves < WAVES; waves++) {
  await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__to('fight'); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); });
  let phase = 'fight';
  for (let i = 0; i < 240 && phase === 'fight'; i++) {
    await page.waitForTimeout(500);
    const got = await page.evaluate(() => {
      const g = window.__game, b = g.b;
      if (b.phase !== 'fight') return { phase: b.phase };
      document.getElementById('bossCard')?.click();
      for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
      let horn = 0;
      if (b.t > 4000 && !g.eid.p && !window.__horned) { const h = document.querySelector('.ehFight'); if (h && !h.hidden) { h.click(); window.__horned = true; horn = 1; } }
      return { phase: b.phase, horn };
    });
    phase = got.phase;
    casts.horn += got.horn ?? 0;
  }
  await page.evaluate(() => { window.__to('hand'); window.__horned = false; window.__endB = window.__game.b; });
  let on = false;
  for (let i = 0; i < 80 && !on; i++) {
    await page.waitForTimeout(500);
    const at = await page.evaluate(() => {
      const g = window.__game;
      const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
      if (g.b !== window.__endB && g.b.phase === 'deploy' && !(window.__screens?.() ?? []).length && !g.homeUp) return 'next';
      for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
      for (const el of document.querySelectorAll('.omVeil .omPrimary')) el.click();
      const r = document.getElementById('result');
      if (vis(r)) { r.dispatchEvent(new MouseEvent('click', { bubbles: true })); const next = document.getElementById('next'); if (vis(next) && !g.passing) next.click(); }
      return g.homeUp || ((g.run.over || g.run.cleared) && !vis(r)) ? 'over' : 'wait';
    });
    if (at === 'next') on = true;
    if (at === 'over') break;
  }
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__to(''));
  if (!on) { waves++; break; }
}
const got = await page.evaluate(() => ({ gaps: window.__gaps, long: window.__long, marks: window.__marks }));
const sum = (name) => {
  const g = [...got.gaps[name]].sort((a, b) => a - b);
  // (the long tasks that began inside this window's stretches)
  const spans = got.marks.map((m, i) => ({ ...m, end: got.marks[i + 1]?.at ?? Infinity })).filter((m) => m.win === name);
  const long = got.long.filter((l) => spans.some((s) => l.at >= s.at && l.at < s.end));
  return { frames: g.length, mean: +(g.reduce((a, b) => a + b, 0) / Math.max(1, g.length)).toFixed(1), p95: Math.round(g[Math.floor(g.length * 0.95)] ?? 0), worst: Math.round(g.at(-1) ?? 0), over50: g.filter((x) => x > 50).length, over100: g.filter((x) => x > 100).length, longTasks: long.length, longSumMs: Math.round(long.reduce((a, l) => a + l.ms, 0)), longWorstMs: Math.round(Math.max(0, ...long.map((l) => l.ms))) };
};
const out = { waves, horns: casts.horn, fight: sum('fight'), handOver: sum('hand'), errors: errs.slice(0, 3) };
console.log(JSON.stringify(out, null, 1));
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(out, null, 1));
await browser.close();
srv.server.close();
