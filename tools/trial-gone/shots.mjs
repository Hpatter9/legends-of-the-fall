// TRIAL-GONE (docs/notes/trial-gone.md): the camp at the three upright phones, from an old save that still held the Weekly Trial's
// record (a tier reached and never paid, two laurels) and a trial run in the run slot: the page loads, settles it once (the notice), and
// the camp has no Trial plaque, the Dark Council's plate standing over the Daily where the Trial stood. Serves a built game (out/web)
// and writes <out>/camp-<width>.jpg and results.json. CREDITS-NOW: then the Credits page from Settings, its top and its foot
// (<out>/credits-top-<width>.jpg, credits-end-<width>.jpg), its blocks clear of each other and no Trial named.
//   npm run web && node tools/trial-gone/shots.mjs [--out docs/samples/trial-gone] [--widths 393]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/trial-gone');
const widths = arg('--widths', '393,360,412').split(',').map(Number);
const SIZES = { 393: 852, 360: 780, 412: 915 };
mkdirSync(out, { recursive: true });
const port = Number(process.env.PORT || 8786);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `out/web/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const won = { best: 20, won: 20, clears: 1, stars: {} };
const save = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead', 'beasts', 'wildwood'],
  armies: { orcs: won, undead: won, beasts: won }, stash: [], opened: ['castle', 'undead', 'beasts', 'wildwood'],
  castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, smithy: 1 }, chapel: true,
  // (the Weekly Trial's leavings: this week's best of five waves with only the first tier paid, two laurels)
  trial: { cur: { week: 2900, best: 5, paid: [3], days: [20261214] }, laurels: 2, seen: 2900 }, achievements: ['firstWin'], claimed: ['firstWin'],
};
const slot = JSON.stringify({ seed: 4242, stage: 6, gold: 120, roster: [{ id: 1, kind: 'knight', grade: 1 }], squad: [1], over: false, best: 6, pool: party, mode: { kind: 'trial', week: 2900 } });

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const results = [];
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: SIZES[width] }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // (every toast's words, as it is put on the page: a toast may come and go before the page is ready to be asked)
    await page.addInitScript(() => {
      window.__tgToasts = [];
      new MutationObserver((ms) => {
        for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /Weekly Trial has been retired/.test(n.textContent ?? '')) window.__tgToasts.push(n.textContent);
        for (const m of ms) if (m.type === 'characterData' || m.type === 'childList') { const t = m.target.textContent ?? ''; if (/Weekly Trial has been retired/.test(t) && t.length < 300) window.__tgToasts.push(t); }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    await page.addInitScript(([s, run]) => {
      if (sessionStorage.getItem('tg-shot')) return;
      sessionStorage.setItem('tg-shot', '1');
      localStorage.setItem('legends.meta', JSON.stringify(s));
      localStorage.setItem('legends.run', run);
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    }, [save, slot]);
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    const r = { width };
    // (the first load's cards closed: the toasts wait behind any card that is open)
    for (let i = 0; i < 10; i++) {
      const left = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
        if (!card) return false;
        const btn = [...card.querySelectorAll('button')].find((b) => /^(Close|Got it)$/.test(b.textContent.trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      if (!left) break;
      await page.waitForTimeout(500);
    }
    r.cardsOpen = await page.evaluate(() => [...document.querySelectorAll('.om')].filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed').map((e) => `${e.id}:${e.querySelector('.omTitle')?.textContent ?? ''}:${[...e.querySelectorAll('button')].map((b) => b.className + '=' + b.textContent).join('|')}`));
    console.log(JSON.stringify(r.cardsOpen));
    // (the settling's toast, told once)
    r.toast = await page.evaluate(async () => {
      for (let n = 0; n < 40; n++) {
        const t = window.__tgToasts.find((x) => /Weekly Trial has been retired/.test(x));
        if (t) return t;
        await new Promise((res) => setTimeout(res, 250));
      }
      return null;
    });
    r.slotLeft = await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('legends.run') ?? 'null'); return r?.mode?.kind ?? null; });
    r.meta = await page.evaluate(() => { const m = window.__game.meta; return { crowns: m.crowns, stones: m.stones, trial: m.trial ?? null, trialGone: m.trialGone ?? null }; });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
    await page.waitForTimeout(2500);
    // (a tip card the camp opens once the notices are told is closed too: the shot is of the camp)
    for (let i = 0; i < 10; i++) {
      const left = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
        const btn = card && [...card.querySelectorAll('button')].find((b) => /^(Close|Got it)$/.test(b.textContent.trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      if (!left) break;
      await page.waitForTimeout(600);
    }
    await page.waitForTimeout(1200);
    assert.match(r.toast ?? '', /The Weekly Trial has been retired: 80 crowns and 1 summoning stone paid/, 'the settling is told');
    assert.notEqual(r.slotLeft, 'trial', 'the trial run is ended');
    assert.equal(r.meta.trial, null, 'the record is dropped');
    r.camp = await page.evaluate(() => {
      const box = (s) => { const e = document.querySelector(s); if (!e || !e.offsetParent) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
      return { trial: !!document.querySelector('#hmTrial, .cpTrialSlot'), daily: box('#hmDaily'), council: box('#hmCouncil'), words: [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /Weekly Trial|Trial Laurel/.test(e.textContent ?? '') && !e.closest('.toast, [class*=toast]')).map((e) => `${e.tagName}.${e.className}: ${e.textContent.slice(0, 80)}`), pageW: document.documentElement.scrollWidth };
    });
    assert.equal(r.camp.trial, false, 'no Trial plaque');
    assert.ok(r.camp.daily, 'the Daily is on the camp');
    assert.deepEqual(r.camp.words, [], 'no words of the Trial on the camp');
    assert.ok(r.camp.pageW <= window_w(width), 'no sideways scroll');
    await page.screenshot({ path: `${out}/camp-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (CREDITS-NOW: the Credits page, from Settings: its top, and its foot)
    await page.locator('#hmGear').click();
    await page.waitForTimeout(800);
    await page.locator('.setMenu[data-page="credits"]').click();
    await page.waitForTimeout(1000);
    r.credits = await page.evaluate(() => {
      const kids = [...document.querySelectorAll('#credits .omBody > *')].map((e) => e.getBoundingClientRect());
      return { blocks: kids.length, overlaps: kids.slice(1).filter((b, i) => b.top < kids[i].bottom - 0.5).length, pageW: document.documentElement.scrollWidth, trial: /Weekly Trial/.test(document.querySelector('#credits')?.textContent ?? '') };
    });
    assert.ok(r.credits.blocks >= 5, `the Credits page is open (${JSON.stringify(r.credits)})`);
    assert.equal(r.credits.overlaps, 0, 'no block overlaps another');
    assert.equal(r.credits.trial, false, 'no credit for the Trial');
    assert.ok(r.credits.pageW <= width, 'no sideways scroll');
    await page.screenshot({ path: `${out}/credits-top-${width}.jpg`, type: 'jpeg', quality: 82 });
    await page.evaluate(() => { const b = document.querySelector('#credits .omBody'); b.scrollTo(0, b.scrollHeight); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/credits-end-${width}.jpg`, type: 'jpeg', quality: 82 });
    r.errors = errors;
    assert.deepEqual(errors, [], 'no page errors');
    results.push(r);
    console.log(JSON.stringify(r));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
function window_w(w) { return w; }
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
