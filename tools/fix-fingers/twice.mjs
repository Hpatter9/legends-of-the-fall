// FIX-FINGERS (docs/notes/fix-fingers.md): nothing is gained or lost by a double tap or by a second finger. For every button that buys,
// claims, sends, builds, merges, ranks up, hires, starts or goes on, the same save is opened afresh for each kind of press and what the
// keep and the run hold once things settle is held against a control page where the button was pressed once:
//   d0 d15 d30 d50   two real touch taps on the button, that many ms apart
//   two              a second finger on a different live button at the same moment
//   close            pressed, and pressed again the instant the screen under the finger changes (its card or animation starts to close),
//                    and once more at the change after that
// A press is judged by the keep (every field but the clocks) and the run (gold, roster, runes, lives, stage):
//   PASS    as the control: done once
//   TWICE   as two patient presses would leave it (the button was still there and still affordable): PASS where a second press is plainly
//           the player's to make (Hire), FAIL where a player would call it a slip that cost them
//   FAIL    neither: something paid or taken that no number of patient presses gives
// and by what else it breaks: a fault on the page or console, a card up twice, a screen with nothing to tap.
//
//   node tools/fix-fingers/twice.mjs [--only <name>[,<name>]] [--kinds d0,two,close] [--list] [-v]      (the built game: out/web, or ROOT=)
//
// One PASS/FAIL line per button x kind of press; exit 1 on a FAIL; "not covered: why" for what is not reached.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { serve, launch, phone, SAVES } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', '').split(',').filter(Boolean);
const KINDS = opt('--kinds', 'd0,d15,d30,d50,two,roll,close').split(',');
const PROBE = args.includes('--probe');
const VERBOSE = args.includes('-v');
const OUT = 'out/fix-fingers/twice';
mkdirSync(OUT, { recursive: true });

/* ------------------------------------------------------------------------------------------------ in the page */

/** Run in the page before the game loads (`window.__tw`): where a button is, the cards up, the keep and the run, a stepped clock. */
function inPage() {
  const shown = (e) => {
    if (!(e instanceof HTMLElement) || !e.isConnected || e.hidden || e.closest('[hidden]')) return false;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') return false;
    const r = e.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  const tw = (window.__tw = {
    shown,
    /** The middle of the first shown, enabled thing that matches `sel` (and whose words match `re`) and is what the screen gives there. */
    pt(sel, re, nth = 0) {
      const rx = re ? new RegExp(re, 'i') : null;
      let n = 0;
      for (const e of document.querySelectorAll(sel)) {
        if (!shown(e) || e.disabled) continue;
        if (rx && !rx.test((e.getAttribute('aria-label') ?? '') + ' ' + (e.textContent ?? ''))) continue;
        const r = e.getBoundingClientRect();
        const x = Math.round(Math.min(innerWidth - 2, Math.max(2, r.left + r.width / 2)));
        const y = Math.round(Math.min(innerHeight - 2, Math.max(2, r.top + r.height / 2)));
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(hit === e || e.contains(hit))) continue;
        if (n++ < nth) continue;
        return { x, y, w: (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 50) };
      }
      return null;
    },
    /** The cards up: each ornate veil by its id and heading. */
    cards: () => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(shown).map((v) => `${v.id || 'card'}:${(v.querySelector('.omTitle, h2, h3')?.textContent ?? '').trim().slice(0, 30)}`),
    /** What is under a point, for "the instant it changes". */
    sig(x, y) {
      const e = document.elementFromPoint(x, y);
      const b = e?.closest('button, .omChoice, [role="button"]') ?? e;
      return [tw.cards().join(','), b ? `${b.tagName}#${b.id}.${String(b.className).slice(0, 60)}|${b.disabled ? 'off' : 'on'}|${(b.textContent ?? '').trim().slice(0, 40)}` : 'none', document.body.className, window.__game?.b?.phase, window.__game?.homeUp].join(' ~ ');
    },
    /** Resolves when what is under the point changes from `was` (or after `max` ms). */
    changed: (x, y, was, max) => new Promise((done) => {
      const t0 = performance.now();
      const tick = () => {
        if (tw.sig(x, y) !== was) return done(true);
        if (performance.now() - t0 > max) return done(false);
        setTimeout(tick, 4);
      };
      tick();
    }),
    /** The keep and the run as they stand in memory and in the store (times of day made one word: two pages are opened seconds apart). */
    state() {
      const g = window.__game;
      const clean = (x) => JSON.parse(JSON.stringify(x ?? null), (k, v) => (typeof v === 'number' && v > 1.5e12 ? 'T' : v));
      const r = g.run;
      const rune = (x) => `${x.kind}${x.lv ?? ''}`;
      const saved = (() => { try { return clean(JSON.parse(localStorage.getItem('legends.meta') ?? 'null')); } catch { return 'unreadable'; } })();
      return {
        meta: clean(g.meta),
        saved,
        run: r && {
          kind: r.mode?.kind, stage: r.stage, gold: r.gold, lives: r.lives ?? null, over: !!r.over,
          roster: (r.roster ?? []).map((h) => `${h.kind}*${h.stars ?? h.grade ?? 1}`).sort().join(','), squad: (r.squad ?? []).length,
          runes: (r.runes?.bag ?? []).map(rune).sort().join(','), worn: JSON.stringify(r.runes?.worn ?? r.runes?.set ?? null), boons: (r.relics ?? r.boons ?? []).join(','),
        },
        where: { home: !!g.homeUp, tab: g.home?.tab ?? null, phase: g.b?.phase ?? null, cards: tw.cards() },
      };
    },
    /** Close the top card by its own way out; true if a card was up. */
    shut(keep = '') {
      const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((v) => shown(v) && !(keep && v.matches(keep)));
      const top = veils[veils.length - 1];
      if (!top) return false;
      const b = [...top.querySelectorAll('button')].find((x) => /^(close|continue|later|ok|done|got it|‹ back|not now|skip)$/i.test((x.textContent ?? '').trim()));
      if (b) b.click();
      else top.dispatchEvent(new Event('omclose'));
      return true;
    },
    faults: [],
    /** The game's loop made the tool's alone (as tools/fix-saves/reloads.mjs does), so a fight is the same fight on every page. */
    arm() { const g = window.__game; g.app.ticker.stop(); g.app.ticker.start = () => {}; g.watchLoop = () => {}; },
    step(ms) { const g = window.__game; for (let t = 0; t < ms; t += 33) { try { g.frame(33, 33); } catch (e) { if (tw.faults.length < 5) tw.faults.push(String(e?.stack ?? e).slice(0, 300)); } } },
    until(what, max = 240000) {
      const g = window.__game;
      const ended = () => g.b.phase === 'won' || g.b.phase === 'lost';
      const ok = () => (what === 'ended' ? ended() : what === 'settled' ? ended() && g.settled : false);
      let t = 0;
      for (; !ok() && t < max; t += 33) tw.step(33);
      return ok();
    },
  });
}

