// RPG-SPELLS batch 6 screenshots (docs/notes/spells-b6.md): the Fire Wizard's Wall of Fire and his Meteor Swarm (each meteor throws the foe at
// its heart), staged in a real army fight (his pool or meter is filled, the ultimate ordered; for the Meteor Swarm the foes under the first
// meteor are made tough enough to live through it, so they are seen thrown), then held still at the moment that shows it. (Batch 5's tool,
// `ranged-shots.mjs`, staged its moves the same way.) After `npm run web`:
//   node tools/spells/caster-shots.mjs              every size         SIZES=393x852 node tools/spells/caster-shots.mjs    one
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 8920);
const root = 'out/web';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync('docs/samples', { recursive: true });
const SIZES = (process.env.SIZES ?? '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
let errors = 0;
const PARTY = ['knight', 'wizard', 'lightningMage', 'warlock', 'sage'];

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: false });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, xp]) => {
    if (sessionStorage.getItem('ml-set')) return;
    sessionStorage.setItem('ml-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, [PARTY, xpAt(30)]);
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 300000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 400000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
  // (into the Undead's second wave with the party, and the fight begun)
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { mode: { kind: 'army', army: 'undead' }, stage: 9, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => {
    const b = window.__game.b;
    const u = b.units.filter((x) => x.alive);
    return b.t >= 9000 || u.filter((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.abs(f.u - h.u) + Math.abs(f.v - h.v) <= 1)).length >= 2;
  }, null, { timeout: 120000, polling: 'raf' }).catch(() => {});
  return { ctx, page };
}

/** Run `stage` (a function body given the game `g`, the toolkit `tk` and an `out` events array) on the page, and show its events. */
const stage = (page, body, arg) => page.evaluate(([body, arg]) => {
  const g = window.__game;
  const tk = window.__toolkit;
  const out = [];
  const r = new Function('g', 'tk', 'out', 'arg', body)(g, tk, out, arg);
  g.fx.show(g.b, out);
  return r;
}, [body, arg]);
/** Let the fight run `ms` of its own time, then hold it still. */
async function runThenHold(page, ms) {
  const until = await page.evaluate((ms) => window.__game.b.t + ms, ms);
  await page.waitForFunction((until) => window.__game.b.t >= until || window.__game.b.phase !== 'fight', until, { timeout: 8000, polling: 'raf' }).catch(() => {});
  await page.evaluate(() => { window.__game.sceneHold = 1; });
  await page.waitForTimeout(300);
}
/** The camera close on a tile. */
const closeOn = (page, u, v, zoom = 2) => page.evaluate(([u, v, zoom]) => {
  const g = window.__game;
  const any = g.b.units.find((x) => x.alive);
  const s = g.sprites.get(any.id);
  // (the tile's place, from a fighter's sprite and its tile: the iso grid is 64x32 a tile)
  const x = s.x + (u - any.u - (v - any.v)) * 32;
  const y = s.y + (u - any.u + (v - any.v)) * 16;
  g.manualCam = true;
  g.tx = g.cx = x;
  g.ty = g.cy = y - 20;
  g.zoom = g.tzoom = zoom;
}, [u, v, zoom]);
/** Put the camera on a hero's sprite (a little ahead of it, `dy` px up the screen, towards the foes) and let it settle, before staging. */
async function lookAt(page, def, zoom, dy) {
  await page.evaluate(([def, zoom, dy]) => {
    const g = window.__game;
    const me = g.b.units.find((x) => x.alive && x.def === def) ?? g.b.units.find((x) => x.alive && x.side === 'hero');
    const s = g.sprites.get(me.id);
    g.manualCam = true;
    g.tx = g.cx = s.x;
    g.ty = g.cy = s.y + dy;
    g.zoom = g.tzoom = zoom;
  }, [def, zoom, dy]);
  await page.waitForTimeout(1500);
}
const hero = 'const me = g.b.units.find((x) => x.alive && x.side === "hero" && x.def === arg.def) ?? g.b.units.find((x) => x.alive && x.side === "hero");';
const nearFoe = 'const foes = g.b.units.filter((x) => x.alive && x.side === "foe" && !x.under).sort((x, y) => Math.abs(x.u - me.u) + Math.abs(x.v - me.v) - Math.abs(y.u - me.u) - Math.abs(y.v - me.v) || x.id - y.id);';

for (const [w, h] of SIZES) {
  const size = `${w}x${h}`;
  // 1. Wall of Fire: the Wizard's mana filled until the wall is laid; held as it stands across the lane.
  {
    const { ctx, page } = await open(w, h);
    await page.waitForFunction(() => {
      const g = window.__game;
      if (g.b.walls?.some((x) => x.kind === 'fire')) return true;
      if (g.b.phase === 'deploy') document.getElementById('fight')?.click(); // (the wave was won first: on to the next)
      const k = g.b.units.find((x) => x.def === 'wizard' && x.alive);
      if (k) k.charge = 100;
      return false;
    }, null, { timeout: 30000, polling: 'raf' }).catch(() => {});
    const wall = await page.evaluate(() => {
      const g = window.__game;
      const ws = g.b.walls?.filter((x) => x.kind === 'fire') ?? [];
      if (!ws.length) return 'none';
      const mid = ws[Math.floor(ws.length / 2)];
      const u = mid.i % g.b.board.w, v = Math.floor(mid.i / g.b.board.w);
      const any = g.b.units.find((x) => x.alive);
      const s = g.sprites.get(any.id);
      g.manualCam = true;
      g.tx = g.cx = s.x + (u - any.u - (v - any.v)) * 32;
      g.ty = g.cy = s.y + (u - any.u + (v - any.v)) * 16 - 20;
      g.zoom = g.tzoom = 1.8;
      return `${ws.length} tiles round ${u},${v}`;
    });
    await runThenHold(page, 900);
    await page.screenshot({ path: `docs/samples/spells-b6-wall-${size}.png` });
    console.log(size, 'wall of fire', wall);
    await ctx.close();
  }
  // 2. Meteor Swarm: the Wizard's meter filled and his ultimate ordered; held as the first meteor lands and throws the foe at its heart.
  {
    const { ctx, page } = await open(w, h);
    await page.evaluate(() => { const g = window.__game; for (const x of g.b.units) if (x.side === 'hero') x.charge = 0; const k = g.b.units.find((x) => x.def === 'wizard'); k.charge2 = 100; k.ultOrder = g.b.t; k.busyUntil = g.b.t; });
    // (ordered again until a meteor is falling: he may be busy, or nothing in reach, or the wave already won, when first asked)
    await page.waitForFunction(() => {
      const g = window.__game;
      const p = g.b.pending.find((p) => p.throws);
      if (p) {
        for (const f of g.b.units) if (f.side === 'foe' && f.alive && Math.abs(f.u - p.u) <= 1 && Math.abs(f.v - p.v) <= 1) { f.maxHp *= 8; f.hp = f.maxHp; }
        return true;
      }
      if (g.b.phase === 'deploy') document.getElementById('fight')?.click();
      const k = g.b.units.find((x) => x.def === 'wizard' && x.alive);
      if (k && (k.charge2 ?? 0) < 100) { k.charge2 = 100; k.ultOrder = g.b.t; }
      return false;
    }, null, { timeout: 30000, polling: 'raf' }).catch(() => {});
    console.log(size, 'meteor', await page.evaluate(() => { const g = window.__game; const p = g.b.pending.find((p) => p.throws); return p ? `${p.u},${p.v} at ${g.b.t}` : `none: t ${g.b.t} phase ${g.b.phase}`; }));
    await page.evaluate(() => { const g = window.__game; const p = g.b.pending.find((p) => p.throws); if (!p) return; const s = g.sprites.get(p.to); if (!s) return; g.manualCam = true; g.tx = g.cx = s.x; g.ty = g.cy = s.y + 10; g.zoom = g.tzoom = 1.8; });
    await page.waitForFunction(() => { const g = window.__game; return g.b.units.some((x) => x.air !== undefined && x.air > g.b.t); }, null, { timeout: 8000, polling: 'raf' }).catch(() => {});
    await runThenHold(page, 120);
    await page.screenshot({ path: `docs/samples/spells-b6-meteor-${size}.png` });
    console.log(size, 'thrown', await page.evaluate(() => JSON.stringify(window.__game.b.units.filter((x) => x.air !== undefined && x.air > window.__game.b.t).map((x) => x.def))));
    await ctx.close();
  }
}
console.log('page errors:', errors);
await browser.close();
srv.close();
process.exit(errors ? 1 : 0);
