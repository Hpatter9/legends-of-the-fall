// FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): the foes painted again at twice the pixel density, up close in their fights, before and
// after. After `npm run web` (and a build of the old sheets for the before: the note says how):
//   ROOT=<build> node tools/foe-hires/wire-shots.mjs <before|after> [scene ...]
// Scenes: a wave of each army's foes (orcs, undead, beasts, wildwood, infernal, golems) and every boss painted again (the Orc Chieftain,
// the Orc Warlord, the Bone Captain, the Alpha Werewolf, the Boar King, the Gorgon Queen, the Minotaur Champion, the Devil Leader, the
// Nine-Tails, Vaelkhar). Each at 393x852 at a device pixel ratio of 3 (`SIZES=393,360,412` for the others), held as the two sides meet, and a
// 3x close-up (nearest) of each foe on the board: docs/samples/foe-hires-wire/<prefix>-<scene>-<w>.webp and
// <prefix>-zoom-<scene>-<sheet>.webp.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9035);
const root = process.env.ROOT ?? 'out/web';
const args = process.argv.slice(2);
/** Each scene: the army, its wave, and (Vaelkhar's) the foe made his for the picture (looks only: a tool's swap, not a fight's). */
const SCENES = {
  orcs: ['orcs', 6], undead: ['undead', 4], beasts: ['beasts', 4], whiteWolf: ['beasts', 2], wildwood: ['wildwood', 1], infernal: ['infernal', 3], golems: ['golems', 3],
  chieftain: ['orcs', 8], warlord: ['orcs', 15], boneCaptain: ['undead', 8], alpha: ['beasts', 8], boarKing: ['beasts', 15],
  gorgonQueen: ['labyrinth', 8], minotaurChampion: ['labyrinth', 15], devilLeader: ['infernal', 8], nineTails: ['yokai', 8], vaelkhar: ['golems', 3, 'vaelkharKing'],
};
const prefix = args[0] && !(args[0] in SCENES) ? args.shift() : 'after';
const want = args.length ? args : Object.keys(SCENES);
const SIZES = (process.env.SIZES ?? '393').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const DPR = 3;
const OUT = process.env.OUT ?? 'docs/samples/foe-hires-wire';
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

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultNavigationTimeout(180000);
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, xp]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('fh-set')) return;
    sessionStorage.setItem('fh-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [PARTY, xpAt(40)]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  // (ART-WIRE-7: since CASTLE-GATES an old save's first load shows its one-time card, "Each feature has its building", over the camp; it
  //  is closed here, as a player would, before the fight is started)
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(400);
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #bossCard, .notice, .toast { display: none !important; }' });
  return { ctx, page };
}

async function clear(page) {
  for (let i = 0; i < 8; i++) {
    const had = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it.*|Skip tutorial|Skip)$/.test(x.textContent.trim()));
      b?.click();
      return !!b;
    });
    if (!had) break;
    await page.waitForTimeout(400);
  }
}

/** Into `army`'s wave `stage`, deployed by Auto; the fight started and held once the two sides meet. */
async function fightAt(page, army, stage) {
  await page.evaluate(([party, army, stage]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY, army, stage]);
  for (let k = 0; k < 3; k++) { await page.waitForTimeout(600); await clear(page); }
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(500);
  await clear(page);
  await page.evaluate(() => { for (const u of window.__game.b.units) { u.maxHp *= 50; u.hp = u.maxHp; } });
  await page.waitForFunction(() => {
    const u = window.__game.b.units.filter((x) => x.alive);
    return u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 3));
  }, null, { timeout: 25000, polling: 200 }).catch(() => {});
  await page.waitForTimeout(1200);
  await clear(page);
  await page.evaluate(() => { window.__game.sceneHold = 1; });
  await page.waitForTimeout(500);
}

/** The measures: the stage, and each foe's sprite on it (sheet pixels to CSS and device pixels, its sampling, its box). */
const measure = (page) => page.evaluate(() => {
  const g = window.__game;
  const res = g.app.renderer.resolution;
  const foes = [];
  const c = g.app.canvas.getBoundingClientRect();
  for (const [id, s] of g.sprites) {
    const u = g.b.units.find((x) => x.id === id);
    if (!u || u.side !== 'foe' || !u.alive) continue;
    const m = s.body.worldTransform;
    const k = Math.hypot(m.a, m.b);
    const b = s.body.getBounds();
    foes.push({ id, def: u.def, sheet: s.sheet ?? '', css: +k.toFixed(3), device: +(k * devicePixelRatio).toFixed(3), box: [Math.round(b.x + c.left), Math.round(b.y + c.top), Math.round(b.width), Math.round(b.height)], scaleMode: s.body.texture?.source?.scaleMode });
  }
  return { dpr: devicePixelRatio, res, stageRender: getComputedStyle(g.app.canvas).imageRendering, zoom: +(g.zoom ?? 1).toFixed(3), scale: +(g.scale ?? 1).toFixed(4), foes };
});

