// FIX-RUNS (docs/notes/fix-runs.md): the shared start of the whole-run players: a small server over the built game, a phone-sized page
// with a long-played save, the page's clock stepped by hand (so a run plays as fast as the machine allows), and a watch for what a
// player would call broken: page errors, logged faults, cards stacked over each other, a fight or a wave's end that stops.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
import { readFileSync, existsSync, statSync, mkdirSync, rmSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { chromiumPath, playwright } from '../lib/browser.mjs';

export const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
export const EIDOLONS = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', webmanifest: 'application/manifest+json' };

/** Serve a built game (`out/web`, or ROOT=). */
export function serve(root = process.env.ROOT || 'out/web') {
  return new Promise((ok) => {
    const server = createServer((q, r) => {
      let path = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
      if (existsSync(path) && statSync(path).isDirectory()) path += '/index.html';
      if (!existsSync(path)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream' });
      r.end(readFileSync(path));
    }).listen(0, () => ok(server));
  });
}

export const launch = () => playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** Every hero kind, read from the game's source. */
export function heroKinds() {
  const units = readFileSync('src/sim/units.ts', 'utf8');
  const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
  return [...new Set([...list('HEROES'), ...list('ALL_HEROES'), ...list('MYTHIC_KINDS')])];
}
/** The game's own numbers, read from its source (bundled on the fly): the XP a level needs, and a castle with every building at its top. */
let FACTS;
export function facts() {
  if (FACTS) return FACTS;
  // (a file a process: two tools started at once read each other's half-written one)
  const out = `out/fix-runs-facts-${process.pid}.cjs`;
  esbuild.buildSync({ stdin: { contents: "export { xpFor } from './src/sim/levels'; import { BUILDINGS, maxLevel, newCastle } from './src/sim/castle'; export function maxed() { const c = newCastle(); for (const id of Object.keys(BUILDINGS)) c[id] = maxLevel(id); return c; } import { learn, tierNodes } from './src/sim/talents'; export function dress(meta, kinds) { for (const k of kinds) for (const t of [1, 2, 3, 4, 5, 6, 7]) for (const n of tierNodes(k, t)) learn(meta, k, n.id); return meta.talents; }", resolveDir: '.', loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: out, loader: { '.png': 'empty', '.webp': 'empty' }, logLevel: 'silent' });
  FACTS = createRequire(import.meta.url)(`../../${out}`);
  rmSync(out, { force: true });
  return FACTS;
}
export const xpAt = (level) => facts().xpFor(level);

/** A long-played save: every hero owned at `level`, every army open, the Eidolons bound, the road open, the tutorials read. */
export function richSave({ level = 34, stars = true, castle = false, strong = false, extra = {} } = {}) {
  const owned = heroKinds();
  const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
  const base = {
    seed: 7, crowns: 99999, stones: 200, unlocked: owned, party: ['knight', 'wizard', 'archer', 'cleric', 'samurai'], pulls: 0, dry: 0, dryMythic: 0,
    castle: castle ? facts().maxed() : { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {},
    xp: Object.fromEntries(owned.map((k) => [k, xpAt(level)])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [],
    armies: stars ? Object.fromEntries(ARMIES.map((id) => [id, { ...met }])) : {}, armySeen: [...ARMIES], stash: [],
    opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'castle'],
    ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), eidolons: { horn: 1000, bound: EIDOLONS, chosen: EIDOLONS[0], confirmed: true },
    longRoad: { told: true, filmed: true },
  };
  const save = { ...base, ...settled(base), ...extra };
  // (`strong`: the party at rank 4 with every talent row its level opens, so a run reaches the later armies' bosses)
  if (strong) {
    save.shards = Object.fromEntries(owned.map((k) => [k, 9999]));
    facts().dress(save, save.party);
  }
  return save;
}

/** The watch put in the page before the game loads: errors kept, and the stepped clock. */
function inPage() {
  const wd = (window.__wd = { errors: [], clock: 0, faults: 0 });
  window.addEventListener('error', (e) => wd.errors.push(`error: ${e.message} @ ${(e.filename ?? '').split('/').pop()}:${e.lineno}`));
  window.addEventListener('unhandledrejection', (e) => wd.errors.push(`rejection: ${String(e.reason?.stack ?? e.reason).slice(0, 400)}`));
  document.addEventListener('webglcontextlost', () => wd.errors.push('contextlost'), true);
  // (a real tap whose click one of the page's guards swallowed: kept, with where the finger went down and where the click landed, to be read:
  //  a ghost click rightly stopped, or a button that did not answer)
  wd.swallowed = [];
  let downOn = null;
  const name = (e) => (e instanceof Element ? `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${typeof e.className === 'string' && e.className ? `.${e.className.split(' ').slice(0, 2).join('.')}` : ''}` : String(e));
  addEventListener('pointerdown', (e) => (downOn = e.target), true);
  const sip = Event.prototype.stopImmediatePropagation;
  Event.prototype.stopImmediatePropagation = function () {
    if (this.type === 'click' && this.isTrusted && wd.swallowed.length < 60) {
      const t = this.target;
      const ctl = (n) => (n instanceof Element ? n.closest('button, a, label, [role=button]') : null);
      wd.swallowed.push(`down on ${name(downOn)}${ctl(downOn) ? ` in ${name(ctl(downOn))}` : ''}, click on ${name(t)}${ctl(t) ? ` in ${name(ctl(t))}` : ''}`);
    }
    return sip.call(this);
  };
  /** `ms` of the game's own time, in frames of 33 ms. */
  window.__run = (ms) => {
    const g = window.__game;
    for (let t = 0; t < ms; t += 33) {
      try {
        g.frame(33, 33);
      } catch (err) {
        if (wd.faults++ < 5) wd.errors.push(`frame: ${String(err?.stack ?? err).slice(0, 500)}`);
      }
      wd.clock += 33;
    }
    try { g.app.render(); } catch (err) { if (wd.faults++ < 5) wd.errors.push(`render: ${String(err?.stack ?? err).slice(0, 500)}`); }
  };
}

/** Open the game with a save (and other storage keys in `slots`); the page is on the camp, its ticker stopped (the stepped clock). */
export async function open(browser, port, { width = 393, height = 852, save = richSave(), slots = {}, settings = {}, stepped = true, key = 'fr-set' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}\n${(e.stack ?? '').split('\n').slice(0, 4).join('\n')}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text()) && errors.push(`console: ${m.text().slice(0, 600)}`));
  await page.addInitScript(inPage);
  await page.addInitScript(([save, slots, settings, key]) => {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(save));
    for (const [k, v] of Object.entries(slots)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false, speed: 2, ...settings }));
  }, [save, slots, settings, key]);
  const p = { context, page, errors, port, stepped };
  await load(p);
  return p;
}

