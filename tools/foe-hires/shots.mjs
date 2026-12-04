// FOE-HIRES (docs/notes/foe-hires.md): how the foes look on a phone, before and after. After `npm run web`:
//   node tools/foe-hires/shots.mjs [prefix] [scene ...]
// Scenes: wave (an army wave with a full band: the orcs' wave 6), beasts (the beasts' wave 4: the werewolves), undead (the undead's wave 4:
// the skeletons), boss (the orcs' last wave: the Orc Warlord), warroom (the War Room's page for the orcs), card (the Orc Warlord's unit
// card, its face), codex (the bestiary, every foe met: the faces). `npm run web` first. Each at 393x852, 360x780 and
// 412x915 at a device pixel ratio of 3 (`SIZES=393` for one size). Writes docs/samples/foe-hires/<prefix>-<scene>-<w>.webp and, at 393, 3x
// close-ups of the foes on the board (…-zoom-<scene>-<id>.webp), and prints the measures: each foe's sheet pixels to CSS and device
// pixels, the stage's resolution, the sampling.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9033);
const root = process.env.ROOT ?? 'out/web';
const args = process.argv.slice(2);
const SCENES = { wave: ['orcs', 6], beasts: ['beasts', 4], undead: ['undead', 4], boss: ['orcs', 15], warroom: ['orcs', 0], card: ['orcs', 15], codex: ['orcs', 0] };
const prefix = args[0] && !(args[0] in SCENES) ? args.shift() : 'after';
const want = args.length ? args : Object.keys(SCENES);
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const DPR = 3;
const OUT = process.env.OUT ?? 'docs/samples/foe-hires';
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

/** Every PNG in `dir` turned to WebP (the close-ups at a higher quality, their pixels being the point). */
function toWebp(dir) {
  execFileSync('python3', ['-c', `
import glob, os
from PIL import Image
for f in glob.glob(${JSON.stringify(dir)} + '/*.png'):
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
    const [army, stage] = SCENES[scene];
    const { ctx, page } = await open(w, h);
    try {
      const path = `${OUT}/${prefix}-${scene}-${w}.png`;
      // (each shot is kept as WebP: a PNG at a ratio of 3 is about 1.5 MB)
      if (scene === 'warroom') {
        // (the War Room, opened on the orcs' own page: `openArmies(focus)`)
        await page.evaluate((army) => window.__game.home.openArmies(army), army);
        await page.waitForTimeout(2500);
        await clear(page);
        await page.screenshot({ path });
        console.log(scene, `${w}x${h}`, 'wrote', path);
      } else if (scene === 'codex') {
        // (every foe met, so the bestiary shows each one's face)
        await page.evaluate(() => {
          const g = window.__game;
          const foes = Object.keys(g.UNITS ?? {}).length ? Object.keys(g.UNITS) : [];
          g.meta.codex = { ...(g.meta.codex ?? {}), met: [...new Set([...(g.meta.codex?.met ?? []), ...foes, 'orcGrunt', 'orcWarlord', 'orcChieftain', 'skeleton', 'boneCaptain', 'alphaWolf', 'wolfWhite', 'lichKing', 'hellImp', 'demonLord', 'devilLeader', 'clanOgre', 'hornedOgre', 'oniKing', 'yokaiFox', 'nineTails', 'stoneGolem', 'gorgonQueen'])], kills: g.meta.codex?.kills ?? {} };
          g.home.openCodex();
        });
        await page.waitForTimeout(800);
        await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Bestiary/i.test(b.textContent ?? ''))?.click());
        await page.waitForTimeout(1500);
        await page.screenshot({ path });
        console.log(scene, `${w}x${h}`, 'wrote', path);
      } else if (scene === 'card') {
        await fightAt(page, army, stage);
        await page.evaluate(() => { const g = window.__game; g.openInfo(g.b.units.find((u) => u.def === 'orcWarlord')); });
        await page.waitForTimeout(1500);
        await page.screenshot({ path });
        console.log(scene, `${w}x${h}`, 'wrote', path);
      } else {
        await fightAt(page, army, stage);
        const m = await measure(page);
        console.log(scene, `${w}x${h}`, JSON.stringify({ ...m, foes: m.foes.map((f) => `${f.def}:${f.device}:${f.scaleMode}`) }));
        await page.screenshot({ path });
        console.log('  wrote', path);
        if (w === 393) {
          const done = new Set();
          for (const f of m.foes) {
            if (done.has(f.def) || f.box[2] < 4 || f.box[0] < 0 || f.box[1] < 0 || f.box[0] + f.box[2] > w || f.box[1] + f.box[3] > h) continue;
            done.add(f.def);
            zoomCrop(path, [f.box[0] - 6, f.box[1] - 6, f.box[2] + 12, f.box[3] + 12], `${OUT}/${prefix}-zoom-${scene}-${f.def}.png`);
          }
        }
      }
      toWebp(OUT);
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
