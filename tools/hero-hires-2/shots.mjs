// HERO-HIRES-2 (docs/notes/hero-hires-2.md): the Knight's 2x trial sheets against the sheet now, in the same fight moments. After
// `npm run web`:
//   node tools/hero-hires-2/shots.mjs [variant ...]
// Variants: now (the sheet as shipped), scale2x, esrgan, pixellab (any whose `art-source/hero-hires-2/hero_soldier-<variant>.png` exists;
// the page loads it by the test-only `?hires=` switch, `src/render/sheets.ts`). Views: fit (the camera's own framing mid-fight), pinch (the
// player's pinch at its largest, on the Knight) and ult (the Knight's ultimate, 700 ms into its strike stage). At 393x852 and 412x915 at a device
// pixel ratio of 3 (`SIZES=`). Prints the device pixels a sheet pixel gets in each view, and writes, in docs/samples/hero-hires-2/,
// <view>-<w>.webp: a 3x close-up of the Knight in each variant side by side (labelled), and <view>-<w>-full-now.webp, the whole screen.
// `BIGFIT=1.25` multiplies the camera's own fit for one more view (`bigfit`), the "heroes larger, less board" question.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9041);
const DPR = 3;
const OUT = 'docs/samples/hero-hires-2';
const TMP = 'out/hh2-shots';
const args = process.argv.slice(2);
const VARIANTS = (args.length ? args : ['now', 'scale2x', 'esrgan', 'pixellab']).filter((v) => v === 'now' || existsSync(`art-source/hero-hires-2/hero_soldier-${v}.png`));
const VIEWS = ['fit', 'pinch', 'ult', ...(process.env.BIGFIT ? ['bigfit'] : [])];
const SIZES = (process.env.SIZES ?? '393,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const path = q.url.split('?')[0].slice(1) || 'index.html';
  // (the trial sheets are served from art-source by this tool alone: no build carries them)
  const p = path.startsWith('trial/') ? `art-source/hero-hires-2/${path.slice(6)}` : `out/web/${path}`;
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
let errors = 0;

async function open(w, h, variant) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([party, xp]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('hh2-set')) return;
    sessionStorage.setItem('hh2-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: party, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'tower', 'castle', 'calamity'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [PARTY, xpAt(32)]);
  await page.goto(`http://localhost:${PORT}/?nocool${variant === 'now' ? '' : `&hires=${variant}`}`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #bossCard, .toast, [class*=toast], [class*=Toast] { display: none !important; }' });
  return { ctx, page };
}

/** Every card a new moment tells (a tutorial, an unlock) sent away. */
async function clear(page) {
  for (let i = 0; i < 6; i++) {
    const had = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Skip)/.test(x.textContent.trim()));
      b?.click();
      return !!b;
    });
    if (!had) break;
    await page.waitForTimeout(400);
  }
}

/** Into an army run's wave 3, deployed by Auto, the fight started, until the two sides meet. */
async function fight(page) {
  await clear(page);
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(1500);
  await clear(page);
  await page.evaluate(() => document.getElementById('fight').click());
  // (a card can come up as the fight starts (the Castle opening) and hold it: each is sent away while the two sides close)
  for (let i = 0; i < 60; i++) {
    await clear(page);
    const met = await page.evaluate(() => {
      const u = window.__game.b.units.filter((x) => x.alive);
      return window.__game.b.t > 2000 && u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 2));
    });
    if (met) return;
    await page.waitForTimeout(500);
  }
  throw new Error('the fight never closed');
}

/** The Knight's sprite: its sheet pixels in device pixels, its box on the screen (CSS px). */
const knight = (page) => page.evaluate(() => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.def === 'knight' && x.side === 'hero');
  const s = g.sprites.get(u.id);
  const m = s.body.worldTransform;
  const b = s.body.getBounds();
  return { device: +(Math.hypot(m.a, m.b) * devicePixelRatio).toFixed(2), box: [b.x, b.y, b.width, b.height].map(Math.round), res: g.app.renderer.resolution, tex: s.body.texture.source.pixelWidth };
});

/** Hold everything still: the fight, the picture's loop and the page's animations. */
const freeze = (page) => page.evaluate(() => {
  const g = window.__game;
  g.app.ticker.stop();
  for (const a of document.getAnimations()) a.pause();
});

