// RECYCLE-SPOT shots and checks (docs/notes/recycle-spot.md). After `npm run web`:
//   node tools/recycle-spot/shots.mjs [--tag before|after] [--sizes 393,360,412]
// The deploy screen at 393x852, 360x780 and 412x915 with a bench of heroes, two of them a match (one-star Knights), the match on the
// bench's left. A real drag (pointer down, moves, held): the second Knight held over the first (the merge), then over the recycle zone,
// then let go over the zone (the confirm, or before: the recycle at once). Then a drop that is near both a match and the zone. Writes
// docs/samples/recycle-spot/<tag>-<scene>-<w>.webp and reports where the zone is, whether it covers a bench card, and what each drop did.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const TAG = opt('--tag', 'after');
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const OUT = 'docs/samples/recycle-spot';
// (the drop near both a match and the zone at once cannot be laid on the page any more (the zone is far from every match): it is
//  checked by the rules' own test, test/recycle-spot.test.ts)
mkdirSync(OUT, { recursive: true });
const root = process.env.ROOT ?? 'out/web';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(0);
await new Promise((ok) => srv.once('listening', ok));
const PORT = srv.address().port;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0;
let errors = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const xp = Math.round(30 * 31 * 32 * 4);

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, xp]) => {
    if (sessionStorage.getItem('rs-set')) return;
    sessionStorage.setItem('rs-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], tutorials: ['decree'], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'castle'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, bossEntrance: 'off' }));
  }, [PARTY, xp]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
  return { ctx, page };
}

/** A run at its third wave: the roster's first two are one-star Knights on the bench (a match), three more on the bench, two placed. */
async function stage(page) {
  await page.evaluate(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    const roster = [['knight', 1], ['knight', 1], ['cleric', 1], ['wizard', 1], ['archer', 1], ['samurai', 2]].map(([kind, grade], i) => ({ id: 100 + i, kind, grade, paid: 30 }));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 40, event: undefined, roster, squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
  });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(300);
}

const box = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; }, sel);
const mid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const roster = (page) => page.evaluate(() => window.__game.run.roster.map((h) => `${h.id}:${h.kind}:${h.grade}`).join(' '));

async function shot(page, name, w) {
  const png = `${OUT}/${TAG}-${name}-${w}.png`;
  await page.screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${png.replace(/\.png$/, '.webp')}', 'WEBP', quality=80)`]);
  unlinkSync(png);
}

for (const [w, h] of SIZES) {
  console.log(`\n${w}x${h}`);
  const { ctx, page } = await open(w, h);
  try {
    await stage(page);
    const a = await box(page, '#bench [data-id="100"]');
    const b = await box(page, '#bench [data-id="101"]');
    // (pick up the second Knight and hold it over the first)
    await page.mouse.move(mid(b).x, mid(b).y);
    await page.mouse.down();
    // (moved at once: a still press opens the hero's card, UNIT-INFO's hold)
    await page.mouse.move(mid(b).x, mid(b).y - 30, { steps: 1 });
    await page.mouse.move(mid(a).x, mid(a).y, { steps: 6 });
    await page.waitForTimeout(300);
    const zone = await box(page, '#recycleZone');
    const covers = zone ? await page.evaluate((z) => [...document.querySelectorAll('#bench .card')].filter((c) => { const r = c.getBoundingClientRect(); return r.width && r.left < z.x + z.w && r.right > z.x && r.top < z.y + z.h && r.bottom > z.y; }).map((c) => c.dataset.id), zone) : [];
    console.log(`  the zone: ${zone ? `${Math.round(zone.x)},${Math.round(zone.y)} ${Math.round(zone.w)}x${Math.round(zone.h)}` : 'not shown'}; bench cards under it: ${covers.join(', ') || 'none'}; the match at ${Math.round(a.x)},${Math.round(a.y)}`);
    const hotMatch = await page.evaluate(() => !!document.querySelector('#bench [data-id="100"].mergeHot'));
    const hotZone = await page.evaluate(() => !!document.querySelector('#recycleZone.hot'));
    console.log(`  held over the match: match lit ${hotMatch}, zone lit ${hotZone}`);
    if (TAG === 'after') {
      check(zone && covers.length === 0, 'the zone covers no bench card');
      check(hotMatch && !hotZone, 'held over the match: the match is lit, the zone is not');
    }
    await shot(page, 'held-match', w);
    // (on to the zone)
    if (zone) {
      // (before: the zone's lower part, off every card, where a finger aiming at the match's row could end; after: the medallion's middle)
      const aim = TAG === 'before' ? { x: mid(zone).x, y: zone.y + zone.h - 14 } : mid(zone);
      await page.mouse.move(aim.x, aim.y, { steps: 8 });
      await page.waitForTimeout(300);
      const lit = await page.evaluate(() => !!document.querySelector('#recycleZone.hot'));
      console.log(`  held over the zone: zone lit ${lit}`);
      if (TAG === 'after') check(lit, 'held over the zone: it lights');
      await shot(page, 'held-zone', w);
      await page.mouse.up();
      await page.waitForTimeout(500);
      const ask = await page.evaluate(() => !document.getElementById('ask').hidden);
      const r1 = await roster(page);
      console.log(`  let go over the zone: ${ask ? 'asks first' : 'no question'}; roster ${r1}`);
      if (TAG === 'after') check(ask && r1.includes('101:knight'), 'let go over the zone: it asks first, nothing recycled yet');
      await shot(page, 'confirm', w);
      if (ask) {
        await page.click('#askNo');
        await page.waitForTimeout(300);
        if (TAG === 'after') check((await roster(page)).includes('101:knight'), '"Retain Hero" keeps the hero');
      }
    } else await page.mouse.up();
    if (TAG === 'after') {
      // (and the merge itself still works: the second Knight let go on the first)
      await stage(page);
      const a2 = await box(page, '#bench [data-id="100"]');
      const b2 = await box(page, '#bench [data-id="101"]');
      await page.mouse.move(mid(b2).x, mid(b2).y);
      await page.mouse.down();
      await page.mouse.move(mid(b2).x, mid(b2).y - 30, { steps: 1 });
      await page.mouse.move(mid(a2).x + 6, mid(a2).y, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(1500);
      const r2 = await roster(page);
      check(/knight:2/.test(r2) && !(await page.evaluate(() => !document.getElementById('ask').hidden)), `let go on the match: merged, no question (${r2})`);
    }
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  } finally {
    await ctx.close();
  }
}
console.log(`\n${fails} checks failed, ${errors} page errors`);
await browser.close();
srv.close();
process.exit(fails || errors ? 1 : 0);
