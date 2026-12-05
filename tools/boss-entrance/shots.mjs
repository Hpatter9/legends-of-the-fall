// BOSS-ENTRANCE shots, checks and a clip (docs/notes/boss-entrance.md). After `npm run web`:
//   node tools/boss-entrance/shots.mjs            (SIZES=393 for one; BOSSES=undead,labyrinth,yokai; CLIP=0 for no clip)
// For each army's final boss (the Lich King, the Minotaur Champion (a large one) and the Oni King by default), at 393x852, 360x780 and
// 412x915: a run started at its fifteenth wave, a save that has met none. Shots: the pan, mid-walk, the flex with the shake, the title card;
// then the same boss again (the short version); and, at 393, the full one with motion reduced. The page's clock is moved on by the tool to
// each moment (`intro.t`), so a slow test browser takes the same frames. Checks: the full one plays the first time and the short one after;
// the boss walks from beyond the far edge onto its tile; the card shows the name, epithet and quote; the HUD fades and comes back; a tap
// skips; the battle is untouched (its clock and the boss's tile); the boss's tile and Fight! are there after; no page errors. The clip is
// the Lich King's full entrance at 393 in real time: docs/samples/boss-entrance/entrance-393.mp4.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, unlinkSync, renameSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9053);
const root = process.env.ROOT ?? 'out/web';
const OUT = 'docs/samples/boss-entrance';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').filter(Boolean).map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const ARMY_LIST = (process.env.BOSSES ?? 'undead,labyrinth,yokai').split(',');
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

async function open(w, h, { reduced = false, video = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: video ? 1 : 2, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference', ...(video ? { recordVideo: { dir: video, size: { width: w, height: h } } } : {}) });
  const page = await ctx.newPage();
  page.setDefaultNavigationTimeout(180000);
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, party, xp]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    // (the test browser is slow, and the game's own "running cooler" note would sit over every shot: taken away as it comes)
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /running cooler/.test(n.textContent ?? '')) n.remove(); }).observe(document, { childList: true, subtree: true });
    if (sessionStorage.getItem('be-set')) return;
    sessionStorage.setItem('be-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], tutorials: ['decree', 'castle', 'runes', 'hall', 'trial'], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'tower', 'castle', 'calamity'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, [PARTY, PARTY, xpAt(32)]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .coolNote, #coolNote { display: none !important; }' });
  return { ctx, page };
}

/** A run of army `army` started at its fifteenth wave, the party placed. */
async function bossWave(page, army) {
  await page.evaluate(([party, army]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242 + army.length, mode: { kind: 'army', army }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: i === 1 ? 3 : i === 2 ? 2 : 1, paid: 30 })), squad: party.map((_, i) => 100 + i), nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY, army]);
}

/** The entrance's state, and what the page shows (read only). */
const probe = (page) => page.evaluate(() => {
  const g = window.__game;
  const it = g.intro;
  const boss = it?.boss ?? g.b.units.find((u) => u.side === 'foe' && /King|Champion|Warlord|Lord|Ogre|Titan|Colossus|Boss|Queen|Captain|Wolf|Tails/.test(u.def) && u.alive);
  const s = boss && g.sprites.get(boss.id);
  const layer = document.querySelector('.beLayer');
  const card = layer?.querySelector('.beCard');
  return {
    on: !!it, started: !!it?.started, mode: it?.mode, t: it?.t, tl: it?.tl, def: boss?.def, uv: boss ? [boss.u, boss.v] : null, battleT: g.b.t, phase: g.b.phase,
    stage: s?.stage ? { x: s.stage.x, y: s.stage.y, row: s.stage.row, alpha: s.stage.alpha } : null, spriteAt: s ? { x: s.x, y: s.y } : null,
    layerShown: !!layer && !layer.hidden, cardIn: !!layer?.classList.contains('cardIn'),
    name: card?.querySelector('.beName')?.textContent, epithet: card?.querySelector('.beEpithet')?.textContent, quote: card?.querySelector('.beQuote')?.textContent,
    hudOff: document.body.classList.contains('bossEntrance'), topOpacity: getComputedStyle(document.getElementById('top')).opacity,
    fight: !!document.getElementById('fight') && document.getElementById('fight').offsetParent !== null,
    met: JSON.parse(localStorage.getItem('legends.meta') || '{}').entrances ?? [],
    cardBox: card ? (() => { const r = card.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; })() : null,
  };
});