/* ------------------------------------------------------------------------------------------------ a page */

const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const QUIET = { 'lotf-tips-off': '1', 'legends.homeTip': '1', 'legends.settings': JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false, speed: 1 }) };

/** A page on a save, the game up and at rest on the camp, with the helpers a scenario uses. */
async function open(save, storage = {}) {
  const p = await phone(browser, base, { save, storage: { ...QUIET, ...storage } });
  await p.page.addInitScript(inPage);
  await p.page.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.page.waitForFunction(() => !!window.__game?.home && !!window.__game?.b, null, { timeout: 120000 });
  await p.wait(700);
  await p.page.evaluate(() => document.getElementById('tipSkip')?.click());
  const t = {
    ...p,
    ev: (fn, arg) => p.page.evaluate(fn, arg),
    pt: (sel, re, nth) => p.page.evaluate(([sel, re, nth]) => window.__tw.pt(sel, re, nth), [sel, re ?? '', nth ?? 0]),
    /** Wait for a button, then give its place. */
    async need(sel, re, ms = 6000) {
      for (const t0 = Date.now(); Date.now() - t0 < ms; ) { const at = await t.pt(sel, re); if (at) return at; await p.wait(120); }
      throw new Error(`no "${sel}"${re ? ` /${re}/` : ''} on the screen (cards: ${await t.ev(() => window.__tw.cards().join(', '))})`);
    },
    /** A patient press of a button (a DOM click: the way there, not what is tested). */
    async click(sel, re, ms) { await t.need(sel, re, ms); await p.page.evaluate(([sel, re]) => { const rx = re ? new RegExp(re, 'i') : null; [...document.querySelectorAll(sel)].find((e) => window.__tw.shown(e) && !e.disabled && (!rx || rx.test((e.getAttribute('aria-label') ?? '') + ' ' + (e.textContent ?? ''))))?.click(); }, [sel, re ?? '']); },
    /** Close the cards up until the screen has been clear for two looks. */
    async shut(tries = 12, keep = '') { for (let quiet = 0, i = 0; quiet < 2 && i < tries; i++) { const up = await p.page.evaluate((keep) => window.__tw.shut(keep), keep); quiet = up ? 0 : quiet + 1; await p.wait(up ? 450 : 200); } },
    state: () => p.page.evaluate(() => window.__tw.state()),
  };
  await t.shut();
  return t;
}

/* ------------------------------------------------------------------------------------------------ the saves */

const day = (() => { const now = new Date(Date.now() - 7 * 3600e3); return now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate(); })();
const rich = (more = {}) => ({ ...SAVES.rich(), ...more });

/* ------------------------------------------------------------------------------------------------ ways to a button */

const tab = (name) => async (t) => { await t.ev((name) => window.__game.home.show(name), name); await t.wait(1300); await t.shut(6); };
/** An army run begun on a fixed seed and wave with gold to spend; the deploy up. */
const beginRun = (o = {}) => async (t) => {
  await t.ev((o) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: o.seed ?? 4242, mode: { kind: 'army', army: o.army ?? 'orcs' }, stage: o.stage ?? 1, gold: o.gold ?? 600 });
    g.home.go(() => g.startRun(r));
  }, o);
  await t.wait(900);
  await t.shut(6);
};
const hire = (n) => async (t) => { for (let i = 0; i < n; i++) { await t.ev(() => document.getElementById('summon')?.click()); await t.wait(60); } await t.wait(300); };

/* ------------------------------------------------------------------------------------------------ the buttons */

/** Each button: `save`, the way `to` it, where it is (`at`), the other live button a second finger lands on (`other`), and `twice`: why a
 *  second press is the player's own to make (TWICE passes), or nothing (TWICE fails). `rest`: how the screen is brought to rest. */
const BUTTONS = [];
const add = (b) => BUTTONS.push(b);
const NOT_COVERED = [];

