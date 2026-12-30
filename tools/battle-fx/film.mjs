// BATTLE-FX's clips (docs/notes/battle-fx.md): one crowded fight filmed from any build (`ROOT=<folder>`), at the game's true speed, so a build
// can be laid beside the one before it. The page's clock is ours (as `tools/eidolon-restage/film.mjs`), the seed is fixed and the king casts at fixed times, so two builds'
// films are the same fight, blow for blow, however slow the machine.
//
//   npm run web && node tools/battle-fx/film.mjs [--name new] --out <file.mp4>
//     [--size 393x852] [--from 0] [--secs 12] [--fps 30] [--dpr 2] [--reduced] [--saver] [--low] [--shots <dir> --every 100] [--log <file.json>]
//     [--cost: no film; the page's processor held to a quarter, what each picture of the fight costs to draw and what the effects cost to work out]
//     (`--from`: ms of the page's clock after Fight is pressed at which the camera starts; `--log`: what struck whom, and when)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const has = (k) => args.includes(k);
const STYLE = opt('--name', 'film');
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const SHOTS = opt('--shots', ''), EVERY = Number(opt('--every', 100)), LOG = opt('--log', '');
const FPS = Number(opt('--fps', 30)), DPR = Number(opt('--dpr', SHOTS ? 1 : 2)), FROM = Number(opt('--from', 0)), SECS = Number(opt('--secs', 12));
const OUT = opt('--out', 'out/battle-fx.mp4');
const ARMY = opt('--army', 'orcs'), STAGE = Number(opt('--stage', 14)), LEVEL = Number(opt('--level', 34));
const PARTY = opt('--party', 'samurai,archer,wizard,lightningMage,cleric').split(',');
// (the king's own casts: the spell and when, ms of the fight's clock, on the thickest of the foes or the worst hurt hero)
// (`--parade <kinds>`: the ground's dangers set off one after another before the camera, looks only: hazards, traps as `trap:<kind>`, and a skill striking three as `skill:<its name>`)
const PARADE = opt('--parade', '').split(',').filter(Boolean);
const GAP = Number(opt('--gap', 1000));
// (`--track <file.json>`: where the first of the party stands in each picture, for cutting close-ups)
const TRACK = opt('--track', ''), track = [];
const CASTS = opt('--casts', 'frost@4300,heal@7000,meteor@8700,chain@10500').split(',').filter(Boolean).map((c) => { const [id, at] = c.split('@'); return { id, at: Number(at) }; });

