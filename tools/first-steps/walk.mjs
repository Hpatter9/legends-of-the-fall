// FIRST-STEPS (docs/notes/first-steps.md): a fresh save played through the whole guided run by touch, as a new player would: storage
// cleared, the first pack picked, each coach mark done as it asks (a tap on the lit thing, a drag along the hand's path, Next), the waves
// fought and the road's events passed between them, until the first run ends and the camp's tour has had its marks. Nothing is set through
// `window.__game`. Each mark is photographed as it first shows, and checked: the lit thing inside the ring and not under the card, the card
// inside the screen, and a tap elsewhere swallowed while the mark is up.
//
//   npm run web && node tools/first-steps/walk.mjs            (393x852, 360x780 and 412x915; SIZES=393 for one)
//
// The 393 shots go to docs/samples/first-steps/<nn>-<step>-393.jpg with a contact sheet (contact-393.jpg); the other widths' to SCRATCH
// (default /tmp/first-steps) to be looked at. Exits 1 on a failed check.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9061);
const root = process.env.ROOT ?? 'out/web';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const OUT = process.env.OUT ?? 'docs/samples/first-steps';
const SCRATCH = process.env.SCRATCH ?? '/tmp/first-steps';
const LIMIT_MS = Number(process.env.LIMIT_MS ?? 30 * 60 * 1000);
// (TUTORIAL-REFRESH: CLIP=<file.mp4> films the 393 walk; STOP_AFTER=<n> ends it once n marks have been done)
const CLIP = process.env.CLIP;
const STOP_AFTER = Number(process.env.STOP_AFTER ?? 0);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css', svg: 'image/svg+xml', jpg: 'image/jpeg' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
mkdirSync(SCRATCH, { recursive: true });
const fails = [];
const wait = (page, ms) => page.waitForTimeout(ms);

