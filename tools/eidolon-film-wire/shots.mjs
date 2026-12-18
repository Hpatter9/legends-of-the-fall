// EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): Askel's films playing in the game, and the cards after them, at the three phones.
// - the prologue from the Summoner's plaque: the film mid-way, then its card (it plays to its end at 393, is skipped at the others);
// - The Kennel Fires before its deploy: the film, then the battle's card;
// - the binding from the Pact Gallery ("Watch the binding"): the film, then the binding's card;
// - reduced motion: the card at once, with Watch; a film that will not load: the card alone;
// - memory: the binding watched and skipped six times over, the page's media, nodes and heap read after each (nothing may stay).
// Writes docs/samples/eidolon-film-wire/<shot>-<width>.jpg and prints what it measured; fails on a page error, a film left on the page
// or a card missing after its film.    npm run web && node tools/eidolon-film-wire/shots.mjs
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = 'docs/samples/eidolon-film-wire';
mkdirSync(out, { recursive: true });
const srv = serve('out/web');
const base = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const won = { best: 15, won: 15, clears: 1, stars: {} };
const save0 = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead'],
  armies: { orcs: won }, stash: [], opened: ['castle', 'undead'],
};
const bound = { ...save0, eidolons: { horn: 0, bound: ['askel'], chosen: 'askel' } };
const PHONES = [[393, 852], [360, 780], [412, 915]];
const errors = [];
const res = {};

async function open(save, [w, h], opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: opts.reduced ? 'reduce' : 'no-preference',
    // (the service worker is kept out where a film is to fail: what it answers, the page's route cannot stop)
    ...(opts.block ? { serviceWorkers: 'block' } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${w}: ${e.message}`));
  if (opts.block) await page.route('**/films/*.mp4', (r) => r.fulfill({ status: 404, body: '' }));
  await page.addInitScript((m) => {
    if (sessionStorage.getItem('ec')) return;
    sessionStorage.setItem('ec', '1');
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    // (the Cinematics setting off: the films play whatever it says)
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
  }, { ...save, ...settled(save) });
  await page.goto(base);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(2000);
  for (let i = 0, quiet = 0; i < 20 && quiet < 3; i++) {
    const had = await page.evaluate(() => {
      const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .om, .rvCard')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
      if (!card) return false;
      const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
      const b = btns.find((x) => /^(Close|Got it|Skip|Continue)$/.test(x.textContent?.trim() ?? '')) ?? btns.find((x) => x.classList.contains('omPrimary'));
      b?.click();
      return !!b;
    });
    quiet = had ? 0 : quiet + 1;
    await page.waitForTimeout(400);
  }
  return { ctx, page };
}

/** Wait for the film to be playing, then for it to reach `at` seconds; a shot of it. */
async function filmShot(page, at, path) {
  await page.waitForSelector('#filmHost video', { timeout: 20000 });
  await page.waitForFunction((t) => { const v = document.querySelector('#filmHost video'); return v && v.currentTime >= t; }, at, { timeout: 30000 });
  const state = await page.evaluate(() => { const v = document.querySelector('#filmHost video'); return { t: v.currentTime, len: v.duration, muted: v.muted, w: v.videoWidth, h: v.videoHeight }; });
  await page.screenshot({ path, type: 'jpeg', quality: 82 });
  return state;
}
const skip = (page) => page.click('#filmHost .efSkip');
const cardAfter = async (page, id, path) => {
  await page.waitForSelector(`#${id} .om`, { timeout: 30000 });
  await page.waitForFunction((id) => [...document.querySelectorAll(`#${id} img`)].every((i) => i.complete), id, { timeout: 10000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path, type: 'jpeg', quality: 82 });
  return page.evaluate(() => ({ films: document.querySelectorAll('#filmHost, video').length, filmUp: document.body.classList.contains('filmUp') }));
};
const toGalleryBinding = async (page) => {
  await page.evaluate(() => window.__game.home.openGallery());
  await page.waitForTimeout(800);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Askel/.test(x.textContent ?? ''))?.click());
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Watch the binding|The binding)$/.test(x.textContent?.trim() ?? ''));
    b?.click();
    return b?.textContent?.trim();
  });
};

for (const phone of PHONES) {
  const w = phone[0];
  // 1: the prologue from the Summoner's plaque
  {
    const { ctx, page } = await open(save0, phone);
    await page.evaluate(() => void window.__game.home.summonerTap());
    const playing = await filmShot(page, 6.5, `${out}/prologue-film-${w}.jpg`);
    const t0 = Date.now();
    if (w === 393) await page.waitForSelector('#filmHost', { state: 'detached', timeout: 30000 });
    else await skip(page);
    const after = await cardAfter(page, 'chainPrologue', `${out}/prologue-card-${w}.jpg`);
    res[`prologue-${w}`] = { playing, ended: w === 393 ? `ran out ${((Date.now() - t0) / 1000).toFixed(1)} s after the shot` : 'skipped', after };
    await ctx.close();
  }
  // 2: The Kennel Fires (Askel's battle part) before its deploy
  {
    const { ctx, page } = await open({ ...save0, quests: { chains: { askel: { part: 1, progress: 0 } } } }, phone);
    await page.evaluate(() => window.__game.openQuestBattle('kennelFires'));
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Skip tutorial)$/.test(x.textContent?.trim() ?? ''))?.click();
      [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && /^(To the quest|March|Fight|Begin)/i.test(x.textContent?.trim() ?? ''))?.click();
    });
    const playing = await filmShot(page, 7.5, `${out}/trial-film-${w}.jpg`);
    await skip(page);
    const after = await cardAfter(page, 'chainBattle', `${out}/trial-card-${w}.jpg`);
    res[`trial-${w}`] = { playing, after };
    await ctx.close();
  }
  // 3: the binding, from the Pact Gallery
  {
    const { ctx, page } = await open(bound, phone);
    const button = await toGalleryBinding(page);
    const playing = await filmShot(page, 12.5, `${out}/binding-film-${w}.jpg`);
    await skip(page);
    const after = await cardAfter(page, 'chainBinding', `${out}/binding-card-${w}.jpg`);
    res[`binding-${w}`] = { button, playing, after };
    await ctx.close();
  }
}

