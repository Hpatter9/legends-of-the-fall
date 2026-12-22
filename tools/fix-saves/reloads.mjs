// FIX-SAVES (docs/notes/fix-saves.md): the page thrown away and loaded again at every awkward moment of a run, in each run mode, on the
// real page. For each mode and moment the same run is played twice from the same save and seed: once straight through (the control), once
// with the page hidden (`visibilitychange` to hidden, as a phone's home button does) and then loaded again (`pagehide`, a reload: iOS
// throwing a background tab away) at the moment. After the reload the run is taken up as a player would (Continue, the road's page, the
// quest's Fight) and played to the same end. Then:
//   1. nothing paid twice, nothing lost: the keep at the end is the control's keep (every field but the clocks'), and so is the run;
//   2. at a deploy the run that comes back is the run that was on the screen (gold, roster, squad, runes, lives, Boons, stage);
//   3. a run that ended does not come back as playable, and its end's pay is there once;
//   4. no page error, a usable screen, no `legends.*.unreadable`;
//   5. the same with two reloads in a row, and with a hide and a show and no reload.
// The slots: a road run played over an army run in progress leaves `legends.run` as it was, and the reverse.
//
//   cp -r out/web out/web-reloads && node tools/fix-saves/reloads.mjs [--only army] [--moment card] [--kinds reload,twice,hideShow,kill] [--kind twice] [--jobs 4] [-v]
//
// It prints one PASS/FAIL line per mode x moment x kind and exits 1 on any FAIL. The fights are stepped on the game's own clock by hand
// (the page's ticker stopped, 33 ms a frame), so the control and the reloaded page play the same fights.
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { serve, launch } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = process.env.ROOT || (existsSync('out/web-reloads') ? 'out/web-reloads' : 'out/web');
const ONLY = opt('--only', '');
const MOMENT = opt('--moment', '');
const KIND = opt('--kind', '');
const JOBS = Number(opt('--jobs', '4'));
const VERBOSE = args.includes('-v');
const OUT = 'out/fix-saves';
mkdirSync(OUT, { recursive: true });

const server = serve(ROOT);
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();

/* ------------------------------------------------------------------------------------------------ the save */

const units = readFileSync('src/sim/units.ts', 'utf8');
const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const HEROES = ['knight', 'wizard', 'archer', 'cleric', 'samurai', ...list('HEROES')].filter((k, i, a) => a.indexOf(k) === i).slice(0, 12);
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const cleared = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
/** A veteran's keep: strong heroes, five armies cleared (the Long Road open and told), every tutorial read. */
function veteran(more = {}) {
  const save = {
    seed: 7, crowns: 5000, stones: 10, unlocked: HEROES, party: HEROES.slice(0, 5), pulls: 30, dry: 0, dryMythic: 0,
    castle: { treasury: 1, barracks: 1, armoury: 1, mageTower: 1, stable: 0, library: 0 }, shards: {}, stars: {},
    xp: Object.fromEntries(HEROES.map((k) => [k, xpAt(34)])), bestStage: 30, daily: {}, bosses: [], achievements: [],
    armies: Object.fromEntries(['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { ...cleared }])),
    armySeen: ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'], stash: [], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'],
    longRoad: { best: 4, paid: 0, told: true, filmed: true },
    ...more,
  };
  return { ...save, ...settled(save) };
}

/** The veteran with the pedlar's quest taken (A Crown of Cinders: win the quest battle The Kiln Road). */
function questSave() {
  const now = new Date(Date.now() - 7 * 3600e3);
  const day = now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  const v = veteran();
  return { ...v, armies: { ...v.armies, orcs: { ...cleared } }, quests: { active: [{ id: 'cinderCrown', progress: 0, took: day, v: 1 }], offers: [], board: ['cinderCrown', null, null, null, null, null], done: [], told: ['kilnRoad'], day } };
}

/* ------------------------------------------------------------------------------------------------ the page */

/** Put in the page before the game loads: the stepped clock, the hide, and what the tool reads. */
function inPage() {
  const fs = (window.__fs = {
    faults: [],
    /** The game's loop is the tool's alone: the ticker stopped and kept stopped, the loop's watchdog (which would start it again, or
     *  load the page again) told to rest. */
    arm() {
      const g = window.__game;
      g.app.ticker.stop();
      g.app.ticker.start = () => {};
      g.watchLoop = () => {};
    },
    step(ms) {
      const g = window.__game;
      for (let t = 0; t < ms; t += 33) {
        try {
          g.frame(33, 33);
        } catch (e) {
          if (fs.faults.length < 5) fs.faults.push(String(e?.stack ?? e).slice(0, 300));
        }
      }
    },
    /** Step until a moment of the wave (or `max` ms of the game's time): 'mid' a fight a little way in, 'ended' the fight just over and
     *  nothing settled, 'settled' its result worked out, 'march' the walk to the next wave. */
    until(what, max = 240000) {
      const g = window.__game;
      const ended = () => g.b.phase === 'won' || g.b.phase === 'lost';
      const ok = () => (what === 'mid' ? g.b.phase === 'fight' && g.b.t >= 600 : what === 'ended' ? ended() : what === 'settled' ? ended() && g.settled : what === 'march' ? !!document.body.dataset.move : false);
      let t = 0;
      for (; !ok() && t < max; t += 33) fs.step(33);
      return { ok: ok(), t, phase: g.b.phase, bt: g.b.t, settled: !!g.settled };
    },
    hide(on) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => on });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    },
    vis: (el) => !!el && !el.hidden && el.offsetParent !== null,
    /** The cards up (the ornate veils), by id. */
    cards: () => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((v) => getComputedStyle(v).display !== 'none').map((v) => v.id || v.querySelector('.om')?.id || 'card'),
    /** Where the page is. */
    at() {
      const g = window.__game;
      const r = g.run;
      return { home: !!g.homeUp, phase: g.b.phase, bt: g.b.t, settled: !!g.settled, stage: r.stage, kind: r.mode?.kind, over: !!r.over, cleared: !!r.cleared, result: fs.vis(document.getElementById('result')), recap: fs.vis(document.getElementById('recap')), cards: fs.cards(), move: document.body.dataset.move ?? null, passing: !!g.passing, paused: g.paused ?? null, boons: !!document.getElementById('roadBoons') };
    },
    /** The fighters as they stand: who, where, how strong (a deploy's layout, to hold a reload to). */
    field: () => window.__game.b.units.map((u) => ({ side: u.side, def: u.def, u: u.u, v: u.v, hp: Math.round(u.hp), maxHp: Math.round(u.maxHp), charge: Math.round((u.charge ?? 0) * 100) / 100, charge2: Math.round((u.charge2 ?? 0) * 100) / 100, facing: u.facing })).sort((a, b) => (a.side + a.def + a.u + a.v < b.side + b.def + b.u + b.v ? -1 : 1)),
    /** The run in memory, as its save would hold it. */
    run: () => JSON.parse(JSON.stringify(window.__game.run)),
  });
}

