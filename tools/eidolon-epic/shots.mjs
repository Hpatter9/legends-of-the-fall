// EIDOLON-EPIC's photographs (docs/notes/eidolon-epic.md), from EIDOLON-BLENDER's (tools/blender-fx/eidolons/shots.mjs): a call frame by
// frame in a real fight on a clock of our own, every STEP ms (150) to END (9000), at a phone's size; `strip.py` beside it joins them.
//
//   npm run web && PORT=9071 OUT=<dir> node tools/eidolon-epic/shots.mjs --picks askel [--size 360x780] [--short] [--reduced] [--saver]
//
// `QUERY='?seventh=1' ... --picks duchess`: the seventh, while her switch is off (DUCHESS-EIDOLON).
// `--clip` films a clip instead (the owner's videos): at two device pixels, a frame every 32 ms (31.25 a second) from half a second before
// the horn to a second after the call ends; `clip.sh` beside it makes the MP4.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { settled } from '../lib/settledSave.mjs';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 9061);
const OUT = process.env.OUT ?? 'out/eidolon-epic/shots';
const SAVER = args.includes('--saver');
const SIZE = opt('--size', '393x852');
const [W, H] = SIZE.split('x').map(Number);
const PICKS = opt('--picks', 'askel').split(',');
// (the wave: 15 is the Orc Warband's last boss, who outlives a call; a plain wave such as 3 ends on the strike)
const STAGE = Number(opt('--stage', '15'));
// (`--army infernal`: the army whose wave is filmed; orcs by default)
const ARMY = opt('--army', 'orcs');
const SHORT = args.includes('--short');
const REDUCED = args.includes('--reduced');
const HORN = args.includes('--horn');
const CLIP = args.includes('--clip');
const TAG = `${SIZE === '393x852' ? '' : `-${W}`}${SHORT ? '-short' : ''}${REDUCED ? '-reduced' : ''}${SAVER ? '-saver' : ''}`;
mkdirSync(OUT, { recursive: true });

const root = process.env.ROOT ?? 'out/web';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
let errors = 0;
let missing = 0;

// (the horn blown: since 0.688 a tap opens the horn's fan, and the call starts once the Eidolon's node is picked and has flared)
async function blow(page, pick) {
  await page.evaluate(() => document.querySelector('.ehFight').click());
  const fan = await page.evaluate((id) => { const b = document.querySelector(`.hfLayer.hfOpen .hfNode[data-id="${id}"]`); if (b) b.click(); return !!b; }, pick);
  if (fan) await page.waitForFunction(() => !!window.__game.eid.playing, null, { timeout: 15000 }).catch(() => console.log('FAIL the call did not start', pick));
}

