// IPHONE-SAVES 2 (docs/notes/iphone-saves-2.md): a brand-new player's first session on an iPhone, measured. Playwright's iPhone 14 profile
// (Chromium standing in for Safari: its user agent, touch, a phone's screen), the CPU slowed four times, a fresh storage: Safari's
// one-time tip closed, the king and the starter picked, then the guided first run played by touch (the coach's marks, the cards, the
// fights, the road's events) as `tools/first-steps/walk.mjs` plays it. Every few seconds, and at each step, it writes down:
//   - what `legends.*` storage holds (each key and its size), so it shows when each choice and the run in progress are written;
//   - the page's memory: the JS heap (`performance.memory`), the textures the renderer holds on the graphics card (each source's pixels x
//     4 bytes), and the resident memory of Chromium's renderer and GPU processes (`ps`), the nearest stand-in here for a Safari tab's.
// Writes out/iphone-saves-2/session-<w>.json and prints a summary; QUIT_AT=<seconds> reloads the page then (a tab iOS threw away) and
// records what came back.
//
//   npm run web && node tools/iphone-saves-2/session.mjs        (393x852; SIZE=360 or 412 for another; LIMIT_S=300 by default)
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { lightThree } from '../lib/chapel.mjs';

const OUT = 'out/iphone-saves-2';
mkdirSync(OUT, { recursive: true });
const W = Number(process.env.SIZE ?? 393);
const H = { 393: 852, 360: 780, 412: 915 }[W];
const LIMIT = Number(process.env.LIMIT_S ?? 300) * 1000;
const QUIT_AT = Number(process.env.QUIT_AT ?? 0) * 1000;
const IPHONE = playwright.devices['iPhone 14'];
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const ctx = await browser.newContext({ ...IPHONE, viewport: { width: W, height: H }, screen: { width: W, height: H }, deviceScaleFactor: 3, serviceWorkers: 'block' });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const tap = (x, y) => page.touchscreen.tap(x, y);
const wait = (ms) => page.waitForTimeout(ms);

/** Chromium's resident memory (MB): the renderers and the GPU process, read from `ps`. */
function processMemory() {
  try {
    const rows = execFileSync('ps', ['-eo', 'rss=,args='], { encoding: 'utf8' }).split('\n');
    let renderer = 0, gpu = 0;
    for (const r of rows) {
      const m = r.trim().match(/^(\d+)\s+(.*)$/);
      if (!m || !/chrom/i.test(m[2])) continue;
      if (/--type=renderer/.test(m[2])) renderer += Number(m[1]);
      else if (/--type=gpu-process/.test(m[2])) gpu += Number(m[1]);
    }
    return { renderer: Math.round(renderer / 1024), gpu: Math.round(gpu / 1024) };
  } catch {
    return null;
  }
}

const t0 = Date.now();
const log = [];
async function snap(step) {
  const page_ = await page.evaluate(() => {
    const keys = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (/^legends\.|^lotf/.test(k)) keys[k] = localStorage.getItem(k).length;
    }
    const meta = JSON.parse(localStorage.getItem('legends.meta') ?? 'null');
    const run = JSON.parse(localStorage.getItem('legends.run') ?? 'null');
    let tex = null;
    try {
      const sys = window.__game?.app?.renderer?.texture;
      const list = sys?.managedTextures ?? [];
      tex = { count: list.length, mb: Math.round(list.reduce((n, s) => n + (s?.pixelWidth ?? 0) * (s?.pixelHeight ?? 0) * 4, 0) / 1048576) };
    } catch { /* (no renderer yet) */ }
    const mem = performance.memory;
    return {
      keys,
      meta: meta && { crowns: meta.crowns, unlocked: meta.unlocked?.length, starter: !!meta.starter, king: meta.king?.owned?.length ?? null, xp: Object.values(meta.xp ?? {}).reduce((a, b) => a + b, 0), firstSteps: meta.firstSteps?.done?.length ?? 0 },
      run: run && { stage: run.stage, over: run.over, roster: run.roster?.length, gold: run.gold },
      heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
      tex,
      phase: document.body.dataset.phase,
    };
  }).catch(() => null);
  const row = { t: Math.round((Date.now() - t0) / 1000), step, ...page_, proc: processMemory() };
  log.push(row);
  console.log(`${String(row.t).padStart(4)}s ${step.padEnd(22)} heap ${row.heapMB ?? '-'} MB, textures ${row.tex?.mb ?? '-'} MB (${row.tex?.count ?? '-'}), renderer ${row.proc?.renderer} MB, gpu ${row.proc?.gpu} MB | keys ${Object.keys(row.keys ?? {}).join(' ')} | meta ${JSON.stringify(row.meta)} run ${JSON.stringify(row.run)}`);
}