async function open(save, storage = {}) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text()) && errors.push(`console: ${m.text().slice(0, 200)}`));
  await page.addInitScript(inPage);
  await page.addInitScript(([save, storage]) => {
    if (sessionStorage.getItem('fs-set')) return;
    sessionStorage.setItem('fs-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(save));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.homeTip', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false, speed: 1 }));
    for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, [save, storage]);
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await ready(page);
  return { context, page, errors };
}

/** The game loaded and at rest on its first screen, its cards closed, the loop the tool's. */
async function ready(page) {
  await page.waitForFunction(() => !!window.__game?.home && !!window.__game?.b, null, { timeout: 120000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => { window.__fs.arm(); document.getElementById('tipSkip')?.click(); });
  await shut(page);
}

/** Close whatever cards are up, by their own way out, until the screen has been clear for two looks. */
async function shut(page, tries = 16) {
  for (let quiet = 0, i = 0; quiet < 2 && i < tries; i++) {
    const up = await page.evaluate(() => {
      const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((v) => getComputedStyle(v).display !== 'none' && v.id !== 'roadBoons' && !v.querySelector('#roadBoons'));
      const top = veils[veils.length - 1];
      for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
      if (!top) return false;
      const b = [...top.querySelectorAll('button')].find((x) => /^(close|continue|later|ok|done|got it|‹ back)$/i.test((x.textContent ?? '').trim()));
      if (b) b.click();
      else top.dispatchEvent(new Event('omclose'));
      return true;
    });
    quiet = up ? 0 : quiet + 1;
    await page.waitForTimeout(up ? 500 : 250);
  }
}

const at = (page) => page.evaluate(() => window.__fs.at());
const field = (page) => page.evaluate(() => window.__fs.field());
const fieldDiff = (a, b) => diff(Object.fromEntries(a.map((x, i) => [`${x.side}${i}:${x.def}`, x])), Object.fromEntries(b.map((x, i) => [`${x.side}${i}:${x.def}`, x])));
const memRun = (page) => page.evaluate(() => window.__fs.run());
const store = (page) => page.evaluate(() => Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)])));
const parse = (s) => { try { return JSON.parse(s ?? 'null'); } catch { return '<unreadable>'; } };

/* ------------------------------------------------------------------------------------------------ comparing */

/** The paths of a keep or a run that are clocks, or only say what the page has shown: never pay. */
const CLOCKS = [/^diag/, /\.at$/, /^seenAt/, /^lastSeen/, /^firstSteps/, /^runsBegun/, /^noticeRun/];
const LOOKS = [/^entrances/, /^films/, /^seen\b/, /^armySeen/, /^runeMet/];
function diff(a, b, path = '', out = []) {
  if (out.length > 40) return out;
  // (nothing, none and empty are one: a keep read again drops a count of 0 it wrote)
  const none = (x) => x === undefined || x === null || x === 0 || x === false || x === '' || (typeof x === 'object' && Object.keys(x).length === 0);
  if (a === b || (none(a) && none(b))) return out;
  const obj = (x) => x !== null && typeof x === 'object';
  if (obj(a) && obj(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path ? `${path}.${k}` : k, out);
    return out;
  }
  if (CLOCKS.some((r) => r.test(path))) return out;
  out.push(`${path}: ${JSON.stringify(a)?.slice(0, 90)} -> ${JSON.stringify(b)?.slice(0, 90)}`);
  return out;
}

/** The keep's ledger: what a wave pays, in a line. */
function ledger(meta, armyId) {
  if (!meta || typeof meta !== 'object') return String(meta);
  const sum = (o) => Object.values(o ?? {}).reduce((n, x) => n + (typeof x === 'number' ? x : 0), 0);
  const a = meta.armies?.[armyId];
  const day = Object.values(meta.daily ?? {})[0];
  return `crowns ${meta.crowns} stones ${meta.stones} xp ${sum(meta.xp)} shards ${sum(meta.shards)}+${sum(meta.unlock)} king ${meta.king?.xp ?? 0} horn ${meta.eidolons?.horn ?? 0} stash ${meta.stash?.length ?? 0}${a ? ` army[${armyId}] waves ${a.waves} won ${a.won} clears ${a.clears}` : ''}${day ? ` daily ${JSON.stringify(day)}` : ''} road ${JSON.stringify(meta.longRoad ?? null)}`;
}

/** What of a run a player would see was lost: the fields compared at a deploy. */
const runFace = (r) => r && { kind: r.mode?.kind, seed: r.seed, stage: r.stage, gold: r.gold, roster: (r.roster ?? []).map((h) => `${h.kind}${h.grade ?? 1}`).sort().join(','), squad: (r.squad ?? []).length, lives: r.lives ?? 0, relics: (r.relics ?? []).join(','), runes: JSON.stringify(r.runes?.bag?.map((x) => `${x.kind}${x.level ?? ''}`).sort() ?? []), boons: (r.boons ?? []).join(','), over: !!r.over, cleared: !!r.cleared };

/* ------------------------------------------------------------------------------------------------ the modes */

const SLOT = { army: 'legends.run', daily: 'legends.run', road: 'legends.road', quest: 'legends.questRun', muster: 'legends.muster' };

