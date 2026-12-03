// ULT-BAR shots and checks (docs/notes/ult-bar.md). After `npm run web`:
//   node tools/ult-bar/shots.mjs            (ROOT=out/web, OUT=docs/samples/ult-bar, SIZES=393,360,412, TAG=after)
// At each size: a fight held still (as a cinematic holds it) with the five heroes' ultimates at 30%, 55%, 85%, 95% and full: the rows
// cropped (rows-<tag>-<w>.png) and the whole screen with the full hero's glow on the board (screen-<tag>-<w>.png), toasts hidden; the rows the same
// height as before and clear of the spell fan and Advance; a row filling flares (flare-<w>-<ms>.png, a strip of frames); reduced motion
// (rows-still-<w>.png: no pulse, no burst); the fight paused for a hero's stats (paused-<w>.png), the spell fan's aim still pacing it, a
// show already playing finishing, "‹ Skills" resuming it; and Auto ultimates flaring as they fire.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9047);
const root = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/ult-bar';
const TAG = process.env.TAG ?? 'after';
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
const SHARES = [0.3, 0.55, 0.85, 0.95, 1];
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) errors++; };
/** Tap through any notice card ("Got it", "Got it · next", "Close") over the fight. */
async function clearNotes(page) {
  for (let i = 0; i < 8; i++) {
    const hit = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Close|OK|Continue)/.test(x.textContent.trim()) && x.closest('.om, [role=dialog], .omRoot, .omWrap'));
      if (!b) return false;
      b.click();
      return true;
    });
    if (!hit) return;
    await page.waitForTimeout(400);
  }
}