await page.goto(`http://localhost:${port}/`);
await page.evaluate(() => localStorage.clear());
await page.reload();
await snap('loaded');
// (Safari's tip, once: closed as a player would)
if (await page.waitForSelector('#homeScreenTip .omBack', { timeout: 60000 }).catch(() => null)) {
  await snap('tip shown');
  await page.locator('#homeScreenTip .omBack').click();
}
await page.waitForSelector('#kingPick .kpKing', { timeout: 120000 });
await snap('king picker');
const mid = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
await tap(...(await mid('#kingPick .kpKing')));
await wait(300);
await tap(...(await mid('#kingPick .omPrimary')));
await wait(500);
await snap('king picked');
// (the opening film may play first: a tap skips it)
for (let i = 0; i < 60 && !(await page.$('#starter .stWin')); i++) {
  await page.mouse.click(W / 2, H / 2).catch(() => {});
  await wait(1000);
}
await snap('starter picker');
await lightThree(page);
await wait(300);
await tap(...(await mid('#starter .omPrimary')));
await wait(1500);
await snap('starter picked');

let last = 0, quit = false;
while (Date.now() - t0 < LIMIT) {
  if (QUIT_AT && !quit && Date.now() - t0 > QUIT_AT) {
    // (a tab iOS threw away, mid-session: loaded again from what was written)
    quit = true;
    await snap('before reload');
    await page.reload();
    await wait(8000);
    await snap('after reload');
    break;
  }
  const s = await page.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
    const midOf = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
    const card = document.querySelector('#coachCard .om');
    if (card && document.querySelector('#coach')) {
      const next = card.querySelector('.omPrimary:not(:disabled)');
      const ring = document.querySelector('#coach .coRing').getBoundingClientRect();
      const hand = document.querySelector('#coach .coHand');
      const dx = parseFloat(hand.style.getPropertyValue('--dx') || 'NaN'), dy = parseFloat(hand.style.getPropertyValue('--dy') || 'NaN');
      return { kind: 'coach', title: card.querySelector('.omTitle').textContent, next: next ? midOf(next) : null, from: [ring.left + ring.width / 2, ring.top + ring.height / 2], to: Number.isFinite(dx) ? [parseFloat(hand.style.left) + dx, parseFloat(hand.style.top) + dy] : null };
    }
    if (!document.getElementById('home').hidden) {
      const cont = document.querySelector('#home .hmCont');
      return { kind: 'home', cont: cont && vis(cont) ? midOf(cont) : null };
    }
    const om = [...document.querySelectorAll('.omVeil .omPrimary, .omVeil .omBack')].filter(vis);
    if (om.length) return { kind: 'tap', at: midOf(om[0]), what: 'card' };
    const ev = [...document.querySelectorAll('#events button')].filter(vis);
    if (ev.length) return { kind: 'tap', at: midOf(ev[ev.length - 1]), what: 'event' };
    const nx = document.getElementById('next');
    if (vis(nx)) return { kind: 'tap', at: midOf(nx), what: 'next' };
    const rc = [...document.querySelectorAll('#recap button')].filter(vis);
    if (rc.length) return { kind: 'tap', at: midOf(rc[rc.length - 1]), what: 'recap' };
    const tip = document.getElementById('tipGot');
    if (vis(tip)) return { kind: 'tap', at: midOf(tip), what: 'tip' };
    if (document.body.dataset.phase === 'deploy') {
      const f = document.getElementById('fight');
      if (vis(f) && !f.disabled) return { kind: 'tap', at: midOf(f), what: 'fight' };
    }
    return { kind: 'wait', phase: document.body.dataset.phase };
  }).catch(() => ({ kind: 'wait' }));
  if (s.kind === 'coach') {
    if (s.next) await tap(...s.next);
    else if (s.to) {
      await page.touchscreen.tap(...s.from);
      await page.mouse.move(...s.from); await page.mouse.down(); await page.mouse.move(...s.to, { steps: 12 }); await page.mouse.up();
    } else await tap(...s.from);
    await snap(`coach: ${s.title}`.slice(0, 22));
  } else if (s.kind === 'tap') {
    await tap(...s.at);
    if (s.what !== 'card') await snap(s.what);
  } else if (s.kind === 'home') {
    await snap('home');
    if (s.cont) await tap(...s.cont);
    else break;
  }
  if (Date.now() - last > 5000) {
    last = Date.now();
    await snap(`tick ${s.kind}${s.phase ? ' ' + s.phase : ''}`);
  }
  await wait(600);
}
await snap('end');
writeFileSync(`${OUT}/session-${W}${QUIT_AT ? '-quit' : ''}.json`, JSON.stringify({ errors, log }, null, 1));
const peak = (f) => Math.max(...log.map(f).filter((x) => typeof x === 'number'));
console.log(`peak: heap ${peak((r) => r.heapMB)} MB, textures ${peak((r) => r.tex?.mb)} MB, renderer ${peak((r) => r.proc?.renderer)} MB, gpu ${peak((r) => r.proc?.gpu)} MB; errors ${errors.length}`);
await browser.close();
server.close();
