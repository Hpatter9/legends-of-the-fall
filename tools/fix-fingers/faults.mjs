// FIX-FINGERS (docs/notes/fix-fingers.md): the page's half of each fault fixed: the few steps that made it happen, played on the built game.
//
//   npm run web && node tools/fix-fingers/faults.mjs [--only name] [--size 360]      (ROOT=<folder> for another build)
import { serve, launch, phone, SAVES } from './lib.mjs';
import { ready } from '../fix-saves/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', '');
const W = Number(opt('--size', '393'));
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
let bad = 0;

const at = (p, sel) => p.page.evaluate((s) => {
  const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0 && getComputedStyle(x).display !== 'none' && getComputedStyle(x).visibility !== 'hidden');
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, sel);
const need = async (p, sel, ms = 15000) => { await p.page.waitForSelector(sel, { state: 'visible', timeout: ms }); return at(p, sel); };
/** An army run at wave 1 with heroes hired and set out; `go`: its fight begun. */
async function run(p, go, runes = false, place = true) {
  await p.page.evaluate((runes) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 1001, mode: { kind: 'army', army: 'orcs' }, stage: 1, gold: 400 });
    if (runes && r.runes) r.runes.bag = [{ id: 900, kind: 'gale', lv: 1 }, { id: 901, kind: 'arcana', lv: 1 }];
    g.home.go(() => g.startRun(r));
  }, runes);
  await p.wait(1200);
  await p.page.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('summon').click(); });
  if (place) await p.page.evaluate(() => window.__game.autoArrange(true));
  await p.wait(400);
  if (!go) return;
  await p.page.evaluate(() => document.getElementById('fight').click());
  await p.page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 0, null, { timeout: 60000 });
}

/** Back until `there` holds (a tip or a card up first is closed by the first press); each press's answer is kept. */
async function backTo(p, there, name) {
  const did = [];
  for (let i = 0; i < 5; i++) {
    did.push(await p.page.evaluate(() => window.__phoneBack()));
    await p.wait(900);
    if (await p.page.evaluate(there)) return did;
  }
  throw new Error(`Back never reached ${name}: ${did.join(', ')}`);
}

/** The road's pick of three Boons up over the deploy after a stretch's mid-boss; or why it is not. */
async function boonPick(p) {
  await p.page.evaluate(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'road', leg: 1, from: 0 }, stage: 6, gold: 600, relics: [], boons: ['cinderCollar', 'stormRing', 'mossBell'] });
    g.home.go(() => g.startRun(r));
  });
  await p.page.waitForFunction(() => !window.__game.homeUp && document.getElementById('home').hidden && window.__game.b.phase === 'deploy', null, { timeout: 20000 });
  await p.wait(1500);
  await p.page.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('summon').click(); window.__game.autoArrange(true); }); await p.wait(600); await p.page.evaluate(() => { if (!document.querySelector('#roadBoons')) window.__game.offerBoonsWhenClear(); });
  // (a tip or a coach's card up first holds the pick back: closed as a player closes it)
  for (let i = 0; i < 8 && !(await at(p, '#roadBoons .rbCard')); i++) {
    await p.wait(800);
    await p.page.evaluate(() => { for (const v of document.querySelectorAll('.omVeil:not(#roadBoons)')) v.dispatchEvent(new Event('omclose')); document.getElementById('tipSkip')?.click(); });
  }
  if (!(await at(p, '#roadBoons .rbCard'))) return `the pick never came up: ${JSON.stringify(await p.page.evaluate(() => ({ phase: window.__game.b.phase, home: window.__game.homeUp, res: document.getElementById('result').hidden, card: window.__game.cardUp(), boons: window.__game.run.boons, veils: [...document.querySelectorAll('.omVeil, .rvCard, .unlock')].map((v) => v.id || v.className) })))}`;
  await p.wait(1500);
}