const CLOSE = (t) => t.pt('.omVeil .omBack');
add({ name: 'send-1', what: 'Rookery: Send 1 raven', save: rich, to: tab('recruit'), at: (t) => t.pt('#home button', '^\\s*Send 1 raven'), other: (t) => t.pt('#home button', 'Send 10 ravens') });
add({ name: 'send-10', what: 'Rookery: Send 10 ravens', save: rich, to: tab('recruit'), at: (t) => t.pt('#home button', 'Send 10 ravens'), other: (t) => t.pt('#home button', '^\\s*Send 1 raven') });
add({ name: 'send-again', what: 'Rookery: Send 1 raven on the returned ravens\' page', save: rich, to: async (t) => { await tab('recruit')(t); await t.click('#home button', '^\\s*Send 1 raven'); await t.wait(600); await t.click('button', '^skip').catch(() => {}); await t.need('#gacha button', '^\\s*Send 1 raven', 30000); await t.wait(600); }, at: (t) => t.pt('#gacha button', '^\\s*Send 1 raven'), other: (t) => t.pt('#gacha button', '^\\s*Continue') });

/** The Castle map: a plot's place on the screen (the walkers stepped aside, as tools/keep-map does, so the tap lands on the plot). */
const plot = (id) => (t) => t.ev((id) => { const m = window.__game.home.castle.map; for (const w of m.walkers ?? []) w.alpha = 0; const c = document.querySelector('.kmCanvas').getBoundingClientRect(); const [x, y] = m.plotOnScreen(id); return { x: Math.round(c.left + x), y: Math.round(c.top + y), w: `plot ${id}` }; }, id);
const castle = tab('castle');
const toBuild = async (t) => { await castle(t); await t.fingers.tap(await plot('NE2')(t)); await t.click('#castleBuild [data-site="hall"]'); await t.need('#castleCard .omPrimary'); await t.wait(500); };
add({ name: 'plot', what: 'Castle: an open plot\'s "+" (its list)', save: rich, quiet: true, to: castle, at: plot('NE2'), other: plot('NW2') });
add({ name: 'build-pick', what: 'Castle: a building in a plot\'s list (its card)', save: rich, quiet: true, to: async (t) => { await castle(t); await t.fingers.tap(await plot('NE2')(t)); await t.need('#castleBuild [data-site="hall"]'); await t.wait(700); }, at: (t) => t.pt('#castleBuild [data-site="hall"]'), other: (t) => t.pt('#castleBuild [data-site]:not([data-site="hall"])') });
add({ name: 'build', what: 'Castle: Build on a plot', save: rich, to: toBuild, at: (t) => t.pt('#castleCard .omPrimary'), other: CLOSE });
add({ name: 'upgrade', what: 'Castle: Upgrade a building', save: rich, to: async (t) => { await castle(t); await t.fingers.tap(await plot('NE1')(t)); await t.need('#castleCard .omPrimary', 'upgrade'); await t.wait(500); }, at: (t) => t.pt('#castleCard .omPrimary', 'upgrade'), other: CLOSE });

const stall = (tabName, ware) => async (t) => { await castle(t); await t.click('.crShop'); await t.click('.hsTab', tabName); await t.wait(400); await t.click('.hsWare', ware); await t.need('.hsBuy'); await t.wait(500); };
add({ name: 'shop-buy', what: 'Hester\'s stall: Buy (a ware with several left)', save: rich, to: stall('Tomes', 'Bandage Roll'), at: (t) => t.pt('.hsBuy'), other: CLOSE });
add({ name: 'shop-last', what: 'Hester\'s stall: Buy (the last one of a ware)', save: rich, to: stall('Books', 'Shieldwall Drill'), at: (t) => t.pt('.hsBuy'), other: CLOSE });
add({ name: 'raven-shop', what: 'Rookery: the chest shop\'s Buy (ravens for crowns)', save: rich, to: async (t) => { await tab('recruit')(t); await t.click('.hlShop'); await t.wait(900); await t.click('.hsWare:not(.locked)'); await t.need('.hsBuy'); await t.wait(500); }, at: (t) => t.pt('.hsBuy'), other: CLOSE });

add({ name: 'chest', what: 'Camp: a chest opened from the stash', save: rich, to: async () => {}, at: (t) => t.pt('.csChest'), other: (t) => t.pt('.csAll') });
add({ name: 'chest-all', what: 'Camp: Open all chests', save: rich, to: async () => {}, at: (t) => t.pt('.csAll'), other: (t) => t.pt('.csChest') });
add({ name: 'chest-daily', what: 'Camp: the daily chest', save: () => rich({ stash: [{ army: 'orcs', at: 10, tier: 0, seed: 4321, daily: day }] }), to: async () => {}, at: (t) => t.pt('.csChest') });

