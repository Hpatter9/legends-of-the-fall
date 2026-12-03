// EIDOLON-HORN (docs/notes/eidolon-horn.md): shots of the War Horn's fan in a real fight at the three phones: the fan open with one
// Eidolon bound and with all six, a pick flaring, and a cancel (the horn back in its corner, still full). It also checks the fight is held
// while the fan is up (the battle's clock still) and goes on after a cancel, and that a pick calls the Eidolon picked.
//
//   npm run web && node tools/eidolon-horn/shots.mjs [--reduced] [--sizes 393x852,360x780,412x915]
//   node tools/eidolon-horn/shots.mjs --clip     a short MP4 for the owner at 393x852, two device pixels (docs/samples/eidolon-horn/fan.mp4)
//
// Writes docs/samples/eidolon-horn/*.png; prints what it checked, and exits 1 on a failed check.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const REDUCED = args.includes('--reduced');
const CLIP = args.includes('--clip');
const SIZES = opt('--sizes', '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const PORT = Number(process.env.PORT ?? 9183);
const root = process.env.ROOT ?? 'out/web';
const OUT = 'docs/samples/eidolon-horn';
mkdirSync(OUT, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const ALL = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };

/** A fight under way at the given size, with these Eidolons bound, `chosen` chosen and the horn full. */
async function fightWith(w, h, bound, chosen) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([owned, xp, eid]) => {
    if (sessionStorage.getItem('eh-set')) return;
    sessionStorage.setItem('eh-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'], eidolons: eid }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [PARTY, xpAt(40), { horn: 1000, bound, chosen, confirmed: true, seen: ALL }]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.mouse.click(Math.round(w / 2), 300);
  const gotIt = async () => { for (let i = 0; i < 10; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Got it/.test(x.textContent ?? '') && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(450); } };
  await page.evaluate(([party]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY]);
  await page.waitForTimeout(900);
  await gotIt();
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(600);
  await gotIt();
  await page.evaluate(() => { for (const u of window.__game.b.units) { u.maxHp *= 50; u.hp = u.maxHp; } });
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}

const t = (page) => page.evaluate(() => window.__game.b.t);
const tap = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);

