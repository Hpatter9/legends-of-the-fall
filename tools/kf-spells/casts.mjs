// KF-SPELLS (docs/notes/kf-spells.md): every one of the 45 painted royal spells cast in a real fight (the army's foes against five heroes on a real
// board, the camera as a player has it, the clock stepped by hand), a picture of the board at each of a few moments from the cast. It also says when
// each struck fighter's number came up and when its painting struck (they must agree), and what was drawn.
//   npm run web && node tools/kf-spells/casts.mjs [--only comet,ember] [--w 360] [--port 8720] [--at 4,9] (the tile to cast on) [--whole] (all the board, not round the target) [--calm] [--saver] [--every 0] (a frame every so many ms, for a clip)
//   python3 tools/kf-spells/sheet.py out/kf-spells/360 out/kf-spells/sheet-360
import { mkdirSync, writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { launch, serve } from '../shadow-scenes/lib.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
export const ALL = ['shieldBash', 'spearThrow', 'pikeWall', 'ironSkin', 'unbroken', 'ember', 'hearthfire', 'cinders', 'flameLeap', 'phoenix', 'inferno', 'heatHaze', 'sunspark', 'viperStrike', 'radiance', 'dawn', 'iceShard', 'frostArmour', 'hail', 'mendingFrost', 'glacier', 'absoluteZero', 'spark', 'squall', 'staticShock', 'seaSpray', 'ballLightning', 'eyeOfStorm', 'thornDart', 'rosewater', 'briarLash', 'thornMantle', 'wilt', 'gardensDue', 'moonbeam', 'fallingStar', 'gravityWell', 'comet', 'timeSlip', 'eclipse', 'graveBolt', 'boneSpear', 'deathMark', 'corpseBurst', 'armyOfDead'];
const only = opt('--only', '').split(',').filter(Boolean);
const W = Number(opt('--w', 360));
const H = { 360: 780, 393: 852, 412: 915 }[W];
const PORT = Number(opt('--port', 8720));
const every = Number(opt('--every', 0));
const out = `${opt('--out', 'out/kf-spells')}/${W}`;
const FALL = { inferno: 800, fallingStar: 800 };
const srv = await serve(opt('--root', 'out/web'), PORT);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: args.includes('--calm') ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
const faults = [];
page.on('pageerror', (e) => faults.push(e.message));
page.on('console', (m) => m.type() === 'error' && faults.push(m.text().slice(0, 300)));
const PARTY = ['knight', 'cleric', 'paladin', 'archer', 'samurai'];
await page.addInitScript(([owned, parts, saver]) => {
  let z = 0x2545f491;
  Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, xp: Object.fromEntries(owned.map((k) => [k, 119040])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['beasts', 'castle'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), shards: {}, stars: {}, ...parts }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, saver }));
}, [PARTY, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 } }), args.includes('--saver')]);
await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(2500);
await page.addStyleTag({ content: '#tip, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #coachCard, .toast { display: none !important; }' });
await page.evaluate(() => {
  const g = window.__game;
  // (the page starts a stopped picture's loop again by itself: held here, or the fight would run by the real clock as well)
  g.watchLoop = () => {};
  const go = g.app.ticker.start.bind(g.app.ticker);
  g.app.ticker.start = () => { if (!window.__held) go(); };
  window.__step = (ms) => {
    for (let t = 0; t < ms; t += 16) g.frame(16, 16);
    g.app.render();
  };
});
const report = {};
for (const id of only.length ? only : ALL) {
  try {
    await page.evaluate((party) => {
      const g = window.__game;
      window.__held = false;
      g.app.ticker.start();
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      g.autoArrange(true);
    }, PARTY);
    await page.waitForTimeout(900);
    await page.evaluate(() => document.getElementById('fight').click());
    await page.waitForFunction(() => {
      const u = window.__game.b.units.filter((x) => x.alive);
      return window.__game.b.phase === 'fight' && u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 2));
    }, null, { timeout: 25000, polling: 200 }).catch(() => {});
    const at = await page.evaluate(([id, put]) => {
      const g = window.__game;
      const b = g.b;
      window.__held = true;
      g.app.ticker.stop();
      const foes = b.units.filter((x) => x.alive && x.side === 'foe');
      const heroes = b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0);
      for (const f of foes) { f.maxHp = 1e6; f.hp = 1e6; f.busyUntil = b.t + 4000; }
      for (const h of heroes) { h.hp = Math.round(h.maxHp * 0.45); h.busyUntil = b.t + 4000; h.charge = h.charge2 = 0; }
      const near = (x, list, r) => list.filter((y) => Math.max(Math.abs(y.u - x.u), Math.abs(y.v - x.v)) <= r).length;
      const best = (list) => list.slice().sort((x, y) => near(y, list, 1) - near(x, list, 1) || x.id - y.id)[0];
      const free = (c) => {
        for (const [du, dv] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, 2], [2, 0], [-2, 0]]) {
          const [u, v] = [c.u + du, c.v + dv];
          const t = b.board.tiles[v * b.board.w + u];
          if (u >= 0 && v >= 0 && u < b.board.w && v < b.board.d && t && !b.units.some((x) => x.alive && x.u === u && x.v === v)) return { u, v };
        }
        return c;
      };
      const kill = (x) => { x.alive = false; x.hp = 0; x.diedAt = b.t; };
      const helps = ['ironSkin', 'unbroken', 'hearthfire', 'heatHaze', 'radiance', 'dawn', 'frostArmour', 'mendingFrost', 'squall', 'seaSpray', 'rosewater', 'thornMantle', 'timeSlip', 'phoenix'];
      const c = helps.includes(id) ? best(heroes) : best(foes);
      let to = { u: c.u, v: c.v };
      if (id === 'phoenix' || id === 'dawn') kill(c);
      if (id === 'corpseBurst') for (const x of foes.filter((y) => y !== c).sort((p, q) => Math.hypot(p.u - c.u, p.v - c.v) - Math.hypot(q.u - c.u, q.v - c.v)).slice(0, 2)) { x.u = Math.max(0, Math.min(b.board.w - 1, x.u)); kill(x); if (Math.max(Math.abs(x.u - c.u), Math.abs(x.v - c.v)) > 1) Object.assign(x, free(c)); }
      if (id === 'gardensDue') for (const f of foes) f.weakUntil = b.t + 9000;
      if (['flameLeap', 'pikeWall', 'armyOfDead', 'gravityWell'].includes(id)) to = free(c);
      if (id === 'cinders') { const low = foes.slice().sort((p, q) => q.v - p.v)[0]; to = { u: low.u, v: Math.min(b.board.d - 1, low.v + 1) }; }
      // (when each number comes up, and each painting strikes)
      const log = (window.__kf = { t: 0, numbers: [], pieces: [] });
      const fx = g.fx;
      fx.number = new Proxy(Object.getPrototypeOf(fx).number, { apply: (f, me, a) => (log.numbers.push([Math.round(log.t), a[0]]), f.apply(me, a)) });
      const step = fx.step ?? fx.update;
      if (put) to = { u: put[0], v: put[1] };
      window.__at = to;
      return to;
    }, [id, opt('--at', '') ? opt('--at', '').split(',').map(Number) : null]);
    mkdirSync(`${out}/${id}`, { recursive: true });
    const clip = await page.evaluate((near) => { const r = document.getElementById('panel')?.getBoundingClientRect(); const floor = r ? r.top : innerHeight; if (!near) return { x: 0, y: 52, width: innerWidth, height: Math.round(floor - 52) }; const g = window.__game; const { u, v } = window.__at; const p = g.toClient(...g.fx.tilePos(g.b, u, v)); const [cw, ch] = [250, 230]; return { x: Math.round(Math.max(0, Math.min(innerWidth - cw, p.x - cw / 2))), y: Math.round(Math.max(52, Math.min(floor - ch, p.y - ch * 0.6))), width: cw, height: ch }; }, !args.includes('--whole'));
    await page.evaluate(() => window.__step(16));
    await page.screenshot({ path: `${out}/${id}/before.png`, clip });
    const ok = await page.evaluate(([id, u, v]) => {
      const g = window.__game;
      g.b.spells.mana = 99;
      g.b.spells.ready[id] = 0;
      return window.__castSpell(g.b, id, u, v);
    }, [id, at.u, at.v]);
    if (!ok) throw new Error('not cast');
    const fall = FALL[id] ?? 0;
    const span = fall + 1500;
    const times = every ? Array.from({ length: Math.ceil(span / every) }, (_, i) => i * every) : [0, 48, 96, 144, 240, 400, 620, 900].map((t) => (fall ? fall - 60 + t : t)).concat(fall ? [300] : []).sort((a, b) => a - b);
    let t = 0;
    for (const want of times) {
      await page.evaluate(([ms]) => { for (let q = 0; q < ms; q += 16) { window.__kf.t += 16; window.__game.frame(16, 16); } window.__game.app.render(); }, [want - t]);
      t = Math.max(t, want);
      await page.screenshot({ path: `${out}/${id}/${String(want).padStart(5, '0')}.png`, clip });
    }
    const log = await page.evaluate(() => { delete window.__game.fx.number; return window.__kf; });
    report[id] = { at, numbers: log.numbers };
    console.log('ok', id, JSON.stringify(at), 'numbers at', JSON.stringify(log.numbers.slice(0, 10)));
  } catch (e) {
    console.log('FAILED', id, String(e.message).split('\n')[0]);
    faults.push(`${id}: ${String(e.message).split('\n')[0]}`);
  }
}
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
await browser.close();
srv.close();
console.log(faults.length ? faults : 'no faults');