const CASES = {
  async 'start-over-bounce'(p) {
    await p.fingers.tap(await need(p, '#hmGear'));
    await p.fingers.tap(await need(p, '.setMenu[data-page="data"]'));
    const b = await need(p, '#settingsBody button.danger');
    let loads = 0;
    p.page.on('load', () => loads++);
    await p.fingers.double(b, 20);
    await p.wait(1500);
    const kept = await p.page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? 'null')?.unlocked?.length ?? 0);
    if (loads || !kept) return 'a bouncing finger wiped the keep';
    const words = await p.page.evaluate(() => document.querySelector('#settingsBody button.danger')?.textContent);
    if (!/sure/i.test(words)) return `the question is not up ("${words}")`;
    // (and meant, it still answers)
    await Promise.all([p.page.waitForNavigation({ timeout: 20000 }), p.fingers.tap(b)]);
  },
  async 'settings-over-fight'(p) {
    await run(p, true);
    await p.page.waitForSelector('.sfNode', { state: 'visible', timeout: 15000 });
    const did = await backTo(p, () => !document.querySelector('#settings').hidden, 'Settings');
    if (did.length > 1) console.log(`  (Back first answered: ${did.slice(0, -1).join(', ')})`);
    if (await at(p, '.sfNode')) return 'the spell nodes show over Settings';
    await p.fingers.back();
    await p.wait(400);
    if (!(await at(p, '.sfNode'))) return 'the spell nodes did not come back once Settings was closed';
  },
  async 'fight-held-by-settings'(p) {
    await run(p, true);
    const t = () => p.page.evaluate(() => window.__game.b.t);
    await backTo(p, () => !document.querySelector('#settings').hidden, 'Settings');
    const a = await t();
    await p.wait(2000);
    if ((await t()) !== a) return `the fight ran on under Settings (${a} to ${await t()})`;
    await p.fingers.back();
    await p.wait(2500);
    if ((await t()) === a) return 'the fight did not run on once Settings was closed';
    // (paused by the player first: it stays paused, the card back)
    await p.fingers.tap(await need(p, '#pause'));
    await p.wait(700);
    await p.fingers.tap(await need(p, '#fightPause .omChoice'));
    await need(p, '#settings');
    const b = await t();
    await p.fingers.back();
    await p.wait(2000);
    if ((await t()) !== b || !(await at(p, '#fightPause'))) return 'a fight the player had paused ran on as Settings closed';
  },
  async 'settings-mid-aim'(p) {
    await run(p, true);
    const pace = () => p.page.evaluate(() => { const g = window.__game; return { t: g.b.t, aim: g.aimPace, spell: g.spell, paused: g.paused, speed: g.speed }; });
    // (a spell taken in hand from the fan: the fight slows to a quarter)
    await p.page.waitForFunction(() => window.__game.b.spells.mana >= 6, null, { timeout: 60000 }).catch(() => {});
    await p.fingers.tap(await need(p, '#spellBtn'));
    await p.wait(700);
    const node = await p.page.evaluate(() => { const e = [...document.querySelectorAll('.sfNode')].find((x) => !x.classList.contains('dim') && x.dataset.id && x.dataset.id !== 'decree'); const r = e?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    if (!node) return 'no spell could be taken in hand (the case proves nothing)';
    await p.fingers.tap(node);
    await p.wait(1500);
    const a = await pace();
    if (!a.spell || a.aim > 0.3) return `no spell was being aimed (${JSON.stringify(a)}; the case proves nothing)`;
    await p.page.evaluate(() => document.getElementById('gear').click());
    await p.wait(500);
    const h = await pace();
    await p.wait(1800);
    const h2 = await pace();
    if (h2.t !== h.t) return 'the fight ran on under Settings';
    await p.page.evaluate(() => document.getElementById('settingsClose').click());
    await p.wait(300);
    const b = await pace();
    if (b.paused || b.spell !== a.spell || Math.abs(b.aim - a.aim) > 0.05) return `not taken up as it was: ${JSON.stringify(a)} then ${JSON.stringify(b)}`;
    // (put back, it is at its own pace again)
    await p.page.evaluate(() => document.getElementById('spellBtn').click());
    await p.wait(1800);
    await p.page.waitForFunction(() => window.__game.aimPace === 1, null, { timeout: 20000 }).catch(() => {});
    const c = await pace();
    if (c.spell || c.aim !== 1) return `the pace did not come back once the spell was put away: ${JSON.stringify(c)}`;
    await p.wait(1500);
    if ((await pace()).t <= c.t) return 'the fight stands still';
  },
  async 'settings-mid-ultimate'(p) {
    await run(p, true);
    const look = () => p.page.evaluate(() => { const g = window.__game; const q = g.ultm.queue; return { t: g.b.t, show: q.current?.t ?? null, on: !!q.current, paused: g.paused, aim: g.aimPace, speed: g.speed }; });
    // (the foes too sturdy to fall first; every hero's charge kept full and ordered until a show is up)
    const up = await p.page.evaluate(async () => {
      const g = window.__game;
      for (const u of g.b.units) if (u.side === 'foe') u.hp = u.maxHp = 1e6;
      for (let i = 0; i < 150; i++) {
        if (i % 5 === 0) for (const u of g.b.units) if (u.side === 'hero' && u.alive) { u.charge2 = 1e6; if (u.ultOrder === undefined && !(g.b.orders ?? []).some((o) => o.unit === u.id)) (g.b.orders ??= []).push({ t: g.b.t, kind: 'ult', unit: u.id }); }
        await new Promise((r) => setTimeout(r, 100));
        // (Settings opened the moment the show is up, before it can end)
        if (g.ultm.queue.current) { document.getElementById('gear').click(); return true; }
      }
      return false;
    });
    if (!up) return 'no ultimate was fired (the case proves nothing)';
    await p.wait(500);
    const a = await look();
    await p.wait(2500);
    const b = await look();
    if (!a.on) return 'the show was over before Settings opened (the case proves nothing)';
    if (b.t !== a.t || b.show !== a.show || !b.on) return `the show or the fight ran on under Settings: ${JSON.stringify(a)} then ${JSON.stringify(b)}`;
    await p.page.evaluate(() => document.getElementById('settingsClose').click());
    const done = await p.page.waitForFunction(() => !window.__game.ultm.queue.current, null, { timeout: 45000 }).then(() => true, () => false);
    if (!done) return 'the show never ended once Settings was closed';
    const c = await look();
    await p.wait(1500);
    const d = await look();
    if (d.t <= c.t || d.paused || d.speed !== a.speed || d.aim !== 1) return `the fight did not take up at its pace: ${JSON.stringify(d)}`;
  },
  async 'recycle-bounce'(p) {
    // (the hero's panel, opened by a tap on its bench card, has Recycle at its foot; it asks as a drag to the medallion does)
    await run(p, false, false, false);
    await p.page.evaluate(() => { const g = window.__game; g.run.roster[0].grade = 2; g.refresh(); });
    await p.wait(500);
    for (let i = 0; i < 3 && (await at(p, '#tip')); i++) { await p.fingers.back(); await p.wait(500); }
    const id = await p.page.evaluate(() => window.__game.run.roster[0].id);
    const gold = await p.page.evaluate(() => window.__game.run.gold);
    await p.fingers.tap(await need(p, `#bench [data-id="${id}"]`));
    await need(p, '#deployLive .fhlRecycle');
    await p.wait(500);
    const top = await p.page.evaluate(() => { const b = document.querySelector('#deployLive .fhlRecycle'); b.scrollIntoView({ block: 'end' }); const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, h: r.height, own: b.contains(document.elementFromPoint(x, y)) }; });
    await p.page.screenshot({ path: `out/fix-fingers/recycle-panel-${W}.png` });
    if (!top.own || top.h < 44) return `the panel's Recycle cannot be pressed: ${JSON.stringify(top)}`;
    await p.fingers.tap(top);
    await need(p, '#askYes');
    await p.wait(600);
    await p.fingers.double(await at(p, '#askYes'), 20);
    await p.wait(1200);
    const s = await p.page.evaluate((id) => { const g = window.__game; return { has: g.run.roster.some((h) => h.id === id), n: g.run.roster.length, gold: g.run.gold, ask: !document.getElementById('ask').hidden }; }, id);
    if (s.has || s.n !== 2 || s.ask || s.gold <= gold || s.gold > gold + 100) return `Yes pressed with a bouncing finger: ${JSON.stringify(s)} from ${gold} gold`;
  },
  async 'respec-bounce'(p) {
    await p.page.evaluate(() => { const g = window.__game; g.home.show('heroes'); g.home.openSheet('cleric', 'talents'); });
    await p.fingers.tap(await need(p, '.tAuto'));
    await p.fingers.tap(await need(p, '#talentAuto .omPrimary'));
    await p.wait(1500);
    const b = await p.page.evaluate(() => { const e = [...document.querySelectorAll('.tBar button')].find((x) => /respec/i.test(x.textContent)); e?.scrollIntoView({ block: 'center' }); const r = e?.getBoundingClientRect(); return r && !e.disabled ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
    if (!b) return 'the Respec button was not reached (the case proves nothing)';
    const crowns = () => p.page.evaluate(() => window.__game.meta.crowns);
    const was = await crowns();
    await p.fingers.double(b, 20);
    await p.wait(700);
    if ((await crowns()) !== was) return 'a bouncing finger paid for a respec';
    await p.fingers.tap(b);
    await p.wait(700);
    if ((await crowns()) >= was) return 'a meant second tap did not respec';
  },
  async 'leave-run-bounce'(p) {
    await run(p, false);
    await backTo(p, () => window.__game.homeUp, 'the camp');
    await p.page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onDaily));
    await need(p, '#dailyCard .omPrimary');
    await p.wait(1500);
    const b = await at(p, '#dailyCard .omPrimary');
    await p.fingers.double(b, 20);
    // (the question lasts three seconds: looked for at once, as a page under load may take a second to answer)
    const words = await p.page.waitForFunction(() => { const w = document.querySelector('#dailyCard .omPrimary')?.textContent; return /leave/i.test(w ?? '') ? w : null; }, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => null);
    await p.wait(600);
    const kind = () => p.page.evaluate(() => JSON.parse(localStorage.getItem('legends.run') ?? 'null')?.mode?.kind);
    if ((await kind()) !== 'army') return 'a bouncing finger left the run for the Daily';
    if (!words) return 'the question never came up';
    await p.fingers.tap(b);
    await p.page.waitForFunction(() => JSON.parse(localStorage.getItem('legends.run') ?? 'null')?.mode?.kind === 'daily', null, { timeout: 8000 }).catch(() => {});
    if ((await kind()) !== 'daily') return 'a meant second tap did not begin the Daily';
  },
  async 'hire-bounce'(p) {
    await run(p, false, false, false);
    for (let i = 0; i < 4 && (await at(p, '#tip')); i++) { await p.fingers.back(); await p.wait(500); }
    const n = () => p.page.evaluate(() => window.__game.run.roster.length);
    const b = await need(p, '#summon');
    const was = await n();
    await p.fingers.double(b, 20);
    await p.wait(1200);
    if ((await n()) !== was + 1) return `a bouncing finger hired ${(await n()) - was} heroes`;
    // (two taps as fast as a person makes them still hire two)
    await p.fingers.double(b, 130);
    await p.wait(1200);
    if ((await n()) !== was + 3) return `two quick taps hired ${(await n()) - was - 1}, not 2`;
  },
  async 'last-wave-next'(p) {
    // (an army's last wave won: its card's way on pressed by a stuttering finger, and again at once: the clear and its pay come once)
    const rec = () => p.page.evaluate(() => { const g = window.__game; const m = g.meta; return { clears: m.armies.undead.clears, crowns: m.crowns, stones: m.stones, stash: m.stash.length, xp: Object.values(m.xp).reduce((a, b) => a + b, 0) }; });
    const was = await rec();
    await p.page.evaluate(() => { const g = window.__game; const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 1001, mode: { kind: 'army', army: 'undead' }, stage: 15, gold: 900 }); g.home.go(() => g.startRun(r)); });
    await p.wait(1500);
    await p.page.evaluate(() => { for (let i = 0; i < 5; i++) document.getElementById('summon').click(); const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); });
    await p.wait(600);
    const won = await p.page.evaluate(async () => {
      const g = window.__game;
      const shown = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; };
      for (let i = 0; i < 500; i++) {
        if (g.intro) document.getElementById('bossCard')?.click();
        if (g.b.phase === 'deploy') document.getElementById('fight').click();
        if (g.b.phase === 'fight') for (const u of g.b.units) { if (u.side === 'foe' && u.alive) u.hp = Math.min(u.hp, 1); else if (u.side === 'hero') u.hp = u.maxHp; }
        document.querySelector('.csSkip, .efSkip, #cutscene .pmSkip')?.click();
        if (shown('result') && shown('next') && g.b.phase === 'won') return true;
        await new Promise((r) => setTimeout(r, 120));
      }
      return `${g.b.phase} at ${g.b.t}, scene ${g.sceneHold}`;
    });
    if (won !== true) return `the last wave was not won (${won}; the case proves nothing)`;
    await p.wait(900);
    const paid = await rec();
    if (paid.clears !== was.clears + 1) return `the clear was counted ${paid.clears - was.clears} times`;
    const b = await at(p, '#next');
    await p.fingers.double(b, 20);
    await p.wait(150);
    await p.fingers.double(b, 20);
    await p.wait(4000);
    const now = await rec();
    if (JSON.stringify(now) !== JSON.stringify(paid)) return `pressing on changed the keep: ${JSON.stringify(paid)} to ${JSON.stringify(now)}`;
  },
  async 'music-under-settings'(p) {
    // (the clock of the game's sound: running is heard, suspended is quiet. A real tap first, as sound starts only by one)
    await p.fingers.tap({ x: 180, y: 300 });
    await run(p, true);
    const clock = async () => p.page.evaluate(async () => { const c = window.__audioClock; if (!c) return 'none'; const a = c.currentTime; await new Promise((r) => setTimeout(r, 500)); return c.currentTime > a ? 'heard' : 'quiet'; });
    const say = {};
    say.fight = await clock();
    if (say.fight !== 'heard') return `no sound in the fight (${say.fight}; the case proves nothing)`;
    await p.page.evaluate(() => document.getElementById('gear').click());
    await p.wait(700);
    say.settings = await clock();
    await p.page.evaluate(() => document.getElementById('settingsClose').click());
    await p.wait(900);
    say.after = await clock();
    await p.page.evaluate(() => document.getElementById('pause').click());
    await p.wait(700);
    say.paused = await clock();
    await p.fingers.tap(await need(p, '#fightPause .omChoice'));
    await p.wait(900);
    say.pausedSettings = await clock();
    await p.page.evaluate(() => document.getElementById('settingsClose').click());
    await p.wait(900);
    say.pausedAgain = await clock();
    const want = { fight: 'heard', settings: 'heard', after: 'heard', paused: 'quiet', pausedSettings: 'heard', pausedAgain: 'quiet' };
    if (JSON.stringify(say) !== JSON.stringify(want)) return JSON.stringify(say);
  },
  async 'horn-fan-back'(p) {
    await run(p, true);
    await p.fingers.tap(await need(p, '.ehFight', 30000));
    await p.page.waitForSelector('.hfLayer', { state: 'visible', timeout: 10000 });
    await p.wait(600);
    const did = await p.page.evaluate(() => window.__phoneBack());
    await p.wait(900);
    const s = await p.page.evaluate(() => ({ fan: !document.querySelector('.hfLayer').hidden, settings: !document.querySelector('#settings').hidden, t: window.__game.b.t, horn: window.__game.meta.eidolons.horn }));
    if (did !== 'close' || s.fan || s.settings) return `Back answered "${did}"; the fan ${s.fan ? 'is still up' : 'closed'}, Settings ${s.settings ? 'opened' : 'stayed shut'}`;
    if (s.horn !== 1000) return 'putting the horn away spent it';
    await p.wait(1500);
    if ((await p.page.evaluate(() => window.__game.b.t)) === s.t) return 'the fight did not go on once the fan was away';
  },
  /** The road's pick: Take, then the phone's Back while the Boon is still on its way into the seal. */
  async 'boon-back-mid-take'(p) {
    const not = await boonPick(p);
    if (not) return not;
    await p.fingers.tap(await need(p, '#roadBoons .rbCard'));
    await p.wait(700);
    // (Take, Back and Fight as quick as fingers go, by the page's own clock)
    await p.page.evaluate(async () => {
      document.querySelector('#roadBoons .omPrimary').click();
      await new Promise((ok) => setTimeout(ok, 150));
      window.__phoneBack();
    });
    const s = await p.page.evaluate(() => ({ up: !!document.querySelector('#roadBoons'), relics: window.__game.run.relics ?? [], waiting: window.__game.run.boons ?? null }));
    if (s.up) return 'Back left the pick up (the case proves nothing)';
    if (s.relics.length !== 1 || s.waiting) return `the pick is gone from the screen and its Boon not yet the run's: ${JSON.stringify(s)}`;
    await p.wait(2500);
    const n = await p.page.evaluate(() => ({ relics: window.__game.run.relics, saved: JSON.parse(localStorage.getItem('legends.road') ?? 'null')?.relics }));
    if (n.relics.length !== 1 || JSON.stringify(n.saved) !== JSON.stringify(n.relics)) return `after it all: ${JSON.stringify(n)}`;
  },
  /** The pick left: Skip asks, a stutter and the phone's Back never answer it, a second meant tap does. */
  async 'boon-skip-asks'(p) {
    const not = await boonPick(p);
    if (not) return not;
    const now = () => p.page.evaluate(() => { const b = document.querySelector('#roadBoons .omBack'); return { up: !!b, says: b?.textContent.trim(), offer: window.__game.run.boons?.length ?? 0, fits: !b || b.scrollWidth <= b.clientWidth + 1 }; });
    const skip = await need(p, '#roadBoons .omBack');
    await p.fingers.double(skip, 25);
    await p.wait(700);
    let s = await now();
    if (!s.up || s.offer !== 3 || !/tap again/i.test(s.says)) return `a stuttering tap on Skip: ${JSON.stringify(s)}`;
    if (!s.fits) return 'the question does not fit its button';
    await p.page.screenshot({ path: `out/fix-fingers/boon-skip-${W}.png` });
    for (let i = 0; i < 3; i++) { await p.page.evaluate(() => window.__phoneBack()); await p.wait(900); }
    s = await now();
    if (!s.up || s.offer !== 3 || !/tap again/i.test(s.says)) return `Back pressed three times over: ${JSON.stringify(s)}`;
    await p.wait(3600);
    s = await now();
    if (s.says !== 'Skip') return `left alone, the button says "${s.says}"`;
    await p.page.evaluate(() => window.__phoneBack());
    await p.wait(700);
    s = await now();
    if (!s.up || !/tap again/i.test(s.says)) return `Back on the pick: ${JSON.stringify(s)}`;
    await p.fingers.tap(skip);
    await p.wait(900);
    s = await now();
    if (s.up || s.offer) return `a second meant tap: ${JSON.stringify(s)}`;
  },
  async 'runes-under-camp'(p) {
    await run(p, false, true);
    if (await p.page.evaluate(() => document.querySelector('#runeBand')?.hidden !== false)) return 'the rune row was not up at the deploy (the case proves nothing)';
    const did = await backTo(p, () => window.__game.homeUp, 'the camp');
    if (did.length > 1) console.log(`  (Back first answered: ${did.slice(0, -1).join(', ')})`);
    await p.wait(1000);
    const n = await p.page.evaluate(async () => {
      const f = window.__game.runeFloat;
      const was = f.draw.bind(f);
      let n = 0;
      f.draw = (...a) => { n++; return was(...a); };
      await new Promise((ok) => setTimeout(ok, 1500));
      delete f.draw;
      return n;
    });
    if (n) return `the rune row drew itself ${n} times in 1.5 s under the camp`;
    await p.page.evaluate(() => window.__game.home.go(window.__game.home.hooks.onContinue));
    await p.wait(1500);
    if (await p.page.evaluate(() => document.querySelector('#runeBand')?.hidden !== false)) return 'the rune row did not come back at the deploy';
  },
};
const one = async ([name, play]) => {
  const p = await phone(browser, base, { w: W, h: { 393: 852, 360: 780, 412: 915 }[W], save: SAVES.rich() });
  await p.page.addInitScript(() => { const A = window.AudioContext; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__audioClock = this; } }; });
  let why;
  try {
    await p.page.goto(base);
    await ready(p.page);
    why = await play(p);
    const errs = (await p.look()).errors;
    if (!why && errs.length) why = `errors: ${errs.join('; ').slice(0, 300)}`;
  } catch (e) {
    why = `the case did not run: ${String(e).split('\n')[0]}`;
  }
  if (why) { bad++; await p.page.screenshot({ path: `out/fix-fingers/fault-${name}.png` }).catch(() => {}); }
  console.log(`${why ? 'FAIL' : 'PASS'} ${name}${why ? `: ${why}` : ''}`);
  await p.context.close();
};
// (two pages at a time: more than that starves the software renderer, and the waits run out)
const todo = Object.entries(CASES).filter(([name]) => !ONLY || name.includes(ONLY));
await Promise.all([0, 1].map(async () => { while (todo.length) await one(todo.shift()); }));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