if (CLIP) {
  // (the owner's clip: the fight, the horn tapped, the fan; a tap away; the horn again, Aurelan picked, his call. Chrome's own screencast
  //  of the page at two device pixels, begun once the fight is under way, each frame kept for as long as it stood)
  const { ctx, page } = await fightWith(393, 852, ALL, 'nivra');
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ data: f.data, at: f.metadata.timestamp }); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 786, maxHeight: 1704, everyNthFrame: 1 });
  await page.waitForTimeout(1200);
  await tap(page, '.ehFight');
  await page.waitForTimeout(2600);
  await page.mouse.click(196, 812);
  await page.waitForTimeout(1500);
  await tap(page, '.ehFight');
  await page.waitForTimeout(2200);
  await tap(page, ".hfNode[data-id='aurelan']");
  await page.waitForTimeout(9000);
  await cdp.send('Page.stopScreencast');
  await ctx.close();
  const dir = `${OUT}/raw`;
  mkdirSync(dir, { recursive: true });
  let list = '';
  frames.forEach((f, i) => {
    writeFileSync(`${dir}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64'));
    const next = frames[i + 1]?.at ?? f.at + 0.1;
    list += `file '${String(i).padStart(5, '0')}.jpg'\nduration ${Math.max(0.001, next - f.at).toFixed(4)}\n`;
  });
  writeFileSync(`${dir}/list.txt`, list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-vf', 'fps=30,scale=786:1704:force_original_aspect_ratio=decrease,pad=786:1704:(ow-iw)/2:(oh-ih)/2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', '-an', `${OUT}/fan.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  const mb = statSync(`${OUT}/fan.mp4`).size / 1048576;
  console.log(`${frames.length} frames over ${(frames.at(-1).at - frames[0].at).toFixed(1)} s`);
  check(mb < 4, `the clip is under 4 MB (${mb.toFixed(2)} MB)`);
}
for (const [w, h] of CLIP ? [] : SIZES) {
  const tag = `${w}x${h}${REDUCED ? '-reduced' : ''}`;
  // (one Eidolon bound: still a fan, of one node)
  {
    const { ctx, page, errors } = await fightWith(w, h, ['askel'], 'askel');
    check(await tap(page, '.ehFight'), `${tag}: the horn tapped`);
    await page.waitForTimeout(700);
    check((await page.locator('.hfNode').count()) === 1, `${tag}: one bound, one node`);
    await page.screenshot({ path: `${OUT}/one-${tag}.png` });
    await tap(page, '.hfHorn');
    await page.waitForTimeout(400);
    check(errors.length === 0, `${tag}: no page errors (${errors.join('; ')})`);
    await ctx.close();
  }
  // (all six: open, held, cancel, open again, pick)
  {
    const { ctx, page, errors } = await fightWith(w, h, ALL, 'nivra');
    const before = await t(page);
    check(await tap(page, '.ehFight'), `${tag}: the horn tapped`);
    await page.waitForTimeout(250);
    const faces = await page.evaluate(() => [...document.querySelectorAll('.hfFace img')].map((i) => `${i.complete && i.naturalWidth > 0 ? 'ok' : 'no'}:${i.src.split('/').pop()}`));
    check(faces.every((f) => f.startsWith('ok')), `${tag}: every portrait drawn as the fan opens (${faces.join(' ')})`);
    await page.waitForTimeout(450);
    const open0 = await t(page);
    await page.waitForTimeout(800);
    check((await t(page)) === open0, `${tag}: the fight is held while the fan is up (t ${open0})`);
    check(open0 >= before, `${tag}: the fight ran before`);
    check((await page.locator('.hfNode').count()) === 6, `${tag}: six bound, six nodes`);
    check((await page.evaluate(() => document.querySelector('.hfNode.on')?.dataset.id)) === 'nivra', `${tag}: the chosen one lit first`);
    // (every node on the screen, none overlapping)
    const boxes = await page.evaluate(() => [...document.querySelectorAll('.hfNode')].map((n) => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    check(boxes.every(([l, tp, r, b]) => l >= 0 && tp >= 0 && r <= w && b <= h), `${tag}: every node on the screen`);
    check(boxes.every((a, i) => boxes.every((b, j) => i >= j || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1])), `${tag}: no two nodes overlap`);
    await page.screenshot({ path: `${OUT}/all-${tag}.png` });
    // (a tap away: the fan closes, the fight goes on, the horn stays full)
    await page.mouse.click(Math.round(w / 2), h - 40);
    await page.waitForTimeout(500);
    check((await page.locator('.hfLayer:not([hidden])').count()) === 0, `${tag}: a tap away closes the fan`);
    await page.waitForTimeout(600);
    check((await t(page)) > open0, `${tag}: the fight goes on after a cancel`);
    check((await page.evaluate(() => window.__game.meta.eidolons.horn)) === 1000, `${tag}: the horn stays full`);
    check((await page.evaluate(() => document.querySelector('.ehFight')?.dataset.state)) === 'ready', `${tag}: the horn in its corner is ready`);
    await page.screenshot({ path: `${OUT}/cancel-${tag}.png` });
    // (open again and pick Gorm: it flares, the fan closes, Gorm is called)
    await tap(page, '.ehFight');
    await page.waitForTimeout(700);
    // (a screenshot at two device pixels takes longer than the flare: the flare's one timer is stretched for the shot, then let go)
    await page.evaluate(() => { const st = window.setTimeout; window.__st = st; window.setTimeout = (f, ms, ...a) => st(f, ms === 420 || ms === 120 ? 4000 : ms, ...a); });
    await tap(page, ".hfNode[data-id='gorm']");
    await page.evaluate(() => (window.setTimeout = window.__st));
    await page.waitForTimeout(REDUCED ? 60 : 200);
    check((await page.locator('.hfNode.flare').count()) === 1, `${tag}: the pick flares`);
    await page.screenshot({ path: `${OUT}/pick-${tag}.png` });
    await page.waitForTimeout(6500);
    const log = await page.evaluate(() => [...(window.__game.b.log ?? []), ...(window.__game.b.orders ?? [])].find((e) => e.kind === 'eidolon'));
    check(log?.id === 'gorm', `${tag}: the pick is the call, in the order or the log (${JSON.stringify(log)})`);
    check((await page.evaluate(() => window.__game.meta.eidolons.horn)) === 0, `${tag}: the horn emptied`);
    check(errors.length === 0, `${tag}: no page errors (${errors.join('; ')})`);
    await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(fails.length ? `${fails.length} failed` : 'all checks passed');
process.exit(fails.length ? 1 : 0);
