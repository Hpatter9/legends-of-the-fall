// BATTLE-VISTA (docs/notes/battle-vista.md): the view below each battlefield, in a real fight at the three phones. For each land: the
// deploy view, mid-fight, and pinched all the way out and all the way in; each checks that the backdrop covers the whole screen (no
// edge or gap of it showing) and that the page threw nothing.
//
//   npm run web && node tools/battle-vista/shots.mjs [--lands forest,graveyard] [--sizes 393x852] [--out docs/samples/battle-vista]
//     [--only deploy,fight,out,in] [--reduced] [--army orcs]      (--sheet: one contact sheet a size, the lands in rows)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
import { chromiumPath } from '../lib/browser.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ALL = ['highlands', 'forest', 'snow', 'desert', 'volcano', 'dungeon', 'plains', 'autumn', 'swamp', 'graveyard', 'ruins', 'temple', 'crystal', 'forge', 'shrine', 'warcamp', 'oasis'];
const LANDS = opt('--lands', ALL.join(',')).split(',');
const SIZES = opt('--sizes', '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const ONLY = opt('--only', 'deploy,fight,out,in').split(',');
const OUT = opt('--out', 'docs/samples/battle-vista');
const REDUCED = args.includes('--reduced');
const DPR = Number(opt('--dpr', 1));
// (the army whose road is fought: its theme makes the river water or lava, `scenario.ts`; the infernal army's runs lava)
const ARMY = opt('--army', 'orcs');
const PORT = Number(process.env.PORT ?? 9195);
const root = process.env.ROOT ?? 'out/web';
mkdirSync(OUT, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); if (!ok || args.includes('--verbose')) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };

/** Whether the backdrop covers the screen: the painting itself (`strict`, every view: a painting locked to the board is grown about the
 *  board's middle wherever it would be smaller than the screen), or the deep under it. A land without its painting is judged by its
 *  stand-in, which always fills the screen. */
const covers = (page, strict = true) => page.evaluate((strict) => {
  const sky = document.getElementById('sky');
  const pic = sky?.querySelector('.bvPaint');
  const fill = sky?.querySelector('.bvFill') ?? sky?.querySelector('.bvDeep') ?? sky;
  const r = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
  const coversScreen = (e) => { const b = e.getBoundingClientRect(); return b.left <= 0.5 && b.top <= 0.5 && b.right >= innerWidth - 0.5 && b.bottom >= innerHeight - 0.5; };
  if (!coversScreen(fill)) return { ok: false, box: r(fill), paint: null };
  if (!strict || !pic) return { ok: true, box: r(fill), paint: pic ? r(pic) : null };
  // (the painting's own parallelogram, from its matrix, must hold the room the player sees above the hero panel)
  const m = new DOMMatrix(getComputedStyle(pic).transform);
  const W = pic.offsetWidth, H = pic.offsetHeight;
  // (its full extent: the feather at its rim melts into the blurred copy of itself behind it, so it is no edge)
  const fx = 0, fy = 0;
  const quad = [[fx, fy], [W - fx, fy], [W - fx, H - fy], [fx, H - fy]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const panel = document.getElementById('panel')?.getBoundingClientRect();
  const foot = panel && panel.top > 0 ? panel.top : innerHeight;
  const inside = ([x, y]) => quad.every((a, i) => { const b = quad[(i + 1) % 4]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -0.5; });
  const ok = [[0, 0], [innerWidth, 0], [0, foot], [innerWidth, foot]].every(inside);
  return { ok, box: quad.map((q) => q.map(Math.round).join(',')).join(' '), paint: r(pic) };
}, strict);

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, hasTouch: true, reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([owned]) => {
    if (sessionStorage.getItem('bv-set')) return;
    sessionStorage.setItem('bv-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [PARTY]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.mouse.click(Math.round(w / 2), 300);
  const gotIt = async () => { for (let i = 0; i < 10; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it.*|Skip tutorial|Skip)$/.test(x.textContent ?? '') && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(400); } };
  for (const land of LANDS) {
    const tag = `${land}-${w}x${h}${REDUCED ? '-reduced' : ''}`;
    await page.evaluate(([party, land, army]) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, area: land, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => {});
      g.startRun(r);
      g.autoArrange(true);
    }, [PARTY, land, ARMY]);
    await page.waitForTimeout(1600);
    for (let k = 0; k < 6; k++) {
      await gotIt();
      await page.waitForTimeout(500);
    }
    check((await page.evaluate(() => window.__game.b.board.area)) === land, `${tag}: the fight is on ${land}`);
    if (ONLY.includes('deploy')) {
      const c = await covers(page);
      check(c.ok, `${tag} deploy: the backdrop covers the screen (${c.box})`);
      await page.screenshot({ path: `${OUT}/${tag}-deploy.png` });
    }
    await page.evaluate(() => document.getElementById('fight').click());
    await page.waitForTimeout(500);
    await gotIt();
    await page.evaluate(() => { for (const u of window.__game.b.units) { u.maxHp *= 50; u.hp = u.maxHp; } });
    await page.waitForTimeout(1800);
    if (ONLY.includes('fight')) {
      const c = await covers(page);
      check(c.ok, `${tag} fight: the backdrop covers the screen (${c.box})`);
      await page.screenshot({ path: `${OUT}/${tag}-fight.png` });
    }
    // (pinched all the way out, then all the way in about the board's middle, as the player's fingers would)
    for (const [k, which] of [['out', 'lo'], ['in', 'hi']]) {
      if (!ONLY.includes(k)) continue;
      await page.evaluate((which) => { const g = window.__game; const l = g.camLimits(); g.zoomTo(l[which], innerWidth / 2, innerHeight * 0.4); }, which);
      await page.waitForTimeout(400);
      const c = await covers(page);
      check(c.ok, `${tag} pinched ${k}: the backdrop covers the screen (${c.box}; painting ${c.paint})`);
      await page.screenshot({ path: `${OUT}/${tag}-${k}.png` });
    }
    // (and dragged to each corner of its reach, pinched out: the backdrop still covers)
    if (ONLY.includes('out')) {
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        await page.evaluate(([dx, dy]) => { const g = window.__game; const l = g.camLimits(); g.zoomTo((l.lo + 1) / 2, innerWidth / 2, innerHeight * 0.4); g.cx += dx * 5000; g.cy += dy * 5000; g.tx = g.cx; g.ty = g.cy; g.clampCam(); g.place(); }, [dx, dy]);
        await page.waitForTimeout(120);
        const c = await covers(page);
        check(c.ok, `${tag} dragged to a corner (${dx}, ${dy}): the backdrop covers the screen (${c.box})`);
      }
    }
    check(errors.length === 0, `${tag}: no page errors (${errors.join('; ')})`);
    errors.length = 0;
  }
  await ctx.close();
}
await browser.close();
srv.close();
console.log(fails.length ? `${fails.length} failed` : 'all checks passed');
process.exit(fails.length ? 1 : 0);
