// FIX-FINGERS (docs/notes/fix-fingers.md): two rules held on the built page, at 393x852 and 360x780.
//
//   1. Every closed screen's sound and loops have stopped. Each screen with its own music, sound loop or drawing loop is entered and
//      left each way a player has (its own Back or Close, the phone's Back, Back twice quickly, Back while it is still opening, a tab
//      changed under it, a second finger on another button as it closes). A second after it has gone, and again three seconds on:
//        sound   the track is the place's own (as it was before the screen was opened), one loop sounding, no sting, nothing ducked
//        loops   nothing asks for frames or timers that did not before the screen was opened (by the stack that asked), and no canvas
//                is painted that was not; on the fifth visit nothing runs twice as often as on the first
//        dom     canvases, their pixels, nodes and listeners after the fifth visit as after the first
//   2. The phone's Back never strands the player and closes exactly one thing: every button one and two levels deep is pressed and
//      Back pressed once (one layer closes, the screen under answers), twice within 50 ms, and 0, 50 and 150 ms after the tap.
//
//   node tools/fix-fingers/closed.mjs [--only <name>[,<name>]] [--sizes 393,360] [--rule 1|2] [--saves rich,mid] [--ways own,back] [--quick] [-v]
//
// One PASS/FAIL line per screen x way out x check; exit 1 on a FAIL; "not covered: why" for what could not be reached. One page at a time.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve, launch, phone, SAVES } from './lib.mjs';
import { probe } from './closed-probe.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', '').split(',').filter(Boolean);
const SIZES = opt('--sizes', '393,360').split(',').map(Number);
const RULE = opt('--rule', '');
const SAVE_NAMES = opt('--saves', 'rich,mid').split(',');
const WAYS = opt('--ways', '').split(',').filter(Boolean);
const VERBOSE = args.includes('-v');
// (`--quick`: five ways out of the eight, for a shorter run)
const QUICK = args.includes('--quick');
const OUT = 'out/fix-fingers/closed';
const H = { 393: 852, 360: 780, 412: 915 };
mkdirSync(OUT, { recursive: true });

