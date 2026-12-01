// HERO-HIRES (docs/notes/hero-hires.md): how many of each hero picture's own pixels reach the phone's screen. After `npm run web`:
//   node tools/hero-hires/shots.mjs [prefix] [scene ...]
// Scenes: deploy (the board, Auto placed), bench (the deploy's bench cards, none placed), fight (the fight's hero rows), awake (the same with two heroes awakened). Each at
// 393x852, 360x780 and 412x915 at a device pixel ratio of 3 (`SIZES=393` for one size), as a phone draws it. Writes
// docs/samples/hero-hires/<prefix>-<scene>-<w>.png, a 3x close-up of a hero on the board and of the portraits (…-zoom-*.png), and prints the
// measures: each fighter's sheet pixels to CSS and device pixels, the stage's resolution, each portrait's canvas against its CSS box.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9031);
const root = process.env.ROOT ?? 'out/web';
const args = process.argv.slice(2);
const SCENES = ['deploy', 'bench', 'fight', 'awake'];
const prefix = args[0] && !SCENES.includes(args[0]) ? args.shift() : 'after';
const want = args.length ? args : SCENES;
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const DPR = 3;
const OUT = 'docs/samples/hero-hires';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
let errors = 0;
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];

async function open(w, h, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultNavigationTimeout(180000);
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, party, xp, extra]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('hh-set')) return;
    sessionStorage.setItem('hh-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'tower', 'castle', 'calamity'], ...extra }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, [PARTY, PARTY, xpAt(32), extra]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #bossCard { display: none !important; }' });
  return { ctx, page };
}

/** Into an army run's wave 3 with `party` (deployed by Auto); `go` starts the fight and waits until the two sides meet. */
async function army(page, party, go = true) {
  await page.evaluate(([party, go]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    if (go !== 'bench') g.autoArrange(true);
  }, [party, go]);
  await page.waitForTimeout(1500);
  if (go !== true) return;
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => {
    const u = window.__game.b.units.filter((x) => x.alive);
    return u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 2));
  }, null, { timeout: 25000, polling: 200 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__game.sceneHold = 1; });
  await page.waitForTimeout(400);
}

/** The measures: the stage, each hero's sprite on it, and every portrait canvas. */
const measure = (page) => page.evaluate(() => {
  const g = window.__game;
  const res = g.app.renderer.resolution;
  const sprites = [];
  for (const [id, s] of g.sprites) {
    const u = g.b.units.find((x) => x.id === id);
    if (!u || u.side !== 'hero' || u.owner !== undefined) continue;
    const m = s.body.worldTransform;
    const k = Math.hypot(m.a, m.b);
    const b = s.body.getBounds();
    sprites.push({ def: u.def, sheet: s.body.texture?.source?.label ?? '', css: +k.toFixed(3), canvas: +(k * res).toFixed(3), device: +(k * devicePixelRatio).toFixed(3), box: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)], scaleMode: s.body.texture?.source?.scaleMode });
  }
  const pics = (sel) => [...document.querySelectorAll(sel)].filter((c) => c.offsetParent).map((c) => {
    const r = c.getBoundingClientRect();
    return { face: c.classList.contains('heroFace') && !!c.dataset.face, px: c.width, css: Math.round(r.width), device: Math.round(r.width * devicePixelRatio), render: getComputedStyle(c).imageRendering, box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] };
  });
  return { dpr: devicePixelRatio, res, stageRender: getComputedStyle(g.app.canvas).imageRendering, zoom: +(g.zoom ?? 1).toFixed(3), scale: +(g.scale ?? 1).toFixed(3), sprites, bench: pics('#bench .card canvas'), rows: pics('.fhRow .fhPic canvas') };
});