const srv = serve(process.env.ROOT ?? 'out/web');
const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, reducedMotion: has('--reduced') ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
const page = await ctx.newPage();
// (`--without smooth,freeze`: the fight with those parts of its feel left out (`feelRules.ts`), for a clip beside it)
const WITHOUT = opt('--without', '').split(',').filter(Boolean);
if (WITHOUT.length) await page.addInitScript((off) => { window.__feelOff = off; }, WITHOUT);
await page.addInitScript(() => { window.__now = performance.now.bind(performance); });
// (`--low`: a phone short of memory, IPHONE-MEMORY: the half-size sheets; the effects' pictures it asked for are named at the end)
if (has('--low')) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 2 }));
const asked = new Set();
page.on('request', (q) => { const f = new URL(q.url()).pathname; if (/\/fx\/(brush|spells)\//.test(f)) asked.add(f); });
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.stack ?? e.message); });
await page.clock.install({ time: new Date('2026-06-01T12:00:00') });
const xpAt = (l) => Math.round(30 * (l - 1) * l * (l > 20 ? 4 : 1));
const castle = { treasury: 1, barracks: 1, armoury: 0, mageTower: 1, stable: 0, library: 0 };
await page.addInitScript(([owned, xp, told, castle, saver]) => {
  let z = 0x2545f491;
  Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  window.__reseed = () => (z = 0x2545f491);
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9 }, told)));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(saver ? { saver: true } : {}) }));
}, [PARTY, xpAt(LEVEL), settled({ castle }), castle, has('--saver')]);
await page.goto(`http://localhost:${port}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(1200);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
await page.evaluate(([party, stage, army]) => {
  const g = window.__game;
  g.app.ticker.start();
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  g.autoArrange(true);
}, [PARTY, STAGE, ARMY]);
const tidy = () => page.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /^(Got it|Skip)/.test((x.textContent ?? '').trim())); bs[0]?.click(); return bs.length; });
for (let i = 0; i < 8; i++) { await page.waitForTimeout(350); if (!(await tidy()) && i > 3) break; }
await page.waitForTimeout(3000);
// (the clock is ours from one fixed moment, however long the page took: the same frames fall on the same ticks in every film)
await page.clock.pauseAt(new Date('2026-06-01T12:05:00'));
await page.evaluate((casts) => {
  const g = window.__game, seen = new Map();
  g.watchLoop = () => {};
  window.__css = (ms) => {
    for (const a of new Set([...seen.keys(), ...document.getAnimations()])) {
      if (!a.effect?.target?.isConnected || a.playState === 'idle') { seen.delete(a); continue; }
      const at = seen.has(a) ? seen.get(a) + ms : 0;
      seen.set(a, at);
      const end = a.effect.getComputedTiming().endTime;
      if (at >= end && a.constructor.name === 'CSSTransition') { a.playbackRate = 1; a.finish(); seen.delete(a); continue; }
      if (a.playbackRate !== 0) a.playbackRate = 0;
      a.currentTime = at;
    }
  };
  // (what struck whom, and when: read by the still sheet)
  window.__log = [];
  window.__ms = 0;
  const show = g.fx.show.bind(g.fx);
  // (where a fighter stands on the screen, css px: for a close look at a fall)
  const where = (id) => { const s = g.fx.sprites.get(id); if (!s) return null; const p = g.fx.root.toGlobal({ x: s.x, y: s.y }), r = g.app.canvas.getBoundingClientRect(); return [Math.round(p.x + r.x), Math.round(p.y + r.y)]; };
  g.fx.show = (b, events) => {
    for (const e of events) if (['hit', 'heal', 'shot', 'arc', 'skill', 'spell', 'area', 'boom'].includes(e.kind)) window.__log.push({ at: Math.round(window.__ms), t: b.t, ...e, crit: !!e.crit, def: b.units.find((u) => u.id === (e.by ?? e.from))?.def, on: b.units.find((u) => u.id === e.to)?.def, ...(e.killed ? { spot: where(e.to) } : {}) });
    show(b, events);
  };
  // (the king's casts, at the same tick of every film: the mana given, so nothing but the clock decides)
  window.__due = casts.slice();
  window.__casts = () => {
    const b = g.b, c = window.__due[0];
    for (const u of window.__weak ?? []) if (u.alive && !u.felled) u.hp = 1; else u.felled = true;
    if (!c || !b || b.t < c.at || b.phase !== 'fight') return;
    window.__due.shift();
    const foes = b.units.filter((u) => u.side === 'foe' && u.alive), heroes = b.units.filter((u) => u.side === 'hero' && u.alive);
    // (a spell that helps goes on the worst hurt hero, one that strikes on the foe nearest the heroes, or on the thickest of them)
    const helps = ['heal', 'haste', 'shield', 'cleanse', 'renewal', 'foresight', 'mirage', 'resurrect', 'blink', 'wolves'].includes(c.id), worst = heroes.sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0];
    const near = () => foes.map((f) => [f, Math.min(...heroes.map((h) => Math.abs(h.u - f.u) + Math.abs(h.v - f.v)))]).sort((p, q) => p[1] - q[1])[0]?.[0];
    const gone = c.id === 'raisedead' ? b.units.filter((u) => u.side === 'foe' && !u.alive).at(-1) : c.id === 'resurrect' ? b.units.find((u) => u.side === 'hero' && !u.alive) : undefined;
    const bare = c.id === 'blink' ? [[0, 2], [1, 2], [2, 1], [-1, 2], [2, 0], [0, 3], [-2, 1], [3, 0]].map(([u, v]) => ({ u: worst.u + u, v: worst.v + v })).find((t) => t.u >= 0 && t.u < b.board.w && t.v >= 0 && t.v < b.board.d && !b.units.some((x) => x.alive && x.u === t.u && x.v === t.v)) : undefined;
    const on = gone ?? bare ?? (helps ? worst : c.id === 'meteor' || window.__near ? near() : foes.map((f) => [f, foes.filter((x) => Math.abs(x.u - f.u) <= 1 && Math.abs(x.v - f.v) <= 1).length]).sort((p, q) => q[1] - p[1])[0]?.[0]);
    // (`weaken`: the two foes in front are kept a blow from falling, and the hero furthest from them is laid down, for the spells that raise the fallen)
    if (c.id === 'weaken') { const f = near(), way = (p) => Math.abs(p.u - f.u) + Math.abs(p.v - f.v); window.__weak = [...foes].sort((p, q) => way(p) - way(q)).slice(0, 2); const h = [...heroes].sort((p, q) => way(q) - way(p))[0]; h.hp = 0; h.alive = false; h.diedAt = b.t; return; }
    if (!on || !b.spells) return;
    if (!b.spells.known?.includes?.(c.id)) b.spells.known?.push?.(c.id);
    b.spells.mana = 99;
    if (window.__near) { const [x, y] = g.fx.tilePos(b, on.u, on.v), p = g.fx.root.toGlobal({ x, y }), r = g.app.canvas.getBoundingClientRect(); (window.__spots ??= []).push([c.id, Math.round(window.__ms), Math.round(p.x + r.x), Math.round(p.y + r.y)]); }
    window.__cast = [...(window.__cast ?? []), c.id, window.__castSpell(b, c.id, on.u, on.v)];
  };
}, CASTS);
// (timers count whole ms: a frame of the film is 33 or 34 of them, the odd ones carried)
let owed = 0;
const tick = async (ms) => { owed += ms; const whole = Math.floor(owed); owed -= whole; const a = Math.floor(whole / 2); await page.clock.runFor(a); await page.clock.runFor(whole - a); await page.evaluate((m) => { window.__css(m); window.__ms += m; window.__casts(); }, whole); };
await page.evaluate(() => { window.__reseed(); document.getElementById('fight').click(); window.__game.acc = 0; });
for (let i = 0; i < 4; i++) { await tick(1000 / FPS); await tidy(); }
let ff = null, enc = null, n = 0;
if (has('--cost')) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
const cost = [];
if (has('--cost')) await page.evaluate(() => {
  const f = window.__game.fx, now = window.__now;
  window.__work = 0;
  for (const k of ['show', 'step']) { const real = f[k].bind(f); f[k] = (...a) => { const t = now(); const r = real(...a); window.__work += now() - t; return r; }; }
});
if (has('--cost')) void 0;
else if (SHOTS) mkdirSync(SHOTS, { recursive: true });
else {
  mkdirSync(OUT.replace(/[^/]*$/, '') || '.', { recursive: true });
  ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', opt('--crf', '17'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  enc = new Promise((ok) => ff.on('close', ok));
}
const MS = 1000 / FPS;
let ULT = opt('--ult', '') ? opt('--ult', '').split('@') : null;
// (`--spells`: for looking at the king's spells: each on the foe nearest the heroes, the fighters hard to fell, and where each landed in the log)
if (has('--spells')) await page.evaluate(() => { window.__near = true; for (const u of window.__game.b.units) { u.maxHp *= u.side === 'foe' ? 30 : 6; u.hp = u.side === 'foe' ? u.maxHp : Math.round(u.maxHp * 0.5); } });
// (`--frail 0.3`: the foes at that share of their health and the heroes at six times theirs, for looking at the falls)
if (has('--frail')) await page.evaluate((k) => { for (const u of window.__game.b.units) { u.maxHp = Math.max(1, Math.round(u.maxHp * (u.side === 'foe' ? k : 6))); u.hp = u.maxHp; } }, Number(opt('--frail', 0.3)));
// (`--falls ash,shatter`: the foes fall each as the next of these, whatever felled them, for looking at every kind in one film)
if (has('--falls')) await page.evaluate((kinds) => { let i = 0; window.__game.fx.fellBy = () => kinds[i++ % kinds.length]; }, opt('--falls', '').split(','));
for (let t = 0; t < FROM; t += MS) await tick(MS);
await page.evaluate(() => (window.__filmFrom = window.__ms));
let last = -1e9;
for (let t = 0; t < SECS * 1000; t += MS) {
  if (PARADE.length && Math.floor(t / GAP) !== Math.floor((t - MS) / GAP)) await page.evaluate(([what, first]) => {
    if (!what) return;
    const g = window.__game, b = g.b, w = b.board.w, on = b.units.filter((u) => u.alive), mid = on.filter((u) => u.side === 'hero')[1] ?? on[0];
    // (`small:<what>`: an ailment's tick, a miss, a block, a shield raised, struck or broken, on the hero tracked; `fall:<def>`: that fighter's fall on a bare tile beside it)
    if (what.startsWith('small:') || what.startsWith('fall:')) {
      const [how, id] = what.split(':'), me = on.find((u) => u.def === first) ?? mid, by = on.find((u) => u.side !== me.side) ?? mid;
      if (how === 'fall') {
        const at = [[1, 0], [0, 1], [-1, 0], [1, 1], [0, 2]].map(([u, v]) => ({ u: me.u + u, v: me.v + v })).find((t) => b.board.tiles[t.v * w + t.u] && !on.some((x) => x.u === t.u && x.v === t.v)) ?? me;
        const [x, y] = g.fx.tilePos(b, at.u, at.v), who = { def: id, side: ['samurai', 'knight', 'wizard'].includes(id) ? 'hero' : 'foe', size: 1 };
        return g.fx.death.length === 4 ? g.fx.death(who, x, y - 14, y) : g.fx.death(who, x, y);
      }
      if (id === 'miss') return g.fx.show(b, [{ kind: 'dodge', to: me.id }]);
      if (id === 'raise') { me.shield = { hp: 500, until: b.t + 9000 }; return; }
      if (id === 'struck') { if (me.shield) me.shield.hp -= 40; return; }
      if (id === 'break') { if (me.shield) { me.shield.hp = 0; me.shield = undefined; } return; }
      if (id === 'block') me.guardUntil = b.t + 150;
      return g.fx.show(b, [{ kind: 'hit', by: by.id, to: me.id, dmg: 12, heavy: false, splash: false, killed: false, src: id === 'block' ? 'blow' : 'dot', ...(id === 'block' || id === 'ground' ? {} : { ail: id }) }]);
    }
    if (what.startsWith('skill:')) {
      // (a skill of that name, by the first of the party, landing on the three foes nearest it: the page is told of it, the fight is not)
      const by = on.find((u) => u.def === first) ?? mid, struck = on.filter((u) => u.side === 'foe').sort((p, q) => Math.hypot(p.u - by.u, p.v - by.v) - Math.hypot(q.u - by.u, q.v - by.v)).slice(0, 3);
      return void g.fx.show(b, [...struck.map((u) => ({ kind: 'hit', src: 'skill', by: by.id, to: u.id, dmg: Math.round(u.maxHp * 0.1) })), { kind: 'skill', by: by.id, name: what.slice(6), ms: 0 }]);
    }
    const tiles = [[0, 0], [2, 0], [0, 2], [2, 2]].map(([du, dv]) => ({ u: mid.u - 1 + du, v: mid.v - 1 - dv })).filter((q) => q.u >= 0 && q.u < w && q.v >= 0);
    g.fx.show(b, what.startsWith('trap:') ? tiles.map((q) => ({ kind: 'fieldTrap', what: what.slice(5), ...q })) : [{ kind: 'hazard', phase: 'go', what, ms: 0, tiles: tiles.map((q) => q.v * w + q.u) }]);
  }, [PARADE[Math.floor(t / GAP)], PARTY[0]]);
  // (`--ult wizard@1000`: that hero's ultimate fired by hand, ms into the film)
  if (ULT && t >= Number(ULT[1])) {
    await page.evaluate((def) => { const u = window.__game.b.units.find((h) => h.def === def && h.alive); if (!u) return; u.charge2 = 100; document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, ULT[0]);
    ULT = null;
  }
  await tick(MS);
  if (has('--cost')) {
    // (the middle of seven drawings of this very moment, waited for to the last pixel)
    if (n++ % 3) continue;
    cost.push(await page.evaluate(() => {
      const { app } = window.__game, gl = app.renderer.gl, px = new Uint8Array(4), all = [];
      for (let i = 0; i < 7; i++) { const t = window.__now(); app.renderer.render(app.stage); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); all.push(window.__now() - t); }
      const work = window.__work; window.__work = 0;
      // (and how many times the graphics card is asked to draw, once more, counted)
      let calls = 0; const real = gl.drawElements; gl.drawElements = function (...a) { calls++; return real.apply(this, a); };
      app.renderer.render(app.stage); gl.drawElements = real;
      return [all.sort((p, q) => p - q)[3], work / 3, calls];
    }));
    continue;
  }
  if (SHOTS) { if (t - last < EVERY - 1) continue; last = t; await page.screenshot({ path: `${SHOTS}/${String(Math.round(t + FROM)).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); n++; continue; }
  if (TRACK) track.push(await page.evaluate((def) => { const g = window.__game, u = g.b.units.find((x) => x.def === def), s = u && g.fx.sprites.get(u.id); if (!s) return [0, 0]; const p = g.fx.root.toGlobal({ x: s.x, y: s.y }); const r = g.app.canvas.getBoundingClientRect(); return [p.x + r.x, p.y + r.y]; }, PARTY[0]));
  const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
  n++;
  if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
}
if (ff) { ff.stdin.end(); await enc; }
if (TRACK) writeFileSync(TRACK, JSON.stringify(track));
const log = await page.evaluate(() => ({ from: window.__filmFrom, log: window.__log, cast: window.__cast, spots: window.__spots }));
if (LOG && !cost.length) writeFileSync(LOG, JSON.stringify(log));
if (cost.length && LOG) writeFileSync(LOG, JSON.stringify(cost));
if (cost.length) { const by = (i) => cost.map((c) => c[i]).sort((p, q) => p - q), mean = (l) => (l.reduce((x, y) => x + y, 0) / l.length).toFixed(2), at = (l, q) => l[Math.floor(l.length * q)].toFixed(2); for (const [i, k] of [[0, 'drawing'], [1, 'effects'], [2, 'draws']]) console.log(STYLE, k, i < 2 ? 'ms a frame: mean' : 'a frame: mean', mean(by(i)), 'middle', at(by(i), 0.5), 'worst twentieth', at(by(i), 0.95), 'most', at(by(i), 0.999)); }
console.log('ok', STYLE, n, 'frames', JSON.stringify(await page.evaluate(() => ({ t: window.__game.b.t, phase: window.__game.b.phase, heroes: window.__game.b.units.filter((u) => u.side === 'hero' && u.alive).length, foes: window.__game.b.units.filter((u) => u.side === 'foe' && u.alive).length, hp: window.__game.b.units.map((u) => u.hp).join() }))), 'casts', JSON.stringify(log.cast), 'page errors', errors);
if (has('--low')) console.log('asked for', [...asked].sort().join(' '));
await browser.close();
srv.close();
