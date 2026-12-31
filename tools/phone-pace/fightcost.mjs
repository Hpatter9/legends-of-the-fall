// PHONE-PACE (docs/notes/phone-pace.md): what one frame of a fight costs, apart from any screen's clock: the same fight is stepped 60 frames to its
// second by hand and each frame timed: the game's own work (`js`), and the picture drawn to its end (`draw`: this machine draws in software, so it
// stands for the pixels a graphics card has to fill, to be set beside another build's and not a phone's).
//   node tools/phone-pace/fightcost.mjs [--army orcs] [--stage 6] [--secs 20] [--speed 1|2|3] [--draw] [--off smooth,freeze] [--profile out.json]   ROOT=<another build>
import { readFileSync, writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch, opt, args } from '../fix-speed/lib.mjs';
const srv = serve();
const browser = await launch();
const units = readFileSync('src/sim/units.ts', 'utf8');
const owned = [...(units.match(/export const ALL_HEROES[^=]*= \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const DRAW = args.includes('--draw');
const page = await (await browser.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 3.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
const castle = { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 };
await page.addInitScript(([owned, settledParts, draw, off, castle]) => {
  if (off) window.__feelOff = off.split(',');
  const m = (window.__pp = { draws: 0, passes: 0, texPx: 0 });
  const P = WebGL2RenderingContext.prototype;
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[k]; P[k] = function (...a) { m.draws++; if (draw) return f.apply(this, a); }; }
  const bf = P.bindFramebuffer; P.bindFramebuffer = function (...a) { m.passes++; return bf.apply(this, a); };
  for (const k of ['texImage2D', 'texSubImage2D']) { const f = P[k]; P[k] = function (...a) { const s = a.at(-1); m.texPx += s?.width ? s.width * s.height : 0; return f.apply(this, a); }; }
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 4), pulls: 0, dry: 0, dryMythic: 0, castle, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, 130000])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'castle'], ultAuto: true, spellAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])) }, settledParts)));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, music: 0, effects: 0 }));
}, [owned, settled({ castle }), DRAW, opt('--off', ''), castle]);
await page.goto(`http://localhost:${srv.port()}/?nocool`, { timeout: 100000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 100000 });
await page.waitForTimeout(1500);
await page.evaluate((o) => {
  const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 777, mode: { kind: 'army', army: o.army }, stage: o.stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: ['knight', 'wizard', 'cleric', 'archer'].map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
}, { army: opt('--army', 'orcs'), stage: Number(opt('--stage', 6)) });
await page.waitForFunction(() => window.__game.b.phase === 'deploy', null, { timeout: 60000 });
await page.waitForTimeout(3500);
const cdp = await page.context().newCDPSession(page);
const out = await page.evaluate(async ([secs, draw, prof, speed]) => {
  const g = window.__game, app = g.app, m = window.__pp, gl = app.renderer.gl;
  document.getElementById('bossCard')?.click();
  g.autoArrange(true);
  document.getElementById('fight').click();
  await new Promise((r) => setTimeout(r, 1200));
  document.getElementById('bossCard')?.click();
  app.ticker.stop();
  // (QUICK-PACE: the button's setting, past the lock on ×3; `how` below tells whether the fight came out the same)
  g.speed = speed;
  // (the page's clock goes with the frames, so nothing timed by it runs ahead or behind)
  const real = performance.now.bind(performance);
  let now = real();
  performance.now = () => now;
  const js = [], dr = [], px = new Uint8Array(4), t0 = g.b.t;
  Object.assign(m, { draws: 0, passes: 0, texPx: 0 });
  let n = 0;
  for (; n < secs * 60 && g.b.phase === 'fight'; n++) {
    now += 1000 / 60;
    if (n % 30 === 0) { document.getElementById('bossCard')?.click(); await new Promise((r) => setTimeout(r)); }
    const a = real();
    g.frame(1000 / 60, 1000 / 60);
    app.render();
    const b = real();
    if (draw) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    js.push(b - a); dr.push(real() - a);
  }
  const q = (v, k) => +([...v].sort((x, y) => x - y)[Math.floor(v.length * k)] ?? 0).toFixed(1), mean = (v) => +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(2);
  return { frames: n, fought: ((g.b.t - t0) / 1000).toFixed(1), pace: +((g.b.t - t0) / (n * 1000 / 60)).toFixed(2), end: g.b.phase, how: `${g.b.t}ms ${g.b.units.map((u) => Math.round(u.hp)).join('.')}`, js: [mean(js), q(js, 0.5), q(js, 0.95), q(js, 0.999)], ...(draw ? { drawn: [mean(dr), q(dr, 0.5), q(dr, 0.95), q(dr, 0.999)] } : {}), draws: +(m.draws / n).toFixed(0), passes: +(m.passes / n).toFixed(1), texKpx: +(m.texPx / n / 1000).toFixed(1), tile: +(g.scale * g.zoom).toFixed(2) };
}, [Number(opt('--secs', 20)), DRAW, null, Number(opt('--speed', 1))]);
console.log((process.env.ROOT ?? 'out/web').replace(/.*\/w(\d+).*/, '$1'), opt('--army', 'orcs'), opt('--stage', 6), opt('--off', ''), JSON.stringify(out), errs.slice(0, 2).join());
await browser.close();
process.exit(0);
