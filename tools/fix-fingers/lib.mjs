// FIX-FINGERS (docs/notes/fix-fingers.md): the shared parts of the finger tools: the saves (a new one, a middling one, a rich one), a
// phone's page with real touches (the browser's own touch events through the debugger: taps, two fingers, drags, a cancelled touch), and
// what is read from the page after every step.
import { readFileSync } from 'node:fs';
import { serve, launch, midSave } from '../fix-saves/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
export { serve, launch };

const units = readFileSync('src/sim/units.ts', 'utf8');
const list = (name) => [...(units.match(new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const HEROES = ['knight', 'wizard', 'archer', 'cleric', 'samurai', ...list('HEROES')].filter((k, i, a) => a.indexOf(k) === i).slice(0, 12);
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const cleared = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };

/** The three keeps: none (a new game, from the title), a middling one (eighteen heroes, three armies open, quests), a rich one (strong
 *  heroes, five armies cleared, the Long Road open, crowns and ravens to spend, shards to rank up with, chests to open). */
export const SAVES = {
  new: () => null,
  mid: () => ({ ...midSave(), ...settled(midSave()) }),
  rich: () => {
    const save = {
      seed: 7, crowns: 60000, stones: 120, unlocked: HEROES, party: HEROES.slice(0, 5), pulls: 30, dry: 0, dryMythic: 0,
      castle: { treasury: 2, barracks: 2, armoury: 1, mageTower: 2, stable: 1, library: 1 }, stars: {},
      shards: Object.fromEntries(HEROES.map((k, i) => [k, 4 + 6 * i])),
      xp: Object.fromEntries(HEROES.map((k) => [k, xpAt(34)])), bestStage: 30, daily: {}, bosses: [], achievements: [],
      armies: Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { ...cleared }])),
      armySeen: ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'], opened: ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'],
      stash: [{ army: 'orcs', at: 10, tier: 0, seed: 12345 }, { army: 'undead', at: 5, tier: 0, seed: 777 }, { army: 'orcs', at: 3, tier: 0, seed: 99 }],
      longRoad: { best: 4, paid: 0, told: true, filmed: true },
      // (the War Horn full and an Eidolon bound, so a call can be blown; level 30, so the ultimates are open)
      eidolons: { horn: 1000, bound: ['askel', 'nivra'], chosen: 'askel', confirmed: true },
    };
    return { ...save, ...settled(save) };
  },
};

/** A seeded stream (mulberry32): the same seed, the same fingers. */
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (n) => Math.floor(next() * n), pick: (xs) => xs[Math.floor(next() * xs.length)], chance: (p) => next() < p };
}