// 4: reduced motion: the card at once, with Watch (which plays the film over it)
{
  const { ctx, page } = await open(bound, PHONES[0], { reduced: true });
  await toGalleryBinding(page);
  await page.waitForSelector('#chainBinding .om', { timeout: 20000 });
  const filmFirst = await page.evaluate(() => !!document.querySelector('#filmHost'));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/reduced-card-393.jpg`, type: 'jpeg', quality: 82 });
  await page.evaluate(() => [...document.querySelectorAll('#chainBinding .omChoice')].find((b) => /Watch/.test(b.textContent ?? ''))?.click());
  const watched = await filmShot(page, 2, `${out}/reduced-watch-393.jpg`);
  await skip(page);
  await page.waitForSelector('#filmHost', { state: 'detached', timeout: 10000 });
  const cardStill = await page.evaluate(() => !!document.querySelector('#chainBinding .om'));
  res.reduced = { filmFirst, watched, cardStill };
  await ctx.close();
}
// 5: a film that will not load: the card alone, nothing left over it
{
  const { ctx, page } = await open(bound, PHONES[0], { block: true });
  const t0 = Date.now();
  await toGalleryBinding(page);
  const after = await cardAfter(page, 'chainBinding', `${out}/failed-card-393.jpg`);
  res.failed = { after, cardIn: `${((Date.now() - t0) / 1000).toFixed(1)} s` };
  await ctx.close();
}
// 6: memory: the binding watched six times (skipped at 3 s), the page's media players, nodes and heap after each
{
  const { ctx, page } = await open(bound, PHONES[0]);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const read = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    const dom = await cdp.send('Memory.getDOMCounters');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
    const media = await page.evaluate(() => ({ videos: document.querySelectorAll('video').length, hosts: document.querySelectorAll('#filmHost').length }));
    return { heapMB: +(usedSize / 1048576).toFixed(1), nodes: dom.nodes, listeners: dom.jsEventListeners, docs: dom.documents, mediaFrames: m.Frames, ...media };
  };
  const rows = [{ at: 'before', ...(await read()) }];
  for (let i = 1; i <= 6; i++) {
    // (waits and clicks that hold no handle on the page's elements: a handle left undisposed would keep the video alive itself)
    await toGalleryBinding(page);
    await page.waitForFunction(() => (document.querySelector('#filmHost video')?.currentTime ?? 0) >= 3, null, { timeout: 30000 });
    await page.evaluate(() => document.querySelector('#filmHost .efSkip')?.click());
    await page.waitForFunction(() => !!document.querySelector('#chainBinding .om'), null, { timeout: 20000 });
    await page.evaluate(() => document.querySelector('#chainBinding .omPrimary')?.click());
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelectorAll('.omVeil .omBack').forEach((b) => b.click()));
    await page.waitForTimeout(700);
    rows.push({ at: `after ${i}`, ...(await read()) });
  }
  res.memory = rows;
  await ctx.close();
}
await browser.close();
srv.close();
writeFileSync(`${out}/measured.json`, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));

for (const [w] of PHONES) {
  for (const k of ['prologue', 'trial', 'binding']) {
    const r = res[`${k}-${w}`];
    assert.ok(r.playing.w === 720 && r.playing.h === 1280, `${k} ${w}: the film played`);
    assert.deepEqual(r.after, { films: 0, filmUp: false }, `${k} ${w}: the film gone, its card up`);
  }
  assert.equal(res[`binding-${w}`].button, 'Watch the binding');
}
assert.equal(res.reduced.filmFirst, false, 'reduced motion: no film on its own');
assert.ok(res.reduced.cardStill, 'reduced motion: the card stays under its film');
assert.deepEqual(res.failed.after, { films: 0, filmUp: false });
assert.ok(parseFloat(res.failed.cardIn) < 10, 'a film that will not load gives way to its card at once');
const last = res.memory.at(-1);
assert.equal(last.videos, 0, 'no video left on the page');
assert.equal(last.hosts, 0);
assert.ok(last.heapMB - res.memory[1].heapMB < 3, 'the heap does not climb film after film');
assert.ok(last.nodes - res.memory[1].nodes < 100, 'no page elements kept film after film');
assert.equal(last.listeners, res.memory[1].listeners, 'no listeners kept film after film');
assert.deepEqual(errors, [], 'no page errors');
