// MEMORY-CLIMB (docs/notes/memory-climb.md): what a long session keeps in graphics memory, fight after fight. Many fights in a row on a
// throttled phone page (393x852, CPU x4), the Auto switches on; after each fight (and the trip to the camp and back that follows it, for
// the run modes) the textures the renderer holds are counted (MB at four bytes a pixel, as FREEZE-FIX's soak counts them) and listed by
// what they are (a picture's file, a canvas and its size, a render target), with the page's canvases and the JS heap. `diff.py` beside it
// says what grew between two fights.
//
//   npm run web && node tools/memory-climb/climb.mjs [--fights 16] [--cpu 4] [--modes same,varied,waves]
//     same     a new run each fight, the same party and army, a trip to the camp and back between runs
//     varied   a new run each fight, a new party and army each time (the content met grows), the camp trip too
//     waves    one run's waves one after another, as a player goes on from the result
//   ROOT=<a build's folder> measures another build; OUT=<folder> for the records (memory.json).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 8702);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'out/memory-climb';
const FIGHTS = Number(opt('--fights', '16'));
const CPU = Number(opt('--cpu', '4'));
const MODES = opt('--modes', 'same,varied,waves').split(',');
mkdirSync(OUT, { recursive: true });

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${ROOT}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const PINNED = chromiumPath();
const browser = await chromium.launch({ ...(PINNED ? { executablePath: PINNED } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const HEROES = ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'lightningMage', 'paladin', 'kraken', 'kunoichi', 'minotaur', 'beastmaster', 'barbarian', 'druid', 'ranger', 'wanderer', 'lancer', 'gorgon', 'werewolf', 'reaper', 'dragoon'];
const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'infernal', 'yokai'];
const results = {};

/** The page's inventory: every texture the renderer holds, by what it is; the page's canvases; the heap. */
const INVENTORY = () => {
  window.gc?.();
  const list = window.__game?.app?.renderer?.texture?.managedTextures ?? [];
  const by = new Map();
  let px = 0;
  for (const t of list) {
    if (!t) continue;
    const w = t.pixelWidth ?? t.width ?? 0;
    const h = t.pixelHeight ?? t.height ?? 0;
    px += w * h;
    const r = t.resource;
    let key;
    if (r && typeof r.src === 'string' && r.src) key = r.src.startsWith('data:') ? `data:${r.src.length}` : r.src.replace(/^https?:\/\/[^/]+\//, '').replace(/-[A-Z0-9]{8}\.(webp|png)$/, '.$1');
    else if (r && (r instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== 'undefined' && r instanceof OffscreenCanvas))) key = `canvas ${w}x${h}`;
    else if (r && typeof ImageBitmap !== 'undefined' && r instanceof ImageBitmap) key = `bitmap ${w}x${h}`;
    else key = `target ${w}x${h}`;
    const e = by.get(key) ?? { n: 0, mb: 0 };
    e.n++;
    e.mb += (w * h * 4) / 1e6;
    by.set(key, e);
  }
  const canvases = [...document.querySelectorAll('canvas')];
  return {
    textures: list.length,
    mb: +((px * 4) / 1e6).toFixed(1),
    heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6),
    canvases: canvases.length,
    canvasMb: +(canvases.reduce((n, c) => n + c.width * c.height * 4, 0) / 1e6).toFixed(1),
    nodes: (() => { let n = 0; const walk = (c) => { n++; for (const k of c.children ?? []) walk(k); }; if (window.__game?.app?.stage) walk(window.__game.app.stage); return n; })(),
    by: Object.fromEntries([...by].map(([k, v]) => [k, { n: v.n, mb: +v.mb.toFixed(2) }])),
    // (KEEP-LEAN: the fighters' sheets on the card, each with the seconds since it was last drawn; and the large kept sheets' state)
    units: list.filter((t) => t && typeof t.resource?.src === 'string' && t.resource.src.includes('/units/')).map((t) => `${t.resource.src.replace(/^.*\/units\//, '')} ${((performance.now() - (t._gcLastUsed ?? -1)) / 1000).toFixed(0)}s`),
    kept: window.__kept?.state?.() ?? null,
  };
};

