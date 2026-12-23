// FIX-RUNS (docs/notes/fix-runs.md): every hero's attack as the board draws it, from the front and from behind. Two looks: each hero posed through a whole
// swing by the game's own drawing (is it ever unseen, off its feet, another size), laid on sheets; and real fights, plain, hastened and slowed (does the
// contact pose come up with the hit's number, is anyone ever unseen for a frame).
//   npm run web && node tools/fix-runs/swings.mjs [--fights] [--port 8840] [--root out/web] [--only seraph,vael]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { launch, serve } from '../shadow-scenes/lib.mjs';
const args = process.argv.slice(2);
const has = (k) => args.includes(k), opt = (k, d) => (has(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(opt('--port', '8840')), OUT = opt('--out', 'out/fix-runs/swings');
mkdirSync(OUT, { recursive: true });
const srv = await serve(opt('--root', 'out/web'), PORT);
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
const faults = [];
page.on('pageerror', (e) => faults.push(e.message));
const units = readFileSync('src/sim/units.ts', 'utf8');
const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
let heroes = [...new Set([...list('HEROES'), ...list('ALL_HEROES'), ...list('MYTHIC_KINDS')])];
if (opt('--only', '')) heroes = opt('--only', '').split(',');
await page.addInitScript(([owned, parts]) => {
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), xp: Object.fromEntries(owned.map((k) => [k, 30000])), bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'castle'], shards: {}, stars: {}, ...parts }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
}, [heroes, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(2500);
const known = await page.evaluate(() => window.__kept.heroes);
if (!opt('--only', '')) heroes = known;
console.log(heroes.length, 'heroes');
const rows = [], gaps = [];
let n = 0;
for (let k = 0; k < heroes.length; k += 5) {
  const party = heroes.slice(k, k + 5);
  await page.evaluate((party) => {
    const g = window.__game;
    window.__held = false;
    g.app.ticker.start();
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, party);
  await page.waitForFunction((n) => window.__game.b.phase === 'deploy' && window.__game.b.units.filter((u) => u.side === 'hero').length >= n && window.__game.sprites.size >= n, party.length, { timeout: 60000 }).catch(() => faults.push(`${party}: not laid`));
  await page.waitForTimeout(900);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 0, null, { timeout: 60000 }).catch(() => faults.push(`${party}: no fight`));
  const got = await page.evaluate(async () => {
    const g = window.__game, b = g.b;
    g.watchLoop = () => {};
    g.app.ticker.stop();
    const out = [];
    const box = 220, ax = 110, ay = 180;
    for (const u of b.units.filter((x) => x.side === 'hero')) {
      const s = g.sprites.get(u.id);
      const was = { ...u };
      u.step = u.cast = u.hurtAt = u.guardUntil = undefined;
      const strip = document.createElement('canvas');
      strip.width = box * 14; strip.height = box * 2;
      const c = strip.getContext('2d');
      const views = [];
      for (const [v, facing] of [[0, 'front'], [1, 'back']]) {
        // (the first way it can turn that shows this view)
        const cells = [];
        const p0 = s.body.parent, keep = p0.getChildIndex(s.body);
        for (let i = 0; i < 14; i++) {
          u.facing = v ? 3 : 1;
          const ms = 650;
          u.swing = i === 0 || i === 13 ? undefined : { at: b.t, ms, to: 0 };
          const t = b.t + (i === 0 ? 0 : ((i - 0.6) / 12) * ms);
          s.update(b.board, t, true, false, 0);
          // (the body alone, on its own feet)
          const cc = document.createElement('canvas'); cc.width = cc.height = box;
          const q = cc.getContext('2d', { willReadFrequently: true });
          q.imageSmoothingEnabled = false;
          const T = s.body.texture, f = T.frame, res = T.source.resolution || 1, tr = T.trim ?? { x: 0, y: 0, width: f.width, height: f.height }, px = 1.6;
          q.translate(ax + s.body.x * px, ay + s.body.y * px);
          q.scale(s.body.scale.x * px, s.body.scale.y * px);
          q.drawImage(T.source.resource, f.x * res, f.y * res, f.width * res, f.height * res, tr.x - s.body.anchor.x * T.orig.width, tr.y - s.body.anchor.y * T.orig.height, f.width, f.height);
          q.setTransform(1, 0, 0, 1, 0, 0);
          const d = q.getImageData(0, 0, box, box).data;
          let area = 0, low = -1, high = box, sum = 0, l = box, r = 0;
          for (let yy = 0; yy < box; yy++) for (let xx = 0; xx < box; xx++) if (d[(yy * box + xx) * 4 + 3] > 110) { area++; low = yy; if (yy < high) high = yy; sum += xx; if (xx < l) l = xx; if (xx > r) r = xx; }
          cells.push({ area, low, high, mid: area ? Math.round(sum / area) : 0, l, r, vis: s.body.visible && s.body.alpha > 0.5 && s.root.visible });
          c.drawImage(cc, i * box, v * box);
        }
        views.push(cells);
      }
      Object.assign(u, was);
      u.swing = was.swing;
      out.push({ def: u.def, views, pic: strip.toDataURL('image/png') });
    }
    return out;
  });
  for (const h of got) {
    h.views.forEach((cells, v) => {
      const idle = cells[0], bad = [];
      if (!idle.area) faults.push(`${h.def}: nothing drawn at all`);
      cells.forEach((x, i) => {
        if (!x.vis || x.area < idle.area * 0.45) bad.push(`cell ${i}: hardly seen (${x.area} of ${idle.area})`);
        if (Math.abs(x.low - idle.low) > 9) bad.push(`cell ${i}: feet ${x.low - idle.low}`);
        if (x.area > idle.area * 1.9) bad.push(`cell ${i}: ${(x.area / idle.area).toFixed(2)} of its size`);
        if (i && Math.abs(x.mid - cells[i - 1].mid) > 24) bad.push(`cell ${i}: jumps ${x.mid - cells[i - 1].mid} across`);
      });
      if (bad.length) console.log('LOOK', h.def, v ? 'back' : 'front', bad.join('; '));
    });
    writeFileSync(`${OUT}/${String(n++).padStart(2, '0')}-${h.def}.png`, Buffer.from(h.pic.split(',')[1], 'base64'));
    rows.push(h.def);
  }
  if (!has('--fights')) continue;
  for (const pace of ['plain', 'hasted', 'slowed']) {
    const r = await page.evaluate((pace) => {
      const g = window.__game, b = g.b;
      const out = [], gone = [];
      const mine = b.units.filter((u) => u.side === 'hero');
      for (const u of b.units) { u.maxHp = u.hp = 1e7; u.stunUntil = 0; }
      const show = g.fx.show;
      const open = new Map();
      let now = 0;
      g.fx.show = function (bb, ev) { for (const e of ev) { if (e.kind === 'hit' && !e.skill) { const me = bb.units.find((u) => u.id === (e.from ?? e.by)); if (me?.side === 'hero' && me.swing) open.set(me.id, { def: me.def, at: me.swing.at, ms: me.swing.ms, hit: now }); } } return show.call(g.fx, bb, ev); };
      const last = new Map();
      for (let i = 0; i < 900 && b.phase === 'fight'; i++) {
        for (const u of mine) { u.hasteUntil = pace === 'hasted' ? b.t + 5000 : undefined; u.haste = pace === 'hasted' ? 1.5 : u.haste; if (pace === 'slowed') { u.slowUntil = b.t + 5000; } else u.slowUntil = undefined; }
        const t = b.t - 100 + g.acc;
        now = t;
        g.frame(16, 16);
        for (const u of mine) {
          const s = g.sprites.get(u.id);
          if (!s || !u.alive || u.under) continue; // (one that has gone underground, as the Juggernaut does, is unseen by design)
          if (!s.root.visible || !s.body.visible || s.root.alpha < 0.3 || !s.body.texture || s.body.texture.width < 8) gone.push(`${u.def} at ${b.t}`);
          const o = open.get(u.id);
          if (o) { out.push({ def: o.def, ms: o.ms, lead: Math.round(o.hit - o.at), wind: o.ms - 250 }); open.delete(u.id); }
        }
      }
      g.fx.show = show;
      return { out, gone: [...new Set(gone)].slice(0, 8) };
    }, pace);
    if (r.gone.length) { faults.push(`unseen: ${r.gone}`); console.log('FAULT unseen', pace, r.gone.join(', ')); }
    for (const x of r.out) gaps.push({ pace, ...x });
  }
}
if (gaps.length) {
  writeFileSync(`${OUT}/gaps.json`, JSON.stringify(gaps));
  for (const pace of ['plain', 'hasted', 'slowed']) {
    const by = {};
    for (const x of gaps.filter((y) => y.pace === pace)) (by[x.def] ??= []).push(x);
    console.log(pace, Object.entries(by).map(([d, l]) => `${d} ms ${l[0].ms} hit at ${Math.min(...l.map((x) => x.lead))}..${Math.max(...l.map((x) => x.lead))}`).join(' | '));
  }
}
console.log(rows.length, 'posed;', faults.length ? faults : 'no faults');
await browser.close();
srv.close();