/** Begin a mode's run from the home screen. `stage`: the wave it is set on (the run saved again as it starts there). */
async function begin(page, mode, o) {
  if (mode === 'army') {
    // (the board behind the home screen is a fresh army run: it is given a fixed seed, the army and the wave, and begun as a march begins)
    await page.evaluate((o) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      if (r.roster.length || r.stage !== 1) throw new Error('the board behind the home screen is not a fresh run');
      Object.assign(r, { seed: o.seed, mode: { kind: 'army', army: o.army }, stage: o.stage, gold: o.gold ?? r.gold });
      g.home.go(() => g.startRun(r));
    }, o);
  } else if (mode === 'daily') {
    await page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onDaily));
    await page.waitForTimeout(600);
    await page.evaluate(() => [...document.querySelectorAll('#dailyCard button')].find((b) => /fight/i.test(b.textContent ?? ''))?.click());
  } else if (mode === 'road') {
    await page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onRoad));
    await page.waitForTimeout(900);
    await page.locator('#roadPage .omChoice[data-road="beginning"]').first().click();
    await page.waitForTimeout(700);
    await page.evaluate(() => [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled)?.click());
  } else if (mode === 'quest') {
    await page.evaluate((id) => window.__game.home.go(() => window.__game.beginQuestTry(id, window.__game.meta.party)), o.quest);
  } else throw new Error(`no way to begin ${mode}`);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__fs.arm());
  await shut(page);
  // (a later wave: the run moved there and saved as a run begun there is)
  // (and a seed of the tool's own where the game takes the clock's, so the control and the reloaded page hire the same heroes)
  if (mode !== 'army' && ((o.stage && o.stage > 1) || o.seed)) await page.evaluate((o) => { const g = window.__game; if (o.stage) g.run.stage = o.stage; if (o.gold) g.run.gold = o.gold; if (o.seed) g.run.seed = o.seed; g.startRun(g.run); }, o);
  const s = await at(page);
  if (s.home || s.phase !== 'deploy' || s.kind !== mode) throw new Error(`${mode} did not begin: ${JSON.stringify(s)}`);
}

/** Take the saved run up again from the home screen, as a player does. */
async function takeUp(page, mode, o) {
  const how = await page.evaluate(([mode, o]) => {
    const g = window.__game;
    const h = g.home.hooks;
    if (mode === 'army' || mode === 'daily') {
      if (!h.hasRun()) return 'no run to continue';
      g.home.go(h.onContinue);
    } else if (mode === 'road') {
      if (h.roadSaved() === null) return 'no road run saved';
      g.home.go(() => g.setOutOnRoad({ id: 'continue' }));
    } else if (mode === 'quest') {
      if (h.questSaved() !== o.quest) return 'no quest battle saved';
      g.home.go(() => h.onQuestBattle(o.quest));
    } else if (mode === 'muster') {
      if (!h.musterSaved()) return 'no muster saved';
      g.home.go(h.onMuster);
    }
    return '';
  }, [mode, o]);
  if (how) return how;
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__fs.arm());
  return '';
}

/** The deploy: hire what the gold buys (up to `hires`), and Auto sets the squad out. */
async function deploy(page, hires = 2) {
  await shut(page, 4);
  for (let i = 0; i < hires; i++) {
    if (await page.locator('#summon:disabled').count()) break;
    await page.evaluate(() => document.getElementById('summon').click());
    await page.waitForTimeout(40);
  }
  await page.evaluate(() => { window.__game.autoArrange(true); window.__fs.step(200); });
}

/** The wave's board laid afresh from the run, and Auto again, just before Fight!: how a fight goes depends on the order its fighters were
 *  set down in (a hero hired and placed after the others has a later number), which a page loaded again cannot repeat; laid afresh in
 *  both the control and the reloaded page, the two fight the very same fight, and what they are paid can be compared to the crown. */
async function relay(page) {
  await page.evaluate(() => {
    const g = window.__game;
    g.placed.clear();
    g.newBattle();
    g.autoArrange(true);
    window.__fs.step(400);
    if (g.intro) window.__fs.step(12500);
    document.getElementById('bossCard')?.click();
  });
}

/** Fight! (a wave to be lost: the party's lives gone and its heroes at a touch of death, set as the fight begins, so it is the same fight
 *  every time). */
async function fight(page, lose = false, help = false) {
  const r = await page.evaluate(([lose, help]) => {
    const g = window.__game;
    document.getElementById('bossCard')?.click();
    document.getElementById('fight').click();
    if (g.b.phase !== 'fight') return `Fight! did not begin the fight (phase ${g.b.phase}, cards ${window.__fs.cards()})`;
    if (lose) {
      if (g.b.lives) g.b.lives.left = 0;
      for (const u of g.b.units) {
        if (u.side === 'hero') { u.hp = 1; u.power = 1e-6; }
        else u.power = 1e5;
      }
    }
    // (a last boss too strong for this warband: its band at a touch of death as the fight begins, the same every time)
    if (help) for (const u of g.b.units) if (u.side === 'foe') u.hp = 1;
    return '';
  }, [lose, help]);
  if (r) throw new Error(r);
}

/** From a settled wave's card to wherever the game goes: the next wave's deploy (true), or the run's end and the home screen (false). */
async function onward(page, pickBoon = true) {
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate((pickBoon) => {
      const g = window.__game;
      const fs = window.__fs;
      const a = fs.at();
      if (a.home) return { ...a, done: 'home' };
      // (ROAD-BOONS: the pick of three: the first card, then Take)
      const boons = document.getElementById('roadBoons');
      if (boons && pickBoon) {
        if (!boons.querySelector('.rbCard.on')) boons.querySelector('.rbCard')?.click();
        else boons.querySelector('.omPrimary')?.click();
        return { ...a, did: 'boon' };
      }
      // (the pick left up, for a bounce on it)
      if (boons && !pickBoon && a.phase === 'deploy' && !a.result) return { ...a, done: 'deploy' };
      if (a.phase === 'deploy' && !a.result && !a.recap && !boons) return { ...a, done: 'deploy' };
      if (a.recap) { document.querySelector('#recap .rcFoot button')?.click(); return { ...a, did: 'recap' }; }
      if (a.result) {
        if (g.passing) g.passOn();
        else document.getElementById('next')?.click();
        return { ...a, did: 'next' };
      }
      fs.step(500);
      return a;
    }, pickBoon);
    if (s.done === 'deploy') {
      if (s.boons && !pickBoon) return true;
      await shut(page, 6);
      const b = await at(page);
      if (b.boons && pickBoon) continue;
      return true;
    }
    if (s.done === 'home') { await shut(page); return false; }
    await page.waitForTimeout(s.did ? 350 : 60);
    if (i % 4 === 3) await shut(page, 2);
  }
  throw new Error(`the wave's end led nowhere: ${JSON.stringify(await at(page))}`);
}

/* ------------------------------------------------------------------------------------------------ the bounce */

/** Hide the page and load it again (`kind`: 'reload' once, 'twice', 'hideShow' no reload at all, 'kill' the storage as it stood with no
 *  hide event: a crash). Returns what the storage held before, once hidden and once loaded again, and where the page is. */