/** Run in the page before the game loads: what the tools read after every step (`window.__ff`). */
export function inPage() {
  const shown = (e) => {
    if (!(e instanceof HTMLElement) || !e.isConnected || e.hidden || e.closest('[hidden]')) return false;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') return false;
    const r = e.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  const words = (e) => (e.getAttribute('aria-label') || e.textContent || e.id || e.className || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const CINE = '#cutscene:not([hidden]), .tcLayer:not([hidden]), .umLayer.live:not([hidden]), .ecLayer:not([hidden]), .dsVeil, #bossCard:not([hidden]), .earnedArrival, .ebLayer, #filmHost, #revealHost > *, .rkFlight, #titleBeat';
  const FLOW = ['#home', '#result', '#recap', '#party', '#gacha', '#autoSum', '#settings', '#cutscene'];
  window.__ff = {
    errors: [],
    touches: 0,
    /** What a finger can press now: every button-like thing that is shown and is what the screen gives at its own middle. */
    targets() {
      const out = [];
      for (const e of document.querySelectorAll('button, [role="button"], [role="tab"], a[href], summary, .omChoice, input, textarea, select, [data-tab], [data-page]')) {
        if (!shown(e) || e.disabled) continue;
        const r = e.getBoundingClientRect();
        const x = Math.min(innerWidth - 2, Math.max(2, r.left + r.width / 2));
        const y = Math.min(innerHeight - 2, Math.max(2, r.top + r.height / 2));
        const hit = document.elementFromPoint(x, y);
        if (hit && (hit === e || e.contains(hit) || hit.contains(e))) out.push({ x: Math.round(x), y: Math.round(y), w: words(e), id: e.id || '', cls: String(e.className || '').slice(0, 40) });
      }
      return out;
    },
    /** Where the heroes and tiles of the board are on the screen, for drags (page pixels), when a board is up. */
    board() {
      const g = window.__game;
      const out = [];
      try {
        for (const s of g?.sprites?.values?.() ?? []) {
          const b = s.root.getBounds();
          if (s.root.visible && b.width > 0) out.push({ x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height * 0.7) });
        }
      } catch { /* (no board) */ }
      for (const e of document.querySelectorAll('#bench .card, #bench [data-id], .benchCard')) if (shown(e)) { const r = e.getBoundingClientRect(); out.push({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), bench: true }); }
      return out;
    },
    /** The page as the checks need it. */
    look() {
      const g = window.__game;
      const q = (sel) => [...document.querySelectorAll(sel)].filter(shown);
      const veils = q('.omVeil').map((v) => v.id || 'omVeil');
      const flows = FLOW.filter((s) => q(s).length);
      const b = g?.b;
      const cls = [...document.body.classList].sort().join(' ');
      const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return {
        game: !!g?.meta,
        loading: !!q('#loading').length,
        phase: b?.phase ?? null,
        bt: b?.t ?? null,
        homeUp: !!g?.homeUp,
        home: !!q('#home').length,
        tab: document.querySelector('#home')?.dataset?.tab ?? document.body.dataset.tab ?? null,
        paused: g?.paused ?? null,
        cardUp: (() => { try { return !!g?.cardUp?.(); } catch { return null; } })(),
        cine: q(CINE).map((e) => e.id || String(e.className).split(' ')[0]),
        veils,
        flows,
        cls,
        ghost: !!g?.ghost?.visible,
        drag: !!g?.drag,
        // (a hero lifted out of the board to be inspected)
        lift: !!g?.lift,
        mergeTag: !!q('#mergeTag').length,
        fanOpen: !!g?.fan?.open,
        spell: g?.spell ?? null,
        aimPace: g?.aimPace ?? 1,
        tipLit: document.querySelectorAll('.tipLit').length,
        tip: !!q('#tip').length,
        hidden: document.hidden,
        auto: !!g?.auto,
        speed: g?.speed ?? null,
        holds: (() => { try { return { eid: !!g?.eid?.holds, ult: !!g?.ultm?.queue?.current, intro: !!g?.intro, scene: g?.sceneHold ?? 0, sheet: !!g?.hud?.holding, seal: !!g?.seal?.isOpen, waveTips: g?.waveTips?.length ?? 0, inspect: document.body.classList.contains('inspectPaused') }; } catch { return null; } })(),
        top: top ? (top.id || String(top.className).split(' ')[0] || top.tagName) : null,
        wallet: g?.meta ? { crowns: g.meta.crowns, stones: g.meta.stones, heroes: g.meta.unlocked.length, shards: Object.values(g.meta.shards ?? {}).reduce((n, x) => n + x, 0), stash: g.meta.stash?.length ?? 0, castle: Object.values(g.meta.castle ?? {}).reduce((n, x) => n + (typeof x === 'number' ? x : 0), 0), gold: g.run?.gold ?? null, lives: g.run?.lives ?? null, roster: g.run?.roster?.length ?? null, runes: g.run?.runes?.bag?.length ?? null, stage: g.run?.stage ?? null, mode: g.run?.mode?.kind ?? null } : null,
        errors: window.__ff.errors.splice(0),
      };
    },
  };
  addEventListener('error', (e) => window.__ff.errors.push(`error: ${e.message}`));
  addEventListener('unhandledrejection', (e) => window.__ff.errors.push(`rejection: ${String(e.reason).slice(0, 200)}`));
  const warn = console.warn.bind(console);
  const err = console.error.bind(console);
  // (the game logs a frame's fault and carries on: those are faults all the same)
  console.error = (...a) => { window.__ff.errors.push(`console.error: ${a.map((x) => (x instanceof Error ? `${x.message} ${String(x.stack).split('\n').slice(1, 4).join(' | ')}` : String(x))).join(' ').slice(0, 500)}`); err(...a); };
  console.warn = (...a) => { const t = a.map((x) => (x instanceof Error ? `${x.message} ${String(x.stack).split('\n').slice(1, 4).join(' | ')}` : String(x))).join(' '); if (/fault|could not|failed|threw|error/i.test(t) && !/GL Driver|ReadPixels|willReadFrequently|AudioContext|autoplay/i.test(t)) window.__ff.errors.push(`console.warn: ${t.slice(0, 500)}`); warn(...a); };
}