const LAYERS = [...readFileSync('src/backRules.ts', 'utf8').matchAll(/\{ sel: '([^']+)'/g)].map((m) => m[1]);
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();

/* ------------------------------------------------------------------------------------------------ the sites' names */

let smc = null;
/** A site's frames (`line:col` of game.js) as source files and lines. */
async function named(key) {
  if (!smc) {
    try {
      const { SourceMapConsumer } = createRequire('/opt/node-tools/node_modules/')('source-map');
      smc = new SourceMapConsumer(JSON.parse(readFileSync(`${process.env.ROOT || 'out/web'}/game.js.map`, 'utf8')));
    } catch { smc = { originalPositionFor: () => ({}) }; }
  }
  const [kind, frames] = key.split(' ');
  const at = (frames ?? '').split('<').map((f) => {
    const [line, column] = f.split(':').map(Number);
    const o = line ? smc.originalPositionFor({ line, column }) : {};
    return o.source ? `${o.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : f;
  });
  return `${kind} ${at.join(' < ')}`;
}

/* ------------------------------------------------------------------------------------------------ the page */

const results = [];
/** What each screen ran while it was up that the place under it did not (its own loops and canvases: what the checks watch for). */
const own = new Map();
const notCovered = [];
function line(ok, size, screen, way, check, why = '') {
  results.push({ ok, size, screen, way, check, why });
  if (!ok || VERBOSE || check === 'all') console.log(`${ok ? 'PASS' : 'FAIL'} ${size} ${screen} | ${way} | ${check}${why ? `: ${why}` : ''}`);
}

async function open(size, saveName) {
  const p = await phone(browser, base, { w: size, h: H[size], save: saveName === 'eidolon' ? { ...SAVES.rich(), eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true } } : SAVES[saveName](), storage: { 'legends.homeTip': '1', 'legends.tips': JSON.stringify(['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'recycle', 'retry', 'autoReplay', 'runes']) } });
  await p.page.addInitScript(probe, [LAYERS]);
  await p.page.goto(base);
  await p.page.waitForFunction(() => !!window.__game?.home && !!window.__game?.b, null, { timeout: 120000 });
  await p.wait(2000);
  p.ev = (fn, arg) => p.page.evaluate(fn, arg);
  p.tap = (t) => p.fingers.tap({ x: t.x, y: t.y });
  p.face = () => p.ev(() => window.__cl.face());
  p.find = async (re, pick = (t) => `${t.id} ${t.cls} ${t.w}`) => (await p.targets()).find((t) => re.test(pick(t)));
  /** Tap the first target that matches; false when there is none. */
  p.press = async (re, wait = 900) => { const t = await p.find(re); if (!t) return false; await p.tap(t); await p.wait(wait); return true; };
  await clear(p);
  // (the sound is started by a finger: one tap on nothing)
  await p.fingers.tap({ x: size / 2, y: 60 });
  await p.wait(1500);
  await clear(p);
  return p;
}

/** Close what is up (tips, cards), until nothing Back knows is open. */
async function clear(p, tries = 10) {
  for (let i = 0; i < tries; i++) {
    const up = await p.ev(() => { document.getElementById('tipSkip')?.click(); if (!document.getElementById('tip')?.hidden) document.getElementById('tipGot')?.click(); return window.__cl.open(); });
    if (!up.length) return true;
    await p.fingers.back();
    await p.wait(600);
  }
  return false;
}

/** Back to the camp (the Battle tab, nothing open), from wherever the home screen is. */
async function toCamp(p) {
  for (let i = 0; i < 8; i++) {
    const f = await p.face();
    if (f.homeUp && !f.open.length && /Battle/.test(f.tab ?? '')) return true;
    if (!f.homeUp && !f.open.length) { await p.ev(() => window.__game.goHome?.()); await p.wait(1200); continue; }
    if (!f.open.length) { if (!(await p.press(/hmTab.*Battle/, 700))) { await p.fingers.back(); await p.wait(600); } continue; }
    await p.fingers.back();
    await p.wait(700);
  }
  const f = await p.face();
  return f.homeUp && !f.open.length;
}

/** Calls a second of every site and canvas, over `ms`. */
async function rates(p, ms = 1000) {
  const a = await p.ev(() => window.__cl.take());
  await p.wait(ms);
  const b = await p.ev(() => window.__cl.take());
  const s = (b.t - a.t) / 1000;
  const of = (x, y) => Object.fromEntries(Object.keys(y).map((k) => [k, +(((y[k] ?? 0) - (x[k] ?? 0)) / s).toFixed(1)]).filter(([, v]) => v > 0));
  return { sites: of(a.sites, b.sites), canv: of(a.canv, b.canv) };
}
const most = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = Math.max(o[k] ?? 0, v); return o; };
/** What runs now that did not then (well over it). */
const over = (now, then, mul = 1.6, add = 3, least = 4) => Object.entries(now).filter(([k, v]) => v >= least && v > (then[k] ?? 0) * mul + add).map(([k, v]) => ({ k, v, was: then[k] ?? 0 }));

const soundKey = (s) => JSON.stringify({ track: s.track, place: s.place, battle: s.battle, fighting: s.fighting, victory: s.victory, sceneMusic: s.sceneMusic, scene: s.scene, bed: s.bed });
/** What is wrong with the sound now, against the sound before the screen was opened. */
function soundFaults(now, was) {
  const out = [];
  if (!now.started) return ['the sound never started (the check is empty)'];
  if (soundKey(now) !== soundKey(was)) out.push(`the music is ${soundKey(now)}, was ${soundKey(was)}`);
  if ((now.sounding ?? []).length > 1 || (now.sounding ?? [])[0] !== now.track) out.push(`sounding ${JSON.stringify(now.sounding)} with the track ${now.track}`);
  if (now.sting) out.push(`the ${now.sting} sting still rings`);
  if (JSON.stringify(now.ducked ?? []) !== JSON.stringify(was.ducked ?? [])) out.push(`ducked by ${JSON.stringify(now.ducked)}, was ${JSON.stringify(was.ducked)}`);
  if ((now.loops ?? []).length > Math.max(1, (was.loops ?? []).length)) out.push(`${now.loops.length} looping sources live (${now.loops.join(', ')} s), were ${(was.loops ?? []).length}`);
  if ((now.beds ?? []).length > Math.max(1, (was.beds ?? []).length)) out.push(`beds ${JSON.stringify(now.beds)}, were ${JSON.stringify(was.beds)}`);
  return out;
}

/** The checks after a screen has been left: the page is where it was, and a second on, and three more, nothing of the screen runs or sounds. */
async function after(p, size, screen, way, was) {
  await p.wait(1200);
  const errs = (await p.look()).errors;
  line(!errs.length, size, screen, way, 'errors', errs.join(' ; ').slice(0, 300));
  let f = await p.face();
  const same = f.homeUp === was.face.homeUp && !f.open.length === !was.face.open.length && (f.tab ?? '') === (was.face.tab ?? '');
  if (!same) {
    await p.page.screenshot({ path: `${OUT}/${size}-${screen}-${way}-where.png`.replace(/[ @]/g, '_') }).catch(() => {});
    line(false, size, screen, way, 'where', `left at ${JSON.stringify({ open: f.open, tab: f.tab, homeUp: f.homeUp, phase: f.phase, mid: f.mid })}, began at ${JSON.stringify({ open: was.face.open, tab: was.face.tab, homeUp: was.face.homeUp, phase: was.face.phase })}`);
    return false;
  }
  line(true, size, screen, way, 'where');
  // (nothing of the screen left to tap on the place under it)
  const kinds = await kindsOf(p);
  // (a run left part-way is one to carry on: the camp's Continue is its own)
  const left = kinds.filter((k) => !was.kinds.includes(k) && k !== '.hmLink');
  if (left.length) await p.page.screenshot({ path: `${OUT}/${size}-${screen}-${way}-left.png`.replace(/[ @→]/g, '_') }).catch(() => {});
  line(!left.length, size, screen, way, 'left', left.length ? `on the screen and answering taps, and not there before: ${left.join(', ')}` : '');
  let r = await rates(p, 1000);
  let late = over(r.sites, was.rates.sites);
  let paint = over(r.canv, was.rates.canv, 1.6, 3, 3);
  const s1 = await p.ev(() => window.__cl.sound());
  await p.wait(2000);
  const s2 = await p.ev(() => window.__cl.sound());
  if (late.length || paint.length) {
    // (still, three seconds on? a loop that takes a moment to notice its screen has gone is a smaller fault than one that never does)
    r = await rates(p, 1000);
    const late2 = over(r.sites, was.rates.sites);
    const paint2 = over(r.canv, was.rates.canv, 1.6, 3, 3);
    const tag = (xs, ys) => xs.map((x) => ({ ...x, still: ys.some((y) => y.k === x.k) }));
    late = tag(late, late2);
    paint = tag(paint, paint2);
  }
  const names = [];
  for (const l of late) names.push(`${await named(l.k)} ${l.v}/s (was ${l.was})${l.still ? ', still 4 s on' : ', gone 4 s on'}`);
  line(!late.length, size, screen, way, 'loops', names.join(' ; '));
  line(!paint.length, size, screen, way, 'paint', paint.map((c) => `${c.k} painted ${c.v}/s (was ${c.was})${c.still ? ', still 4 s on' : ''}`).join(' ; '));
  const f1 = soundFaults(s1, was.sound);
  const f2 = soundFaults(s2, was.sound);
  line(!f2.length, size, screen, way, 'sound', f2.length ? `4 s on: ${f2.join(' ; ')}` : '');
  if (f1.length && !f2.length && VERBOSE) console.log(`  (2 s on: ${f1.join(' ; ')})`);
  return true;
}

const kindsOf = async (p) => [...new Set((await p.targets()).map((t) => (t.id ? `#${t.id}` : `.${t.cls.split(' ')[0]}`)))];
/** Where the page stands before a screen is opened. */
async function before(p) {
  const a = await rates(p, 900);
  const b = await rates(p, 900);
  return { face: await p.face(), rates: { sites: most(a.sites, b.sites), canv: most(a.canv, b.canv) }, sound: await p.ev(() => window.__cl.sound()), kinds: await kindsOf(p), dom: await p.ev(() => window.__cl.dom()) };
}

/* ------------------------------------------------------------------------------------------------ rule 1: the home screen's screens */

const tabOf = (name) => async (p) => p.press(new RegExp(`hmTab.*${name}`), 100);
const click = (sel, wait = 100) => async (p) => { const ok = await p.ev((sel) => { const e = document.querySelector(sel); e?.click(); return !!e; }, sel); await p.wait(wait); return ok; };
const tapSel = (sel, wait = 100) => async (p) => { const r = await p.ev((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => window.__cl.shown(x)); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); if (!r) return false; await p.tap(r); await p.wait(wait); return true; };
const seq = (...steps) => async (p) => { for (const s of steps) { if (typeof s === 'number') await p.wait(s); else if (!(await s(p))) return false; } return true; };
const hook = (fn, wait = 100) => async (p) => { const ok = await p.ev(fn).then(() => true, (e) => (console.log(`  (hook: ${String(e).split('\n')[0]})`), false)); await p.wait(wait); return ok; };

/** The screens of the home screen: where each begins (`from`, a tab's name; the camp unless said), how it is opened, how long it takes
 *  to be up, and its own way out when that is not a "‹ Back" or "Close" on it (a tab's is the Battle tab). */
const HOME = [
  { name: 'camp', from: 'Spells', open: tabOf('Battle'), own: tabOf('Spells'), tab: true },
  { name: 'castle', open: tabOf('Castle'), own: tabOf('Battle'), tab: true },
  { name: 'heroes', open: tabOf('Heroes'), own: tabOf('Battle'), tab: true },
  { name: 'rookery', open: tabOf('Rookery'), own: tabOf('Battle'), tab: true },
  { name: 'kingTree', open: tabOf('Spells'), own: tabOf('Battle'), tab: true },
  { name: 'warRoom', open: tapSel('#hmBattle') },
  { name: 'questBoard', open: hook(() => window.__game.home.openBoardPage()) },
  { name: 'longRoad', open: tapSel('#hmRoad') },
  { name: 'daily', open: tapSel('#hmDaily') },
  { name: 'settings', open: tapSel('#hmGear') },
  { name: 'settingsPage', open: seq(tapSel('#hmGear'), 700, tapSel('.setMenu[data-page="sound"], .setMenu[data-page]')), ms: 900, backs: 2 },
  { name: 'achievements', open: tapSel('#hmTrophy') },
  { name: 'party', open: tapSel('.cpPlate') },
  { name: 'codex', from: 'Castle', open: seq(async (p) => p.press(/pbPlate.*Codex/, 100)) },
  { name: 'shop', from: 'Castle', open: seq(async (p) => p.press(/pbPlate.*Shop/, 100)) },
  { name: 'trophies', from: 'Castle', open: seq(async (p) => p.press(/pbPlate.*Trophies/, 100)) },
  { name: 'heroPage', from: 'Heroes', open: async (p) => { for (const y of [0.55, 0.62, 0.48, 0.7, 0.4]) for (const x of [0.5, 0.3, 0.7]) { await p.fingers.tap({ x: p.w * x, y: p.h * y }); await p.wait(450); if ((await p.face()).open.length) return true; } return false; }, ms: 1200 },
  { name: 'film', from: 'Castle', open: hook(() => void window.__game.playScene('opening'), 600), own: tapSel('.csSkip, .efSkip'), skipOnly: true, ms: 2500 },
  { name: 'draw1', from: 'Rookery', open: async (p) => p.press(/Send 1 raven/, 100), ms: 2500, flight: true },
  { name: 'draw10', from: 'Rookery', open: async (p) => p.press(/Send 10 ravens/, 100), ms: 3000, flight: true },
];

/** The ways out of a screen. Each leaves it, however, and says whether it could be tried. */
const OUTS = {
  /** Its own Back or Close (a finger on it). */
  own: async (p, sc) => (sc.own ? sc.own(p) : pressOut(p)),
  /** The phone's Back. */
  back: async (p) => { await p.fingers.back(); return true; },
  /** Back pressed twice, 30 ms apart. */
  back2: async (p) => { await p.ev(() => { window.__phoneBack(); window.__cl.native.st(() => window.__phoneBack(), 30); }); return true; },
  /** A tab changed under it (a finger on the tab bar, where it shows; else not tried). */
  tabUnder: async (p, sc) => { const t = (await p.targets()).filter((t) => /hmTab/.test(t.cls) && !/ on\b/.test(t.cls) && !/Battle/.test(t.w)); if (!t.length || sc.tab) return null; await p.tap(t[0]); await p.wait(500); return true; },
  /** A second finger on another button as it closes. */
  twoFingers: async (p, sc) => {
    const f = await p.face();
    const ts = await p.targets();
    const out = sc.tab ? ts.find((t) => /hmTab/.test(t.cls) && /Battle/.test(t.w)) : ts.find((t) => /^‹?\s*(back|close)\b/i.test(t.w));
    const other = ts.find((t) => t !== out && !/^‹?\s*(back|close)\b/i.test(t.w) && !/hmGear|hmTrophy|hmKing/.test(t.id) && Math.hypot(t.x - (out?.x ?? 0), t.y - (out?.y ?? 0)) > 60);
    if (!out || !other || !f) return null;
    await p.fingers.two({ x: out.x, y: out.y }, { x: other.x, y: other.y });
    return true;
  },
};
async function pressOut(p) {
  const t = (await p.targets()).filter((t) => /^‹?\s*(back|close|skip)\b/i.test(t.w));
  if (!t.length) return null;
  await p.tap(t[t.length - 1]);
  return true;
}

async function homeScreen(p, size, sc) {
  const start = async () => {
    if (!(await toCamp(p))) return false;
    if (sc.from) { await p.press(new RegExp(`hmTab.*${sc.from}`), 1500); }
    await p.wait(1200);
    return true;
  };
  if (!(await start())) return void notCovered.push(`${size} ${sc.name}: the camp could not be reached to begin from`);
  let was = await before(p);
  if (!was.sound.started) notCovered.push(`${size} ${sc.name}: the sound did not start in this browser, so its sound check is empty`);
  const up = sc.ms ?? 1500;
  const ways = (WAYS.length ? WAYS : QUICK ? ['own', 'back', 'back2', 'back@50', 'twoFingers'] : ['own', 'back', 'back2', 'back@0', 'back@50', 'back@150', 'tabUnder', 'twoFingers']).filter((w) => !(sc.skipOnly && /tabUnder|twoFingers/.test(w)));
  let open1 = null;
  for (const way of ways) {
    if (!(await sc.open(p))) { notCovered.push(`${size} ${sc.name} | ${way}: could not be opened`); break; }
    const at = way.startsWith('back@') ? Number(way.slice(5)) : null;
    let tried = true;
    if (at !== null) { if (at) await p.wait(at); await p.fingers.back(); } else {
      await p.wait(up);
      if (!open1) { open1 = await rates(p, 1000); own.set(`${size} ${sc.name}`, [...over(open1.sites, was.rates.sites), ...over(open1.canv, was.rates.canv, 1.6, 3, 3)]); const f = await p.face(); if (JSON.stringify([f.open, f.mid, f.tab]) === JSON.stringify([was.face.open, was.face.mid, was.face.tab])) { notCovered.push(`${size} ${sc.name}: its way in did nothing`); break; } }
      tried = await OUTS[way](p, sc);
    }
    if (tried === null) { notCovered.push(`${size} ${sc.name} | ${way}: no such way out here (nothing of it shows)`); await pressOut(p); await p.wait(500); await start(); continue; }
    // (a screen with a second layer under it, or a Back that came before the screen was up: the rest of the way out, as a player would)
    for (let i = 0; i < 4; i++) {
      await p.wait(at !== null ? 900 : 500);
      const f = await p.face();
      const home = f.homeUp === was.face.homeUp && !f.open.length && (f.tab ?? '') === (was.face.tab ?? '');
      if (home) break;
      if (f.open.length) await p.fingers.back(); else if (was.face.tab) await p.press(new RegExp(`hmTab.*${was.face.tab.replace(/[^A-Za-z]/g, '')}`), 300);
    }
    const ok = await after(p, size, sc.name, way, was);
    if (!ok) { await start(); was = await before(p); }
  }
  if (!open1 || WAYS.length) return;
  // (five visits: nothing twice as often on the fifth as on the first, nothing more on the page after the fifth than after the first)
  await start();
  const dom1 = await p.ev(() => window.__cl.dom());
  let open5 = null;
  for (let i = 2; i <= 5; i++) {
    if (!(await sc.open(p))) break;
    await p.wait(up);
    if (i === 5) open5 = await rates(p, 1000);
    await OUTS.own(p, sc);
    await p.wait(700);
    await start();
  }
  if (!open5) return void notCovered.push(`${size} ${sc.name} | five visits: could not be opened again`);
  const twice = [...over(open5.sites, open1.sites, 1.5, 6, 8), ...over(open5.canv, open1.canv, 1.5, 6, 8)];
  const names = [];
  for (const l of twice) names.push(`${l.k.includes(' ') && /^(raf|interval|timeout) /.test(l.k) ? await named(l.k) : l.k} ${l.v}/s on the fifth visit, ${l.was}/s on the first`);
  line(!twice.length, size, sc.name, 'five visits', 'twice', names.join(' ; '));
  const dom5 = await p.ev(() => window.__cl.dom());
  const grew = [];
  if (dom5.canvases > dom1.canvases) grew.push(`canvases ${dom1.canvases} → ${dom5.canvases} (${dom5.names.filter((n, i, a) => a.indexOf(n) !== i || !dom1.names.includes(n)).join(', ')})`);
  if (dom5.area > dom1.area * 1.02) grew.push(`canvas pixels ${dom1.area} → ${dom5.area}`);
  if (dom5.nodes > dom1.nodes + 12) grew.push(`nodes ${dom1.nodes} → ${dom5.nodes}`);
  if (dom5.fixed > dom1.fixed) grew.push(`fixed layers ${dom1.fixed} → ${dom5.fixed}`);
  if (dom5.bodyKids > dom1.bodyKids) grew.push(`the body's children ${dom1.bodyKids} → ${dom5.bodyKids}`);
  for (const [k, n] of Object.entries(dom5.listeners)) if (n > (dom1.listeners[k] ?? 0)) grew.push(`${k} listeners ${dom1.listeners[k] ?? 0} → ${n}`);
  line(!grew.length, size, sc.name, 'five visits', 'dom', grew.join(' ; '));
}

/* ------------------------------------------------------------------------------------------------ rule 1: a run's screens */

/** Begin an army run on the board (a deploy), from the camp. `stage` picks the wave (a boss's wave for its entrance). */
async function beginRun(p, { stage = 1, army = 'orcs', hire = 4 } = {}) {
  await p.ev(([stage, army]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, gold: 900, over: false, cleared: false });
    g.home.go(() => g.startRun(r));
  }, [stage, army]);
  await p.wait(1800);
  await p.ev((hire) => { for (let i = 0; i < hire; i++) document.getElementById('summon')?.click(); window.__game.autoArrange(true); }, hire);
  await p.wait(700);
  await clear(p);
}
const startFight = (p) => p.ev(() => document.getElementById('fight')?.click());
const until = (p, fn, ms = 60000, arg) => p.page.waitForFunction(fn, arg, { timeout: ms, polling: 200 }).then(() => true, () => false);

/** To the camp from a run as a player goes: a fight is won (the tool fells the foes: a fight cannot be left mid-wave), its cards taken
 *  with Back (the result's way on), and the deploy left by Back (its Home). */
async function home(p, { lose = false } = {}) {
  let felled = false;
  for (let i = 0; i < 24; i++) {
    const f = await p.face();
    if (f.homeUp && !f.open.length) return true;
    if (VERBOSE) console.log(`  (home ${i}: ${f.phase}, open ${f.open.join(',') || 'none'}, ${f.homeUp ? 'home up' : 'board'})`);
    if (f.open.length) { await p.fingers.back(); await p.wait(1200); continue; }
    if (f.phase === 'deploy') { await p.fingers.back(); await p.wait(1200); continue; }
    if (f.phase === 'fight' && !felled) { felled = true; await p.ev((lose) => { for (const u of window.__game.b.units) if ((u.side === 'hero') === lose) { u.hp = 1; u.maxHp = 1; } }, lose); }
    await p.wait(1500);
  }
  return 'the camp was not reached';
}
const inFight = (p, t = 1500) => until(p, (t) => window.__game.b.phase === 'fight' && window.__game.b.t > t, 30000, t);

/** A run's screens. Each begins at the camp (the reference for what must be left running and sounding), goes into the run, and comes
 *  back to the camp; `after` holds the camp to what it was. */
const RUN = [
  { name: 'deploy', way: 'Back (its Home)', go: async (p) => { await beginRun(p); await p.wait(1500); return home(p); } },
  { name: 'deploy', way: 'Back twice', go: async (p) => { await beginRun(p); await p.wait(1500); await p.ev(() => { window.__phoneBack(); window.__cl.native.st(() => window.__phoneBack(), 30); }); await p.wait(1200); return home(p); } },
  { name: 'fight', way: 'Back (Settings) → Back → wave won → result → deploy → Back', go: async (p, note) => {
    await beginRun(p); await startFight(p); await inFight(p, 2500);
    await p.fingers.back(); await p.wait(900);
    const a = await p.ev(() => ({ t: window.__game.b.t, open: window.__cl.open(), nodes: [...document.querySelectorAll('.sfNode')].filter((n) => { const r = n.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && (h === n || n.contains(h)); }).map((n) => n.getAttribute('aria-label')) }));
    await p.wait(1500);
    const b = await p.ev(() => window.__game.b.t);
    if (a.open.some((o) => o.includes('settings'))) {
      await p.page.screenshot({ path: `${OUT}/${p.w}-fight-settings.png` }).catch(() => {});
      note(!a.nodes.length, 'Back (Settings)', 'covered', a.nodes.length ? `the king's spell nodes lie over Settings and answer taps: ${a.nodes.join(', ')} (${OUT}/${p.w}-fight-settings.png)` : '');
      note(b === a.t, 'Back (Settings)', 'held', b === a.t ? '' : `the fight ran on under Settings: its clock went ${a.t} → ${b} ms in 1.5 s`);
    }
    return home(p); } },
  { name: 'fight', way: 'Back twice → wave won → Back', go: async (p) => { await beginRun(p); await startFight(p); await inFight(p); await p.ev(() => { window.__phoneBack(); window.__cl.native.st(() => window.__phoneBack(), 30); }); await p.wait(900); return home(p); } },
  { name: 'fight', way: 'Back as it begins → wave won → Back', go: async (p) => { await beginRun(p); await startFight(p); await p.fingers.back(); await p.wait(700); return home(p); } },
  { name: 'loss', way: 'the party falls → result → recap → camp', go: async (p) => { await beginRun(p, { hire: 2 }); await p.ev(() => { const g = window.__game; g.run.lives = 0; if (g.b.lives) for (const k of Object.keys(g.b.lives)) if (typeof g.b.lives[k] === 'number' && /left|lives/.test(k)) g.b.lives[k] = 0; }); await startFight(p); await inFight(p, 800); const r = await home(p, { lose: true }); const lost = await p.ev(() => window.__game.b.phase); return r === true && lost !== 'lost' ? `the run was not lost (the fight ended "${lost}"): a loss's way home was not walked` : r; } },
  { name: 'victory', way: 'the last wave won → victory music → results → camp', go: async (p, note) => {
    await beginRun(p, { stage: 15 }); await startFight(p); await inFight(p, 800);
    await p.ev(() => { for (const u of window.__game.b.units) if (u.side !== 'hero') { u.hp = 1; u.maxHp = 1; } });
    if (!(await until(p, () => window.__game.b.phase === 'won', 60000))) return 'the last wave was not won';
    await p.wait(4000);
    const s = await p.ev(() => window.__cl.sound());
    note(s.victory || s.sting === 'victory' || s.track === 'triumph', 'at the results', 'victory music', `the music at the results: ${JSON.stringify({ track: s.track, sting: s.sting, victory: s.victory, sounding: s.sounding })}`);
    return home(p); } },
  { name: 'bossEntrance', way: 'Back mid-entrance → wave won → Back', go: async (p) => { await beginRun(p, { stage: 5 }); await startFight(p); await p.wait(900); const up = await p.ev(() => ({ boss: !document.getElementById('bossCard')?.hidden, intro: !!window.__game.intro, phase: window.__game.b.phase })); await p.fingers.back(); await p.wait(800); const r = await home(p); return r === true && !up.boss && !up.intro ? `no boss entrance was up when Back was pressed (${JSON.stringify(up)}; the run was left all the same)` : r; } },
  { name: 'ultimate', way: 'Back mid-show → wave won → Back', go: async (p) => { await beginRun(p); await startFight(p); await inFight(p, 600); await p.ev(() => { for (const u of window.__game.b.units) if (u.side === 'hero') u.charge2 = 100; }); const got = await until(p, () => !!document.querySelector('.umLayer.live:not([hidden])'), 30000); await p.wait(300); await p.fingers.back(); await p.wait(700); const r = await home(p); return r === true && !got ? 'no ultimate\'s show came up in 30 s (the run was left all the same)' : r; } },
  { name: 'eidolon', way: 'Back mid-call → wave won → Back', save: 'eidolon', go: async (p) => { await beginRun(p); await startFight(p); await inFight(p); const how = await p.ev(() => { const btn = document.querySelector('.ehFight'); btn?.click(); return { hornButton: !!btn, eidolons: window.__game.meta.eidolons ?? null }; }); const got = await until(p, () => !!document.querySelector('.ecLayer:not([hidden])'), 8000); await p.wait(500); await p.fingers.back(); await p.wait(700); const r = await home(p); return r === true && !got ? `no Eidolon's call came up (${JSON.stringify(how).slice(0, 200)}; the run was left all the same)` : r; } },
];

async function runScreen(p, size, sc) {
  if (!(await toCamp(p))) return void notCovered.push(`${size} ${sc.name}: the camp could not be reached to begin from`);
  await p.wait(1500);
  const was = await before(p);
  const r = await sc.go(p, (ok, way, check, why) => line(ok, size, sc.name, way, check, ok ? '' : why)).catch((e) => `the tool faulted: ${String(e).split('\n')[0]}`);
  if (typeof r === 'string') notCovered.push(`${size} ${sc.name} | ${sc.way}: ${r}`);
  await after(p, size, sc.name, sc.way, was);
}

/* ------------------------------------------------------------------------------------------------ rule 2: Back */

const DIM = /gamePaused|inspectPaused|revealUp|heroLift/;

/** Where the player is, coarsely: what is open, on which tab, home or board, and what lies at the screen's middle. */
const placeKey = (f) => JSON.stringify([f.open, f.tab, f.homeUp, f.phase, f.mid.split('<').pop()]);
const nameOfT = (t) => `${t.id || t.cls.split(' ')[0]}"${t.w.slice(0, 24)}"`;

async function backWalk(p, size, saveName) {
  const tag = `${saveName}`;
  const tabs = ['Battle', 'Rookery', 'Heroes', 'Castle', 'Spells'].filter((tab) => !ONLY.length || ONLY.some((o) => new RegExp(`^${o}$`, 'i').test(`back${tab}`) || /^back$/i.test(o)));
  const unknown = new Map();
  let presses = 0;
  let tried = 0;
  const shot = async (what) => { const path = `${OUT}/${size}-${tag}-${String(presses).padStart(3, '0')}-${what}.png`; await p.page.screenshot({ path }).catch(() => {}); return path; };
  const twice = () => p.ev(() => { window.__phoneBack(); window.__cl.native.st(() => window.__phoneBack(), 30); });
  /** Go to a place: the camp, the tab, then each button of `path` in turn. */
  const reach = async (tab, path) => {
    if (!(await toCamp(p))) return false;
    if (tab !== 'Battle') await p.press(new RegExp(`hmTab.*${tab}`), 1200);
    for (const name of path) { const t = (await p.targets()).find((x) => nameOfT(x) === name); if (!t) return false; await p.tap(t); await p.wait(800); }
    return true;
  };
  /** Press each button of a place and Back, and (one level down) each button of what it opened. */
  const walk = async (tab, path, depth) => {
    if (!(await reach(tab, path))) return;
    const here = placeKey(await p.face());
    const perKind = new Map();
    const targets = (await p.targets()).filter((t) => !/hmTab/.test(t.cls) && !/Start over|Erase|Delete|reset|Skip tutorial/i.test(t.w) && !(path.length && /^‹?\s*(back|close)\b/i.test(t.w)));
    for (const t0 of targets) {
      // (one level down, two buttons of a kind are enough: a list's rows are one thing)
      const kind = t0.id || t0.cls.split(' ')[0];
      perKind.set(kind, (perKind.get(kind) ?? 0) + 1);
      if (path.length && (perKind.get(kind) > 2 || tried > 400)) continue;
      const name = nameOfT(t0);
      const where = `${tag} ${[tab, ...path, name].join(' > ')}`;
      if (placeKey(await p.face()) !== here && !(await reach(tab, path))) return;
      const t = (await p.targets()).find((x) => nameOfT(x) === name);
      if (!t) continue;
      tried++;
      const before = await p.face();
      await p.look();
      await p.tap(t);
      await p.wait(800);
      const opened = await p.face();
      if (placeKey(opened) === placeKey(before)) continue;
      presses++;
      const did = await p.fingers.back();
      await p.wait(850);
      const after = await p.face();
      const grew = opened.open.length - before.open.length;
      const closed = opened.open.length - after.open.length;
      const l = await p.look();
      if (l.errors.length) line(false, size, where, 'back', 'errors', l.errors.join(' ; ').slice(0, 300));
      if (grew > 0 || (before.homeUp && !opened.homeUp)) {
        if (closed > 1) line(false, size, where, 'back', 'one layer', `one Back closed ${closed} (the tap opened ${grew}): ${opened.open.join(', ')} → ${after.open.join(', ') || 'none'} (${await shot('two')})`);
        else if (closed < 1 && placeKey(after) === placeKey(opened)) line(false, size, where, 'back', 'closes', `Back did "${did}" and nothing closed: open ${opened.open.join(', ') || 'none'}, uppermost ${opened.mid}; ways out shown: ${opened.outs.join(', ') || 'none'} (${await shot('stuck')})`);
        else line(true, size, where, 'back', 'one layer', VERBOSE ? `${did}: ${opened.open.join(', ') || (opened.homeUp ? '' : 'the board')} → ${after.open.join(', ') || 'none'}` : '');
      } else if (opened.outs.length && placeKey(after) === placeKey(opened) && (did === 'none' || did === 'battleTab' || did === 'pause')) {
        // (something came up that Back does not know as a layer, with a way out of its own on show)
        const what = `${opened.mid} (ways out shown: ${opened.outs.join(', ')})`;
        if (!unknown.has(what)) unknown.set(what, `${where}; Back did "${did}" (${await shot('unknown')})`);
      }
      // (nothing dimmed, paused or dead under it)
      const t2 = await p.targets();
      if (!t2.length && after.phase !== 'fight') line(false, size, where, 'back', 'answers', `nothing to tap after Back (${await shot('dead')}); uppermost ${after.mid}`);
      else if (DIM.test(after.cls) && !after.open.length && !DIM.test(before.cls)) line(false, size, where, 'back', 'answers', `the page is left marked "${after.cls}" (${await shot('dim')})`);
      else if (after.paused && !before.paused && !after.open.length) line(false, size, where, 'back', 'answers', `the game is left paused (${await shot('paused')})`);
      if (!path.length && grew > 0) {
        // (the careless ones, on the first button of a kind that opens a layer: Back twice within 50 ms, and 0, 50 and 150 ms after the tap)
        if (perKind.get(kind) === 1) for (const how of ['twice', '@0', '@50', '@150']) {
          if (!(await reach(tab, path))) return;
          const now = (await p.targets()).find((x) => nameOfT(x) === name);
          if (!now) break;
          const b0 = await p.face();
          const n0 = await p.ev(() => (window.__backMark = window.__backLog.at(-1)) && 0);
          if (how === 'twice') { await p.tap(now); await p.wait(800); await twice(); } else {
            await p.fingers.tap({ x: now.x, y: now.y }, 15);
            if (Number(how.slice(1))) await p.wait(Number(how.slice(1)));
            await p.fingers.back();
          }
          await p.wait(1200);
          const a = await p.face();
          const log = await p.ev(() => { const i = window.__backLog.indexOf(window.__backMark); return window.__backLog.slice(i + 1).map((x) => `${x.action}${x.layer ? ` ${x.layer}` : ''}`); });
          const l2 = await p.look();
          void n0;
          if (l2.errors.length) line(false, size, where, `back ${how}`, 'errors', l2.errors.join(' ; ').slice(0, 300));
          const t3 = await p.targets();
          if (!t3.length) line(false, size, where, `back ${how}`, 'answers', `nothing to tap (${await shot(`dead-${how}`)}); Back did ${log.join(', ')}`);
          else if (DIM.test(a.cls) && !a.open.length && !DIM.test(b0.cls)) line(false, size, where, `back ${how}`, 'answers', `left marked "${a.cls}" (${await shot(`dim-${how}`)})`);
          else if (a.open.length < b0.open.length || (b0.homeUp && !a.homeUp && how === 'twice') || ((a.tab ?? '') !== (b0.tab ?? '') && how !== 'twice')) line(false, size, where, `back ${how}`, 'place', `the player's place was lost: ${JSON.stringify([b0.open, b0.tab])} → ${JSON.stringify([a.open, a.tab])}; Back did ${log.join(', ')} (${await shot(`lost-${how}`)})`);
          else line(true, size, where, `back ${how}`, 'all', `Back did ${log.join(', ') || 'nothing'}; now ${a.open.join(', ') || 'nothing'} open${(a.tab ?? '') !== (b0.tab ?? '') ? `, on ${a.tab}` : ''}`);
        }
        if (depth > 0) await walk(tab, [...path, name], depth - 1);
        if (!(await reach(tab, path))) return;
      }
    }
  };
  for (const tab of tabs) await walk(tab, [], 1);
  for (const [what, where] of unknown) line(false, size, `${tag} ${what}`, 'back', 'unknown layer', `not a layer Back knows (BACK_LAYERS), with a way out on show: ${where}`);
  console.log(`  (${size} ${tag}: ${tried} buttons pressed, ${presses} of them opened something)`);
}

/* ------------------------------------------------------------------------------------------------ the run */

const want = (name) => !ONLY.length || ONLY.some((o) => name.toLowerCase() === o.toLowerCase());
for (const size of SIZES) {
  if (RULE !== '2') {
    const list = [...RUN.filter((s) => want(s.name)).map((s) => ({ s, f: runScreen })), ...HOME.filter((s) => want(s.name)).map((s) => ({ s, f: homeScreen }))];
    if (list.length) {
      let p = await open(size, 'rich');
      let on = 'rich';
      for (const { s, f } of list) {
        if ((s.save ?? 'rich') !== on) { await p.context.close(); on = s.save ?? 'rich'; p = await open(size, on); }
        const t0 = Date.now();
        try { await f(p, size, s); } catch (e) { notCovered.push(`${size} ${s.name}: the tool faulted (${String(e).split('\n')[0]})`); }
        if (VERBOSE) console.log(`  (${size} ${s.name}: ${Math.round((Date.now() - t0) / 1000)} s)`);
        // (a page a screen left somewhere odd is thrown away, so the next screen's faults are its own)
        if (!(await toCamp(p))) { await p.context.close(); p = await open(size, on); }
      }
      await p.context.close();
    }
  }
  if (RULE !== '1' && (!ONLY.length || ONLY.some((o) => /^back/i.test(o)))) {
    for (const saveName of SAVE_NAMES) {
      const p = await open(size, saveName);
      try { await backWalk(p, size, saveName); } catch (e) { notCovered.push(`${size} back walk (${saveName}): the tool faulted (${String(e).split('\n')[0]})`); }
      await p.context.close();
    }
  }
}

if (VERBOSE) for (const [k, v] of own) { const ns = []; for (const l of v) ns.push(`${/^(raf|interval|timeout) /.test(l.k) ? await named(l.k) : l.k} ${l.v}/s`); console.log(`  (own to ${k}: ${ns.join(' ; ') || 'nothing over the place under it'})`); }
const fails = results.filter((r) => !r.ok);
console.log(`\n${results.length - fails.length} PASS, ${fails.length} FAIL`);
for (const n of [...new Set(notCovered)]) console.log(`not covered: ${n}`);
writeFileSync(`${OUT}/results-${SIZES.join('-')}${ONLY.length ? `-${ONLY.join('-')}` : ''}${RULE ? `-rule${RULE}` : ''}.json`, JSON.stringify({ results, notCovered }, null, 1));
await browser.close();
server.close();
process.exit(fails.length ? 1 : 0);
