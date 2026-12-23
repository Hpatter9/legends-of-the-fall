// FIX-RUNS (docs/notes/fix-runs.md): an Eidolon's call at awkward moments, in real fights on the page's own clock with its film really playing: skipped at
// every stage, the page hidden and shown, the phone's Back, Settings, the last foe falling, a boss turning, a hero down or rising, the tenth life, a
// duel, a second call in the run, the page loaded again. After each the whole page is looked over: nothing of the call may be left behind.
//   npm run web && node tools/fix-runs/calls.mjs [--ids askel,gorm] [--only skip,hide] [--speed 2] [--short] [--saver] [--calm] [--port 8820]
import { mkdirSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { launch, serve } from '../shadow-scenes/lib.mjs';
const args = process.argv.slice(2);
const has = (k) => args.includes(k), opt = (k, d) => (has(k) ? args[args.indexOf(k) + 1] : d);
const IDS = opt('--ids', 'askel,nivra,aurelan,voltara,gorm,vaelkhar,duchess').split(',');
const ONLY = opt('--only', '').split(',').filter(Boolean);
const SPEED = Number(opt('--speed', '1')), PORT = Number(opt('--port', '8820')), OUT = opt('--out', 'out/fix-runs/calls');
mkdirSync(OUT, { recursive: true });
const srv = await serve(opt('--root', 'out/web'), PORT);
const browser = await launch();
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const ALL = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar', 'duchess'];
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, reducedMotion: has('--calm') ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
const page = await ctx.newPage();
const faults = [], errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => (m.type() === 'error' || /never came/.test(m.text())) && !/Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 300)));
await page.addInitScript(() => {
  // (a hidden page as a phone has it: no animation frame until it is seen again)
  const raf = window.requestAnimationFrame.bind(window);
  let held = [], hid = false;
  window.requestAnimationFrame = (cb) => (hid ? (held.push(cb), 0) : raf(cb));
  window.__hide = (on) => {
    hid = on;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => on });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
    if (!on) { const go = held; held = []; for (const cb of go) raf(cb); }
  };
});
await page.addInitScript(([owned, ids, short, saver, parts]) => {
  if (sessionStorage.getItem('set')) return;
  sessionStorage.setItem('set', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, xp: Object.fromEntries(owned.map((k) => [k, 119040])), bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'castle'], shards: {}, stars: {}, ...parts, eidolons: { horn: 1000, bound: ids, chosen: ids[0], confirmed: true, seen: ids } }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, saver, ...(short ? { eidolonFull: false } : {}) }));
}, [PARTY, ALL, has('--short'), has('--saver'), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
const load = async () => {
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(2500);
  await page.mouse.click(4, 4);
};
await load();

/** Everything a call could leave behind it, as the page stands. */
const look = () => page.evaluate(() => {
  const g = window.__game, b = g.b, p = g.eid.p, a = window.__audioDebug?.() ?? {}, v = [...document.querySelectorAll('.ecFilm')];
  return {
    t: p ? Math.round(p.t) : null, exit: p?.m.EXIT, strike: p?.m.STRIKE, resume: p?.m.RESUME, struck: p?.struckDone ?? null, asFilm: p?.asFilm ?? null, film: v.filter((x) => x.style.visibility === 'visible').map((x) => +x.currentTime.toFixed(2)), playing: v.some((x) => !x.paused),
    phase: b.phase, bt: b.t, paused: g.paused, foes: b.units.filter((u) => u.side === 'foe' && u.alive).length, heroes: b.units.filter((u) => u.side === 'hero' && u.alive && u.owner === undefined).length, lives: b.lives?.left, called: b.eidolon?.called ?? null,
    score: a.score, ducks: a.ducked && [...a.ducked], dip: a.duckGain, state: a.state, track: a.track, battle: a.battle, layer: !document.querySelector('.ecLayer').hidden, frame: g.app.canvas.style.transform, king: +g.kingField.root.alpha.toFixed(2), blow: !!g.eid.blowOn, body: document.body.className, stage: g.run.stage, over: g.run.over, result: !document.getElementById('result').hidden, wait: g.afterCall.length,
    off: [...g.sprites.values()].filter((s) => s.unit.alive && (!s.root.visible || s.root.alpha < 0.5 || Math.abs(s.root.rotation) > 0.01)).map((s) => s.unit.def),
  };
});
const begin = async (id, o = {}) => {
  await page.evaluate(([party, id, o]) => {
    const g = window.__game;
    for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
    g.closeResult?.();
    Object.assign(g.meta.eidolons, { horn: 1000, chosen: id, confirmed: true });
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: o.seed ?? 4242, mode: { kind: 'army', army: o.army ?? 'orcs' }, stage: o.stage ?? 15, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, clearLog: undefined, lives: undefined, falls: undefined, fell: undefined, down: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY, id, o]);
  await page.waitForTimeout(900);
  await closeCards();
  await page.evaluate(async (id) => { const e = window.__game.eid; for (let i = 0; i < 100; i++) { if (!(await Promise.race([e.warmShadow(id), new Promise((ok) => setTimeout(() => ok(false), 100))])) && ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar', 'duchess'].includes(id)) await new Promise((ok) => setTimeout(ok, 100)); else return; } }, id);
  for (let i = 0; i < 30; i++) {
    const on = await page.evaluate((n) => { const g = window.__game; document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); g.speed = n; return g.b.phase === 'fight'; }, SPEED);
    if (on) break;
    await page.waitForTimeout(400);
    await closeCards();
  }
  // (the foes made sturdy, so that a strike leaves a fight to go on with: `plain` leaves them as they are)
  if (!o.plain) await page.evaluate(() => window.__game.b.units.forEach((u) => { const k = u.side === 'foe' ? 400 : 4; u.maxHp *= k; u.hp *= k; }));
  if (o.fell) { await page.waitForFunction(() => window.__game.b.t > 600, null, { timeout: 60000 }); await page.evaluate(() => window.__game.b.units.filter((u) => u.side === 'hero').slice(0, 2).forEach((u) => (u.hp = 1))); await page.waitForFunction(() => window.__game.b.units.some((u) => u.side === 'hero' && !u.alive), null, { timeout: 60000 }).catch(() => console.log('  (no hero fell)')); return; }
  await page.waitForFunction((t) => window.__game.b.t > t || window.__game.b.phase !== 'fight', o.wait ?? 2500, { timeout: 90000 }).catch(() => faults.push(`${id}: the fight never ran`));
};
const closeCards = async () => { for (let i = 0; i < 8; i++) { const n = await page.evaluate(() => { const l = [...document.querySelectorAll('.omVeil .omPrimary, .omVeil .omBack, #filmHost .efSkip')].filter((x) => x.getClientRects().length); l[0]?.click(); return l.length; }); if (!n) return; await page.waitForTimeout(250); } };
const blow = async (id) => {
  await page.evaluate(() => document.querySelector('.ehFight').click());
  for (let i = 0; i < 80; i++) {
    const up = await page.evaluate((id) => { const g = window.__game; if (g.eid.playing) return true; const n = document.querySelector(`.hfNode[data-id="${id}"], [data-eidolon="${id}"]`) ?? [...document.querySelectorAll('.hfNode')].find((x) => (x.getAttribute('aria-label') ?? '').toLowerCase().includes(id)); n?.click(); return g.eid.playing; }, id);
    if (up) return true;
    await page.waitForTimeout(100);
  }
  return false;
};
const until = (at, ms = 60000) => page.waitForFunction((at) => { const p = window.__game.eid.p; return !p || p.t >= (typeof at === 'number' ? at : p.m[at[0]] + at[1]); }, at, { timeout: ms, polling: 'raf' }).catch(() => {});
const tap = () => page.mouse.click(196, 300);
/** The call over, and a moment more; then the page looked over. */
const after = async (id, name, o = {}) => {
  const say = (m, l) => { faults.push(`${id} ${name}: ${m}`); console.log(`FAULT ${id} ${name}: ${m}`, JSON.stringify(l)); };
  const t0 = Date.now();
  await page.waitForFunction(() => !window.__game.eid.playing, null, { timeout: 60000 }).catch(() => say('the call never ended'));
  await page.waitForTimeout(3200);
  const l = await look();
  if (l.film.length || l.playing) say('its film is left on the page', l);
  if (l.score) say('its music is left playing', l);
  if (l.ducks?.some((d) => ['eidolon', 'score', 'hush'].includes(d))) say(`the battle's music is left held down: ${l.ducks}`, l);
  if (l.layer) say('its layer is left', l);
  if (l.frame) say('the board is left framed', l);
  if (l.phase === 'fight' && !l.paused && l.off.length) say(`fighters left unseen or turned: ${l.off}`, l);
  if (l.wait) say('a card held back never came', l);
  if (!o.noStrike && !l.called && l.phase === 'fight') say('the strike never fell', l);
  if (l.phase === 'fight') {
    if (l.king < 0.4) say('the king never came back', l);
    await page.waitForTimeout(1500);
    const m = await look();
    if (m.phase === 'fight' && m.bt === l.bt && !o.held) say('the fight stands still', m);
  }
  for (const e of new Set(errs.splice(0))) say(`page: ${e}`, null);
  await page.screenshot({ path: `${OUT}/${id}-${name}.png` });
  console.log('done', id, name, `${Math.round((Date.now() - t0) / 100) / 10}s`, JSON.stringify({ phase: l.phase, foes: l.foes, heroes: l.heroes, lives: l.lives, track: l.track, ducks: l.ducks, body: l.body }));
  return l;
};
const want = (n) => !ONLY.length || ONLY.includes(n);
const run = async (id, name, f, o) => { if (!want(name.replace(/-.*/, ''))) return; try { await begin(id, o); if (!(await blow(id))) { faults.push(`${id} ${name}: the horn was not answered`); console.log('FAULT no answer', id, name, JSON.stringify(await look())); return; } await f(); } catch (e) { faults.push(`${id} ${name}: ${e.message.split('\n')[0]}`); console.log('FAULT', id, name, e.message.split('\n')[0]); } };
const each = (f) => page.evaluate(f);

for (const id of IDS) {
  await run(id, 'whole', async () => {
    // (its sounds with it: which played as recordings, how far its music stood from its picture, and the battle's music under it and back after it)
    await each(() => {
      window.__cueLog = []; window.__drift = [];
      const look = () => { const g = window.__game, p = g.eid.p, a = window.__audioDebug(), v = p?.film; if (p && v && a.score && !v.seeking && v.style.visibility === 'visible') window.__drift.push([Math.round((a.score.at - v.currentTime) * 1000), +a.duckGain.toFixed(2)]); if (p) requestAnimationFrame(look); };
      look();
    });
    await until(['STRIKE', -300]); console.log('  mid', JSON.stringify(await look())); await after(id, 'whole');
    console.log('  sound', JSON.stringify(await each(() => { const d = window.__drift.map((x) => x[0]).sort((a, b) => a - b); return { of: d.length, drift: d.length ? [d[0], d[d.length >> 1], d[d.length - 1]] : null, dip: Math.min(1, ...window.__drift.map((x) => x[1])), after: window.__audioDebug().duckGain, files: window.__audioDebug().cueFiles, three: ['wallBreak', 'gateHit', 'fuse'].filter((c) => window.__cueLog.some((f) => f.toLowerCase().includes(c.toLowerCase()))), log: [...new Set(window.__cueLog)] }; })));
  });
  // (a tap at each stage: as the horn sounds, as the film cuts in, half-way, a breath before the blow, on it, and in the landing)
  for (const [n, at] of [['horn', 1], ['cut', ['EXIT', 60]], ['mid', 1500], ['late', ['STRIKE', -120]], ['blow', ['STRIKE', 20]], ['landing', ['STRIKE', 500]]])
    await run(id, `skip-${n}`, async () => { await until(at); for (let i = 0; i < 3; i++) { await tap(); await page.waitForTimeout(60); } await after(id, `skip-${n}`); });
  // (the page hidden and shown: the fight pauses, and Resume lets it on)
  for (const [n, at] of [['horn', 60], ['film', 1400], ['landing', ['STRIKE', 300]]])
    await run(id, `hide-${n}`, async () => {
      await until(at);
      await each(() => window.__hide(true)); await page.waitForTimeout(1500); await each(() => window.__hide(false)); await page.waitForTimeout(700);
      const a = await look(); await page.screenshot({ path: `${OUT}/${id}-hide-${n}-paused.png` }); await page.waitForTimeout(1500); const b = await look();
      console.log('  paused', JSON.stringify({ paused: a.paused, t: [a.t, b.t], film: [a.film, b.film], playing: [a.playing, b.playing], score: [a.score, b.score], state: [a.state, b.state] }));
      if (a.paused && (b.playing || a.film[0] !== b.film[0])) { faults.push(`${id} hide-${n}: the film plays on under the pause`); console.log(`FAULT ${id} hide-${n}: the film plays on under the pause`); }
      await each(() => document.querySelector('#fightPause .omPrimary')?.click());
      await after(id, `hide-${n}`);
    });
  await run(id, 'back', async () => { await until(1300); await page.keyboard.press('Escape'); await page.waitForTimeout(100); console.log('  back', JSON.stringify(await look())); await after(id, 'back'); });
  // (Settings raised over it, as the gear would)
  await run(id, 'settings', async () => { await until(1400); await each(() => document.getElementById('gear').click()); await page.waitForTimeout(1200); const a = await look(); await page.screenshot({ path: `${OUT}/${id}-settings-open.png` }); console.log('  settings', JSON.stringify(a)); if (a.playing) { faults.push(`${id} settings: the film plays on`); console.log('FAULT the film plays on under Settings'); } await each(() => document.getElementById('settingsClose').click()); await after(id, 'settings'); });
  // (and from the Paused card, the page hidden in the middle of it: Settings is seen and answers a tap, Back closes it, and the call goes on)
  await run(id, 'paused', async () => {
    await until(1400); await each(() => { window.__hide(true); window.__hide(false); }); await page.waitForTimeout(900);
    await each(() => [...document.querySelectorAll('#fightPause button')].find((b) => /Settings/.test(b.textContent))?.click()); await page.waitForTimeout(700);
    const seen = () => each(() => ({ open: !document.getElementById('settings').hidden, top: !!document.elementFromPoint(196, 400)?.closest('#settings') }));
    const a = await seen(); await page.screenshot({ path: `${OUT}/${id}-paused-settings.png` });
    if (!a.open || !a.top) { faults.push(`${id} paused: Settings is not on top ${JSON.stringify(a)}`); console.log('FAULT Settings is not on top', JSON.stringify(a)); }
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    const b = await seen(), card = await each(() => !!document.querySelector('#fightPause'));
    if (b.open || !card) { faults.push(`${id} paused: Back did not close Settings`); console.log('FAULT Back did not close Settings', JSON.stringify({ b, card })); }
    await each(() => document.querySelector('#fightPause .omPrimary')?.click()); await after(id, 'paused');
  });
  // (the strike ends the wave; and a foe that burns to death as it is blown, the fight won before the strike)
  await run(id, 'last', async () => { await each(() => window.__game.b.units.forEach((u) => u.side === 'foe' && (u.hp = 1))); const l = await after(id, 'last'); await toNext(id, 'last'); return l; }, { stage: 3, plain: true });
  await run(id, 'gone', async () => { await until(700); await each(() => window.__game.b.units.forEach((u) => u.side === 'foe' && ((u.hp = 0), (u.alive = false)))); await after(id, 'gone', { noStrike: true }); await toNext(id, 'gone'); }, { stage: 3, plain: true });
  // (a boss a scratch from its second phase)
  await run(id, 'boss', async () => { await each(() => window.__game.b.units.forEach((u) => u.side === 'foe' && u.phase && (u.hp = Math.min(u.hp, Math.round(u.maxHp * 0.505))))); const at = await each(() => window.__game.b.units.filter((u) => u.phase).map((u) => [u.def, !!u.phase.done, Math.round(u.hp / u.maxHp * 100)])); await after(id, 'boss'); console.log('  boss', JSON.stringify(at), JSON.stringify(await each(() => window.__game.b.units.filter((u) => u.phase).map((u) => [u.def, !!u.phase.done, Math.round(u.hp / u.maxHp * 100)])))); }, { stage: 15 });
  // (a hero down, its rise due under the call; and the whole party on its last life)
  await run(id, 'fallen', async () => { await after(id, 'fallen'); await page.waitForTimeout(4000); const l = await look(); console.log('  fallen', JSON.stringify({ heroes: l.heroes, lives: l.lives, phase: l.phase, off: l.off })); }, { fell: true, wait: 2500 });
  await run(id, 'tenth', async () => { await each(() => { const b = window.__game.b; b.lives.left = 1; b.units.filter((u) => u.side === 'hero').forEach((u) => (u.hp = 1)); }); await after(id, 'tenth'); });
  // (a second call in the same run)
  await run(id, 'twice', async () => { await each(() => window.__game.b.units.forEach((u) => u.side === 'foe' && (u.hp = 1))); await after(id, 'twice'); if (!(await toNext(id, 'twice'))) return; await each(() => { window.__game.meta.eidolons.horn = 1000; }); await each((n) => { document.getElementById('fight').click(); }); await page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 1500, null, { timeout: 60000 }).catch(() => {}); if (!(await blow(id))) return void (faults.push(`${id} twice: no second call`), console.log('FAULT no second call', JSON.stringify(await look()))); await after(id, 'twice-second'); }, { stage: 3, plain: true });
}
// (a tip's bubble up as a boss's cut-in comes: it stands aside, and is back after)
if (want('tip')) await run(IDS[0], 'tip', async () => {
  await after(IDS[0], 'tip');
  const tip = () => each(() => !document.getElementById('tip').hidden);
  await page.waitForFunction(() => !document.getElementById('tip').hidden, null, { timeout: 30000 }).catch(() => faults.push('tip: no bubble came to try it on'));
  await each(() => { const g = window.__game, b = g.b.units.find((u) => u.phase || u.def === 'orcWarlord'); g.bossm.note(g.b, [{ kind: 'bossSig', phase: 'warn', by: b.id, name: 'Skullsplitter', el: 'fire', rage: false }]); });
  await page.waitForTimeout(500);
  const under = await tip(), band = await each(() => !document.querySelector('.bmLayer').hidden);
  await page.screenshot({ path: `${OUT}/tip-under-band.png` });
  await page.waitForFunction(() => document.querySelector('.bmLayer').hidden && !document.getElementById('tip').hidden, null, { timeout: 20000 }).catch(() => faults.push('tip: it never came back'));
  console.log('  tip', JSON.stringify({ band, tipUnderIt: under, back: await tip() }));
  if (!band || under) { faults.push('tip: a bubble under the band'); console.log('FAULT tip'); }
});
// (the page loaded again under a call: before its strike the horn comes back full, after it it is spent; the wave is fought again, and a full horn calls again)
for (const id of IDS) for (const when of ['before', 'spent']) if (want('reload')) {
  await run(id, `reload-${when}`, async () => {
    await until(when === 'before' ? 1800 : ['STRIKE', 250]);
    const at = await each(() => ({ horn: JSON.parse(localStorage.getItem('legends.meta')).eidolons.horn, stage: window.__game.run.stage, lives: window.__game.b.lives?.left }));
    await load();
    await each(() => [...document.querySelectorAll('button')].find((b) => /^Continue/.test(b.textContent.trim()) && b.getClientRects().length)?.click());
    await page.waitForFunction(() => window.__game.b?.phase === 'deploy' && document.getElementById('home').hidden, null, { timeout: 60000 }).catch(() => faults.push(`${id} reload: Continue did not come back to the wave`));
    await page.waitForTimeout(2500); await closeCards();
    const l = await each(() => ({ horn: window.__game.meta.eidolons.horn, stage: window.__game.run.stage, lives: window.__game.run.lives, shown: !document.querySelector('.ehFight').hidden, film: document.querySelectorAll('.ecFilm').length }));
    console.log('  reload', JSON.stringify({ at, l }));
    const should = when === 'before' ? 1000 : 0;
    if (at.horn !== should || l.horn !== should || l.stage !== at.stage || l.film) { faults.push(`${id} reload: ${JSON.stringify({ at, l })}`); console.log('FAULT reload'); }
    await each(() => { const g = window.__game; g.meta.eidolons.horn = 1000; if (!g.b.units.some((u) => u.side === 'hero')) g.autoArrange(true); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); });
    await page.waitForTimeout(500); await closeCards();
    await page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 1200, null, { timeout: 60000 }).catch(() => faults.push(`${id} reload: the fight never ran`));
    if (!(await blow(id))) { faults.push(`${id} reload: no call after it`); console.log('FAULT no call after the reload', JSON.stringify(await look())); return; }
    await after(id, `reload-${when}`);
  });
}
/** On from a won wave to the next deploy, by the card's own buttons. */
async function toNext(id, name) {
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(() => { const g = window.__game, r = document.getElementById('result'), n = document.getElementById('next'); if (g.b.phase === 'deploy') return true; if (!r.hidden) { r.click(); if (n && n.getClientRects().length) n.click(); } return false; });
    if (s) return true;
    await closeCards();
    await page.waitForTimeout(500);
  }
  faults.push(`${id} ${name}: no next wave`);
  console.log(`FAULT ${id} ${name}: no next wave`, JSON.stringify(await look()));
  return false;
}
console.log(faults.length ? `\n${faults.length} faults:\n${faults.join('\n')}` : '\nno faults');
await browser.close();
srv.close();