/** A phone's page on a built game, its storage set once before the game loads; real touches through the debugger. */
export async function phone(browser, base, { w = 393, h = 852, save = null, storage = {} } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(`if (!sessionStorage.getItem('ff-set')) { sessionStorage.setItem('ff-set', '1'); localStorage.clear(); const s = ${JSON.stringify(save)}; if (s) localStorage.setItem('legends.meta', JSON.stringify(s)); for (const [k, v] of Object.entries(${JSON.stringify(storage)})) localStorage.setItem(k, v); }\n(${inPage.toString()})();\n// (every click the browser made of a finger, heard before the game's own guards: what the game drops is the difference)\nwindow.__raw = []; window.addEventListener('click', (e) => { if (e.isTrusted) window.__raw.push({ x: Math.round(e.clientX), y: Math.round(e.clientY), t: Math.round(e.timeStamp) }); }, true);`);
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(`pageerror: ${e.message}`));
  const cdp = await context.newCDPSession(page);
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p.x, y: p.y, id: typeof p.id === 'number' ? p.id : i, radiusX: 8, radiusY: 8, force: 1 })) }).catch(() => {});
  const wait = (ms) => page.waitForTimeout(ms);
  const fingers = {
    async tap(p, hold = 40) { await send('touchStart', [p]); await wait(hold); await send('touchEnd', []); },
    /** Two taps on one spot, `gap` ms apart (a finger that bounces). */
    // (stamped with the finger's own times and sent without waiting for the page's answers: a page under load took half a second to answer
    // each, and the "bounce" became two slow taps)
    async double(p, gap = 30) {
      const t = Date.now() / 1000;
      const pt = [{ x: p.x, y: p.y, id: 0, radiusX: 8, radiusY: 8, force: 1 }];
      const one = (type, at, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints, timestamp: t + at / 1000 }).catch(() => {});
      await Promise.all([one('touchStart', 0, pt), one('touchEnd', 15, []), one('touchStart', 15 + gap, pt), one('touchEnd', 30 + gap, [])]);
    },
    /** Two fingers down on two spots, almost at once, lifted one after the other. */
    async two(a, b, gap = 10) { await send('touchStart', [{ ...a, id: 0 }]); if (gap) await wait(gap); await send('touchStart', [{ ...a, id: 0 }, { ...b, id: 1 }]); await wait(40); await send('touchEnd', [{ ...b, id: 1 }]); await wait(15); await send('touchEnd', []); },
    /** A drag from `a` to `b`: let go there ('drop'), or taken away by the phone ('cancel': a call, a gesture of the system's). */
    async drag(a, b, end = 'drop', steps = 6) {
      await send('touchStart', [a]);
      for (let i = 1; i <= steps; i++) { await wait(25); await send('touchMove', [{ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }]); }
      await wait(30);
      await send(end === 'cancel' ? 'touchCancel' : 'touchEnd', []);
    },
    async pinch(c, from, to) {
      const at = (d) => [{ x: c.x - d, y: c.y, id: 0 }, { x: c.x + d, y: c.y, id: 1 }];
      await send('touchStart', at(from));
      for (let i = 1; i <= 5; i++) { await wait(25); await send('touchMove', at(from + ((to - from) * i) / 5)); }
      await send('touchEnd', []);
    },
    async long(p, ms = 750) { await send('touchStart', [p]); await wait(ms); await send('touchEnd', []); },
    back: () => page.evaluate(() => window.__phoneBack?.()).catch(() => null),
  };
  const look = async () => {
    const l = await page.evaluate(() => window.__ff.look()).catch((e) => ({ dead: String(e).slice(0, 120), errors: [] }));
    l.errors = [...(l.errors ?? []), ...pageErrors.splice(0)];
    return l;
  };
  return { context, page, cdp, fingers, look, wait, w, h, targets: () => page.evaluate(() => window.__ff.targets()).catch(() => []), board: () => page.evaluate(() => window.__ff.board()).catch(() => []) };
}