/** (Re)load the page and wait for the game. */
export async function load(p, reload = false) {
  const { page } = p;
  if (reload) await page.reload({ waitUntil: 'domcontentloaded', timeout: 240000 });
  else await page.goto(`http://localhost:${p.port}/`, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  if (p.stepped) await page.evaluate(() => window.__game.app.ticker.stop());
}

/** Step the game's clock; on a page left to its own clock (`stepped: false`), wait a little of the real one instead. */
export const run = (p, ms) => (p.stepped ? p.page.evaluate((ms) => window.__run(ms), ms) : p.page.waitForTimeout(Math.min(ms, 700)));

/** What is on the screen now, as a player would see it. */
export const look = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const vis = (e) => !!e && !e.hidden && e.getBoundingClientRect().width > 0 && (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : e.offsetParent !== null);
  const txt = (e) => (e?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis).map((v) => ({ id: v.id, title: txt(v.querySelector('.omTitle')), buttons: [...v.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled).map((b) => txt(b).slice(0, 40)) }));
  const b = g.b;
  const run = g.run;
  return {
    phase: b?.phase, t: b?.t, home: !document.getElementById('home').hidden, homeUp: !!g.homeUp, tab: g.home?.tab,
    veils, result: vis(document.getElementById('result')), recap: vis(document.getElementById('recap')), screens: window.__screens?.() ?? [],
    banner: txt(document.getElementById('banner')), next: vis(document.getElementById('next')) ? txt(document.getElementById('next')) : null,
    status: txt(document.getElementById('status')), paused: g.paused ?? null, passing: !!g.passing, move: document.body.dataset.move ?? null,
    events: [...document.querySelectorAll('#events button')].filter(vis).map(txt),
    run: run ? { mode: run.mode?.kind, army: run.mode?.army, tier: run.mode?.tier, stage: run.stage, over: !!run.over, cleared: !!run.cleared, gold: run.gold, lives: run.lives, roster: run.roster.length, squad: run.squad.length, seed: run.seed } : null,
    heroes: b ? b.units.filter((u) => u.side === 'hero' && u.alive).length : 0, foes: b ? b.units.filter((u) => u.side === 'foe' && u.alive).length : 0,
    lives: b?.lives?.left ?? null, errors: window.__wd.errors.splice(0),
  };
});

export function outDir(name) {
  const dir = `${process.env.OUT ?? 'out/fix-runs'}/${name}`;
  mkdirSync(dir, { recursive: true });
  return dir;
}
