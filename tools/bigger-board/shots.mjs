// BIGGER-BOARD (docs/notes/bigger-board.md): the fight's framing before and after, in the moments the owner looks at. After `npm run web`
// (and a copy of the build before the change in out/web-before):
//   node tools/bigger-board/shots.mjs [scene ...]
// Scenes (the first three by default): deploy (an army wave's deploy, the camera settled on the placement rows), fight (mid-fight, the follow camera's own framing), ult
// (the Knight's ultimate, 700 ms into its strike stage), calamity (the Calamity's 10 x 13 board, deploy and mid-fight), duel (the duel ring,
// three seconds into the duel). At 393x852, 360x780 and 412x915 (`SIZES=`), device pixel ratio 3, each from both builds (`ROOTS=`).
// For each it prints and checks:
//   - the Knight's device px per sheet px (a fighter's on-screen size),
//   - the camera's world scale, the safe rect, and where the board's far edge and the fighters stand on the screen,
//   - at a deploy, that every placement tile's top is on the screen and inside the safe rect,
//   - mid-fight, how far the highest fighter's body is below the spell row's medallions (`#hudSpells`'s bottom; negative: under them).
// Writes docs/samples/bigger-board/<scene>-<w>.webp: before and after side by side (the whole screen, at 1x), and <scene>-<w>-zoom.webp, a
// 3x close-up of the middle of the action in each.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const DPR = 3;
const OUT = process.env.OUT ?? 'docs/samples/bigger-board';
const TMP = 'out/bb-shots';
const args = process.argv.slice(2);
// (calamity and duel are asked for by name: the Calamity is hidden from players for now (`modesHidden`, so `openMode` refuses it); the
//  duel's challenge comes from tools/nemesis/saves4.ts's run, its challenger an old foe since DUEL-SHOTS-FIX)
const SCENES = args.length ? args : ['deploy', 'fight', 'ult'];
const ALL = { 393: [393, 852], 360: [360, 780], 412: [412, 915] };
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ALL[w]);
const ROOTS = (process.env.ROOTS ?? 'before:out/web-before,after:out/web').split(',').map((s) => s.split(':'));
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css' };
const servers = ROOTS.map(([, root], i) => createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(9051 + i));
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
const esbuild = await import('esbuild');
mkdirSync('out/shots', { recursive: true });
await esbuild.build({ entryPoints: ['tools/battle-ui/saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/bu-saves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
await esbuild.build({ entryPoints: ['tools/nemesis/saves4.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/nemsaves4.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const BU = await import('../../out/shots/bu-saves.mjs');
const NEM = await import('../../out/shots/nemsaves4.mjs');
const TIPS = ['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'calamity', 'tower', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
let errors = 0;
const fails = [];
const check = (ok, what) => { if (!ok) { fails.push(what); console.log('FAIL', what); } };

async function open(port, w, h, scene) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  const saves = scene === 'duel' ? { meta: { ...NEM.meta(), tutorials: NEM.seenTutorials() }, run: NEM.run(5) } : scene === 'calamity' ? { meta: null, calamity: BU.big(11) } : { meta: null };
  await page.addInitScript(([party, xp, saves, tips]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('bb-set')) return;
    sessionStorage.setItem('bb-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(saves.meta ?? { seed: 7, crowns: 1200, unlocked: party, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'tower', 'castle', 'calamity'] }));
    if (saves.run) localStorage.setItem('legends.run', JSON.stringify(saves.run));
    if (saves.calamity) localStorage.setItem('legends.calamity', JSON.stringify(saves.calamity));
    localStorage.setItem('legends.tips', JSON.stringify(tips));
    localStorage.setItem('lotf-tips-off', '1');
    // (the duel's challenge comes after the nemesis's taunts, which the quips setting would keep quiet)
    localStorage.setItem('legends.settings', JSON.stringify(saves.run ? { cinematics: false, speed: 1 } : { cinematics: false, speed: 1, quips: false }));
  }, [PARTY, xpAt(32), saves, TIPS]);
  await page.goto(`http://localhost:${port}/?nocool`);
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

/** An army run's wave 3 at its deploy, placed by Auto. */
async function deploy(page) {
  await clear(page);
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(2500);
  await clear(page);
}

/** Fight! and on until the two sides meet (a card that comes up as it starts is sent away). */
async function closeIn(page) {
  await page.evaluate(() => document.getElementById('fight').click());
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

async function ult(page) {
  await page.evaluate(() => {
    const g = window.__game;
    const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined);
    for (const u of hs) u.charge2 = 0;
    const u = hs.find((h) => h.def === 'knight' && h.alive) ?? hs.find((h) => h.alive);
    u.charge2 = 100;
    (g.b.orders ??= []).push({ t: g.b.t, kind: 'ult', unit: u.id });
    g.b.spells.events.push({ kind: 'ultQueued', by: u.id });
  });
  await page.waitForFunction(() => window.__game.ultm?.queue?.stageNow?.name === 'strike', null, { timeout: 20000, polling: 20 });
  await page.waitForTimeout(700);
}

async function calamity(page, fight) {
  // (the Calamity is hidden from players for now (`modesHidden`): the tool opens it as the camp's place would)
  await page.evaluate(() => window.__game.openMode('calamity'));
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Skip' && b.offsetParent)?.click());
    await page.waitForTimeout(1200);
  }
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Enter the Rift')?.click());
  await page.waitForTimeout(3500);
  await clear(page);
  await page.evaluate(() => document.getElementById('auto').click());
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${TMP}/calamity-deploy.png` });
  if (fight) await closeIn(page);
}

async function duel(page) {
  await page.click('.hmCont');
  await page.waitForFunction(() => document.querySelector('.tcLayer:not([hidden]) .tcCut'), null, { timeout: 15000 });
  await page.evaluate(() => window.__game.autoArrange(true));
  for (let i = 0; i < 8; i++) {
    await clear(page);
    await page.evaluate(() => window.__game.taunts.end());
    await page.waitForTimeout(300);
    if (await page.$('#duelCard')) break;
  }
  await page.waitForSelector('#duelCard', { timeout: 8000 }).catch(async (e) => {
    await page.screenshot({ path: `${TMP}/duel-fail.png` });
    throw e;
  });
  await page.evaluate(() => document.querySelector('#duelCard .omPrimary').click());
  // (past the walk-in, the two at it in the ring)
  await page.waitForFunction(() => { const g = window.__game; return !g.duelShow.holding && g.b.t > 2000; }, null, { timeout: 60000, polling: 200 });
}

/** The measures, as the page stands now. */
const measure = (page) => page.evaluate(() => {
  const g = window.__game;
  const b = g.b;
  const k = g.scale * g.zoom;
  const c = g.app.canvas.getBoundingClientRect();
  const toScreen = (wx, wy) => ({ x: c.left + g.world.x + wx * k, y: c.top + g.world.y + wy * k });
  const heroes = b.units.filter((u) => u.alive && u.side === 'hero' && u.owner === undefined);
  const kn = heroes.find((u) => u.def === 'knight') ?? heroes[0];
  const ks = kn && g.sprites.get(kn.id);
  const device = ks ? +(Math.hypot(ks.body.worldTransform.a, ks.body.worldTransform.b) * devicePixelRatio).toFixed(2) : null;
  const safe = { x0: Math.round(g.safe.x), y0: Math.round(g.safe.y), x1: Math.round(g.safe.x + g.safe.w), y1: Math.round(g.safe.y + g.safe.h) };
  const boardTop = Math.round(toScreen(0, g.bbox.y0).y);
  const boardBottom = Math.round(toScreen(0, g.bbox.y1).y);
  // (the bodies of the living fighters on the screen)
  const bodies = b.units.filter((u) => u.alive).map((u) => g.sprites.get(u.id)?.body.getBounds()).filter(Boolean).map((r) => ({ x0: c.left + r.x, y0: c.top + r.y, x1: c.left + r.x + r.width, y1: c.top + r.y + r.height }));
  // (each fighter whole: its root holds the body, its bars and its name plate)
  const wholes = b.units.filter((u) => u.alive).map((u) => g.sprites.get(u.id)?.root?.getBounds()).filter(Boolean).map((r) => ({ x0: c.left + r.x, y0: c.top + r.y, x1: c.left + r.x + r.width, y1: c.top + r.y + r.height }));
  const spells = document.getElementById('hudSpells').getBoundingClientRect();
  const panel = document.getElementById('panel').getBoundingClientRect();
  const wholeTop = wholes.length ? Math.round(Math.min(...wholes.map((r) => r.y0))) : null;
  // (the parts over the board's top: the spell row's medallions, and a duel's bar or a boss's under them)
  const bar = document.getElementById('bossBar');
  const barBox = bar && !bar.hidden ? bar.getBoundingClientRect() : null;
  const roof = Math.max(spells.height > 0 ? spells.bottom : 0, barBox && barBox.height > 0 ? barBox.bottom : 0);
  const wholeOut = wholes.filter((r) => r.x0 < c.left || r.x1 > c.right || r.y1 > panel.top || r.y0 < roof).length;
  const highest = bodies.length ? Math.min(...bodies.map((r) => r.y0)) : null;
  const offSide = bodies.filter((r) => r.x1 < c.left + 4 || r.x0 > c.right - 4).length;
  const cutSide = bodies.filter((r) => (r.x0 < c.left || r.x1 > c.right) && !(r.x1 < c.left + 4 || r.x0 > c.right - 4)).length;
  // (a deploy: every placement tile's top (its whole diamond) on the screen and inside the safe rect)
  let tilesOut = null;
  if (b.phase === 'deploy' && g.placementTops) {
    tilesOut = 0;
    for (const t of g.placementTops()) {
      const p0 = toScreen(t.x - 32, t.y - 16);
      const p1 = toScreen(t.x + 32, t.y + 16);
      if (p0.x < c.left + g.safe.x - 1 || p1.x > c.left + g.safe.x + g.safe.w + 1 || p0.y < c.top + g.safe.y - 1 || p1.y > c.top + g.safe.y + g.safe.h + 1) tilesOut++;
    }
  }
  return { k: +k.toFixed(3), zoom: +g.zoom.toFixed(3), scale: +g.scale.toFixed(3), device, safe, boardTop, boardBottom, spellsBottom: Math.round(spells.bottom), highestBody: highest === null ? null : Math.round(highest), clearOfSpells: highest === null || spells.height === 0 ? null : Math.round(highest - spells.bottom), offSide, cutSide, tilesOut, wholes: wholes.length, wholeTop, wholeClear: wholeTop === null || roof === 0 ? null : wholeTop - Math.round(roof), roof: Math.round(roof), wholeOut, duel: !!b.duel, phase: b.phase, w: b.board.w, d: b.board.d };
});

const freeze = (page) => page.evaluate(() => {
  window.__game.app.ticker.stop();
  // (the loop watcher (WAVE-DELAY) would start the stopped ticker again during the slow screenshot)
  window.__game.watchLoop = () => {};
  for (const a of document.getAnimations()) a.pause();
});

const all = {};
for (const [w, h] of SIZES) {
  for (const scene of SCENES) {
    const shots = [];
    for (let i = 0; i < ROOTS.length; i++) {
      const [name] = ROOTS[i];
      const { ctx, page } = await open(9051 + i, w, h, scene);
      try {
        if (scene === 'deploy') await deploy(page);
        else if (scene === 'fight' || scene === 'ult') {
          await deploy(page);
          await closeIn(page);
          await page.waitForTimeout(1500);
          if (scene === 'ult') await ult(page);
        } else if (scene === 'calamity') await calamity(page, true);
        else if (scene === 'duel') await duel(page);
        await freeze(page);
        await page.waitForTimeout(200);
        const m = await measure(page);
        all[`${scene}-${w}-${name}`] = m;
        console.log(scene, `${w}x${h}`, name, JSON.stringify(m));
        // (DUEL-SHOTS-FIX: in the ring, every fighter whole (body, bars, name) on the screen, under the medallions and over the rows)
        if (scene === 'duel') check(m.duel && m.wholeOut === 0, `${scene} ${w} ${name}: the duel is on and every fighter is whole on the screen (${m.wholeOut} out)`);
        const shot = `${TMP}/${scene}-${w}-${name}.png`;
        await page.screenshot({ path: shot });
        shots.push([name, shot]);
      } catch (e) {
        errors++;
        console.log('FAILED', scene, w, name, String(e.message).split('\n')[0]);
      }
      await ctx.close();
    }
    if (shots.length) execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
items = ${JSON.stringify(shots)}
ims = [(n, Image.open(p).convert('RGB')) for n, p in items]
W, H = ims[0][1].size
# (the whole screens at 1x, side by side)
out = Image.new('RGB', (sum(i.width // 3 for _, i in ims) + 12 * (len(ims) - 1), H // 3 + 24), (18, 18, 22))
d = ImageDraw.Draw(out)
x = 0
for n, i in ims:
    out.paste(i.resize((i.width // 3, i.height // 3), Image.LANCZOS), (x, 24))
    d.text((x + 6, 6), n, fill=(240, 230, 200))
    x += i.width // 3 + 12
out.save(${JSON.stringify(`${OUT}/${scene}-${w}.webp`)}, quality=88)
# (a 3x close-up of the board's middle band in each: a third of the screen across, centred)
cw, ch = W // 3, H // 5
z = Image.new('RGB', (cw * len(ims) + 12 * (len(ims) - 1), ch + 24), (18, 18, 22))
d = ImageDraw.Draw(z)
x = 0
for n, i in ims:
    z.paste(i.crop((W // 2 - cw // 2, int(H * 0.36), W // 2 + cw // 2, int(H * 0.36) + ch)), (x, 24))
    d.text((x + 6, 6), n, fill=(240, 230, 200))
    x += cw + 12
z.save(${JSON.stringify(`${OUT}/${scene}-${w}-zoom.webp`)}, quality=88)
print('  wrote ${OUT}/${scene}-${w}.webp')`], { stdio: 'inherit' });
  }
}
console.log('page errors:', errors, 'fails:', fails.length);
await browser.close();
for (const s of servers) s.close();
process.exit(errors || fails.length ? 1 : 0);