add({ name: 'quest-claim', what: 'Quest board: Claim reward', save: () => SAVES.mid(), to: async (t) => { await t.ev(() => window.__game.home.openQuests('board')); await t.click('.qbPaper.s-complete'); await t.need('#questBoard .omPrimary', 'claim'); await t.wait(700); }, at: (t) => t.pt('#questBoard .omPrimary', 'claim'), other: CLOSE });
const achSave = () => rich({ achievements: ['firstWin', 'perfect', 'stage10', 'level10'], claimed: [] });
const toAch = async (t) => { await t.click('#hmTrophy'); await t.need('#hmSub button', 'claim'); await t.wait(600); };
add({ name: 'ach-claim', what: 'Achievements: Claim', save: achSave, to: toAch, at: (t) => t.pt('#hmSub button', '^\\s*Claim(?! all)'), other: (t) => t.pt('#hmSub button', 'Claim all'), twice: 'the next achievement moves up under the finger; a second Claim claims that one, which is the player\'s to claim anyway' });
add({ name: 'ach-claim-all', what: 'Achievements: Claim all', save: achSave, to: toAch, at: (t) => t.pt('#hmSub button', 'Claim all'), other: (t) => t.pt('#hmSub button', '^\\s*Claim(?! all)') });
const ALL = [...readFileSync('src/sim/units.ts', 'utf8').matchAll(/^  ([a-z][A-Za-z]+): \{/gm)].map((m) => m[1]);
add({ name: 'hall-claim', what: 'Hall of Heroes: a set\'s Claim', save: () => { const s = rich(); const own = [...new Set([...s.unlocked, ...ALL.filter((k) => s.xp && true)])]; return { ...s, unlocked: own }; }, to: async (t) => { await t.ev(() => window.__game.home.openHall()); await t.need('.hallClaim'); await t.wait(600); }, at: (t) => t.pt('.hallClaim'), other: (t) => t.pt('.hallClaim', '', 1), twice: 'the next set moves up under the finger; a second Claim claims that one' });

const rankSave = () => { const s = rich(); return { ...s, ranked: { ...s.ranked, knight: 1, wizard: 1 }, shards: { ...s.shards, knight: 60, wizard: 60 } }; };
add({ name: 'rank-up', what: 'Heroes: Rank up (a hero\'s rank-up card)', save: rankSave, to: async (t) => { await tab('heroes')(t); await t.ev(() => window.__game.home.tavern.hooks.onRise('knight')); await t.need('#rankUp .omPrimary'); await t.wait(700); }, at: (t) => t.pt('#rankUp .omPrimary'), other: CLOSE });
const toTalents = async (t) => { await tab('heroes')(t); await t.ev(() => window.__game.home.openSheet('cleric', 'talents')); await t.need('.tAuto'); await t.wait(700); };
add({ name: 'talent', what: 'Heroes: a talent taken', save: rich, to: toTalents, at: (t) => t.pt('.tNode.available'), other: (t) => t.pt('.tNode.available', '', 1), twice: 'a talent takes several points; a second tap on it spends the next point, as its count shows' });
add({ name: 'talent-auto', what: 'Heroes: Auto talents', save: rich, to: toTalents, at: (t) => t.pt('.tAuto'), other: (t) => t.pt('.tNode.available') });
add({ name: 'spell-rank', what: 'Spells: Rank up on the king\'s tree', save: rich, to: async (t) => { await tab('spells')(t); await t.click('.kgNode.kgLearnt'); await t.need('button', '^\\s*Rank up'); await t.wait(600); }, at: (t) => t.pt('button', '^\\s*Rank up'), other: (t) => t.pt('.kgRespec'), twice: 'the card stays up with the next rank and its price; a second Rank up is the player\'s' });

/* (the deploy) */
const deployRun = (hires, o) => async (t) => { await beginRun(o)(t); await hire(hires)(t); };
add({ name: 'hire', what: 'Deploy: Hire', save: rich, to: beginRun({ gold: 600 }), at: (t) => t.pt('#summon'), other: (t) => t.pt('#auto'), twice: 'Hire pressed twice hires twice: the price and the gold are on the button' });
add({ name: 'merge-all', what: 'Deploy: Auto merge', save: rich, to: deployRun(9, { gold: 2000 }), at: (t) => t.pt('#mergeAll'), other: (t) => t.pt('#summon') });
add({ name: 'merge-tap', what: 'Deploy: a merge by tap (the rising star on a bench card)', save: rich, to: deployRun(9, { gold: 2000 }), at: (t) => t.pt('#bench .mergeBadge'), other: (t) => t.pt('#bench .mergeBadge', '', 2), twice: 'another pair was ready and its badge under the finger' });
/** A bench card picked (a tap on it), so its Recycle shows: `two` a hero of two stars, which asks "Sure?" first. */
const pickCard = (two) => async (t) => {
  await deployRun(9, { gold: 2000 })(t);
  if (two) { await t.click('#mergeAll'); await t.wait(1800); }
  const at = await t.ev((two) => { const g = window.__game; const h = g.run.roster.find((h) => (two ? h.grade === 2 : h.grade === 1)); const c = h && document.querySelector(`#bench .card[data-id="${h.id}"]`); if (!c) return null; c.scrollIntoView({ inline: 'center', block: 'nearest' }); const r = c.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height * 0.4) }; }, two);
  if (!at) throw new Error('no such hero on the bench');
  await t.fingers.tap(at);
  await t.need('#bench .card.chosen .recycle');
  await t.wait(500);
};
/** The road's pick of three Boons up, over the deploy after a stretch's mid-boss, one of its cards read (`took`). */
const boonPick = (took) => async (t) => {
  await t.ev(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'road', leg: 1, from: 0 }, stage: 6, gold: 600, relics: [], boons: ['cinderCollar', 'stormRing', 'mossBell'] });
    g.home.go(() => g.startRun(r));
  });
  await t.wait(1200);
  await t.ev(() => { if (!document.querySelector('#roadBoons')) window.__game.offerBoonsWhenClear(); });
  await t.need('#roadBoons .rbCard', '', 15000);
  await t.wait(1600);
  if (took) { await t.fingers.tap(await t.need('#roadBoons .rbCard', '', 3000)); await t.wait(700); }
};
const roadRest = async (t) => { await t.wait(4200); };
add({ name: 'boon-card', what: 'The road: a Boon tapped to read it', save: rich, quiet: true, to: boonPick(false), at: (t) => t.pt('#roadBoons .rbCard'), other: (t) => t.pt('#roadBoons .rbCard', '', 1), rest: async (t) => { await t.wait(1500); } });
add({ name: 'boon-take', what: 'The road: Take, on the Boon read', save: rich, to: boonPick(true), at: (t) => t.pt('#roadBoons .omPrimary'), other: (t) => t.pt('#roadBoons .rbCard', '', 2), rest: roadRest });
add({ name: 'boon-skip', what: 'The road: Skip, with a Boon read (it asks first)', save: rich, quiet: true, to: boonPick(true), at: (t) => t.pt('#roadBoons .omBack'), other: (t) => t.pt('#roadBoons .rbCard', '', 2), rest: roadRest });
/** Runes to merge in the bag: four of one kind and two of another, all of level one. */
const runesRun = async (t) => {
  await t.ev(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 1, gold: 600, runes: { bag: [1, 2, 3, 4, 5, 6].map((id) => ({ id, kind: id < 5 ? 'gale' : 'arcana', lv: 1 })), worn: {}, next: 7 } });
    g.home.go(() => g.startRun(r));
  });
  await t.wait(1200);
  await t.shut(6);
};
add({ name: 'rune-merge-all', what: 'Deploy: Auto merge with twin runes over the bar', save: rich, to: runesRun, at: (t) => t.pt('#mergeAll'), other: (t) => t.pt('#summon'), bothOk: 'two buttons, two fingers: a merge and a hire' });