for (const [w, h] of SIZES) {
  for (const still of [false, true]) {
  if (still && w !== 393 && !process.env.ALLSTILL) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: still ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, party, xp]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('ub-set')) return;
    sessionStorage.setItem('ub-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, autoUlt: false }));
  }, [PARTY, PARTY, xpAt(32)]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, [class*=Toast], [class*=toast] { display: none !important; }' });
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(700);
  await clearNotes(page);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(600);
  await clearNotes(page);
  await page.waitForTimeout(2500);
  await page.evaluate(([shares]) => {
    const g = window.__game;
    g.sceneHold = 1;
    const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.alive);
    hs.forEach((u) => { u.charge2 = 100; u.ultOrder = undefined; });
    g.hud.refresh(g.b);
  }, [SHARES]);
  await page.waitForTimeout(600);
  // (each ultimate has its own cost: read it back from the row's meter at a known charge, then set each share of it)
  await page.evaluate((shares) => {
    const g = window.__game;
    const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.alive);
    hs.forEach((u, i) => {
      const row = document.querySelector(`#fightHud .fhRow[data-unit="${u.id}"]`);
      const m = Number(row?.style.getPropertyValue('--ult')) || 1;
      u.charge2 = Math.ceil((100 / m) * shares[i % shares.length]);
    });
    // (the fight is held, so its rows are written here)
    g.hud.refresh(g.b);
  }, SHARES);
  await page.waitForTimeout(2600);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#fightHud .fhRow')].map((r) => `${r.className.replace('fhRow', '').trim() || '-'}:${r.style.getPropertyValue('--ult')}`));
  const lv = await page.evaluate(() => window.__game.b.units.filter((u) => u.side === 'hero' && u.owner === undefined).map((u) => u.level));
  console.log(`     rows ${rows.join(' ')} levels ${lv.join(',')}`);
  const box = await page.evaluate(() => {
    const r = document.getElementById('fightHud').getBoundingClientRect();
    return { x: 0, y: Math.max(0, r.top - 6), width: innerWidth, height: Math.min(innerHeight - Math.max(0, r.top - 6), r.height + 12) };
  });
  if (still) {
    await page.screenshot({ path: `${OUT}/rows-still-${w}.png`, clip: box });
    const anim = await page.evaluate(() => { const r = document.querySelector('#fightHud .fhRow.ready'); return r ? getComputedStyle(r).animationName : 'no full row'; });
    check(anim === 'none', `still ${w}: a full row holds a steady bright frame (animation: ${anim})`);
    await ctx.close();
    continue;
  }
  await page.screenshot({ path: `${OUT}/rows-${TAG}-${w}.png`, clip: box });
  await page.screenshot({ path: `${OUT}/screen-${TAG}-${w}.png` });
  // (the rows keep their size; the spell fan (bottom right) and Advance (bottom left) stand clear of them)
  const lay = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#fightHud .fhRow')].map((r) => Math.round(r.getBoundingClientRect().height));
    const hud = document.getElementById('fightHud').getBoundingClientRect();
    const over = (el) => { if (!el || !el.offsetParent) return 'hidden'; const r = el.getBoundingClientRect(); return r.bottom <= hud.top + 1 ? 'clear' : 'over'; };
    const glow = window.__game.sprites ? [...window.__game.sprites.values()].filter((s) => s.ultFull).length : -1;
    return { rows, fan: over(document.getElementById('spellFan')), adv: over(document.getElementById('tacticBtn') ?? document.querySelector('#tacticDock')), glow };
  });
  check(lay.rows.every((x) => x === 46), `layout ${w}: every row 46px as before (${lay.rows.join(',')})`);
  check(lay.fan === 'clear' && lay.adv !== 'over', `layout ${w}: the spell fan ${lay.fan}, Advance ${lay.adv}`);
  check(lay.glow === 1, `board ${w}: the full hero glows at its feet (${lay.glow} glowing)`);
  // (a row filling: 95% to full, the flare's frames)
  if (w === 393) {
    await page.evaluate(() => {
      const g = window.__game;
      const r = [...document.querySelectorAll('#fightHud .fhRow')][3];
      const u = g.b.units.find((x) => x.id === Number(r.dataset.unit));
      // (the tool's own probe of each ultimate's cost may have filled it for a moment: that flare is forgotten, as a new fight's would be)
      const row = g.hud.rows.find((x) => x.el === r);
      row.flareAt = undefined;
      row.ready = false;
      u.charge2 = 9999;
      g.hud.refresh(g.b);
    });
    // (the flare's frames: its animation held at set moments of its 0.9 s, so the strip shows its whole shape)
    const r = await page.evaluate(() => { const e = [...document.querySelectorAll('#fightHud .fhRow')][3].getBoundingClientRect(); return { x: 0, y: e.top - 8, width: innerWidth, height: e.height + 16 }; });
    for (const ms of [0, 60, 140, 300, 500, 750]) {
      const tag = await page.addStyleTag({ content: `.fhRow.flare::before, .fhRow.flare .fhGauge { animation-play-state: paused !important; animation-delay: -${ms}ms !important; }` });
      await page.evaluate(() => { const e = [...document.querySelectorAll('#fightHud .fhRow')][3]; e.classList.remove('flare'); void e.offsetWidth; e.classList.add('flare'); });
      await page.waitForTimeout(120);
      await page.screenshot({ path: `${OUT}/flare-${w}-${ms}.png`, clip: r });
      await tag.evaluate((n) => n.remove());
    }
  }
  console.log(`ok   ${TAG} ${w}: rows at ${Math.round(box.y)}px, ${Math.round(box.height)}px tall`);
  // (the pause while a hero is inspected: the held fight let go, a row whose ultimate is not full tapped, the clock still, then closed)
  if (process.env.PAUSE !== '0') {
    await page.evaluate(() => { const g = window.__game; g.sceneHold = 0; });
    await page.waitForTimeout(800);
    const tapped = await page.evaluate(() => {
      const row = [...document.querySelectorAll('#fightHud .fhRow')].find((r) => !r.classList.contains('ready'));
      row.click();
      return Number(row.dataset.unit);
    });
    await page.waitForTimeout(400);
    const t0 = await page.evaluate(() => window.__game.b.t);
    await page.waitForTimeout(1500);
    const st = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused'), picked: window.__game.hud.picked }));
    check(st.paused && st.picked === tapped && st.t === t0, `pause ${w}: the stats open, the board dimmed and "Paused", the clock still (${t0} → ${st.t})`);
    await page.screenshot({ path: `${OUT}/paused-${w}.png` });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Skills/.test(b.textContent) && b.offsetParent)?.click());
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused'), picked: window.__game.hud.picked }));
    check(!after.paused && after.picked === null && after.t > st.t, `pause ${w}: "‹ Skills" closes them and the fight goes on (${st.t} → ${after.t})`);
    // (the spell fan aiming with the stats open: its own pace has the say, and the stats hold still again as it shuts)
    await page.evaluate(() => document.querySelector('#fightHud .fhRow:not(.ready)').click());
    await page.waitForTimeout(300);
    const a0 = await page.evaluate(() => { window.__game.fan.toggle(); return window.__game.b.t; });
    await page.waitForTimeout(1500);
    const a1 = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused'), picked: window.__game.hud.picked }));
    check(a1.t > a0 && !a1.paused && a1.picked !== null, `pause ${w}: the fan aiming over the stats paces the fight its own way (${a0} → ${a1.t})`);
    await page.evaluate(() => window.__game.fan.close());
    await page.waitForTimeout(400);
    const a2 = await page.evaluate(() => window.__game.b.t);
    await page.waitForTimeout(800);
    const a3 = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused') }));
    check(a3.paused && a3.t === a2, `pause ${w}: the fan shut, the stats hold the fight again (${a2} → ${a3.t})`);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Skills/.test(b.textContent) && b.offsetParent)?.click());
    await page.waitForTimeout(300);
    // (a show already playing when the stats open finishes on its own clock; the fight then holds)
    const fired = await page.evaluate(() => {
      const g = window.__game;
      const r = [...document.querySelectorAll('#fightHud .fhRow')].find((x) => x.classList.contains('ready'));
      if (!r) return false;
      r.click();
      return true;
    });
    if (fired) {
      await page.waitForFunction(() => !!window.__game.ultm.queue.current, null, { timeout: 5000 }).catch(() => {});
      const playing = await page.evaluate(() => !!window.__game.ultm.queue.current);
      await page.evaluate(() => {
        const g = window.__game;
        const h = g.b.units.find((u) => u.side === 'hero' && u.owner === undefined && u.alive);
        g.hud.pick(h.id);
      });
      const done = await page.waitForFunction(() => !window.__game.ultm.queue.current, null, { timeout: 15000 }).then(() => true).catch(() => false);
      const s0 = await page.evaluate(() => window.__game.b.t);
      await page.waitForTimeout(800);
      const s1 = await page.evaluate(() => ({ t: window.__game.b.t, paused: document.body.classList.contains('inspectPaused') }));
      check(playing && done && s1.paused && s1.t === s0, `pause ${w}: an ultimate's show playing as the stats open finishes (${playing} → ${done}), then the fight holds (${s0} → ${s1.t})`);
      await page.evaluate(() => window.__game.hud.pick(null));
    } else check(false, `pause ${w}: no full row to fire`);
    // (Auto ultimates: each ultimate flares as it fires)
    if (w === 393) {
      const flares = await page.evaluate(async () => {
        const g = window.__game;
        let n = 0;
        const mo = new MutationObserver((ms) => { for (const m of ms) if (m.target.classList?.contains('flare') && !(m.oldValue ?? '').includes('flare')) n++; });
        mo.observe(document.getElementById('fightHud'), { attributes: true, attributeFilter: ['class'], subtree: true, attributeOldValue: true });
        const btn = document.querySelector('#hudSpells .fhAutoUlt, .fhAutoUlt');
        if (btn && !btn.classList.contains('on')) btn.click();
        for (const u of g.b.units.filter((x) => x.side === 'hero' && x.owner === undefined && x.alive)) u.charge2 = Math.max(u.charge2 ?? 0, 300);
        await new Promise((res) => setTimeout(res, 6000));
        mo.disconnect();
        return n;
      });
      check(flares >= 1, `auto ${w}: ultimates Auto fires flare as they go (${flares} flares)`);
    }
  }
  await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page errors` : 'all ok');
process.exit(errors ? 1 : 0);