async function bounce(page, kind) {
  const before = await store(page);
  const mem = await memRun(page);
  const laid = await field(page);
  if (kind === 'hideShow') {
    await page.evaluate(() => window.__fs.hide(true));
    const hidden = await store(page);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__fs.hide(false));
    await page.waitForTimeout(200);
    // (PAUSE-TIPS: a fight hidden is paused until Resume)
    await page.evaluate(() => { const g = window.__game; if (g.paused) g.resumeFight(); });
    return { before, hidden, after: await store(page), mem, laid, reloaded: false };
  }
  if (kind !== 'kill') await page.evaluate(() => window.__fs.hide(true));
  const hidden = await store(page);
  if (kind === 'kill') {
    // (no event at all: the listeners that would write as the page goes are deafened)
    await page.evaluate(() => { window.addEventListener('pagehide', (e) => e.stopImmediatePropagation(), true); document.addEventListener('visibilitychange', (e) => e.stopImmediatePropagation(), true); });
  }
  for (let n = 0; n < (kind === 'twice' ? 2 : 1); n++) {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready(page);
  }
  return { before, hidden, after: await store(page), mem, laid, reloaded: true };
}

/* ------------------------------------------------------------------------------------------------ the scenarios */

/** A scenario's script: `path` is 'win' (three waves won, ended on the fourth's deploy), 'lose' (a wave won, the next lost: the run over),
 *  'clear' (the mode's last wave won), 'boon' (the road's mid-boss won, its pick of three taken) or 'stone' (the road's waystone passed).
 *  `moment` is where the bounce comes (none: the control). Returns the storage at the end, back on the home screen. */