add({ name: 'recycle', what: 'Deploy: Recycle (a one-star hero)', save: rich, to: pickCard(false), at: (t) => t.pt('#bench .card.chosen .recycle'), other: (t) => t.pt('#summon') });
add({ name: 'recycle-sure', what: 'Deploy: Recycle (a two-star hero, which asks "Sure?")', save: rich, quiet: true, to: pickCard(true), at: (t) => t.pt('#bench .card.chosen .recycle'), other: (t) => t.pt('#summon') });
add({ name: 'auto-place', what: 'Deploy: Auto (place)', save: rich, quiet: true, to: deployRun(4, { gold: 600 }), at: (t) => t.pt('#auto'), other: (t) => t.pt('#fight') });
/** A fight begun: the clock's pace against the wall's is noted (a fight started twice runs double). */
const pace = async (t, notes) => {
  const a = await t.ev(() => ({ t: window.__game.b.t, phase: window.__game.b.phase, at: performance.now() }));
  await t.wait(1500);
  const b = await t.ev(() => ({ t: window.__game.b.t, phase: window.__game.b.phase, at: performance.now(), speed: window.__game.speed }));
  if (a.phase === 'fight' && b.phase === 'fight') { const r = (b.t - a.t) / (b.at - a.at) / (b.speed || 1); if (r > 1.5) notes.push(`fault: the fight's clock runs at ${r.toFixed(2)} times the wall's`); }
  await t.ev(() => window.__tw.arm());
};
add({ name: 'fight', what: 'Deploy: Fight!', save: rich, to: async (t) => { await deployRun(4, { gold: 600 })(t); await t.ev(() => window.__game.autoArrange(true)); await t.wait(500); await t.ev(() => document.getElementById('bossCard')?.click()); }, at: (t) => t.pt('#fight'), other: (t) => t.pt('#summon'), after: pace, rest: async (t) => { await t.wait(300); }, extra: (t) => t.ev(() => ({ phase: window.__game.b.phase, heroes: window.__game.b.units.filter((u) => u.side === 'hero').length })) });
/** A wave won on the stepped clock (its foes at a touch of death as it begins), its card up with Next. */
const wonWave = (o) => async (t) => {
  await deployRun(4, { gold: 600, ...o })(t);
  await t.ev((o) => { const g = window.__game; window.__tw.arm(); g.placed.clear(); g.newBattle(); g.autoArrange(true); window.__tw.step(400); if (g.intro) window.__tw.step(12500); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); if (o.lose) { if (g.b.lives) g.b.lives.left = 0; for (const u of g.b.units) { if (u.side === 'hero') { u.hp = 1; u.power = 1e-6; } else u.power = 1e5; } } else for (const u of g.b.units) if (u.side === 'foe') u.hp = 1; }, o);
  let ended = false;
  for (let i = 0; i < 60 && !ended; i++) ended = await t.ev((lose) => { const g = window.__game; if (!lose) for (const u of g.b.units) if (u.side === 'foe' && u.hp > 1) u.hp = 1; return window.__tw.until('settled', 3000); }, !!o.lose);
  if (!ended) throw new Error('the wave did not end');
  // (the card as it first shows: the short card over the march, a tap on which goes on, or a full card with Next)
  for (let i = 0; i < 200; i++) { if (await t.ev(() => { const r = document.getElementById('result'); if (r && window.__tw.shown(r)) return true; window.__tw.step(100); return false; })) break; }
  await t.ev((lose) => { if (!lose) return; }, o.lose);
  await t.wait(350);
};
/** After a wave's card: stepped on to the next deploy (or the camp), cards closed. */
const toDeploy = async (t) => {
  for (let i = 0; i < 50; i++) {
    const s = await t.ev(() => { const g = window.__game; const vis = (id) => { const e = document.getElementById(id); return !!e && window.__tw.shown(e); }; window.__tw.step(400); return { home: !!g.homeUp, phase: g.b.phase, result: vis('result'), recap: vis('recap'), passing: !!g.passing, cards: window.__tw.cards().length }; });
    if (s.home || (s.phase === 'deploy' && !s.result && !s.recap && !s.cards)) break;
    if (s.passing) await t.ev(() => window.__game.passOn());
    else if (s.cards) await t.ev(() => window.__tw.shut('#roadBoons'));
    await t.wait(200);
  }
  await t.wait(300);
};
const card = (t) => t.ev(() => { const n = window.__tw.pt('#next'); if (n) return n; const r = document.getElementById('result'); if (!r || !window.__tw.shown(r)) return null; const b = (r.querySelector('#banner') ?? r).getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), w: 'the wave\'s card' }; });
add({ name: 'wave-card', what: 'A wave\'s card between two waves: tapped to go on', save: rich, to: wonWave({ stage: 2 }), at: card, rest: toDeploy });
add({ name: 'wave-card-7', what: 'A wave\'s card between two waves (wave 7, gold in hand: what lies under the finger on the next deploy)', save: rich, to: wonWave({ stage: 7, gold: 900 }), at: card, rest: toDeploy });
add({ name: 'next-won', what: 'An army\'s last wave won: Next', save: rich, to: wonWave({ stage: 15 }), at: card, rest: toDeploy });
add({ name: 'next-lost', what: 'A run lost: Next (to its recap)', save: rich, to: wonWave({ stage: 3, lose: true }), at: card, rest: async (t) => { await toDeploy(t); for (let i = 0; i < 6; i++) { await t.ev(() => { window.__tw.step(300); document.querySelector('#recap .rcFoot button')?.click(); }); await t.wait(300); } await t.shut(8); } });
add({ name: 'march', what: 'War Council: March to battle', save: rich, to: async (t) => { await t.ev(() => window.__game.home.go(() => window.__game.home.hooks.onArmy('orcs', 0))); await t.need('#ptGo'); await t.wait(1200); }, at: (t) => t.pt('#ptGo'), rest: async (t) => { await t.wait(3000); await t.shut(6); }, extra: (t) => t.ev(() => ({ begun: window.__game.meta.runsBegun ?? 0, phase: window.__game.b.phase, seedSame: true })) });

