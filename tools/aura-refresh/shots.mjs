// AURA-REFRESH (docs/notes/aura-refresh.md): the buffs a fighter wears (haste, shield, rally, banner, frenzy, regen) and the slow, photographed
// on heroes in a real fight. The fight runs (its clock and the looks go on) but nobody acts (every fighter busy), so the pictures hold still
// enough to compare. After `npm run web`:
//   node tools/aura-refresh/shots.mjs [--sizes 393,360,412] [--out docs/samples/aura-refresh] [--tag before|after] [--strip] [--ailments]
// Writes, for each size, <tag>-<status>-<w>.webp (a close crop round the hero wearing it, the Knight, at the board's centre), <tag>-board-<w>.webp
// (the whole board: every hero wearing one, and a foe slowed), <tag>-g3haste-<w>.webp (a hasted Knight of grade 3 in its strong class aura);
// --strip: <tag>-strip-<status>-<w>.webp, eight moments 100 ms apart of the hasted Knight; --ailments: <tag>-ail-<kind>-<w>.webp, each ailment
// on the Knight (for the list). ROOT=<a build> photographs another build.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const root = process.env.ROOT ?? 'out/web';
const PORT = Number(process.env.PORT ?? 9131);
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const OUT = opt('--out', 'docs/samples/aura-refresh');
const TAG = opt('--tag', 'after');
const STRIP = args.includes('--strip');
const AILS = args.includes('--ailments');
/** --perf: the cost on a throttled phone (the CPU four times slower, `--cpu`): a fight with every fighter on the board wearing haste and a
 *  second buff (two status auras each) against the same fight with none: each frame's work for `--secs` seconds: the
 *  fighters' updates (where the auras are posed) and the drawing. (Frame rates themselves mean little here: the graphics are drawn in
 *  software.) ROOT=<a build> measures another build. */