async function shot(page, name, w) {
  const png = `${OUT}/${name}-${w}.png`;
  await page.screenshot({ path: png });
  const webp = png.replace(/\.png$/, '.webp');
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${webp}', 'WEBP', quality=82)`]);
  unlinkSync(png);
  console.log('  wrote', webp);
}

/** Whether every word of the card lies inside the banner's cloth: its box less the painted borders (the gilt hems and torn ends), and
 *  the banner on the screen and clear of the bottom bar. */
const clothFit = (page) => page.evaluate(() => {
  const b = document.querySelector('.beBanner');
  if (!b) return { ok: false, why: 'no banner' };
  const r = b.getBoundingClientRect();
  const cs = getComputedStyle(b);
  const cloth = { l: r.left + parseFloat(cs.borderLeftWidth), r: r.right - parseFloat(cs.borderRightWidth), t: r.top + parseFloat(cs.borderTopWidth), b: r.bottom - parseFloat(cs.borderBottomWidth) };
  const out = [];
  for (const el of b.querySelectorAll('.beEyebrow, .beName, .beEpithet, .beQuote')) {
    // (the text's own lines, not the block's width)
    const range = document.createRange();
    range.selectNodeContents(el);
    for (const q of range.getClientRects()) if (q.left < cloth.l - 1 || q.right > cloth.r + 1 || q.top < cloth.t - 1 || q.bottom > cloth.b + 1) out.push(`${el.className.split(' ').pop()} out`);
  }
  const bar = document.querySelector('.beBottom')?.getBoundingClientRect();
  if (r.left < 0 || r.right > innerWidth) out.push('off the screen');
  if (bar && getComputedStyle(document.querySelector('.beLayer')).getPropertyValue('--bars') > 0.5 && !document.querySelector('.beLayer.short') && r.bottom > bar.top + 2) out.push('over the bottom bar');
  return { ok: out.length === 0, why: out.length ? out.join(', ') : `cloth ${Math.round(cloth.r - cloth.l)}x${Math.round(cloth.b - cloth.t)}` };
});

/** Wait for the entrance to begin (the hand-over done and quiet). */
const begun = (page) => page.waitForFunction(() => window.__game.intro?.started, null, { timeout: 30000, polling: 100 }).then(() => true, () => false);
/** The entrance's clock held by the tool between its moments (a slow test browser would otherwise run past them while a shot is taken):
 *  each frame steps it by nothing, but for the frames `at` lets through. */
const holdClock = (page) => page.evaluate(() => {
  const g = window.__game;
  if (g.__held) return;
  g.__held = true;
  const step = g.stepIntro.bind(g);
  window.__beStep = 0;
  g.stepIntro = (dt) => step(!g.intro?.started || window.__beFree ? dt : window.__beStep > 0 ? (window.__beStep--, Math.min(dt, 33)) : 0);
});
/** Move the entrance's clock to `t` ms and let a frame or two draw it. */
async function at(page, t, frames = 2) {
  await page.evaluate(([t, n]) => { if (window.__game.intro) window.__game.intro.t = t; window.__beStep = n; }, [t, frames]);
  for (let i = 0; i < frames + 1; i++) await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
}