for (const mode of MODES) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  let errors = 0;
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  page.on('console', (m) => { if (m.type() === 'warning' && /graphics card/.test(m.text())) console.log('PAGE WARNING', m.text().slice(0, 300)); });
  await page.addInitScript(([owned, xp, settledParts]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('mc-set')) return;
    sessionStorage.setItem('mc-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts', 'wildwood', 'infernal', 'yokai', 'castle'], ultAuto: true, spellAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), shards: {}, stars: {}, ...settledParts }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 3, quips: false }));
  }, [HEROES, xpAt(34), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 } })]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#tip, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #coachCard, .toast { display: none !important; }' });
  const fights = [];
  const start = await page.evaluate(INVENTORY);
  console.log(`${mode} start: ${start.mb} MB, ${start.textures} textures, ${start.canvases} canvases`);
  let fresh = true;
  for (let f = 0; f < FIGHTS; f++) {
    const same = mode !== 'varied';
    const party = same ? ['knight', 'cleric', 'wizard', 'archer', 'samurai'] : [0, 1, 2, 3, 4].map((i) => HEROES[(f * 3 + i * 4) % HEROES.length]);
    const army = same ? 'orcs' : ARMIES[f % ARMIES.length];
    if (fresh) {
      await page.evaluate(([party, army, stage, seed]) => {
        const g = window.__game;
        for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
        g.closeResult?.();
        const r = JSON.parse(JSON.stringify(g.run));
        Object.assign(r, { seed, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
        document.getElementById('home').hidden = true;
        g.startRun(r);
      }, [party, army, mode === 'waves' ? 1 : 3 + (f % 4), 1000 + f * 7919]);
      await page.waitForTimeout(900);
    }
    await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); g.speed = 3; });
    for (let i = 0; i < 240; i++) {
      await page.waitForTimeout(500);
      const phase = await page.evaluate(() => { document.getElementById('bossCard')?.click(); for (const el of document.querySelectorAll('#tipGot')) el.click(); return window.__game.b.phase; });
      if (phase !== 'fight') break;
    }
    if (mode === 'waves') {
      // (on from the result to the next wave's deploy, as a player goes; a run that ends starts again)
      await page.evaluate(() => { window.__endB = window.__game.b; });
      let on = false;
      for (let i = 0; i < 60 && !on; i++) {
        await page.waitForTimeout(500);
        const at = await page.evaluate(() => {
          const g = window.__game;
          const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
          if (g.b !== window.__endB && g.b.phase === 'deploy' && !g.homeUp) return 'next';
          for (const el of document.querySelectorAll('.rvRow button:last-child, #tipGot, .omVeil .omPrimary')) el.click();
          const r = document.getElementById('result');
          if (vis(r)) {
            r.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            const next = document.getElementById('next');
            if (vis(next) && !g.passing) next.click();
          }
          return g.homeUp || ((g.run.over || g.run.cleared) && !vis(r)) ? 'over' : 'wait';
        });
        if (at === 'next') on = true;
        if (at === 'over') break;
      }
      fresh = !on;
    } else {
      // (the run is left for the camp, a moment there, and the next run begins from it)
      await page.evaluate(() => { const g = window.__game; for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click(); g.closeResult?.(); g.home.open(); });
      await page.waitForTimeout(2500);
    }
    await page.waitForTimeout(1500);
    const inv = await page.evaluate(INVENTORY);
    fights.push(inv);
    console.log(`${mode} fight ${f + 1}: ${inv.mb} MB in ${inv.textures} textures; ${inv.canvases} canvases (${inv.canvasMb} MB); ${inv.nodes} on the stage; heap ${inv.heap} MB`);
  }
  results[mode] = { start, fights, errors };
  console.log(`== ${mode}: ${fights.map((x) => x.mb).join(' ')} MB; page errors ${errors}`);
  await ctx.close();
}
writeFileSync(`${OUT}/memory.json`, JSON.stringify(results));
await browser.close();
srv.close();