async function view(page, v) {
  await fight(page);
  if (v === 'fit' || v === 'bigfit') {
    await page.waitForTimeout(1500);
    if (v === 'bigfit') {
      await page.evaluate((k) => { const g = window.__game; g.tzoom = g.zoom = g.zoom * k; }, Number(process.env.BIGFIT));
      await page.waitForTimeout(300);
    }
  } else if (v === 'pinch') {
    await page.evaluate(() => {
      const g = window.__game;
      const u = g.b.units.find((x) => x.def === 'knight' && x.side === 'hero');
      const b = g.sprites.get(u.id).body.getBounds();
      const c = g.app.canvas.getBoundingClientRect();
      const x = c.left + b.x + b.width / 2, y = c.top + b.y + b.height / 2;
      g.zoomTo(g.camLimits().hi, x, y, c.left + c.width / 2, c.top + c.height * 0.4);
    });
    await page.waitForTimeout(1200);
  } else if (v === 'ult') {
    await page.evaluate(() => {
      const g = window.__game;
      const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined);
      for (const u of hs) u.charge2 = 0;
      const u = hs.find((h) => h.def === 'knight');
      u.charge2 = 100;
      // (the order the tap on its row queues, `orderUltimate`)
      (g.b.orders ??= []).push({ t: g.b.t, kind: 'ult', unit: u.id });
      g.b.spells.events.push({ kind: 'ultQueued', by: u.id });
    });
    const seen = [];
    await page.waitForFunction((seen) => {
      const q = window.__game.ultm?.queue;
      const s = q?.stageNow;
      const tag = `${q?.phase}/${s?.name}`;
      if (seen.at(-1) !== tag) seen.push(tag);
      window.__ultSeen = seen;
      return s && s.name === 'strike';
    }, seen, { timeout: 20000, polling: 20 }).catch(async (e) => { console.log('  ult stages seen', await page.evaluate(() => JSON.stringify(window.__ultSeen))); throw e; });
    // (well into the strike: the camera has travelled to it and holds it)
    await page.waitForTimeout(700);
  }
  await freeze(page);
  await page.waitForTimeout(200);
  return knight(page);
}

const measures = {};
for (const [w, h] of SIZES) {
  for (const v of VIEWS) {
    const crops = [];
    for (const variant of VARIANTS) {
      const { ctx, page } = await open(w, h, variant);
      try {
        const k = await view(page, v);
        measures[`${v}-${w}`] = { device: k.device, res: k.res };
        console.log(v, `${w}x${h}`, variant, JSON.stringify(k));
        const shot = `${TMP}/${v}-${w}-${variant}.png`;
        await page.screenshot({ path: shot });
        if (variant === 'now') execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(shot)}).convert('RGB').save(${JSON.stringify(`${OUT}/${v}-${w}-full-now.webp`)}, quality=86)`]);
        crops.push([variant, shot, k.box]);
      } catch (e) {
        errors++;
        console.log('FAILED', v, w, variant, String(e.message).split('\n')[0]);
      }
      await ctx.close();
    }
    if (!crops.length) continue;
    // (one box for every variant: the first's, padded, so the crops line up; each at 3x, nearest, side by side and labelled)
    const [x, y, bw, bh] = crops[0][2];
    const pad = Math.round(Math.max(bw, bh) * 0.15);
    const box = [x - pad, y - pad, bw + pad * 2, bh + pad * 2].map((n) => Math.round(n * DPR));
    execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
items = ${JSON.stringify(crops.map(([n, p]) => [n, p]))}
x, y, w, h = ${JSON.stringify(box)}
scale = max(1, min(3, 900 // max(w, 1)))
tiles = []
for name, path in items:
    im = Image.open(path).convert('RGB').crop((x, y, x + w, y + h))
    tiles.append((name, im.resize((w * scale, h * scale), Image.NEAREST)))
W = sum(t.width for _, t in tiles) + 12 * (len(tiles) - 1)
out = Image.new('RGB', (W, tiles[0][1].height + 30), (18, 18, 22))
d = ImageDraw.Draw(out)
cx = 0
for name, t in tiles:
    out.paste(t, (cx, 30))
    d.text((cx + 6, 8), name, fill=(240, 230, 200))
    cx += t.width + 12
out.save(${JSON.stringify(`${OUT}/${v}-${w}.webp`)}, quality=90)
print('  wrote ${OUT}/${v}-${w}.webp', out.size)`], { stdio: 'inherit' });
  }
}
console.log('measures', JSON.stringify(measures));
console.log('page errors:', errors);
await browser.close();
srv.close();
process.exit(errors ? 1 : 0);