NOT_COVERED.push(['merge-drag', 'a merge by dragging one hero onto its twin, and a rune dragged onto its twin: a drag is one finger held, not a button; tools/fix-fingers/player.mjs drags']);

/* ------------------------------------------------------------------------------------------------ pressing and judging */

/** Bring the screen to rest: shows skipped, cards closed by their own way out, until nothing has moved for a while. */
async function rest(t, sc) {
  if (sc.rest) return sc.rest(t);
  let last = '';
  let same = 0;
  for (let i = 0; i < 40 && same < 3; i++) {
    await t.wait(450);
    await t.ev(() => {
      // (a show's own Skip; an arrival's tap; then the top card's way out)
      const skip = [...document.querySelectorAll('button')].find((b) => window.__tw.shown(b) && /^(skip|skip ›|tap to continue)$/i.test((b.textContent ?? '').trim()));
      if (skip) return void skip.click();
      const on = [...document.querySelectorAll('.chestShow button, #gacha button, .rvCard button, .unlock button, #kingMoment button')].find((b) => window.__tw.shown(b) && !b.disabled && /^(continue|close|ok|done|take|collect|claim)/i.test((b.textContent ?? '').trim()));
      if (on) return void on.click();
      for (const e of document.querySelectorAll('.earnedArrival, #revealHost > *')) if (window.__tw.shown(e)) return void e.click();
      window.__tw.shut();
    });
    const l = await t.look();
    const s = await t.state();
    const now = JSON.stringify([s.meta, s.run, s.where, l.cine]);
    const busy = l.cine.length > 0 || (await t.ev(() => [...document.querySelectorAll('.chestShow, .rvCard, .unlock, #gacha, #kingMoment, #recap')].some((e) => window.__tw.shown(e))));
    same = now === last && !busy ? same + 1 : 0;
    last = now;
  }
}

