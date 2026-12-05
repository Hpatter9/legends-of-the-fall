// HERO-LIFT shots and checks (docs/notes/hero-lift.md). After `npm run web`:
//   node tools/hero-lift/shots.mjs            (SIZES=393 for one; REDUCED=1 adds the reduced-motion pass)
// At 393x852, 360x780 and 412x915: between waves (the deploy screen), a tap on a placed hero lifts it; mid-fight, a tap on the hero
// nearest the top of the board and on the one nearest the bottom; the Cleric at combat grade 3 with runes worn (its aura and its stones
// lifted with it); the snap back caught halfway and settled. Real pointer events on the canvas. Writes docs/samples/hero-lift/<scene>-<w>.webp
// and checks: the hero lifted centred, above the stats panel and clear of the top bar, bigger by about 2.5 to 3; the veil and the HUD
// dimmed; the unit never moved; closing puts the sprite back on its tile at its own size; no page errors.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9047);
const root = process.env.ROOT ?? 'out/web';
const OUT = 'docs/samples/hero-lift';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
let errors = 0;
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };

async function open(w, h, reduced = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.setDefaultNavigationTimeout(180000);
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, party, xp]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('hl-set')) return;
    sessionStorage.setItem('hl-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], tutorials: ['decree'], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'tower', 'castle', 'calamity'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, [PARTY, PARTY, xpAt(32)]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: i === 1 ? 3 : i === 2 ? 2 : 1, paid: 30 })), squad: [], nextId: 200 });
    // (runes worn by the Cleric and the Knight: their stones circle them, and lift with them)
    r.runes = { bag: [], worn: { cleric: [{ id: 1, kind: 'wellspring', lv: 3 }, { id: 2, kind: 'arcana', lv: 2 }, { id: 3, kind: 'gale', lv: 1 }], knight: [{ id: 4, kind: 'bulwark', lv: 2 }, { id: 5, kind: 'ember', lv: 2 }] }, next: 10 };
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(1200);
  return { ctx, page };
}

/** A hero's place on the screen and the page's lift (read only). */
const probe = (page, kind) => page.evaluate((kind) => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.side === 'hero' && x.def === kind && x.owner === undefined);
  const s = u && g.sprites.get(u.id);
  const c = g.app.canvas.getBoundingClientRect();
  const k = c.width / g.app.screen.width;
  const feet = s && s.root.parent.toGlobal({ x: s.root.x, y: s.root.y });
  const panel = document.querySelector(g.b.phase === 'fight' ? '#fightHud .fhLive' : '#deployLive');
  const pr = panel && panel.offsetHeight ? panel.getBoundingClientRect() : document.getElementById('panel').getBoundingClientRect();
  const b = s?.root.getBounds();
  return {
    id: u?.id, uv: u ? [u.u, u.v] : null, tile: s ? g.toClient(s.x, s.y) : null, body: s ? g.toClient(s.x, s.y - s.tall * 0.45) : null,
    feet: feet ? { x: c.left + feet.x * k, y: c.top + feet.y * k } : null,
    bounds: b ? { top: c.top + b.y * k, bottom: c.top + (b.y + b.height) * k, left: c.left + b.x * k, right: c.left + (b.x + b.width) * k } : null,
    scale: s?.root.scale.x, lifted: s?.lifted, lift: g.lift ? { id: g.lift.id, out: g.lift.out } : null, k: g.liftK,
    veil: g.pauseShade.parent ? g.pauseShade.alpha : 0, bodyLift: document.body.classList.contains('heroLift'),
    topDim: getComputedStyle(document.getElementById('top')).filter, panelTop: pr.top, phase: g.b.phase,
    runes: s ? s.root.children.filter((ch) => /runeOrbit/.test(ch.label ?? '')).length : 0,
  };
}, kind);

async function shot(page, name, w) {
  const png = `${OUT}/${name}-${w}.png`;
  await page.screenshot({ path: png });
  const webp = png.replace(/\.png$/, '.webp');
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${webp}', 'WEBP', quality=82)`]);
  unlinkSync(png);
  console.log('  wrote', webp);
}

function liftedOk(p, w, what) {
  check(p.lifted && p.bodyLift, `${what}: lifted, the page dimmed (${p.topDim})`);
  check(Math.abs(p.feet.x - w / 2) < 2, `${what}: centred (feet at ${Math.round(p.feet.x)} of ${w})`);
  check(p.feet.y < p.panelTop && p.feet.y > p.panelTop - 80, `${what}: hovering just above the stats panel (feet ${Math.round(p.feet.y)}, panel ${Math.round(p.panelTop)})`);
  check(p.k >= 1.4 && p.k <= 3, `${what}: ${p.k.toFixed(2)} times its board size`);
  check(p.veil > 0.6, `${what}: the veil at ${p.veil.toFixed(2)}`);
}