for (const [w, h] of SIZES) {
  const film = CLIP && w === 393;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block', ...(film ? { recordVideo: { dir: `${SCRATCH}/video`, size: { width: w, height: h } } } : {}) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => fails.push(`${w}: page error: ${e.message}`));
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const tap = (x, y) => page.touchscreen.tap(x, y);
  const drag = async (x0, y0, x1, y1, n = 16) => {
    await touch('touchStart', [[x0, y0]]);
    for (let i = 1; i <= n; i++) {
      await touch('touchMove', [[x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]]);
      await wait(page, 16);
    }
    await touch('touchEnd', []);
  };
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await wait(page, 5000);
  // (TUTORIAL-REFRESH: a new game picks its king first (KING-FIRST): the first king, then its button)
  const king = await page.evaluate(() => { const r = document.querySelector('#kingPick .kpKing').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(...king);
  await wait(page, 300);
  const crown = await page.evaluate(() => { const r = document.querySelector('#kingPick .omPrimary').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(...crown);
  await page.waitForFunction(() => !!document.querySelector('#starter .omChoice'), null, { timeout: 30000 });
  await wait(page, 600);
  // (the starter pick: the first pack, then its button)
  const pack = await page.evaluate(() => { const r = document.querySelector('#starter .omChoice').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 40]; });
  await tap(...pack);
  await wait(page, 300);
  const go = await page.evaluate(() => { const r = document.querySelector('#starter .omPrimary').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(...go);
  await wait(page, 4500);

  const seen = [];
  const t0 = Date.now();
  let sped = null;
  while (Date.now() - t0 < LIMIT_MS) {
    if (STOP_AFTER && seen.length > STOP_AFTER) break;
    // (what is on the screen: a coach mark, or the next thing a player would press)
    const s = await page.evaluate(() => {
      const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
      const mid = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
      const fs = JSON.parse(localStorage.getItem('legends.meta') ?? '{}').firstSteps ?? {};
      const card = document.querySelector('#coachCard .om');
      if (card && document.querySelector('#coach')) {
        const ring = document.querySelector('#coach .coRing').getBoundingClientRect();
        const c = card.getBoundingClientRect();
        const hand = document.querySelector('#coach .coHand');
        const hx = parseFloat(hand.style.left), hy = parseFloat(hand.style.top);
        const dx = parseFloat(hand.style.getPropertyValue('--dx') || 'NaN'), dy = parseFloat(hand.style.getPropertyValue('--dy') || 'NaN');
        return {
          kind: 'coach',
          title: card.querySelector('.omTitle').textContent,
          line: card.querySelector('.coLine').textContent,
          ring: [ring.left, ring.top, ring.width, ring.height],
          card: [c.left, c.top, c.width, c.height],
          // (TUTORIAL-REFRESH: Next is on every mark, shut where the step waits for something done)
          next: card.querySelector('.omPrimary:not(:disabled)') ? mid(card.querySelector('.omPrimary:not(:disabled)')) : null,
          from: [ring.left + ring.width / 2, ring.top + ring.height / 2],
          to: Number.isFinite(dx) ? [hx + dx, hy + dy] : null,
          paused: document.body.classList.contains('gamePaused'),
          done: fs.done ?? [],
          ran: !!fs.ran,
        };
      }
      const home = !document.getElementById('home').hidden;
      if (home) {
        const cont = document.querySelector('#home .hmCont');
        const tabs = [...document.querySelectorAll('#hmTabs .hmTab')];
        const battle = tabs.find((b) => b.textContent.trim().startsWith('Battle'));
        return { kind: 'home', done: fs.done ?? [], ran: !!fs.ran, cont: cont && vis(cont) ? mid(cont) : null, veil: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].map((e) => e.id), sub: !document.getElementById('hmSub').hidden || !document.getElementById('hmSheet').hidden, onBattle: !!battle?.classList.contains('on'), battle: battle ? mid(battle) : null };
      }
      const om = [...document.querySelectorAll('.omVeil .omPrimary, .omVeil .omBack')].filter(vis);
      if (om.length) return { kind: 'tap', at: mid(om[0]), what: 'card' };
      const ev = [...document.querySelectorAll('#events button')].filter(vis);
      if (ev.length) return { kind: 'tap', at: mid(ev[ev.length - 1]), what: 'event' };
      const nx = document.getElementById('next');
      if (vis(nx)) return { kind: 'tap', at: mid(nx), what: nx.textContent };
      const rc = [...document.querySelectorAll('#recap button')].filter(vis);
      if (rc.length) return { kind: 'tap', at: mid(rc[rc.length - 1]), what: 'recap' };
      const tip = document.getElementById('tipGot');
      if (vis(tip)) return { kind: 'tap', at: mid(tip), what: 'tip' };
      if (document.body.dataset.phase === 'deploy') {
        const f = document.getElementById('fight');
        if (vis(f) && !f.disabled) return { kind: 'tap', at: mid(f), what: 'fight' };
      }
      const sp = document.getElementById('speed');
      return { kind: 'wait', phase: document.body.dataset.phase, speed: sp && vis(sp) ? mid(sp) : null, speedOn: sp?.dataset.speed };
    });
    if (s.kind === 'coach') {
      const id = s.done.length;
      const key = `${s.title}`;
      if (seen.at(-1)?.key !== key) {
        await wait(page, 700);
        const n = String(seen.length + 1).padStart(2, '0');
        const slug = s.title.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
        const file = w === 393 ? `${OUT}/${n}-${slug}-${w}.png` : `${SCRATCH}/${n}-${slug}-${w}.png`;
        await page.screenshot({ path: file });
        seen.push({ key, title: s.title, line: s.line, file, paused: s.paused });
        // (the checks: the card clear of the ring and on the screen)
        const [rx, ry, rw, rh] = s.ring;
        const [cx, cy, cw, ch] = s.card;
        if (cx < rx + rw && rx < cx + cw && cy < ry + rh && ry < cy + ch) fails.push(`${w}: "${s.title}": the card covers the lit thing`);
        if (cx < 0 || cy < 0 || cx + cw > w + 0.5 || cy + ch > h + 0.5) fails.push(`${w}: "${s.title}": the card runs off the screen`);
        // (a tap elsewhere is swallowed: on the far corner of the card's other side, away from the ring and the board, nothing changes)
        const before = await page.evaluate(() => [document.body.dataset.phase, document.getElementById('home').hidden, document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length].join());
        const off = [cx + cw / 2 > w / 2 ? 6 : w - 6, cy > h / 2 ? 6 : h - 6];
        const inRing = off[0] >= rx && off[0] <= rx + rw && off[1] >= ry && off[1] <= ry + rh;
        if (!s.to && !inRing && !s.next) {
          await tap(...off);
          await wait(page, 300);
          const after = await page.evaluate(() => [document.body.dataset.phase, document.getElementById('home').hidden, document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length].join());
          if (after !== before) fails.push(`${w}: "${s.title}": a tap off the mark went through (${before} → ${after})`);
        }
        console.log(`${w} ${n} ${s.title}: ${s.line}${s.paused ? ' (the fight held)' : ''}`);
      }
      // (do what it asks; a mark that will not go after a few tries is a failure)
      const tries = (seen.at(-1).tries = (seen.at(-1).tries ?? 0) + 1);
      if (tries > 6) {
        fails.push(`${w}: "${s.title}" did not finish after six tries`);
        break;
      }
      if (s.next) await tap(...s.next);
      // (a drag along the hand's path: a hero to a tile, a pair to its twin, a spell onto the heroes)
      else if (s.to) await drag(s.from[0], s.from[1], s.to[0], s.to[1]);
      else await tap(...s.from);
      await wait(page, 900);
      continue;
    }
    if (s.kind === 'home') {
      // (the camp's tour over: every mark it had to show has shown)
      if (s.ran && !s.veil.length && !s.sub) {
        // (back to the Battle tab, where the camp's marks begin)
        if (!s.onBattle && s.battle) {
          await tap(...s.battle);
          await wait(page, 1500);
          continue;
        }
        await wait(page, 1500);
        const still = await page.evaluate(() => !!document.querySelector('#coachCard'));
        if (!still) break;
        continue;
      }
      // (a page or card a mark opened: take what it offers to claim, then back out of it)
      const out = await page.evaluate(() => {
        const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
        const claim = [...document.querySelectorAll('button')].find((b) => vis(b) && !b.disabled && /^Claim/.test(b.textContent.trim()) && !b.closest('#coachCard'));
        if (claim) {
          const r = claim.getBoundingClientRect();
          if (r.top > 0 && r.bottom < innerHeight) return [r.left + r.width / 2, r.top + r.height / 2];
        }
        // (a card over the page first, then the page's own way back)
        const b = ['.omVeil .omPrimary', '.omVeil .omBack', '#hmSubBack', '.asBack', '#hmSheet button'].map((q) => [...document.querySelectorAll(q)].find(vis)).find(Boolean);
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      if (out) await tap(...out);
      else if (s.cont) await tap(...s.cont);
      await wait(page, 1200);
      continue;
    }
    if (s.kind === 'tap') await tap(...s.at);
    else if (s.phase === 'fight' && s.speed && s.speedOn === '1' && sped !== s.phase) {
      // (the fights at ×2, as a player in a hurry would)
      sped = s.phase;
      await tap(...s.speed);
    }
    if (s.phase !== 'fight') sped = null;
    await wait(page, s.kind === 'tap' ? 1200 : 2000);
  }
  if (Date.now() - t0 >= LIMIT_MS) fails.push(`${w}: ran out of time`);
  const fs = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).firstSteps);
  console.log(`${w}: ${seen.length} marks; done ${JSON.stringify(fs)}`);
  if (w === 393 && !STOP_AFTER) writeFileSync(`${OUT}/steps.json`, JSON.stringify(seen.map(({ title, line, file, paused }) => ({ title, line, file: file.split('/').pop(), paused })), null, 2));
  const video = film ? page.video() : null;
  await ctx.close();
  if (video) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', await video.path(), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-movflags', '+faststart', CLIP]);
    console.log(CLIP);
  }
}
await browser.close();
srv.close();
// (the contact sheet of the 393 shots, as JPEG; the shots kept as JPEG beside it)
if (SIZES.some(([w]) => w === 393) && !STOP_AFTER) execFileSync('python3', ['tools/first-steps/contact.py', OUT], { stdio: 'inherit' });
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
console.log('all checks passed');