/** `GPU=1`: no shots; what the fight's pictures hold on the graphics card (4 bytes a pixel, every picture the renderer has handed over),
 * and the fighters' sheets among them. */
const GPU = !!process.env.GPU;
const gpu = (page) => page.evaluate(() => {
  const g = window.__game;
  const r = g.app.renderer;
  const all = r.texture.managedTextures.filter(Boolean);
  const mb = (list) => +(list.reduce((s, t) => s + t.pixelWidth * t.pixelHeight * 4, 0) / 1048576).toFixed(1);
  const src = (t) => String(t.resource?.currentSrc ?? t.resource?.src ?? '');
  const sheets = new Set([...g.sprites.values()].map((s) => s.body?.texture?.source).filter(Boolean));
  const foeSheets = [...sheets].filter((t) => /units\//.test(src(t)));
  return { onCard: mb(all), pictures: all.length, fightersSheets: mb([...sheets]), unitSheets: foeSheets.map((t) => `${src(t).split('/').pop()} ${t.pixelWidth}x${t.pixelHeight}`) };
});

/** Every PNG in `dir` turned to WebP (the close-ups at a higher quality, their pixels being the point). */
function toWebp(dir) {
  execFileSync('python3', ['-c', `
import glob, os
from PIL import Image
for f in glob.glob(${JSON.stringify(dir)} + '/*.png'):
    if os.path.basename(f).startswith('check-'): continue
    Image.open(f).save(f[:-4] + '.webp', quality=90 if 'zoom' in f else 80, method=6)
    os.remove(f)`]);
}

/** A 3x close-up (nearest) of a box of the screenshot, in CSS pixels. */
function zoomCrop(src, box, dst) {
  const [x, y, w, h] = box.map((v) => Math.round(v * DPR));
  execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open(${JSON.stringify(src)})
im = im.crop((max(0, ${x}), max(0, ${y}), min(im.width, ${x + w}), min(im.height, ${y + h})))
im.resize((im.width * 3, im.height * 3), Image.NEAREST).save(${JSON.stringify(dst)})`]);
}

for (const [w, h] of SIZES) {
  for (const scene of want) {
    const [army, stage, swap] = SCENES[scene];
    const { ctx, page } = await open(w, h);
    try {
      await fightAt(page, army, stage);
      if (swap) {
        // (Vaelkhar for the picture: the nearest foe drawn as his trial's being, its sprite made again; looks only)
        await page.evaluate((def) => {
          const g = window.__game;
          const f = g.b.units.filter((u) => u.side === 'foe' && u.alive).sort((a, b) => a.v - b.v)[0];
          if (!f) return;
          f.def = def;
          g.sprites.get(f.id)?.root.destroy({ children: true });
          g.sprites.delete(f.id);
          g.syncSprites();
        }, swap);
        await page.waitForTimeout(800);
      }
      if (process.env.SAMPLE) {
        // (`SAMPLE=1`: each foe's sprite scale read ten times, 300 ms apart, to tell a pose's squash from a size)
        const seen = [];
        for (let k = 0; k < 10; k++) {
          seen.push((await measure(page)).foes.map((f) => `${f.sheet} ${f.device}`).join(', '));
          await page.evaluate(() => { window.__game.sceneHold = 0; });
          await page.waitForTimeout(300);
        }
        console.log(`${prefix} ${scene} ${w}:\n  ${seen.join('\n  ')}`);
        await ctx.close();
        continue;
      }
      if (GPU) {
        console.log(`${prefix} ${scene} ${w}: ${JSON.stringify(await gpu(page))}`);
        await ctx.close();
        continue;
      }
      const path = `${OUT}/${prefix}-${scene}-${w}.png`;
      await page.screenshot({ path });
      const m = await measure(page);
      console.log(`${prefix} ${scene} ${w}: ${m.foes.map((f) => `${f.sheet} x${f.device}`).join(', ')}`);
      if (w === 393) {
        const seen = new Set();
        for (const f of m.foes) {
          if (seen.has(f.sheet)) continue;
          seen.add(f.sheet);
          const [x, y, bw, bh] = f.box;
          // (a foe standing off the screen has no close-up)
          try {
            zoomCrop(path, [x - 6, y - 6, bw + 12, bh + 12], `${OUT}/${prefix}-zoom-${scene}-${f.sheet}.png`);
          } catch {
            console.log(`  ${f.sheet}: off the screen, no close-up`);
          }
        }
      }
    } catch (err) {
      console.log(`${scene} ${w}: ${err.message}`);
      errors++;
    }
    await ctx.close();
  }
}
toWebp(OUT);
console.log(`page errors and faults: ${errors}`);
await browser.close();
srv.close();