async function play(mode, path, moment, kind, o) {
  const { context, page, errors } = await open(o.save ?? veteran(), o.storage);
  const notes = [];
  const fails = [];
  const log = (s) => VERBOSE && console.log(`    [${mode} ${path} ${moment ?? 'control'}] ${s}`);
  let bounced = null;
  /** The bounce at `here`, if this is the moment; then back into the run where the game allows. `expect`: 'same' the run on the screen
   *  comes back as it was; 'waveStart' the wave is to be fought again; 'gone' no run to take up. Returns what to do next. */
  const maybe = async (here, expect) => {
    if (moment !== here) return 'on';
    const pre = await at(page);
    bounced = await bounce(page, kind);
    const s = await at(page);
    log(`bounced at ${here}: before ${JSON.stringify(pre)}`);
    log(`after ${JSON.stringify(s)}`);
    const keys = Object.keys(bounced.after);
    for (const k of keys) if (/unreadable/.test(k)) fails.push(`${k} was written`);
    notes.push(`keep before: ${ledger(parse(bounced.before['legends.meta']), o.army)}`, `keep hidden: ${ledger(parse(bounced.hidden['legends.meta']), o.army)}`, `keep loaded: ${ledger(parse(bounced.after['legends.meta']), o.army)}`);
    const slot = SLOT[mode];
    notes.push(`run in memory: ${JSON.stringify(runFace(bounced.mem))}`, `run saved before: ${JSON.stringify(runFace(parse(bounced.before[slot])))}`, `hidden: ${JSON.stringify(runFace(parse(bounced.hidden[slot])))}`, `loaded: ${JSON.stringify(runFace(parse(bounced.after[slot])))}`);
    if (!bounced.reloaded) return 'on';
    if (!s.home && s.phase !== 'deploy') fails.push(`after the reload the page is on neither the home screen nor a deploy: ${JSON.stringify(s)}`);
    const why = await takeUp(page, mode, o);
    if (expect === 'gone') {
      if (!why) fails.push('a run that had ended came back as a run to carry on');
      return 'gone';
    }
    if (why) {
      fails.push(`after the reload: ${why}`);
      return 'gone';
    }
    await shut(page, 6);
    const back = await at(page);
    const run = await memRun(page);
    log(`taken up: ${JSON.stringify(back)} ${JSON.stringify(runFace(run))}`);
    if (back.phase !== 'deploy' || back.home) fails.push(`the run taken up is not at a deploy: ${JSON.stringify(back)}`);
    if (expect === 'same') {
      const d = diff(runFace(bounced.mem), runFace(run));
      if (d.length) fails.push(`the run that came back is not the run on the screen: ${d.join('; ')}`);
      // (and at a deploy the heroes stand where they were set, as strong as they were)
      if (pre.phase === 'deploy') {
        const fd = fieldDiff(bounced.laid, await field(page));
        if (fd.length) fails.push(`the deploy that came back is not laid out as it was (before -> after): ${fd.slice(0, 8).join('; ')}`);
      }
    }
    return expect === 'waveStart' ? 'again' : 'on';
  };

  /** One wave, with every moment in it; `last`: what its end is ('won', 'lost', 'cleared'). Returns false when the run is over. */
  const wave = async (hires, end, here) => {
    const tag = (m) => (here ? m : '');
    let first = null;
    for (let tries = 0; ; tries++) {
      if (tries > 2) throw new Error('the wave was fought again more than twice');
      if (tries === 0) await deploy(page, hires);
      if (tries === 0 && (await maybe(tag(end === 'won' ? 'deploy' : `${end}Deploy`), 'same')) === 'gone') return false;
      await relay(page);
      // (a wave fought again must be the wave that was begun: the same fighters in the same places)
      const laid = await field(page);
      if (tries === 0) first = laid;
      else {
        const fd = fieldDiff(first, laid);
        if (fd.length) fails.push(`the wave fought again after the reload is not laid out as the wave that was begun (before -> after): ${fd.slice(0, 8).join('; ')}`);
      }
      await fight(page, end === 'lost', end === 'cleared' || !!o.help);
      let r = await page.evaluate(() => window.__fs.until('mid', 4000));
      // (a film over the fight's start, a boss's or a land's, holds its clock: skipped by its own Skip, as a player may)
      for (let i = 0; i < 12 && r.phase === 'fight' && r.bt === 0; i++) {
        await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => window.__fs.vis(b) && /^skip/i.test((b.textContent ?? '').trim())).forEach((b) => b.click()));
        await page.waitForTimeout(700);
        r = await page.evaluate(() => window.__fs.until('mid', 4000));
      }
      if (tries === 0 && r.ok && (await maybe(tag(end === 'won' ? 'fight' : `${end}Fight`), 'waveStart')) === 'again') continue;
      r = await page.evaluate(() => window.__fs.until('ended'));
      if (!r.ok) throw new Error(`the fight did not end: ${JSON.stringify(r)}`);
      if ((end === 'lost') !== (r.phase === 'lost')) throw new Error(`the wave was ${r.phase}, meant to be ${end}`);
      if (tries === 0 && (await maybe(tag(end === 'won' ? 'ended' : `${end}Ended`), 'waveStart')) === 'again') continue;
      break;
    }
    const r = await page.evaluate(() => window.__fs.until('settled', 6000));
    if (!r.ok) throw new Error(`the wave was not settled: ${JSON.stringify(r)}`);
    await page.waitForTimeout(150);
    const gone = end !== 'won' && path !== 'stone';
    const m = await maybe(tag(end === 'won' ? 'card' : `${end}Card`), gone ? 'gone' : 'same');
    if (m === 'gone') return false;
    if (moment === tag(end === 'won' ? 'card' : `${end}Card`) && bounced?.reloaded) return true;
    if (end === 'won' && here) {
      // (the march: the card's wait over, the party walking)
      if (moment === 'march') {
        const mv = await page.evaluate(() => window.__fs.until('march', 3000));
        if (!mv.ok) notes.push('no march was seen: bounced on the card instead');
        await maybe('march', 'same');
        if (bounced?.reloaded) return true;
      }
    }
    if (end !== 'won' && here && moment === `${end}Recap`) {
      // (the run's end recap, one tap on from the card)
      await page.evaluate(() => { const g = window.__game; if (g.passing) g.passOn(); else document.getElementById('next')?.click(); });
      await page.waitForTimeout(500);
      const s = await at(page);
      if (!s.recap && !s.home) notes.push(`no recap came up (${JSON.stringify(s)})`);
      if ((await maybe(`${end}Recap`, 'gone')) === 'gone') return false;
    }
    if (path === 'boon' && here && moment === 'boonCard') {
      await onward(page, false);
      await page.evaluate(() => window.__fs.step(600));
      await page.waitForTimeout(900);
      const s = await at(page);
      if (!s.boons) notes.push(`the pick of three was not up at the bounce (${JSON.stringify(s)})`);
      await maybe('boonCard', 'same');
      // (the pick waits for a clear screen: given a few seconds to come up again)
      let s2 = await at(page);
      for (let i = 0; i < 10 && !s2.boons; i++) {
        await page.evaluate(() => window.__fs.step(500));
        await page.waitForTimeout(600);
        s2 = await at(page);
      }
      if (bounced?.reloaded && !s2.boons) fails.push('the pick of three Boons did not come back after the reload');
    }
    return onward(page);
  };

  try {
    await begin(page, mode, o);
    if (path === 'win') {
      await wave(o.hires ?? 3, 'won', false);
      await wave(1, 'won', true);
      await maybe('next', 'same');
      await wave(1, 'won', false);
    } else if (path === 'lose') {
      await wave(o.hires ?? 3, 'won', false);
      await wave(0, 'lost', true);
    } else if (path === 'clear') {
      await wave(o.hires ?? 5, 'cleared', true);
    } else if (path === 'boon' || path === 'stone') {
      if (await wave(o.hires ?? 5, path === 'stone' ? 'cleared' : 'won', true)) await wave(0, 'won', false);
    }
    // (both ways end on the home screen, their cards read, so what is owed there is told in both)
    const s = await at(page);
    if (!s.home) {
      await page.evaluate(() => document.getElementById('homeBtn')?.click());
      await page.waitForTimeout(600);
    }
    await shut(page);
    await page.evaluate(() => window.__fs.hide(true));
    const end = await store(page);
    const where = await at(page);
    const canGoOn = await page.evaluate(() => { const h = window.__game.home.hooks; return { run: h.hasRun(), road: h.roadSaved(), quest: h.questSaved(), muster: h.musterSaved() }; });
    const faults = await page.evaluate(() => window.__fs.faults);
    if (errors.length) fails.push(`page errors: ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
    if (faults.length) fails.push(`a frame faulted: ${faults[0]}`);
    await context.close();
    return { end, where, canGoOn, notes, fails, bounced: !!bounced };
  } catch (e) {
    const s = await at(page).catch(() => null);
    await page.screenshot({ path: `${OUT}/${mode}-${path}-${moment ?? 'control'}-${kind ?? ''}.png` }).catch(() => {});
    await context.close();
    return { error: String(e.message).split('\n')[0], where: s, notes, fails };
  }
}

/** Every moment of a path. */
const MOMENTS = {
  win: ['deploy', 'fight', 'ended', 'card', 'march', 'next'],
  lose: ['lostFight', 'lostEnded', 'lostCard', 'lostRecap'],
  clear: ['clearedEnded', 'clearedCard', 'clearedRecap'],
  boon: ['card', 'boonCard'],
  stone: ['clearedEnded', 'clearedCard'],
};
/** The bounces tried at every moment: one reload by default (a full table in a quarter of an hour); `--kinds reload,twice,hideShow,kill`
 *  for the rest (two reloads in a row; a hide and a show with no reload; a crash with no hide event at all). */
const KINDS = opt('--kinds', 'reload').split(',').filter(Boolean);

/** The modes' matrix: each path's own start. */
const MATRIX = [
  { mode: 'army', path: 'win', o: { army: 'orcs', seed: 4401, stage: 1 } },
  { mode: 'army', path: 'lose', o: { army: 'orcs', seed: 4402, stage: 2 } },
  { mode: 'army', path: 'clear', o: { army: 'orcs', seed: 4403, stage: 15, gold: 600 } },
  { mode: 'daily', path: 'win', o: {} },
  { mode: 'daily', path: 'lose', o: {} },
  { mode: 'daily', path: 'clear', o: { stage: 10, gold: 600 } },
  { mode: 'road', path: 'win', o: { seed: 4421 } },
  { mode: 'road', path: 'lose', o: { seed: 4422 } },
  { mode: 'road', path: 'boon', o: { seed: 4423, stage: 5, gold: 600, help: true } },
  { mode: 'road', path: 'stone', o: { seed: 4424, stage: 10, gold: 600, help: true } },
  // (a quest battle: The Kiln Road, three waves, opened by its quest taken; its story already told)
  { mode: 'quest', path: 'win', o: { quest: 'kilnRoad', save: questSave() } },
  { mode: 'quest', path: 'lose', o: { quest: 'kilnRoad', save: questSave() } },
  { mode: 'quest', path: 'clear', o: { quest: 'kilnRoad', stage: 3, gold: 600, save: questSave() } },
];

/* ------------------------------------------------------------------------------------------------ the slots, and the rest */

/** A scenario of its own: returns the failures it found (none: it passed), or a note. */
const EXTRAS = {
  /** A road run begun and played over an army run in progress: `legends.run` is not touched, both are offered after a reload mid-road,
   *  and the army run taken up again is the run that was left; then the reverse, the army run played on: `legends.road` is not touched. */
  'slots · the road over an army run': async () => {
    const { context, page, errors } = await open(veteran());
    const fails = [];
    await begin(page, 'army', { army: 'orcs', seed: 4410, stage: 1 });
    await deploy(page, 3); await relay(page); await fight(page);
    await page.evaluate(() => window.__fs.until('settled'));
    await onward(page);
    await deploy(page, 1);
    const left = runFace(await memRun(page));
    await page.evaluate(() => document.getElementById('homeBtn').click());
    await page.waitForTimeout(500); await shut(page);
    const army0 = (await store(page))['legends.run'];
    if (diff(left, runFace(parse(army0))).length) fails.push(`leaving for the home screen did not save the army run as it stood: ${diff(left, runFace(parse(army0))).join('; ')}`);
    await begin(page, 'road', { seed: 4425 });
    await deploy(page, 3); await relay(page); await fight(page);
    await page.evaluate(() => window.__fs.until('mid', 4000));
    if ((await store(page))['legends.run'] !== army0) fails.push('beginning the road changed legends.run');
    await bounce(page, 'reload');
    const st = await store(page);
    if (diff(runFace(parse(army0)), runFace(parse(st['legends.run']))).length) fails.push(`after a reload mid-road the army run saved is not the run that was left: ${diff(runFace(parse(army0)), runFace(parse(st['legends.run']))).join('; ')}`);
    const offers = await page.evaluate(() => { const h = window.__game.home.hooks; return { run: h.hasRun(), info: h.runInfo(), road: h.roadSaved() }; });
    if (!offers.run || offers.road === null) fails.push(`after a reload mid-road the home screen does not offer both runs: ${JSON.stringify(offers)}`);
    const why = await takeUp(page, 'road', {});
    if (why) fails.push(why);
    else {
      await shut(page, 4); await deploy(page, 0); await relay(page); await fight(page);
      await page.evaluate(() => window.__fs.until('settled'));
      await onward(page);
      const road1 = (await store(page))['legends.road'];
      if (diff(runFace(parse(army0)), runFace(parse((await store(page))['legends.run']))).length) fails.push('a road wave won changed legends.run');
      await page.evaluate(() => document.getElementById('homeBtn').click());
      await page.waitForTimeout(500); await shut(page);
      const road2 = (await store(page))['legends.road'];
      const why2 = await takeUp(page, 'army', {});
      if (why2) fails.push(why2);
      else {
        await shut(page, 4);
        const back = runFace(await memRun(page));
        if (diff(left, back).length) fails.push(`the army run taken up again is not the run that was left: ${diff(left, back).join('; ')}`);
        await relay(page); await fight(page);
        await page.evaluate(() => window.__fs.until('settled'));
        await onward(page);
        await page.evaluate(() => window.__fs.hide(true));
        const road3 = (await store(page))['legends.road'];
        if (diff(parse(road2), parse(road3)).length) fails.push(`an army wave won changed legends.road: ${diff(parse(road2), parse(road3)).slice(0, 5).join('; ')}`);
        if (!road1) fails.push('the road run was not saved');
      }
    }
    if (errors.length) fails.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
    await context.close();
    return { fails };
  },
  /** The daily begun while an army run is in progress (they share `legends.run`): is the player asked, and what is left of the army run. And
   *  the reverse loss: an army run begun over the day's counted daily. */
  'slots · the daily over an army run': async () => {
    const { context, page, errors } = await open(veteran());
    const fails = [];
    await begin(page, 'army', { army: 'orcs', seed: 4411, stage: 1 });
    await deploy(page, 3); await relay(page); await fight(page);
    await page.evaluate(() => window.__fs.until('settled'));
    await onward(page);
    await deploy(page, 1);
    const left = runFace(await memRun(page));
    await page.evaluate(() => document.getElementById('homeBtn').click());
    await page.waitForTimeout(500); await shut(page);
    await page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onDaily));
    await page.waitForTimeout(600);
    const words = await page.evaluate(() => document.getElementById('dailyCard')?.textContent ?? '');
    // (a word of the run that would go: its name, or any talk of a run in progress, as the armies' "Leave <run>?" second tap gives)
    const warned = /orc warband|run in progress|leave .{0,40}\?|lose the run/i.test(words);
    await page.evaluate(() => [...document.querySelectorAll('#dailyCard button')].find((b) => /fight/i.test(b.textContent ?? ''))?.click());
    await page.waitForTimeout(600);
    const asked = await page.evaluate(() => window.__fs.cards());
    const now = runFace(parse((await store(page))['legends.run']));
    if (VERBOSE) console.log('    daily over army:', { warned, asked, now, words: words.slice(0, 200) });
    if (now?.kind !== 'daily' && !asked.length) fails.push(`the daily did not begin (${JSON.stringify(now)})`);
    if (now?.kind === 'daily' && !warned && !asked.length) fails.push(`the daily's Fight! replaced the army run in progress (${JSON.stringify(left)}) without a word: legends.run now holds the daily, and no card asked`);
    if (errors.length) fails.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
    await context.close();
    return { fails };
  },
  /** The Rookery opened and closed from the camp after an army run has ended: nothing was fought, so nothing of the keep may change. */
  'pay · the Rookery closed after a run has ended': async () => {
    const { context, page, errors } = await open(veteran());
    const fails = [];
    await begin(page, 'army', { army: 'orcs', seed: 4412, stage: 2 });
    await deploy(page, 3); await relay(page); await fight(page, true);
    await page.evaluate(() => window.__fs.until('settled'));
    await onward(page);
    // (loaded again, as a player who comes back later: the ended run is still what the page holds)
    if (VERBOSE) console.log('    rookery before the reload:', JSON.stringify(await at(page)), JSON.stringify(runFace(parse((await store(page))['legends.run']))));
    await bounce(page, 'reload');
    if (VERBOSE) console.log('    rookery after the reload:', JSON.stringify(runFace(await memRun(page))), JSON.stringify(runFace(parse((await store(page))['legends.run']))));
    const m0 = parse((await store(page))['legends.meta']);
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.__game.home.hooks.onRecruit());
      await page.waitForTimeout(700);
      if (VERBOSE) console.log('    rookery open:', await page.evaluate(() => !document.getElementById('gacha').hidden), await page.evaluate(() => window.__fs.cards()));
      await page.evaluate(() => document.getElementById('gachaClose').click());
      await page.waitForTimeout(500);
    }
    await page.evaluate(() => window.__fs.hide(true));
    const m1 = parse((await store(page))['legends.meta']);
    const d = diff(m0, m1);
    if (VERBOSE) console.log('    rookery:', JSON.stringify(await page.evaluate(() => ({ over: window.__game.run.over, kind: window.__game.run.mode?.kind, roster: window.__game.run.roster.length, rest: window.__game.meta.rest ?? null, gacha: !!document.getElementById('gacha') }))), JSON.stringify(m0.rest ?? null));
    if (d.length) fails.push(`opening and closing the Rookery three times, with no pull and no fight, changed the keep: ${d.slice(0, 12).join('; ')}`);
    if (errors.length) fails.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
    await context.close();
    return { fails };
  },
  /** The Rookery opened and closed with no run ever begun: the board behind the home screen is no run to save or to offer. */
  'slots · the Rookery closed with no run begun': async () => {
    const { context, page, errors } = await open(veteran());
    const fails = [];
    const before = await page.evaluate(() => ({ saved: localStorage.getItem('legends.run') !== null, offered: window.__game.home.hooks.hasRun() }));
    await page.evaluate(() => window.__game.home.hooks.onRecruit());
    await page.waitForTimeout(700);
    await page.evaluate(() => document.getElementById('gachaClose').click());
    await page.waitForTimeout(600);
    const after = await page.evaluate(() => ({ saved: localStorage.getItem('legends.run') !== null, offered: window.__game.home.hooks.hasRun(), info: window.__game.home.hooks.runInfo() }));
    if (before.saved || before.offered) fails.push(`a fresh keep already had a run: ${JSON.stringify(before)}`);
    else if (after.saved || after.offered) fails.push(`closing the Rookery saved a run that was never begun, and the home screen offers to continue it: ${JSON.stringify(after)}`);
    if (errors.length) fails.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
    await context.close();
    return { fails };
  },
  /** The War Horn blown mid-fight, then the page thrown away: the horn is spent in the keep at once, and the wave is fought again. */
  'lost · the War Horn blown, then a reload mid-fight': async () => {
    const { context, page, errors } = await open(veteran({ eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true }, ultSeen: {} }));
    const fails = [];
    await begin(page, 'army', { army: 'orcs', seed: 4413, stage: 5, gold: 600 });
    await deploy(page, 5); await relay(page); await fight(page);
    await page.evaluate(() => window.__fs.until('mid', 4000));
    const h0 = await page.evaluate(() => window.__game.meta.eidolons?.horn);
    await page.evaluate(() => { window.__fs.step(2200); const h = document.querySelector('.ehFight'); if (h && !h.hidden) h.click(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { document.querySelector('.ehRow .primary')?.click(); window.__fs.step(300); });
    const h1 = await page.evaluate(() => window.__game.meta.eidolons?.horn);
    if (!(h1 < h0)) { await context.close(); return { note: `not covered: the horn could not be blown here (horn ${h0} -> ${h1})` }; }
    const phase = (await at(page)).phase;
    await bounce(page, 'reload');
    const m = parse((await store(page))['legends.meta']);
    const why = await takeUp(page, 'army', {});
    const s = await at(page);
    if (phase === 'fight' && !why && s.phase === 'deploy' && (m.eidolons?.horn ?? 0) < h0) fails.push(`the horn was blown (${h0} -> ${h1}) in a fight the reload threw away: the wave (stage ${s.stage}) is to be fought again from its start, and the keep's horn is ${m.eidolons?.horn ?? 0}: the call is lost (by design, eidolonCall.ts blow(): "so quitting mid-fight cannot keep a full horn and a struck boss")`);
    if (errors.length) fails.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
    await context.close();
    return { fails };
  },
  /** A new version's service worker found mid-fight: the page must not load itself again, the card waits for the home screen, and after
   *  its Reload the run is the run that was saved. */
  'update · a new service worker found mid-run': async () => {
    // (a server of its own, whose sw.js can be changed by a byte: a new version)
    let bumped = false;
    const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', webmanifest: 'application/manifest+json' };
    const srv = createServer((q, r) => {
      let path = `${ROOT}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
      if (existsSync(path) && statSync(path).isDirectory()) path += '/index.html';
      if (!existsSync(path)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' });
      const body = readFileSync(path);
      r.end(bumped && path.endsWith('/sw.js') ? String(body).replace(/const CACHE = '([^']*)'/, "const CACHE = '$1+1'") : body);
    }).listen(0);
    const url = `http://localhost:${srv.address().port}/`;
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'allow' });
    const page = await context.newPage();
    const errors = [];
    const fails = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.addInitScript(inPage);
    await page.addInitScript((save) => {
      if (sessionStorage.getItem('fs-set')) return;
      sessionStorage.setItem('fs-set', '1');
      localStorage.clear();
      localStorage.setItem('legends.meta', JSON.stringify(save));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false, speed: 1 }));
    }, veteran());
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await ready(page);
      const has = await page.evaluate(() => navigator.serviceWorker.ready.then(() => true)).catch(() => false);
      if (!has) return { note: 'not covered: no service worker was registered here' };
      // (loaded again, so the page is in the first worker's charge, as on any visit after the first)
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready(page);
      if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) return { note: 'not covered: the page is in no worker\'s charge after a reload' };
      await begin(page, 'army', { army: 'orcs', seed: 4414, stage: 1 });
      await deploy(page, 3); await relay(page); await fight(page);
      await page.evaluate(() => window.__fs.until('settled'));
      await onward(page);
      await deploy(page, 1);
      const left = runFace(await memRun(page));
      await relay(page); await fight(page);
      await page.evaluate(() => window.__fs.until('mid', 4000));
      let navs = 0;
      page.on('framenavigated', (f) => f === page.mainFrame() && navs++);
      bumped = true;
      const took = await page.evaluate(() => new Promise((ok) => { navigator.serviceWorker.addEventListener('controllerchange', () => ok('taken over')); navigator.serviceWorker.getRegistration().then((r) => r.update()); setTimeout(() => ok('no new worker in 20 s'), 20000); }));
      await page.waitForTimeout(1500);
      const mid = await at(page).catch(() => null);
      if (took !== 'taken over') return { note: `not covered: ${took}` };
      if (navs || !mid) fails.push('the page loaded itself again mid-fight when the new worker took over');
      else {
        if (mid.phase !== 'fight') fails.push(`the fight did not go on under the new worker: ${JSON.stringify(mid)}`);
        if (mid.cards.includes('updateReady')) fails.push('the new version\'s card came up over the fight');
        // (the wave finished, then the home screen: the card, and its Reload)
        await page.evaluate(() => window.__fs.until('settled'));
        await onward(page, true);
        const after = runFace(await memRun(page));
        await page.evaluate(() => document.getElementById('homeBtn').click());
        await page.waitForFunction(() => !!document.getElementById('updateReady'), null, { timeout: 8000 }).catch(() => {});
        const card = await page.evaluate(() => !!document.getElementById('updateReady'));
        if (!card) fails.push('no "A new version is ready" card came up on the home screen');
        else {
          await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.evaluate(() => [...document.querySelectorAll('#updateReady button')].find((b) => /reload/i.test(b.textContent ?? ''))?.click())]);
          await ready(page);
          const why = await takeUp(page, 'army', {});
          if (why) fails.push(`after the card's Reload: ${why}`);
          else {
            const d = diff(after, runFace(await memRun(page)));
            if (d.length) fails.push(`after the card's Reload the run is not the run that was left: ${d.join('; ')}`);
          }
        }
        if (left.stage + 1 !== after.stage) fails.push(`the wave under the new worker did not count once: stage ${left.stage} -> ${after.stage}`);
      }
      if (errors.length) fails.push(`page errors: ${[...new Set(errors)].slice(0, 2).join(' | ')}`);
      return { fails };
    } finally {
      await context.close();
      srv.close();
    }
  },
};

