// STUDIO-SCREEN (docs/notes/studio-screen.md): the studio's film as the game opens, in the built page: a new player at the three phones (up before the
// game's code, nothing cut off, the king's talk after it, with no tap), a tap, Back, a film that will not come, less motion, and a
// player with a save. Prints each and fails on any that is wrong. Needs `npm run web` first.
//   node tools/studio-screen/check.mjs [outDir] [one case alone: tap, sound, back, noFilm, calm, saved]
import { mkdirSync } from 'node:fs';
import { serve, launch, SIZES, HEROES } from '../lib/shots.mjs';

const OUT = process.argv[2] ?? 'out/studio-screen';
mkdirSync(OUT, { recursive: true });
const PORT = 8167, URL = `http://localhost:${PORT}/?studio&fall`;
const server = serve('out/web', PORT);
const browser = await launch();
// (a page allowed to sound without a tap, as the Android app's is)
const loud = await launch(['--autoplay-policy=no-user-gesture-required']);
let bad = 0;
const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
const open = async ([w, h], opts = {}) => {
  const ctx = await (opts.loud ? loud : browser).newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dpr ?? 1, hasTouch: true, isMobile: true, reducedMotion: opts.calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say(false, `page error: ${e.message}`));
  await page.addInitScript(() => {
    window.__st = { t0: performance.now() };
    new MutationObserver(() => {
      const s = document.getElementById('studio');
      if (s && !window.__st.up) window.__st.up = performance.now(), window.__st.beforeCode = !document.querySelector('script[src="game.js"]');
      if (s?.classList.contains('stOn') && !window.__st.on) window.__st.on = performance.now();
      if (s?.classList.contains('stGone') && !window.__st.gone) window.__st.gone = performance.now();
    }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  return { ctx, page };
};
const gone = (page) => page.waitForFunction(() => window.__st.up && !document.getElementById('studio'), null, { timeout: 30000, polling: 100 });
const times = (page) => page.evaluate(() => window.__st);
const talk = (page) => page.waitForSelector('#cutscene:not([hidden])', { timeout: 60000 });

// (the three phones one after another: the film's own pace is what is measured)
const ONLY = process.argv[3];
for (const size of ONLY ? [] : SIZES) {
  const { ctx, page } = await open(size, { dpr: 2 });
  await page.goto(URL, { waitUntil: 'commit' });
  // (held at the name's widest while it is looked at)
  await page.waitForFunction(() => { const v = document.querySelector('#studio video'); if (!v || v.currentTime < 3.7) return false; v.pause(); return true; }, null, { timeout: 20000, polling: 50 });
  await page.screenshot({ path: `${OUT}/film-${size[0]}.png` });
  const box = await page.evaluate(() => { const v = document.querySelector('#studio video'); return { w: v.videoWidth, h: v.videoHeight, W: innerWidth, H: innerHeight, talk: !!document.querySelector('#cutscene:not([hidden])') }; });
  await page.evaluate(() => void document.querySelector('#studio video')?.play());
  // (the name's widest, in the film: 42 to 752 of 800)
  const k = Math.max(box.W / box.w, box.H / box.h), left = box.W / 2 + (42 - box.w / 2) * k, right = box.W / 2 + (752 - box.w / 2) * k;
  say(left >= 8 && right <= box.W - 8, `${size.join('x')}: the name has ${Math.round(left)} and ${Math.round(box.W - right)} px beside it`);
  say(!box.talk, `${size.join('x')}: no talk under the film`);
  await gone(page);
  const t = await times(page);
  say(t.beforeCode, `${size.join('x')}: up before the game's code, ${Math.round(t.up)} ms in; film began ${Math.round(t.on)} ms, over ${Math.round(t.gone)} ms`);
  await talk(page);
  say(!(await page.$('#titleBeat')), `${size.join('x')}: the talk, ${Math.round(await page.evaluate(() => performance.now() - window.__st.gone))} ms after the film, with no Begin`);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `${OUT}/after-${size[0]}.png` });
  await ctx.close();
}
const cases = {
  async tap() {
    const { ctx, page } = await open(SIZES[0]);
    await page.goto(URL, { waitUntil: 'commit' });
    await page.waitForSelector('#studio.stOn', { timeout: 20000 });
    await page.touchscreen.tap(200, 700);
    await page.waitForTimeout(700);
    say(!(await page.$('#studio')), 'a tap ends it');
    await talk(page);
    say(true, 'the talk follows the tap');
    await ctx.close();
  },
  async sound() {
    // (a browser that holds the sound back until a tap cannot be shown here: the tool's own look into the page counts as one)
    const { ctx, page } = await open(SIZES[0], { loud: true });
    await page.addInitScript(() => { const A = window.AudioContext; window.__ctx = []; window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctx.push(this); } }; });
    await page.goto(URL, { waitUntil: 'commit' });
    await page.waitForSelector('#studio.stOn', { timeout: 20000 });
    const held = await page.evaluate(() => !window.__ctx.some((c) => c.state === 'running'));
    await talk(page);
    await page.waitForTimeout(800);
    say(held && await page.evaluate(() => window.__ctx.some((c) => c.state === 'running')), 'allowed sound without a tap (the app): the talk has its sound, and the film had none of it');
    await ctx.close();
  },
  async back() {
    const { ctx, page } = await open(SIZES[0]);
    await page.goto(URL, { waitUntil: 'commit' });
    await page.waitForSelector('#studio', { timeout: 20000 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    say(!(await page.$('#studio')), 'Escape ends it');
    await ctx.close();
  },
  async noFilm() {
    const { ctx, page } = await open(SIZES[0]);
    await page.route(/loading\/studio-.*mp4/, (r) => r.abort());
    await page.goto(URL, { waitUntil: 'commit' });
    await gone(page);
    const t = await times(page);
    say(!t.on && t.gone - t.up < 4000, `a film that will not come: the still for ${Math.round(t.gone - t.up)} ms`);
    await talk(page);
    await ctx.close();
  },
  async calm() {
    const { ctx, page } = await open(SIZES[0], { calm: true });
    await page.goto(URL, { waitUntil: 'commit' });
    await page.waitForSelector('#studio', { timeout: 20000 });
    say(!(await page.$('#studio video')), 'less motion: the still alone');
    await gone(page);
    await ctx.close();
  },
  async saved() {
    const { ctx, page } = await open(SIZES[0]);
    await page.addInitScript((heroes) => {
      localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: heroes, party: heroes.slice(0, 4), pulls: 0, dry: 0, dryMythic: 0, armies: {} }));
      localStorage.setItem('legends.settings', JSON.stringify({ music: 40, volCurve: true }));
    }, HEROES);
    await page.goto(URL.replace('&fall', ''), { waitUntil: 'commit' });
    await page.waitForSelector('#studio video', { timeout: 20000, state: 'attached' });
    const vol = await page.evaluate(() => document.querySelector('#studio video').volume);
    say(vol > 0.1 && vol < 0.5, `its sound follows the Music slider: ${vol.toFixed(2)} at 40`);
    await gone(page);
    await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 60000, polling: 100 });
    say(await page.evaluate(() => !document.getElementById('home').hidden), `a player with a save comes to the camp, ${Math.round(await page.evaluate(() => performance.now()))} ms in`);
    await ctx.close();
  },
};
for (const run of Object.values(cases)) if (!ONLY || run.name === ONLY) await run().catch((e) => say(false, `${run.name}: ${e.message.split('\n')[0]}`));
await Promise.all([browser.close(), loud.close()]);
server.close();
console.log(bad ? `${bad} wrong` : 'all well');
process.exit(bad ? 1 : 0);