for (const [w, h] of SIZES) {
  console.log(`\n${w}x${h}`);
  const { ctx, page } = await open(w, h);
  try {
    // ---- between waves: the deploy screen
    const kn = await probe(page, 'knight');
    const before = kn.uv;
    await page.mouse.click(kn.body.x, kn.body.y);
    await page.waitForTimeout(120);
    await shot(page, 'deploy-rising', w);
    await page.waitForTimeout(700);
    let p = await probe(page, 'knight');
    liftedOk(p, w, 'between waves');
    check(p.runes > 0, 'between waves: its runes circle it');
    await shot(page, 'deploy', w);
    // (a tap on the veil closes it: caught mid-snap, then settled)
    await page.mouse.click(w / 2, 140);
    await page.waitForTimeout(70);
    await shot(page, 'deploy-snap', w);
    await page.waitForTimeout(500);
    p = await probe(page, 'knight');
    check(!p.lifted && !p.bodyLift && p.lift === null, 'between waves: closed, the page bright again');
    check(Math.hypot(p.feet.x - p.tile.x, p.feet.y - p.tile.y) < 2 && Math.abs(p.scale - kn.scale) < 1e-6, `between waves: back on its tile at its own size (${Math.round(p.feet.x)},${Math.round(p.feet.y)} on ${Math.round(p.tile.x)},${Math.round(p.tile.y)})`);
    check(JSON.stringify(p.uv) === JSON.stringify(before), 'between waves: the unit never moved');
    await shot(page, 'deploy-back', w);

    // ---- mid-fight
    await page.evaluate(() => document.getElementById('fight').click());
    // (the wave's unlock cards, if any, are let go)
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(500);
      const shut = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Got it/.test(x.textContent.trim()));
        b?.click();
        return !!b;
      });
      if (!shut && i > 1) break;
    }
    await page.waitForFunction(() => {
      const u = window.__game.b.units.filter((x) => x.alive);
      return u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 2));
    }, null, { timeout: 25000, polling: 200 }).catch(() => {});
    // (the foes made sturdy, so the fight lasts through every shot: the tool's own staging)
    await page.evaluate(() => window.__game.b.units.forEach((u) => { if (u.side === 'foe') { u.maxHp *= 30; u.hp = u.maxHp; } }));
    await page.waitForTimeout(800);
    const order = await page.evaluate(() => {
      const g = window.__game;
      return g.b.units.filter((u) => u.side === 'hero' && u.alive && u.owner === undefined).map((u) => ({ kind: u.def, y: g.toClient(g.sprites.get(u.id).x, g.sprites.get(u.id).y).y })).sort((a, b) => a.y - b.y).map((x) => x.kind);
    });
    const top = order[0];
    const bottom = order[order.length - 1];
    for (const [kind, name] of [[top, 'fight-top'], [bottom, 'fight-bottom'], ['cleric', 'fight-grade3-runes']]) {
      const q = await probe(page, kind);
      const t0 = await page.evaluate(() => window.__game.b.t);
      await page.mouse.click(q.body.x, q.body.y);
      await page.waitForTimeout(800);
      p = await probe(page, kind);
      liftedOk(p, w, `${name} (${kind})`);
      check(await page.evaluate(() => document.body.classList.contains('inspectPaused')), `${name}: the fight paused`);
      check((await page.evaluate(() => window.__game.b.t)) - t0 <= 100, `${name}: the battle's clock held`);
      if (kind === 'cleric') check(p.runes > 0, `${name}: its runes circle it`);
      await shot(page, name, w);
      // (closed by a tap on the lifted hero itself)
      await page.mouse.click(p.feet.x, p.feet.y - 30);
      await page.waitForTimeout(70);
      if (kind === bottom) await shot(page, 'fight-snap', w);
      await page.waitForTimeout(500);
      p = await probe(page, kind);
      check(!p.lifted && p.lift === null && !p.bodyLift, `${name}: closed`);
      check(Math.abs(p.scale - q.scale) < 1e-6, `${name}: back at its own size`);
    }
    // ---- "‹ Skills" closes it too
    const q = await probe(page, 'knight');
    await page.mouse.click(q.body.x, q.body.y);
    await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelector('.fhlBack').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await page.waitForTimeout(500);
    p = await probe(page, 'knight');
    check(!p.lifted && p.lift === null, '"‹ Skills" closes it');
    if (w === 393) await shot(page, 'fight-back', w);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  } finally {
    await ctx.close();
  }
}

if (process.env.REDUCED !== '0') {
  console.log('\nreduced motion, 393x852');
  const { ctx, page } = await open(393, 852, true);
  const kn = await probe(page, 'knight');
  await page.mouse.click(kn.body.x, kn.body.y);
  await page.waitForTimeout(30);
  let p = await probe(page, 'knight');
  check(p.lifted && Math.abs(p.feet.x - 393 / 2) < 2, 'reduced: up at once, no glide');
  const ys = [];
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(200); ys.push((await probe(page, 'knight')).feet.y); }
  check(Math.max(...ys) - Math.min(...ys) < 0.5, 'reduced: no bob');
  await shot(page, 'reduced', 393);
  await page.mouse.click(196, 140);
  await page.waitForTimeout(30);
  p = await probe(page, 'knight');
  check(Math.hypot(p.feet.x - p.tile.x, p.feet.y - p.tile.y) < 2, 'reduced: back on its tile at once');
  await ctx.close();
}

console.log(`\n${fails} checks failed, ${errors} page errors`);
await browser.close();
srv.close();
process.exit(fails || errors ? 1 : 0);