async function extras() {
  const tasks = Object.entries(EXTRAS).filter(([name]) => !ONLY || name.includes(ONLY)).map(([name, run]) => async () => {
    try {
      const r = await run();
      if (r.note) say(null, name, r.note);
      else say(!r.fails.length, name, r.fails.join('\n'));
    } catch (e) {
      say(false, name, `could not be driven: ${String(e.message).split('\n')[0]}`);
    }
  });
  await pool(tasks, JOBS);
}

const results = [];
const say = (ok, name, why = '') => {
  results.push({ ok, name, why });
  console.log(`${ok === true ? 'PASS' : ok === false ? 'FAIL' : 'NOTE'}  ${name}${why ? `\n      ${why.replace(/\n/g, '\n      ')}` : ''}`);
};

/** A pool: `jobs` at a time. */
async function pool(tasks, jobs) {
  let i = 0;
  await Promise.all(Array.from({ length: jobs }, async () => { while (i < tasks.length) await tasks[i++](); }));
}

async function matrix() {
  for (const row of MATRIX) {
    if (ONLY && !`${row.mode}-${row.path}`.includes(ONLY)) continue;
    const head = `${row.mode} · ${row.path}`;
    // (the control, twice: the two must agree, or nothing can be told from a difference)
    const [c1, c2] = await Promise.all([play(row.mode, row.path, null, null, row.o), play(row.mode, row.path, null, null, row.o)]);
    if (c1.error || c2.error) { say(false, `${head} · control`, `could not be driven: ${c1.error ?? c2.error} ${JSON.stringify(c1.where ?? c2.where)}`); continue; }
    const cm = parse(c1.end['legends.meta']);
    const slot = SLOT[row.mode];
    const wobble = [...diff(cm, parse(c2.end['legends.meta'])).map((d) => `keep ${d}`), ...diff(parse(c1.end[slot]), parse(c2.end[slot])).map((d) => `run ${d}`)];
    if (wobble.length) say(null, `${head} · control`, `two plain playthroughs differ (the comparison below ignores nothing of this, so read its failures with care): ${wobble.slice(0, 8).join('; ')}`);
    else say(true, `${head} · control (two plain playthroughs agree; ends ${JSON.stringify(c1.canGoOn)}; ${ledger(cm, row.o.army)})`);
    const tasks = [];
    for (const moment of MOMENTS[row.path]) for (const kind of KINDS) {
      if ((MOMENT && moment !== MOMENT) || (KIND && kind !== KIND)) continue;
      // (a lost quest battle's card leads to a new try, "Try again", which the control takes and a page loaded again has not: no like for like)
      if (row.mode === 'quest' && row.path === 'lose' && /Card|Recap/.test(moment)) {
        say(null, `${head} · ${moment} · ${kind}`, 'not covered: a lost quest battle\'s card goes on to a new try (Try again), so the control and a reloaded page end differently by design');
        continue;
      }
      // (a crash with no hide is tried where it differs from a hide: at the deploys and on the cards)
      tasks.push(async () => {
        const t = await play(row.mode, row.path, moment, kind, row.o);
        const name = `${head} · ${moment} · ${kind}`;
        if (t.error) return say(false, name, `could not be driven: ${t.error} ${JSON.stringify(t.where)}\n${[...t.fails, ...t.notes].join('\n')}`);
        if (!t.bounced) return say(null, name, `not covered: the moment never came (${t.notes.join('; ')})`);
        const fails = [...t.fails];
        // (what only says a show has been played, a boss's entrance met, is told apart: it is no pay)
        const all = diff(cm, parse(t.end['legends.meta']));
        const km = all.filter((d) => !LOOKS.some((r) => r.test(d)));
        const looks = all.filter((d) => LOOKS.some((r) => r.test(d)));
        if (km.length) fails.push(`the keep at the end is not the control's (control -> this): ${km.slice(0, 14).join('; ')}`);
        // (an ended run left in its slot is no run: the game reads it as none, `loadSlot`, `hasRun`; the road empties its slot only as its
        // loss card is left, so a reload on that card leaves the dead run there, which is the same as none)
        const live = (r) => (r && r.over ? null : r);
        const rm = diff(live(parse(c1.end[slot])), live(parse(t.end[slot])));
        // (a wave fought again at a deploy re-rolls nothing: the run must match too, except a wave card bounced, see the report)
        if (rm.length) fails.push(`the run at the end is not the control's (control -> this): ${rm.slice(0, 10).join('; ')}`);
        const go = diff(c1.canGoOn, t.canGoOn);
        if (go.length) fails.push(`what the home screen offers to carry on differs: ${go.join('; ')}`);
        say(!fails.length, looks.length ? `${name}  (looks only, control -> this: ${looks.join('; ')})` : name, fails.length ? `${fails.join('\n')}${VERBOSE ? `\n${t.notes.join('\n')}` : ''}` : '');
      });
    }
    await pool(tasks, JOBS);
  }
}

await matrix();
if (!MOMENT && !KIND) await extras();
const failed = results.filter((r) => r.ok === false);
const noted = results.filter((r) => r.ok === null);
console.log(`\n${results.filter((r) => r.ok === true).length} passed, ${failed.length} failed, ${noted.length} noted`);
console.log('not covered: an event card and a duel challenge (events and the Nemesis War are switched off in this build: RUN_EVENTS.on, NEMESIS.on are false), the Warchief\'s Muster (the War is off)');
writeFileSync(`${OUT}/reloads.json`, JSON.stringify(results, null, 2));
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);