/** A 3x close-up (nearest) of a box of the screenshot, in CSS pixels. */
function zoomCrop(src, box, dst) {
  const [x, y, w, h] = box.map((v) => Math.round(v * DPR));
  execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open(${JSON.stringify(src)}).crop((${x}, ${y}, ${x + w}, ${y + h}))
im.resize((im.width * 3, im.height * 3), Image.NEAREST).save(${JSON.stringify(dst)})`]);
  console.log('  wrote', dst);
}

for (const [w, h] of SIZES) {
  for (const scene of want) {
    const { ctx, page } = await open(w, h, scene === 'awake' || scene === 'bench' ? { awakened: { cleric: 1, archer: 1 }, shards: { cleric: 9999, archer: 9999 } } : {});
    try {
      await army(page, PARTY, scene === 'deploy' ? false : scene === 'bench' ? 'bench' : true);
      // (TRY=res3, linear or res3linear: the cheap fixes tried by hand, the stage drawn at the device's ratio and/or the heroes' sheets
      //  sampled linearly with mipmaps)
      if (process.env.TRY) await page.evaluate((t) => {
        const g = window.__game;
        if (t.includes('res3')) { g.app.renderer.resize(g.app.screen.width, g.app.screen.height, devicePixelRatio); g.app.canvas.style.imageRendering = 'auto'; }
        if (t.includes('linear')) for (const s of g.sprites.values()) { const src = s.body.texture.source; src.scaleMode = 'linear'; src.autoGenerateMipmaps = true; src.updateMipmaps?.(); }
        g.sceneHold = 0;
      }, process.env.TRY);
      await page.waitForTimeout(1200);
      if (process.env.TRY) await page.evaluate(() => { window.__game.sceneHold = 1; });
      // (a card a new moment tells (a tutorial, an unlock) sent away, so none stands over the picture)
      for (let i = 0; i < 6; i++) {
        const had = await page.evaluate(() => {
          const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Skip|Close)/.test(x.textContent.trim()) && x.closest('.ornateMenu, #tutorialCard, dialog, [class*=om]'));
          b?.click();
          return !!b;
        });
        if (!had) break;
        await page.waitForTimeout(400);
      }
      const m = await measure(page);
      console.log(scene, `${w}x${h}`, JSON.stringify(m));
      const path = `${OUT}/${prefix}-${scene}-${w}.png`;
      await page.screenshot({ path });
      console.log('  wrote', path);
      if (w === 393) {
        const knight = m.sprites.find((s) => s.def === (scene === 'deploy' ? 'knight' : 'samurai')) ?? m.sprites[0];
        if (knight) zoomCrop(path, [knight.box[0] - 6, knight.box[1] - 6, knight.box[2] + 12, knight.box[3] + 12], `${OUT}/${prefix}-zoom-board-${scene}.png`);
        const pics = scene === 'bench' ? m.bench : scene === 'deploy' ? [] : m.rows;
        if (pics.length) {
          const xs = pics.map((p) => p.box);
          const x0 = Math.min(...xs.map((b) => b[0])), y0 = Math.min(...xs.map((b) => b[1]));
          const x1 = Math.max(...xs.map((b) => b[0] + b[2])), y1 = Math.max(...xs.map((b) => b[1] + b[3]));
          // (the first two portraits only, so the close-up stays a readable size)
          const two = xs.slice(0, 2);
          const tx1 = Math.max(...two.map((b) => b[0] + b[2])), ty1 = Math.max(...two.map((b) => b[1] + b[3]));
          zoomCrop(path, [x0 - 2, y0 - 2, Math.min(x1, tx1) - x0 + 4, Math.min(y1, ty1) - y0 + 4], `${OUT}/${prefix}-zoom-${scene === 'bench' ? 'bench' : 'rows'}-${scene}.png`);
        }
      }
    } catch (e) {
      errors++;
      console.log('FAILED', scene, w, String(e.message).split('\n')[0]);
    }
    await ctx.close();
  }
}
console.log('page errors:', errors);
await browser.close();
srv.close();
process.exit(errors ? 1 : 0);