const PERF = args.includes('--perf');
const CPU = Number(opt('--cpu', '4'));
const SECS = Number(opt('--secs', '6'));
const TMP = 'out/aura-refresh-shots';
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const OWNED = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const STATUSES = ['haste', 'shield', 'rally', 'banner', 'frenzy', 'regen', 'slow'];
const AILMENTS = ['burn', 'poison', 'freeze', 'bleed', 'chill', 'shock', 'stun', 'weak', 'curse', 'silence', 'fear', 'blind'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const toWebp = (src, dst) => execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(src)}).save(${JSON.stringify(dst)}, quality=86, method=6)`]);
const strip = (srcs, dst) => execFileSync('python3', ['-c', `
from PIL import Image
ims=[Image.open(p) for p in ${JSON.stringify(srcs)}]
m=Image.new('RGB',(sum(i.width for i in ims),max(i.height for i in ims)))
x=0
for i in ims: m.paste(i,(x,0)); x+=i.width
m.save(${JSON.stringify(dst)}, quality=86, method=6)`]);

/** In the page: put `what` on the fighter `id` (lasting all fight), or take every buff off it. */
const wear = (page, id, what) => page.evaluate(([id, what]) => {
  // (a card that came up (the Decree filling) is closed first)
  for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(Got it|Close)$/.test(b.textContent.trim())) b.click();
  const g = window.__game;
  const u = g.b.units.find((x) => x.id === id);
  const end = 1e12;
  for (const k of ['hasteUntil', 'rallyUntil', 'slowUntil', 'stunUntil', 'weakUntil']) delete u[k];
  for (const k of ['shield', 'banner', 'frenzy', 'hot', 'form', 'dot']) delete u[k];
  u.ail = [];
  if (what === 'haste') u.hasteUntil = end;
  else if (what === 'shield') u.shield = { hp: 1e9, until: end };
  else if (what === 'rally') u.rallyUntil = end;
  else if (what === 'banner') u.banner = { until: end };
  else if (what === 'frenzy') u.frenzy = { n: 3, until: end };
  else if (what === 'regen') u.hot = { amount: 1, every: 1000, next: g.b.t + 1000, until: end, by: u.id };
  else if (what === 'slow') u.slowUntil = end;
  else if (what) u.ail = [{ kind: what, until: end, by: u.id }];
}, [id, what]);

/** The screen box round a fighter (CSS px), clipped to the board above the panel. */
const boxOf = (page, id, padX = 46, up = 78, down = 26) => page.evaluate(([id, padX, up, down]) => {
  const g = window.__game;
  const s = g.sprites.get(id);
  const c = g.app.canvas.getBoundingClientRect();
  const k = c.width / g.app.screen.width;
  const p = s.root.getGlobalPosition();
  const x = c.left + p.x * k;
  const y = c.top + p.y * k;
  const x0 = Math.max(0, x - padX);
  const y0 = Math.max(0, y - up);
  return { x: x0, y: y0, width: Math.min(innerWidth, x + padX) - x0, height: Math.min(innerHeight, y + down) - y0 };
}, [id, padX, up, down]);

async function openFight(W, H, grade) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { bad++; console.log(`PAGE ERROR ${e.message}`); });
  await page.addInitScript(([owned, xp, tutorials]) => {
    if (sessionStorage.getItem('ar-set')) return;
    sessionStorage.setItem('ar-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 999, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), tutorials, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [OWNED, xpAt(30), TUTORIALS]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 300000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 300000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, #quip, .notice, .toast, #bossCard, .fhCutStack { display: none !important; }' });
  await page.evaluate(([party, grade]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: i === 0 ? grade : 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, [OWNED, grade]);
  await page.waitForTimeout(2500);
  for (let k = 0; k < 6; k++) {
    await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(Got it|Skip|Close|Continue|OK)/.test(b.textContent.trim())) b.click(); });
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(600);
  // (nobody acts, nobody falls: the clock and the looks run on)
  const ids = await page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units) { u.hp = u.maxHp = 1e9; u.busyUntil = 1e12; }
    const heroes = g.b.units.filter((u) => u.side === 'hero' && u.alive).sort((a, b) => a.id - b.id).map((u) => u.id);
    const foe = g.b.units.filter((u) => u.side === 'foe' && u.alive).sort((a, b) => a.v - b.v || a.id - b.id).at(-1)?.id;
    return { heroes, foe };
  });
  await page.waitForTimeout(800);
  return { ctx, page, ids };
}

const snap = async (page, name, clip) => {
  const p = `${TMP}/${name}.png`;
  await page.screenshot({ path: p, ...(clip ? { clip } : {}) });
  return p;
};

/** In the page: frames on the real clock for `secs` seconds (the interval between frames, and how many were long). */
const timeFrames = (page, secs) => page.evaluate((secs) => new Promise((res) => {
  const gaps = [];
  let last = performance.now();
  const end = last + secs * 1000;
  const step = (now) => {
    gaps.push(now - last);
    last = now;
    if (now < end) requestAnimationFrame(step);
    else {
      gaps.sort((a, b) => a - b);
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      res({ frames: gaps.length, mean: +mean.toFixed(2), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), max: +gaps.at(-1).toFixed(1), over50: gaps.filter((g) => g > 50).length });
    }
  };
  requestAnimationFrame(step);
}), secs);

/** In the page: the work of `secs` seconds of frames: each fighter's update (where its auras are posed) and the drawing of the frame,
 *  summed a frame (ms), and the frames. Wraps the fighters' `update` and the renderer's `render` while it measures. */
const timeWork = (page, secs) => page.evaluate((secs) => new Promise((res) => {
  const g = window.__game;
  const proto = Object.getPrototypeOf(g.sprites.values().next().value);
  const upd = proto.update;
  const r = g.app.renderer;
  const draw = r.render;
  let u = 0;
  let d = 0;
  proto.update = function (...a) { const t0 = performance.now(); try { return upd.apply(this, a); } finally { u += performance.now() - t0; } };
  r.render = function (...a) { const t0 = performance.now(); try { return draw.apply(this, a); } finally { d += performance.now() - t0; } };
  const us = [];
  const ds = [];
  const end = performance.now() + secs * 1000;
  const step = (now) => {
    us.push(u); ds.push(d); u = 0; d = 0;
    if (now < end) requestAnimationFrame(step);
    else {
      proto.update = upd;
      r.render = draw;
      const stat = (xs) => { const v = xs.slice(1).sort((a, b) => a - b); return { mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), p95: +v[Math.floor(v.length * 0.95)].toFixed(2) }; };
      res({ frames: us.length - 1, update: stat(us), draw: stat(ds) });
    }
  };
  requestAnimationFrame(step);
}), secs);

/** In the page: every fighter given haste and a second buff, or every buff taken off. */
const dressAll = (page, ids, on) => page.evaluate(([ids, on]) => {
  const second = ['shield', 'rally', 'frenzy', 'regen', 'banner'];
  ids.forEach((id, i) => {
    const u = window.__game.b.units.find((x) => x.id === id);
    for (const k of ['hasteUntil', 'rallyUntil']) delete u[k];
    for (const k of ['shield', 'banner', 'frenzy', 'hot']) delete u[k];
    if (!on) return;
    u.hasteUntil = 1e12;
    const k = second[i % second.length];
    if (k === 'shield') u.shield = { hp: 1e9, until: 1e12 }; else if (k === 'rally') u.rallyUntil = 1e12; else if (k === 'frenzy') u.frenzy = { n: 3, until: 1e12 }; else if (k === 'banner') u.banner = { until: 1e12 }; else u.hot = { amount: 1, every: 1000, next: 0, until: 1e12, by: u.id };
  });
}, [ids, on]);

if (PERF) {
  const [W, H] = SIZES[0];
  const { ctx, page } = await openFight(W, H, 3);
  const cdp = await ctx.newCDPSession(page);
  const all = await page.evaluate(() => window.__game.b.units.filter((u) => u.alive).map((u) => u.id));
  // (each state shown once before it is measured, so what it makes the first time is not counted)
  await dressAll(page, all, true);
  await page.waitForTimeout(1500);
  await dressAll(page, all, false);
  await page.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const out = { root, cpu: CPU, fighters: all.length, runs: [] };
  // (once: the held fight runs out its time not long after)
  for (let i = 0; i < 1; i++) {
    await dressAll(page, all, false);
    await page.waitForTimeout(800);
    const none = await timeWork(page, SECS);
    await dressAll(page, all, true);
    await page.waitForTimeout(800);
    const hasted = await timeWork(page, SECS);
    out.runs.push({ none, hasted });
  }
  console.log(JSON.stringify(out));
  await ctx.close();
  await browser.close();
  srv.close();
  process.exit(bad ? 1 : 0);
}

for (const [W, H] of SIZES) {
  {
    const { ctx, page, ids } = await openFight(W, H, 1);
    const knight = ids.heroes[0];
    for (const s of STATUSES) {
      await wear(page, knight, s);
      await page.waitForTimeout(700);
      toWebp(await snap(page, `${s}-${W}`, await boxOf(page, knight)), `${OUT}/${TAG}-${s}-${W}.webp`);
      if (STRIP && W === SIZES[0][0] && s !== 'slow') {
        const box = await boxOf(page, knight);
        const frames = [];
        for (let i = 0; i < 8; i++) { frames.push(await snap(page, `strip-${s}-${i}`, box)); await page.waitForTimeout(100); }
        strip(frames, `${OUT}/${TAG}-strip-${s}-${W}.webp`);
      }
    }
    if (AILS && W === SIZES[0][0])
      for (const a of AILMENTS) {
        await wear(page, knight, a);
        await page.waitForTimeout(600);
        toWebp(await snap(page, `ail-${a}-${W}`, await boxOf(page, knight)), `${OUT}/${TAG}-ail-${a}-${W}.webp`);
      }
    // (the whole board: each hero one buff, a foe slowed)
    await wear(page, knight, null);
    const each = ['haste', 'shield', 'rally', 'frenzy', 'regen'];
    for (let i = 0; i < ids.heroes.length; i++) await wear(page, ids.heroes[i], each[i % each.length]);
    if (ids.foe) await wear(page, ids.foe, 'slow');
    await page.waitForTimeout(700);
    toWebp(await snap(page, `board-${W}`), `${OUT}/${TAG}-board-${W}.webp`);
    console.log(`${W}: the buffs photographed`);
    await ctx.close();
  }
  {
    // (a hasted Knight of grade 3: its strong class aura with the haste)
    const { ctx, page, ids } = await openFight(W, H, 3);
    await wear(page, ids.heroes[0], 'haste');
    await page.waitForTimeout(700);
    toWebp(await snap(page, `g3-${W}`, await boxOf(page, ids.heroes[0], 52, 88, 28)), `${OUT}/${TAG}-g3haste-${W}.webp`);
    if (STRIP && W === SIZES[0][0]) {
      const box = await boxOf(page, ids.heroes[0], 52, 88, 28);
      const frames = [];
      for (let i = 0; i < 8; i++) { frames.push(await snap(page, `strip-g3-${i}`, box)); await page.waitForTimeout(100); }
      strip(frames, `${OUT}/${TAG}-strip-g3haste-${W}.webp`);
    }
    await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(bad ? `${bad} page errors` : 'no page errors');
process.exit(bad ? 1 : 0);