for (const [w, h] of SIZES) {
  console.log(`\n${w}x${h}`);
  const { ctx, page } = await open(w, h);
  try {
    for (const army of ARMY_LIST) {
      await bossWave(page, army);
      // (the shake asked for, read as the page asks it)
      await page.evaluate(() => { const fx = window.__game.fx; const r = fx.rumble.bind(fx); window.__rumbled = 0; fx.rumble = (l) => { window.__rumbled = Math.max(window.__rumbled, l); r(l); }; });
      await holdClock(page);
      const ok = await begun(page);
      let p = await probe(page);
      check(ok && p.mode === 'full', `${army}: the full entrance plays the first time (${p.def})`);
      if (!ok) continue;
      const tl = p.tl;
      const t0 = p.battleT;
      const uv = p.uv;
      check(p.layerShown && !p.cardIn, `${army}: the bars come, the card not yet`);
      await at(page, tl.panAt + (tl.walkAt - tl.panAt) * 0.6);
      await shot(page, `${army}-pan`, w);
      await at(page, tl.walkAt + 1500);
      p = await probe(page);
      check(p.stage?.row === 'walk' && p.stage.y < p.spriteAt.y + 0.5 + 1e6 && p.stage.alpha > 0.9, `${army}: mid-walk (${p.stage?.row}), seen`);
      const tile = await page.evaluate(() => { const g = window.__game; return g.intro.geo; });
      check(tile.entry.y < tile.tile.y, `${army}: it comes from beyond the far edge (entry y ${Math.round(tile.entry.y)} over tile y ${Math.round(tile.tile.y)})`);
      check(p.hudOff && Number(p.topOpacity) < 0.05, `${army}: the HUD faded`);
      await shot(page, `${army}-walk`, w);
      check(await page.evaluate(() => window.__game.fx.bossImpactReady()), `${army}: the landing blow's rendered clip is loaded before it lands`);
      await at(page, tl.impact - 1, 1);
      // (the effects run on with the entrance's clock: eight frames after the blow, a quarter of a second, as a player sees it)
      await at(page, tl.impact + 1, 8);
      p = await probe(page);
      check(p.stage?.row === 'attack2' && p.cardIn, `${army}: the flex, the card landing`);
      await shot(page, `${army}-flex`, w);
      const rumbled = await page.evaluate(() => window.__rumbled);
      check(rumbled > 0.3, `${army}: the screen shakes (${rumbled})`);
      // (and on to a second after it, every frame stepped, so the blow's clip is where it would be)
      await at(page, tl.impact + 1000 - 22 * 33, 22);
      p = await probe(page);
      check(!!p.name && !!p.epithet && !!p.quote && p.quote.length <= 60, `${army}: the card: ${p.name} / ${p.epithet} / “${p.quote}”`);
      check(p.cardBox && p.cardBox.left >= 0 && p.cardBox.right <= w && p.cardBox.bottom <= h, `${army}: the card on the screen`);
      const fit = await clothFit(page);
      check(fit.ok, `${army}: the words inside the banner's red cloth (${fit.why})`);
      await shot(page, `${army}-card`, w);
      await at(page, tl.end + 10);
      await page.waitForTimeout(400);
      p = await probe(page);
      check(!p.on && !p.layerShown && !p.hudOff, `${army}: over, the HUD back`);
      check(p.battleT === t0 && p.phase === 'deploy' && JSON.stringify(p.uv) === JSON.stringify(uv), `${army}: the battle untouched (clock ${p.battleT}, boss on ${p.uv})`);
      check(p.met.length > 0, `${army}: met, kept in the save (${p.met.join(', ')})`);
      // (the same boss again: the short version, and a tap skips it)
      await page.evaluate(() => { window.__game.introduced?.clear?.(); });
      await bossWave(page, army);
      const ok2 = await begun(page);
      p = await probe(page);
      check(ok2 && p.mode === 'short' && p.tl.end <= 1800, `${army}: met before: the short version (${p.tl?.end} ms)`);
      if (ok2) {
        await at(page, p.tl.impact + 300);
        await page.waitForTimeout(400);
        const sf = await clothFit(page);
        check(sf.ok, `${army}: the short version's words inside the cloth (${sf.why})`);
        await shot(page, `${army}-short`, w);
        const box = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
        await page.mouse.click(box.w / 2, box.h / 2);
        await page.waitForTimeout(300);
        p = await probe(page);
        check(!p.on && !p.layerShown, `${army}: a tap skips it`);
      }
    }
    // (long names on the banner: the card laid as it is for the longest the game has)
    for (const [i, name] of ['Vorgrath the Hellbringer', 'Hrungar the Mountain', 'Brakka the Gorebound'].entries()) {
      await page.evaluate((name) => {
        const g = window.__game;
        g.entranceView.open({ name, epithet: 'Bringer of the Last Flame', quote: 'Your last flame is mine to put out.', eyebrow: 'Calamity guardian' }, false, false);
        g.entranceView.frame(1, 'in');
      }, name);
      await page.waitForTimeout(500);
      const fit = await clothFit(page);
      check(fit.ok, `a long name, "${name}": the words inside the cloth (${fit.why})`);
      if (i === 0) await shot(page, 'long-name', w);
      await page.evaluate(() => window.__game.entranceView.close());
    }
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  } finally {
    await ctx.close();
  }
}