/** One page: the way to the button, the press of a kind, the rest; what the keep and the run hold after, and what broke on the way. */
async function trial(sc, kind) {
  const t = await open(typeof sc.save === 'function' ? sc.save() : sc.save, sc.storage);
  const notes = [];
  try {
    await sc.to(t);
    const at = await (async () => { for (let i = 0; i < 30; i++) { const a = await sc.at(t); if (a) return a; await t.wait(150); } return null; })();
    if (!at) throw new Error(`the button is not on the screen (cards: ${await t.ev(() => window.__tw.cards().join(', '))})`);
    const before = await t.state();
    await t.look();
    // (what is seen while the press plays out: a card up twice, a fault)
    let watching = true;
    const seen = new Set();
    const watch = (async () => { while (watching) { const c = await t.ev(() => window.__tw.cards()).catch(() => []); for (const x of c) if (c.indexOf(x) !== c.lastIndexOf(x)) seen.add(`the card "${x}" up twice`); await t.wait(60); } })();
    const f = t.fingers;
    let pressed = at.w;
    if (kind === 'once') await f.tap(at);
    else if (kind === 'none') pressed = '';
    else if (/^d\d+$/.test(kind)) await f.double(at, Number(kind.slice(1)));
    else if (kind === 'twice') {
      await f.tap(at);
      await rest(t, sc);
      if (sc.back) await sc.back(t);
      const again = await sc.at(t);
      if (again) { await f.tap(again); pressed += ' + again'; } else pressed += ' (gone after one press)';
    } else if (kind === 'two' || kind === 'roll' || kind === 'other' || kind === 'both') {
      const o = sc.other ? await sc.other(t) : null;
      if (!o) throw new Error('no other live button for the second finger');
      pressed += ` + "${o.w}"`;
      if (kind === 'two') await f.two(at, o, 8);
      else if (kind === 'roll') { await f.tap(at, 15); await t.wait(20); await f.tap(o, 15); }
      else if (kind === 'other') await f.tap(o);
      else { await f.tap(at); await rest(t, sc); if (sc.back) await sc.back(t); const o2 = await sc.other(t); if (o2) await f.tap(o2); }
    } else if (kind === 'close') {
      // (pressed; pressed again the instant what is under the finger changes; and once more at the change after that)
      let sig = await t.ev(([x, y]) => window.__tw.sig(x, y), [at.x, at.y]);
      await f.tap(at, 15);
      for (let i = 0; i < 2; i++) {
        const moved = await t.ev(([x, y, was]) => window.__tw.changed(x, y, was, 2500), [at.x, at.y, sig]);
        if (!moved) { if (!i) notes.push('nothing under the finger changed after the press'); break; }
        await f.tap(at, 15);
        sig = await t.ev(([x, y]) => window.__tw.sig(x, y), [at.x, at.y]);
      }
    } else throw new Error(`no such press: ${kind}`);
    await t.wait(900);
    if (sc.after) await sc.after(t, notes);
    await rest(t, sc);
    watching = false;
    await watch;
    const l = await t.look();
    const faults = [...l.errors, ...(await t.ev(() => window.__tw.faults.splice(0)))];
    for (const e of faults) notes.push(`fault: ${e.slice(0, 220)}`);
    for (const s of seen) notes.push(s);
    const targets = await t.targets();
    const board = !l.homeUp && (l.phase === 'deploy' || l.phase === 'fight');
    if (!targets.length && !board) notes.push('a screen with nothing to tap');
    const state = await t.state();
    if (JSON.stringify(state.meta) !== JSON.stringify(state.saved)) {
      await t.wait(1500);
      const s2 = await t.state();
      const d = diff(s2.saved, s2.meta);
      if (d.length) notes.push(`the keep in memory is not the keep saved: ${d.slice(0, 3).join('; ')}`);
    }
    if (notes.length || VERBOSE) await t.page.screenshot({ path: `${OUT}/${sc.name}-${kind}.png` }).catch(() => {});
    return { before, state, notes, pressed, extra: sc.extra ? await sc.extra(t) : null };
  } finally {
    await t.context.close().catch(() => {});
  }
}

/** The fields of a keep that only say what the page has shown, never what it holds. */
const LOOKS = [/^seen\b/, /^armySeen/, /^entrances/, /^films/, /^diag/, /^firstSteps/, /^runeMet/, /^told\b/];
function diff(a, b, path = '', out = []) {
  if (out.length > 30) return out;
  const none = (x) => x === undefined || x === null || x === 0 || x === false || x === '' || (typeof x === 'object' && Object.keys(x).length === 0);
  if (a === b || (none(a) && none(b))) return out;
  const obj = (x) => x !== null && typeof x === 'object';
  if (obj(a) && obj(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path ? `${path}.${k}` : k, out); return out; }
  if (LOOKS.some((r) => r.test(path))) return out;
  out.push(`${path}: ${JSON.stringify(a)?.slice(0, 80)} -> ${JSON.stringify(b)?.slice(0, 80)}`);
  return out;
}
const held = (r) => ({ meta: r.state.meta, run: r.state.run, extra: r.extra });
const beforeOf = (r) => ({ meta: r.before.meta, run: r.before.run, extra: r.extra });
const same = (a, b) => diff(a, b).length === 0;
const wallet = (s) => { const m = s.meta; const sum = (o) => Object.values(o ?? {}).reduce((n, x) => n + (typeof x === 'number' ? x : 0), 0); return `crowns ${m.crowns} ravens ${m.stones} shards ${sum(m.shards)}+${sum(m.unlock)} heroes ${m.unlocked.length} castle ${sum(m.castle)} stash ${m.stash?.length ?? 0} king ${m.king?.xp ?? 0}${s.run ? ` | run gold ${s.run.gold} roster ${s.run.roster || '-'} runes ${s.run.runes || '-'} lives ${s.run.lives} stage ${s.run.stage}` : ''}`; };

const lines = [];
let failed = 0;
const say = (verdict, sc, kind, words) => { const line = `${verdict.padEnd(5)} ${sc.name.padEnd(18)} ${kind.padEnd(6)} ${words}`; lines.push(line); console.log(line); if (verdict === 'FAIL') failed++; };

