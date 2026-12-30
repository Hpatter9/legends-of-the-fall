// THE FALL (docs/notes/the-fall.md): the whole of it played in the built page by hand, or by hands that do it badly; how each play ended, and how long
// each part took by the page's clock.
//   npm run web && node tools/the-fall/play.mjs [way ...] [--size 393x852] [--shots <dir>]
// The ways: guided (does what each mark says), still (never touches it), lone (one hero out, then Fight), deaf (sets out and fights, answers no mark),
// wild (taps anywhere, all the time), closer (closes the app in the middle of every wave), skip (Skip at once), midskip (Skip in the last stand).
import { mkdirSync } from 'node:fs';
import { chromiumPath, playwright, serve } from '../hero-field/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const SHOTS = opt('--shots', '');
const ways = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

for (const way of ways.length ? ways : ['guided', 'still', 'lone', 'deaf', 'wild', 'closer', 'skip', 'midskip']) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/ReadPixels|Service Worker|404/.test(m.text()) && errors.push(m.text().slice(0, 200)));
  const open = async () => {
    await page.goto(`http://localhost:${port}/?fall=1`, { timeout: 240000 });
    await page.locator('#titleBeat button').last().click({ timeout: 240000 });
    for (;;) {
      if (await page.evaluate(() => !!document.querySelector('.fallRoot'))) break;
      // (the talk in the hall: skipped with its button)
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? '') && !b.classList.contains('fallSkip'))?.click());
      await page.waitForTimeout(400);
    }
  };
  const look = () => page.evaluate(() => {
    const g = window.__game, b = g.b;
    const r = (e) => { const x = e?.getBoundingClientRect(); return x && x.width ? { x: x.left + x.width / 2, y: x.top + x.height / 2 } : null; };
    const marked = !!document.querySelector('.fallRoot.marked');
    return {
      fall: !!g.fall, over: !!g.fall?.over, stage: g.run.stage, phase: b.phase, t: b.t, s: b.fall ? { ...b.fall, graves: undefined } : null, lives: b.lives?.left, up: b.units.filter((u) => u.alive && u.side === 'hero' && u.owner === undefined).length, foes: b.units.filter((u) => u.alive && u.side === 'foe').length,
      say: marked ? document.querySelector('.fallSay').textContent : '', at: marked ? r(document.querySelector('.fallRing')) : null, line: document.querySelector('.fallLine.on')?.textContent ?? '', dark: document.querySelector('.fallWords.on')?.textContent ?? (document.querySelector('.fallName.on') ? '(the name)' : ''),
      king: !!document.querySelector('#kingPick'), film: !!document.getElementById('filmHost'), spots: [...document.querySelectorAll('#bench .card')].map((c) => ({ id: +c.dataset.id, placed: c.classList.contains('placed') })), playing: g.eid.playing, shown: g.ultm.queue.current?.name ?? '', result: !document.getElementById('result').hidden, veil: [...document.querySelectorAll('.omVeil, #tip:not([hidden])')].map((e) => e.id).join(),
    };
  });
  // (ONE-SCORE: every track, sting and film's score heard, from the first tap on: the opening's one piece and nothing else)
  const heard = new Set();
  const listen = async () => {
    const a = await page.evaluate(() => ({ ...window.__audioDebug?.(), film: !!document.getElementById('filmHost') })).catch(() => null);
    if (!a?.started) return;
    for (const t of a.sounding) heard.add(t);
    if (a.sting) heard.add(`sting:${a.sting}`);
    if (a.score) heard.add(`score:${JSON.stringify(a.score)}`);
    if (a.fallback.length) heard.add(`stand-in:${a.fallback}`);
    if (a.film && a.state !== 'running') heard.add('SILENT under the film');
  };
  const ear = setInterval(() => void listen(), 500);
  let nap = 0;
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${way}-${String(++nap).padStart(2, '0')}-${name}.png` }); };
  const drag = async (a, b) => {
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6);
    await page.mouse.up();
  };
  // (where the first waiting card may be let go: the coach's own reckoning)
  const freeSpot = () => page.evaluate(() => { const c = window.__game.coachSpot(); return c && { x: c.x + c.w / 2, y: c.y + c.h / 2 }; });
  await open();
  const t0 = Date.now();
  const at = {};
  let last = '', closed = new Set(), z = 7, wound = null, lastDid = 0;
  const rnd = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const log = [];
  let won = false, filmed = false;
  for (;;) {
    const v = await look();
    if ((v.result || (v.veil && !v.king)) && !log.at(-1)?.startsWith('A CARD')) { log.push(`A CARD over it: ${v.veil || 'result'}`); bad++; }
    if (v.king && v.over) break;
    // (the intro film follows it: watched a while, as a card must not come up under it, then skipped)
    if (v.film) { if (!filmed) { filmed = true; log.push(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  the intro film`); await page.waitForTimeout(12000); await shot('the-intro-film'); } await page.evaluate(() => document.querySelector('#filmHost .efSkip')?.click()); await page.waitForTimeout(100); continue; }
    if (Date.now() - t0 > 600e3) { log.push('STUCK: ten minutes'); bad++; break; }
    const key = v.dark ? `dark:${v.dark}` : `${v.stage}:${v.phase}:${v.say || v.line || v.s?.ask || ''}`;
    if (key !== last) {
      last = key;
      log.push(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  wave ${v.stage} ${v.phase} ${(v.t / 1000).toFixed(1)} s  ${v.up} up, ${v.foes} foes, lives ${v.lives ?? '-'}  ${v.dark || v.say || v.line || v.s?.ask || ''}`);
      await page.waitForTimeout(250);
      await shot(key.replace(/[^a-z0-9]+/gi, '-').slice(0, 40));
    }
    if (v.phase === 'won') at[v.stage] = 'won';
    if (v.phase === 'lost') at[v.stage] = 'lost';
    if (v.stage === 3 && v.phase === 'won') won = true;
    if (v.s?.risen !== undefined) wound = { from: v.s.risen, to: v.t };
    if (!v.fall || v.over) { await page.waitForTimeout(200); continue; }
    const tapAt = (p) => page.touchscreen.tap(Math.max(2, Math.min(W - 2, p.x)), Math.max(2, Math.min(H - 2, p.y)));
    if (way === 'skip' || (way === 'midskip' && v.s?.risen !== undefined && v.t - v.s.risen > 8000)) await page.locator('.fallSkip').tap();
    else if (way === 'guided' && v.at && Date.now() - lastDid > 1400) {
      lastDid = Date.now();
      if (/^Drag|^All of/.test(v.say)) { const to = await freeSpot(); if (to) await drag(v.at, to); }
      else if (/^Two/.test(v.say)) { const to = await page.evaluate(() => { const g = window.__game; const on = g.b.units.find((u) => u.def === 'samurai' && u.side === 'hero'); const c = on && g.coachBox(g.spriteBox(on.id)); return c && { x: c.x + c.w / 2, y: c.y + c.h * 0.6 }; }); if (to) await drag(v.at, to); }
      else await tapAt(v.at);
    } else if (way === 'lone' && v.phase === 'deploy' && Date.now() - lastDid > 1500 && !v.playing) {
      lastDid = Date.now();
      if (v.stage === 1 && !v.spots.some((s) => s.placed)) { const to = await freeSpot(); if (v.at && to) await drag(v.at, to); }
      else await page.evaluate(() => document.getElementById('fight').click());
    } else if (way === 'deaf' && v.phase === 'deploy' && v.at && Date.now() - lastDid > 1200) {
      lastDid = Date.now();
      if (/^Drag|^All of/.test(v.say)) { const to = await freeSpot(); if (to) await drag(v.at, to); }
      else await page.locator('#fight').tap({ timeout: 2000 }).catch(() => undefined);
    } else if (way === 'wild') {
      const p = { x: rnd() * W, y: 60 + rnd() * (H - 60) };
      // (never Skip itself: that is a way of its own)
      if (rnd() < 0.4) await drag(p, { x: rnd() * W, y: 60 + rnd() * (H - 60) });
      else await tapAt(p);
    } else if (way === 'closer' && v.phase === 'fight' && v.t > 6000 && !closed.has(v.stage)) {
      closed.add(v.stage);
      log.push(`      closed in wave ${v.stage}`);
      await open();
      const n = await look();
      log.push(`      opened again at wave ${n.stage}`);
      if (n.stage !== v.stage) bad++;
      continue;
    }
    await page.waitForTimeout(150);
  }
  if (!filmed) { log.push('THE INTRO FILM NEVER CAME'); bad++; }
  if (won) { log.push('IT WAS WON'); bad++; }
  // (a player reads the three: the lost board must not be settled under them)
  const still = await look();
  await page.waitForTimeout(6000);
  if ((await look()).t !== still.t) { log.push('THE FIGHT WENT ON under the king\'s pick'); bad++; }
  if ((await look()).result) { log.push('A RESULT CARD under the king\'s pick'); bad++; }
  await shot('the-king-pick');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')));
  const clean = save.fall?.done === true && save.king?.owned?.length === 0 && !Object.keys(save.xp ?? {}).length && !save.eidolons && !localStorageRun(save) && save.crowns === (await page.evaluate(() => window.__game.meta.crowns));
  function localStorageRun() { return false; }
  if (!clean) bad++;
  clearInterval(ear);
  if ([...heard].join() !== 'solemn') { log.push('THE MUSIC CHANGED'); bad++; }
  if (errors.length) bad++;
  console.log(`\n== ${way}: waves ${JSON.stringify(at)}, ${((Date.now() - t0) / 1000).toFixed(0)} s in all${wound ? `, last stand ${((wound.to - wound.from) / 1000).toFixed(0)} s of the fight` : ''}; the save ${clean ? 'clean' : `NOT CLEAN ${JSON.stringify(save).slice(0, 300)}`}; heard ${[...heard].join(', ') || 'nothing'}; ${errors.length} errors`);
  console.log(log.join('\n'));
  for (const e of errors.slice(0, 5)) console.log('  ERROR', e);
  await context.close();
}
await browser.close();
server.close();
console.log(bad ? `\n${bad} things wrong` : '\nall as they should be');
process.exit(bad ? 1 : 0);