if (process.env.REDUCED !== '0') {
  console.log('\nreduced motion, 393x852');
  const { ctx, page } = await open(393, 852, { reduced: true });
  await holdClock(page);
  await bossWave(page, ARMY_LIST[0]);
  if (await begun(page)) {
    let p = await probe(page);
    const tl = p.tl;
    await at(page, tl.panAt + 300);
    p = await probe(page);
    const g0 = await page.evaluate(() => ({ cx: window.__game.cx, cy: window.__game.cy, geo: window.__game.intro.geo }));
    check(Math.hypot(g0.cx - g0.geo.party.x, g0.cy - g0.geo.party.y) < 1, 'reduced: no pan (the camera holds on the party, then cuts)');
    await at(page, tl.walkAt + 1500);
    p = await probe(page);
    check(p.stage && p.stage.row !== 'walk' && Math.abs(p.stage.y - g0.geo.tile.y) < 1, 'reduced: no walk, it stands on its tile');
    await at(page, tl.impact - 1, 1);
    await at(page, tl.impact + 1, 2);
    const shook = await page.evaluate(() => Math.hypot(window.__game.fx.shakeX, window.__game.fx.shakeY));
    check(shook < 0.01, `reduced: no shake (${shook})`);
    await at(page, tl.impact + 1000 - 22 * 33, 22);
    await shot(page, 'reduced-card', 393);
  } else check(false, 'reduced: the entrance began');
  await ctx.close();
}

if (process.env.CLIP !== '0') {
  console.log('\nthe clip, 393x852');
  const dir = `${OUT}/.clip`;
  mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  const { ctx, page } = await open(393, 852, { video: dir });
  await bossWave(page, ARMY_LIST[0]);
  let from = 0;
  if (await begun(page)) {
    // (the clip starts a moment before the entrance: the loading before it is cut)
    from = Math.max(0, (Date.now() - t0) / 1000 - 1.5);
    await page.waitForFunction(() => !window.__game.intro, null, { timeout: 60000, polling: 200 });
  }
  await page.waitForTimeout(1200);
  await ctx.close();
  const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
  if (webm) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-i', `${dir}/${webm}`, '-vf', 'fps=30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', `${OUT}/entrance-393.mp4`]);
    console.log(`  wrote ${OUT}/entrance-393.mp4`);
  }
  for (const f of readdirSync(dir)) unlinkSync(`${dir}/${f}`);
}

console.log(`\n${fails} checks failed, ${errors} page errors`);
await browser.close();
srv.close();
process.exit(fails || errors ? 1 : 0);
