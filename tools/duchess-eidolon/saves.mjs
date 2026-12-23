// DUCHESS-EIDOLON: saves with her switch on, in the built page (docs/notes/duchess-eidolon.md): a keep that owns her old costumes is told once and keeps them; one with all six Eidolons bound is offered
// her chain; a new save meets her as the plain goat; Start over leaves nothing of her; and with no connection her films, music and paintings all come. Fails on any of these, a page error or a missing file.
//   npm run web && OUT=<folder> node tools/duchess-eidolon/saves.mjs [393x852]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.OUT ?? 'out/duchess-saves';
const [W, H] = (process.argv[2] ?? '393x852').split('x').map(Number);
mkdirSync(OUT, { recursive: true });
const srv = serve('out/web'), at = `http://localhost:${srv.address()?.port ?? (await new Promise((ok) => srv.once('listening', () => ok(srv.address().port))))}/`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let faults = 0;
const say = (good, what, more = '') => (good || faults++, console.log(good ? 'ok   ' : 'FAULT', what, more));
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'], SIX = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const done = { part: 5, progress: 0, trialWon: true, bound: true };
/** An older version's keep: form 1, no word of the seventh. */
const old = (bound) => {
  const m = { format: 1, seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 180000])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead'],
    armies: Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal'].map((a) => [a, { best: 15, won: 15, clears: 1, stars: {} }])), stash: [], opened: ['castle', 'undead'], eidolons: { horn: 0, bound, chosen: bound.at(-1), confirmed: true }, quests: { chains: Object.fromEntries(bound.map((c) => [c, done])), pieces: [] } };
  return { ...m, ...settled(m) };
};
async function open(keep, more = {}, sw = 'block') {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, serviceWorkers: sw });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say(false, 'page error', e.message));
  page.on('response', (r) => r.status() === 404 && say(false, '404', r.url()));
  await page.addInitScript(([keep, more]) => {
    if (sessionStorage.getItem('ds')) return;
    sessionStorage.setItem('ds', '1');
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, ruler: 'iron_stag' }));
    if (keep) localStorage.setItem('legends.meta', JSON.stringify(keep));
    for (const [k, v] of Object.entries(more)) localStorage.setItem(k, JSON.stringify(v));
  }, [keep, more]);
  // (whatever is said in a line is kept: it is gone in a few seconds)
  await page.addInitScript(() => { window.__said = []; new MutationObserver((l) => { for (const r of l) for (const n of r.addedNodes) if (n.textContent && n.textContent.length < 400) window.__said.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
  await page.goto(at);
  await ready(page, !!keep);
  return { ctx, page };
}
// (a new save stands at its title card, Begin on it)
const ready = async (page, home = true) => { await page.waitForFunction((home) => (home ? !!window.__game?.home : [...document.querySelectorAll('button')].some((b) => b.offsetParent && b.textContent.trim() === 'Begin')), home, { timeout: 120000 }); await page.waitForTimeout(2500); };
const told = (page) => page.evaluate(() => window.__said.some((x) => /costumes you own for Duchess are being made anew/.test(x)));
const meta = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? 'null'));
{
  const owned = { 'legends.purchases': { entitlements: ['duchess_regalia', 'duchess_lantern'] }, 'legends.settings': { cinematics: false, quips: false, ruler: 'iron_stag', duchessHat: 'regalia' } };
  const { ctx, page } = await open(old(['askel']), owned);
  say(await told(page), 'one who owns her costumes is told');
  await page.screenshot({ path: `${OUT}/costumes-told-${W}.png` });
  say((await meta(page)).costumesTold === true && (await meta(page)).format === 2, 'and the keep holds that it was said');
  say(JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem('legends.purchases')).entitlements)) === '["duchess_regalia","duchess_lantern"]', 'they are still owned');
  await page.reload();
  await ready(page);
  say(!(await told(page)), 'and not told again');
  await ctx.close();
}
{
  const { ctx, page } = await open(old(SIX));
  await page.evaluate(() => window.__game.home.show('recruit'));
  await page.waitForTimeout(1200);
  const seen = await page.evaluate(() => [...document.querySelectorAll('button, [role=button]')].some((e) => e.offsetParent && /A light in the stable/.test(e.textContent)));
  say(seen, 'all six bound: a light in the stable');
  say(await page.evaluate(() => window.__game.meta.eidolons.bound.length === 6), 'the six are as they were');
  await page.screenshot({ path: `${OUT}/six-bound-${W}.png` });
  await ctx.close();
}
{
  const none = await open(null);
  say(!((await meta(none.page))?.eidolons?.bound ?? []).length, 'a new save starts at its title card, nothing of her in it');
  await none.ctx.close();
  // (and one a day old, no Eidolon bound: she is at the camp, the plain goat)
  const { ctx, page } = await open(old([]));
  await page.waitForFunction(() => !!window.__game.home.camp?.goat, null, { timeout: 60000 });
  say(await page.evaluate(() => !window.__game.meta.duchessLook && !document.body.textContent.includes('A light in the stable')), 'with no Eidolon bound she is the plain goat, and nothing is said of the stable');
  await page.screenshot({ path: `${OUT}/plain-${W}.png` });
  await ctx.close();
}
{
  const keep = old([...SIX, 'duchess']);
  keep.format = 2;
  const { ctx, page } = await open(keep, { 'legends.purchases': { entitlements: ['duchess_knight'] } });
  say(await page.evaluate(() => window.__game.meta.eidolons.bound.includes('duchess')), 'a keep with her bound keeps her');
  await page.evaluate(() => { document.querySelector('#gear, .gear, [aria-label="Settings"]')?.click(); });
  await page.waitForTimeout(700);
  // (Start over, by its own two taps)
  for (const re of [/^(Saves?|Save and|Your save)/i]) await page.evaluate((src) => [...document.querySelectorAll('button')].find((b) => b.offsetParent && new RegExp(src, 'i').test(b.textContent.trim()))?.click(), re.source);
  await page.waitForTimeout(600);
  const tap = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Start over|Sure)/.test(x.textContent.trim())); b?.click(); return b?.textContent ?? null; });
  const first = await tap();
  await page.waitForTimeout(900);
  const gone = page.waitForEvent('load', { timeout: 30000 }).catch(() => null);
  const second = await tap();
  await gone;
  await ready(page, false);
  const kept = await meta(page), m = { bound: kept?.eidolons?.bound ?? [], look: kept?.duchessLook, owned: await page.evaluate(() => localStorage.getItem('legends.purchases')) };
  say(!!first && !!second && m.bound.length === 0 && !m.look, 'Start over: nothing of her is left', JSON.stringify([first, second, m]));
  say(/duchess_knight/.test(m.owned ?? ''), 'and what was bought is still owned');
  await ctx.close();
}
{
  const { ctx, page } = await open(old([...SIX]), {}, 'allow');
  const hers = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const text = await (await fetch('sw.js')).text();
    return [...new Set([...text.matchAll(/["']([^"'\s]*\.(?:webp|mp4|opus|png))["']/g)].map((x) => x[1]))].filter((f) => /duchess/.test(f) && !/rose_duchess/.test(f));
  });
  // (each asked for once with the server up, so that what a browser tab keeps "as used" is kept; then with it gone)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 }).catch(() => say(false, 'no worker'));
  await page.evaluate(async (fs) => { for (const f of fs) await (await fetch(f)).arrayBuffer(); }, hers);
  await page.waitForTimeout(1500);
  srv.closeAllConnections?.();
  await new Promise((ok) => srv.close(ok));
  const lost = await page.evaluate(async (fs) => { const bad = []; for (const f of fs) { const r = await fetch(f).catch(() => null); if (!r?.ok || (await r.arrayBuffer()).byteLength < 500) bad.push(f); } return bad; }, hers);
  say(hers.length >= 12 && ['films/call/duchess.mp4', 'films/call/duchess-short.mp4', 'audio/call/duchess.opus', 'eidolons/fx/blow-duchess.webp', 'eidolons/duchess-figure.webp'].every((f) => hers.includes(f)), `${hers.length} files of hers in the offline list`);
  say(!lost.length, 'every one of them comes with the server gone', lost.join(' '));
  await ctx.close();
}
await browser.close();
console.log(faults ? `${faults} FAULTS` : 'no faults');
process.exit(faults ? 1 : 0);