async function judge(sc) {
  const ctl = {};
  const control = async (k) => (ctl[k] ??= await trial(sc, k).catch((e) => ({ error: String(e.message ?? e).split('\n')[0] })));
  const once = await control('once');
  if (once.error) return say('SKIP', sc, 'once', `not covered: ${once.error}`);
  if (same(held(once), beforeOf(once)) && !sc.quiet) say('NOTE', sc, 'once', `one press changes nothing in the keep or the run (${once.pressed}); the control proves little`);
  if (once.notes.length) say(once.notes.some((n) => /fault|twice|nothing to tap/.test(n)) ? 'FAIL' : 'NOTE', sc, 'once', `a single press: ${once.notes.join('; ')}`);
  if (VERBOSE) console.log(`      once: ${wallet(once.before)}  ->  ${wallet(once.state)}   [${once.pressed}]`);
  for (const kind of KINDS) {
    if ((kind === 'two' || kind === 'roll') && !sc.other) { say('SKIP', sc, kind, 'not covered: no other live button beside it'); continue; }
    let r;
    try { r = await trial(sc, kind); } catch (e) { say('SKIP', sc, kind, `not covered: ${String(e.message ?? e).split('\n')[0]}`); continue; }
    const broke = r.notes.filter((n) => /fault|up twice|nothing to tap|not the keep saved/.test(n));
    const soft = r.notes.filter((n) => !broke.includes(n));
    let verdict = 'PASS';
    let words = `as one press (${r.pressed})`;
    if (!same(held(once), held(r))) {
      const twice = await control('twice');
      const d = diff(held(once), held(r)).slice(0, 6).join('; ');
      if (kind === 'two' || kind === 'roll') {
        const other = await control('other');
        const both = await control('both');
        if (same(beforeOf(r), held(r))) words = `neither button answered (${r.pressed})`;
        else if (!other.error && same(held(other), held(r))) words = `only the other button answered (${r.pressed})`;
        else if (!both.error && same(held(both), held(r))) { verdict = sc.bothOk ? 'PASS' : 'FAIL'; words = `BOTH buttons answered, as one press of each would (${r.pressed})${sc.bothOk ? `: ${sc.bothOk}` : ''}; against one press: ${d}`; }
        else if (!twice.error && same(held(twice), held(r))) { verdict = sc.twice ? 'PASS' : 'FAIL'; words = `TWICE (${r.pressed}); against one press: ${d}`; }
        else { verdict = 'FAIL'; words = `neither one press, nor the other, nor both (${r.pressed}): ${d}`; }
      } else if (!twice.error && same(held(twice), held(r))) {
        verdict = sc.twice ? 'PASS' : 'FAIL';
        words = `TWICE: done twice, as two patient presses would${sc.twice ? ` (${sc.twice})` : ''}; against one press: ${d}`;
      } else {
        verdict = 'FAIL';
        words = `neither once nor twice: ${d}${twice.error ? '' : ` || against two patient presses: ${diff(held(twice), held(r)).slice(0, 4).join('; ')}`}`;
      }
      if (verdict === 'FAIL' || VERBOSE) words += `\n        before  ${wallet(r.before)}\n        control ${wallet(once.state)}\n        this    ${wallet(r.state)}`;
    }
    if (broke.length) { verdict = 'FAIL'; words += ` || ${broke.join('; ')}`; }
    if (soft.length) words += ` (${soft.join('; ')})`;
    if (r.state.where && once.state.where && JSON.stringify(r.state.where) !== JSON.stringify(once.state.where)) words += ` [left on another screen: ${JSON.stringify(r.state.where)} for ${JSON.stringify(once.state.where)}]`;
    say(verdict, sc, kind, words);
  }
}

if (args.includes('--list')) { for (const b of BUTTONS) console.log(`${b.name.padEnd(18)} ${b.what}`); process.exit(0); }
const todoP = BUTTONS.filter((b) => !ONLY.length || ONLY.includes(b.name));
if (PROBE) {
  for (const sc of todoP) {
    const t = await open(typeof sc.save === 'function' ? sc.save() : sc.save, sc.storage);
    try { await sc.to(t); const s = await t.state(); console.log(sc.name, 'at', JSON.stringify(await sc.at(t)), 'other', JSON.stringify(sc.other ? await sc.other(t) : null), JSON.stringify(s.where), wallet(s)); if (VERBOSE) console.log((await t.targets()).map((x) => `   ${x.x},${x.y} #${x.id} .${x.cls} "${x.w}"`).join('\n')); await t.page.screenshot({ path: `${OUT}/probe-${sc.name}.png` }); }
    catch (e) { console.log(sc.name, 'PROBE FAILED', String(e.message ?? e).split('\n')[0]); await t.page.screenshot({ path: `${OUT}/probe-${sc.name}.png` }).catch(() => {}); }
    await t.context.close();
  }
  await browser.close(); server.close(); process.exit(0);
}
const todo = BUTTONS.filter((b) => !ONLY.length || ONLY.includes(b.name));
for (const sc of todo) {
  try { await judge(sc); } catch (e) { say('SKIP', sc, '-', `not covered: the tool failed: ${String(e.message ?? e).split('\n')[0]}`); }
}
if (!ONLY.length) for (const [name, why] of NOT_COVERED) console.log(`SKIP  ${name.padEnd(18)} not covered: ${why}`);
writeFileSync(`${OUT}/report${ONLY.length ? `-${ONLY.join('+')}` : ''}.txt`, lines.join('\n') + '\n');
console.log(`\n${lines.filter((l) => l.startsWith('PASS')).length} pass, ${failed} fail, ${lines.filter((l) => l.startsWith('SKIP')).length} not covered`);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