async function open(eidolons, confirmed) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: CLIP ? 2 : 1, hasTouch: true, reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  page.on('response', (r) => { if (r.status() === 404) { missing++; console.log('404', r.url()); } });
  await page.addInitScript(([owned, xp, short, eid, saver, settledParts]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('eh-set')) return;
    sessionStorage.setItem('eh-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'castle'], ...(eid ? { eidolons: eid } : {}) }, settledParts)));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(short ? { eidolonFull: false } : {}), ...(saver ? { saver: true } : {}) }));
  }, [PARTY, xpAt(40), SHORT, eidolons, SAVER, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
  await page.goto(`http://localhost:${PORT}/${process.env.QUERY ?? ''}`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.evaluate(() => {
    const g = window.__game;
    const seen = new Map();
    window.__step = (ms) => {
      for (let t = 0; t < ms; t += 16) {
        g.frame(16, 16);
        // (every animation seen so far is stepped, not only those the page lists now: a paused one still in its delay is not listed, and
        // would never start; one the page has cancelled (idle) is left alone)
        for (const a of new Set([...seen.keys(), ...document.getAnimations()])) {
          if (!a.effect?.target?.isConnected || a.playState === "idle") continue;
          // (the freeze on the blow holds the call's own animations, as the page's stylesheet does: `.ecLayer.stop`)
          if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; }
          // (an animation begun in this frame is shown at its start in it, as the page shows it; it moves on from the next)
          const at = seen.has(a) ? seen.get(a) + 16 : 0;
          seen.set(a, at);
          if (a.playbackRate !== 0) a.playbackRate = 0;
          a.currentTime = at;
        }
      }
      g.app.render();
    };
    window.__until = (ok, max) => {
      for (let t = 0; t < max; t += 16) {
        if (ok()) return true;
        window.__step(16);
      }
      return ok();
    };
  });
  return { ctx, page };
}

async function intoFight(page, party) {
  await page.evaluate(([party, stage, ARMY]) => {
    const g = window.__game;
    g.app.ticker.start();
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: ARMY }, stage: stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [party, STAGE, ARMY]);
  await page.waitForTimeout(800);
}

// (the cards a new save is told things with, and an army's film, each sent away, so none stands over the fight)
const gotIt = async (page) => { for (let i = 0; i < 10; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('#filmHost .efSkip')].find((x) => x.getClientRects().length) ?? [...document.querySelectorAll('button')].find((x) => /^Got it/.test(x.textContent ?? '') && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(450); } };
const WHAT_ENV = process.env.WHAT ?? 'explosion.';
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}${TAG}.png`, timeout: 180000 });

// (a frame every 150 ms across the whole call, and a little of the fight running again)
const FRAMES = [];
const STEP = Number(process.env.STEP ?? 150);
for (let t = 0; t <= Number(process.env.END ?? 9000); t += STEP) FRAMES.push([String(t).padStart(4, '0'), Math.max(t, 16)]);
for (const pick of PICKS) {
  try {
    const { ctx, page } = await open({ horn: 1000, bound: [pick], chosen: pick, confirmed: true, ...(SHORT ? { seen: [pick] } : {}) }, true);
    await intoFight(page, PARTY);
    await gotIt(page);
    // (the fight is begun and the page's own ticker stopped in one step, so every frame of the fight is one of ours: two runs of a
    //  build then show the same picture at the same moment, and two builds can be held against each other frame by frame)
    // (the page's watch on its own loop would start the ticker again within a second: it is told to stand down for the photographs)
    await page.evaluate(() => { document.getElementById('fight').click(); window.__game.watchLoop = () => {}; window.__game.app.ticker.stop(); });
    // (a card the fight brings up is shown by a frame of ours, and sent away before the fight goes on)
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.__step(64));
      await page.waitForTimeout(250);
      await gotIt(page);
    }
    if (CLIP) {
      // (the clip: half a second of the fight, the horn, the whole call and a second after it, a frame every 32 ms)
      let n = 0;
      const frame = async () => { await page.waitForTimeout(40); await page.screenshot({ path: `${OUT}/${pick}-clip-${String(n++).padStart(4, '0')}.png`, timeout: 180000 }); };
      await page.evaluate(() => window.__step(3900 - 512));
      for (let i = 0; i < 16; i++) { await page.evaluate(() => window.__step(32)); await frame(); }
      await blow(page, pick);
      let after = -1;
      for (let t = 0; t < 16000 && after < 1000; t += 32) {
        await page.evaluate(() => window.__step(32));
        await frame();
        const playing = await page.evaluate(() => !!window.__game.eid.playing);
        if (after >= 0 || (!playing && t > 500)) after += 32;
      }
      console.log('clip', pick, n, 'frames');
      await ctx.close();
      continue;
    }
    if (process.env.BLIND) {
      // (BLIND-ART: every foe on the board shown blinded, a look forced for the shot only; then where each stands, its body's top and
      //  where its glare is, on the screen, read as the picture is taken)
      await page.evaluate(() => window.__step(1500));
      await page.evaluate(() => {
        const g = window.__game;
        for (const u of g.b.units.filter((x) => x.side === 'foe' && x.alive)) u.ail = [...(u.ail ?? []), { kind: 'blind', until: g.b.t + 600000, by: 0, every: 1, n: 0 }];
      });
      await page.evaluate(() => window.__step(200));
      await page.waitForTimeout(300);
      const foes = await page.evaluate(() => {
        const g = window.__game;
        const out = [];
        for (const u of g.b.units.filter((x) => x.side === 'foe' && x.alive)) {
          const s = g.sprites.get(u.id);
          if (!s) continue;
          const feet = s.root.toGlobal({ x: 0, y: 0 });
          const top = s.root.toGlobal({ x: 0, y: s.body.y - s.tall / s.sizeNow });
          const glare = s.ail.bits.find((b) => b.part.head)?.sp.getGlobalPosition();
          out.push({ def: u.def, x: Math.round(feet.x), y: Math.round(feet.y), top: Math.round(top.y), glare: glare && [Math.round(glare.x), Math.round(glare.y)] });
        }
        return out;
      });
      await page.screenshot({ path: `${OUT}/blind-${ARMY}-${STAGE}${TAG}.png`, timeout: 180000 });
      writeFileSync(`${OUT}/blind-${ARMY}-${STAGE}${TAG}.json`, JSON.stringify(foes));
      console.log('blind', JSON.stringify(foes));
      await ctx.close();
      continue;
    }
    await page.evaluate(() => window.__step(3900));
    // (the plate: the fight as it stands when the horn is blown, and where its tiles and fighters are on the screen)
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${OUT}/plate.png`, timeout: 180000 });
    const plate = await page.evaluate(() => {
      const g = window.__game;
      const pt = (x, y) => { const p = g.boardView.root.toGlobal({ x, y }); return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]; };
      const cv = g.app.canvas.getBoundingClientRect();
      const k = cv.width / g.app.renderer.width * (g.app.renderer.resolution || 1);
      return {
        canvas: [cv.left, cv.top, cv.width, cv.height], k, w: g.b.board.w, d: g.b.board.d,
        // (world pixels (0,0), (32,16) and (-32,16): tile (0,0)'s centre and one tile along each axis, at height 0)
        world: [g.world.x, g.world.y, g.world.scale.x], root: [g.boardView.root.x, g.boardView.root.y, g.boardView.root.scale.x], rot: g.boardView.rot ?? null, keys: Object.keys(g.boardView).slice(0, 40),
        o: pt(0, 0), u: pt(32, 16), v: pt(-32, 16),
        tiles: g.b.board.tiles.map((t) => t.h),
        units: g.b.units.filter((u) => u.alive).map((u) => ({ side: u.side, def: u.def, u: u.u, v: u.v })),
      };
    });
    writeFileSync(`${OUT}/plate.json`, JSON.stringify(plate));
    console.log('plate', JSON.stringify({ ...plate, tiles: undefined }));
    if (process.env.PLATE_ONLY) { await ctx.close(); continue; }
    await blow(page, pick);
    let at = 0;
    for (const [name, t] of FRAMES) {
      await page.evaluate((ms) => window.__step(ms), t - at);
      at = t;
      await page.waitForTimeout(120);
      await shot(page, `${pick}-${name}`);
      if (process.env.CLOCK) console.log('clock', name, await page.evaluate((WHAT) => JSON.stringify({ call: window.__game.eid.clock, stage: document.querySelector('.ecLayer')?.dataset.stage, stop: document.querySelector('.ecLayer')?.classList.contains('stop'),
        // (WHAT=<part of a sheet's name>: the frames its strips show, as page elements and as pieces of the call's canvases)
        els: [...document.querySelectorAll('.ecFx')].filter((e) => e.style.backgroundImage.includes(WHAT)).map((e) => getComputedStyle(e).backgroundPosition + ' a' + getComputedStyle(e).opacity),
        pieces: (window.__game.eid.cc?.layers ?? []).flatMap((l) => l.pieces).filter((q) => q.look.src.includes(WHAT)).map((q) => { const at = q.pose(window.__game.eid.pieceClock); return at && `${at.col},${at.row ?? 0} a${at.alpha.toFixed(2)}`; }) }), WHAT_ENV));
      if (process.env.PIECES) console.log('pieces', name, await page.evaluate(() => JSON.stringify((window.__game.eid.cc?.layers ?? []).flatMap((l) => l.pieces).map((q) => { const at = q.pose(window.__game.eid.pieceClock); return at && at.alpha > 0.05 ? `${q.look.src.slice(-40)} ${Math.round(at.x)},${Math.round(at.y)} a${at.alpha.toFixed(2)}` : null; }).filter(Boolean))));
      if (process.env.LAYER) console.log('layer', name, await page.evaluate(() => JSON.stringify([...document.querySelector('.ecLayer')?.children ?? []].map((e) => { const cs = getComputedStyle(e); return Number(cs.opacity) > 0.05 && cs.visibility !== 'hidden' && cs.display !== 'none' ? `${e.className} o${Number(cs.opacity).toFixed(2)} ${cs.backgroundImage.slice(0, 40)}` : null; }).filter(Boolean))));
      if (process.env.GEO) console.log('geo', name, await page.evaluate(() => { const e = window.__game.eid; const p = e.p; const r = p?.epic; const b = window.__game.b; return JSON.stringify({ geo: r?.geo, mouth: r?.mouthAt, shape: r && { apex: r.shape.apex, mid: r.shape.mid, dir: r.shape.dir }, frame: p?.strikeFrame, foes: b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => ({ u: u.u, v: u.v, tile: e.opts.tile(u.u, u.v), page: e.pageOf(u.u, u.v) })), safe: e.opts.safe?.(), W: innerWidth, H: innerHeight }); }));
      if (process.env.TRACE) console.log('t', name, await page.evaluate(() => JSON.stringify({ phase: window.__game.b.phase, foes: window.__game.b.units.filter((u) => u.side === 'foe' && u.alive).length, stage: document.querySelector('.ecLayer')?.dataset.stage, hidden: document.querySelector('.ecLayer')?.hidden, card: [...document.querySelectorAll('#waveCard, .waveCard, #result, .result')].filter((e) => !e.hidden && e.getBoundingClientRect().height > 0).length })));
      // (what of the cinematic's own layer shows: the elements by class, solid enough to see)
      if (process.env.DEBUG) console.log(name, await page.evaluate(() => { const n = {}; for (const e of document.querySelectorAll('.ecBoard > *')) { const cs = getComputedStyle(e); if (cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05 && e.getBoundingClientRect().width > 0) { const k = e.className.split(' ').filter((c) => c !== 'ecSp' && c !== 'once' && c !== 'loop' && c !== 'mid').join('.') || e.className; n[k] = (n[k] ?? 0) + 1; } } const br = document.querySelector('.ecBreath'); return JSON.stringify({ n, breath: br && { w: br.style.width, h: br.style.height, t: br.style.transform, v: br.style.visibility } }); }));
    }
    const left = await page.evaluate(() => ({ phase: window.__game.b.phase, called: window.__game.b.eidolon?.called, foes: window.__game.b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => `${u.def} ${Math.round((u.hp / u.maxHp) * 100)}%`), overflow: document.documentElement.scrollWidth > innerWidth }));
    console.log('ok', pick, JSON.stringify(left));
    await ctx.close();
  } catch (e) {
    console.log('FAILED', pick, String(e.message).split('\n')[0]);
  }
}
console.log('page errors:', errors, '404s:', missing);
await browser.close();
srv.close();
