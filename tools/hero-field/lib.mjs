// HERO-FIELD (docs/notes/hero-field.md): the tools' shared start: a small server over a built game (`out/web`, or ROOT=) and a page opened
// at a phone's size with a mid-game save, on the home screen.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import * as esbuild from 'esbuild';
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = createRequire('/usr/lib/node_modules/')('playwright'); }
export { playwright };
/** The tools' browser (TOOLS-BROWSER, `tools/lib/browser.mjs`): Playwright's own where it is installed, else CHROMIUM_PATH or a known path. */
export { chromiumPath } from '../lib/browser.mjs';

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', webmanifest: 'application/manifest+json' };
/** Serve a built game; resolves to its port. */
export function serve(root = process.env.ROOT || 'out/web') {
  const server = createServer((q, r) => {
    let path = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
    if (existsSync(path) && statSync(path).isDirectory()) path += '/index.html';
    if (!existsSync(path)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream' });
    r.end(readFileSync(path));
  }).listen(0);
  return server;
}

/** A mid-game save: eighteen heroes at mixed levels and ranks, a party, a castle, three armies open, and quests: two taken (one done,
 *  ready to hand in), and offers on the board. */
export function midSave() {
  const now = new Date(Date.now() - 7 * 3600e3);
  const day = now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  const owned = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'cleric', 'ranger', 'barbarian', 'paladin', 'druid', 'warlock', 'lancer', 'gunslinger', 'kitsune', 'minotaur', 'priestess', 'falconer', 'seraph'];
  return {
    seed: 7, crowns: 4200, stones: 10, unlocked: owned, party: owned.slice(0, 5), pulls: 30, dry: 0, dryMythic: 0,
    castle: { treasury: 3, barracks: 2, armoury: 2, mageTower: 1, stable: 1, library: 1 },
    shards: { knight: 3, samurai: 1 }, unlock: { lightningMage: 2, gorgon: 1 }, stars: {},
    xp: Object.fromEntries(owned.map((kind, i) => [kind, 30 * (24 - i) * (25 - i)])),
    bestStage: 24, daily: {}, bosses: [], achievements: [], armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } }, undead: { waves: 15, best: 9, won: 8, clears: 0, stars: {} } }, armySeen: ['orcs', 'undead', 'beasts'], stash: [], opened: ['undead', 'beasts'],
    // (two quests by the Orc Warband (one done, ready to hand in; one new on the board), one by the Undead Legion under way, one by the
    //  keep under way, and offers by the Beast Packs and the keep: notes in each state)
    quests: {
      active: [{ id: 'cartersWheels', progress: 3, took: day, v: 1 }, { id: 'quietHands', progress: 0, took: day, v: 1 }, { id: 'roundForTheHouse', progress: 2, took: day, v: 1, unread: true }],
      offers: [{ id: 'wantedChieftain', giver: 'notice', day }, { id: 'twosCompany', giver: 'gwen', day }, { id: 'boneCollector', giver: 'gwen', day }],
      // (QUEST-BOARD: the board's places, so the unread paper stays unread)
      board: ['cartersWheels', 'quietHands', 'roundForTheHouse', null, null, null],
      done: [], day,
    },
  };
}

/** Open the game at a size with a save; the page is on the home screen. */
export async function openGame(browser, port, { width, height, scale = 1, save = midSave(), video, reduced = false, setup } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: scale, ...(video ? { recordVideo: { dir: video, size: { width, height } } } : {}), ...(reduced ? { reducedMotion: 'reduce' } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((save) => {
    if (sessionStorage.getItem('hf-set')) return;
    sessionStorage.setItem('hf-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(save));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, save);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  if (setup) await page.evaluate(setup);
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  return { context, page, errors };
}

/** The Heroes tab, settled. */
export async function toField(page) {
  await page.evaluate(() => window.__game.home.show('heroes'));
  await page.waitForFunction(() => window.__game.home.tab === 'heroes' && !window.__game.home.slide, null, { timeout: 30000 });
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(700);
}

/** Close any ornate menu or giver card up now. */
export async function closeAll(page) {
  await page.evaluate(() => {
    document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
    document.querySelectorAll('.qcWrap').forEach((v) => v.remove());
  });
  await page.waitForTimeout(150);
}

/** Every hero kind in the game, in its own order (read from the game's source, bundled on the fly). */
export function heroKinds() {
  const out = 'out/hero-field-kinds.cjs';
  esbuild.buildSync({ stdin: { contents: "export { ALL_HEROES } from './src/sim/units';", resolveDir: '.', loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: out, loader: { '.png': 'empty', '.webp': 'empty' }, logLevel: 'silent' });
  return createRequire(import.meta.url)(`../../${out}`).ALL_HEROES;
}
