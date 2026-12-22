// FIX-SPEED 2 (docs/notes/fix-speed.md): the modes beside an army's run, in the real page on a slow line, each begun the moment the camp is
// up on a first visit, while the rest of the game's pictures are still arriving:
//   daily  today's Daily, two waves                     road   the Long Road's third stretch, its last wave won and walked on to the fourth
//   quest  a quest battle with a guest to protect       duel   a nemesis from outside the run's army calls a champion out, and is fought
//   guise  the Kitsune still dressed as an orc, set down against the Golem Forge
// Every quarter second of every fight each fighter on the board must have a picture, and no frame may have been asked of a sheet not in.
//   npm run web && node tools/fix-speed/modes.mjs [--only daily,road,quest,duel,guise] [--mbps 20]
// The duel needs a build with names (the Nemesis War is off in the game, so no duel can happen there; its one switch is turned on in what is
// served): node build.mjs --plain --out out/web-plain, or it is skipped and said so.
import { existsSync, readFileSync } from 'node:fs';
import { serve, launch, phone, opt } from './lib.mjs';
const MBPS = Number(opt('--mbps', 20));
const ONLY = opt('--only', 'daily,road,quest,duel,guise').split(',');
const PLAIN = process.env.PLAIN ?? 'out/web-plain';
const browser = await launch();
let bad = 0;
const now = new Date();
const DAY = now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
const nem = { id: 1, base: 'orcGrunt', name: 'Rattle', epithet: 'the Bony', rank: 'lieutenant', might: 1, scars: 0, traits: [], weak: ['vain'], met: 2 };
const MODES = {
  daily: { waves: 2, run: { mode: { kind: 'daily', date: DAY }, stage: 1 } },
  road: { waves: 2, run: { mode: { kind: 'road', leg: 3, from: 2 }, stage: 10 }, then: (r) => r.mode.leg === 4 || `the road was not walked on (stretch ${r.mode.leg})` },
  quest: { waves: 1, run: { mode: { kind: 'quest', quest: 'thirteenthDoor', cast: [] }, stage: 1 }, must: 'guestPrisoner' },
  duel: { waves: 1, war: true, run: { mode: { kind: 'army', army: 'undead' }, stage: 3, nemesis: { members: [nem], waves: { 3: [1] } } }, must: 'orcGrunt' },
  guise: { waves: 1, run: { mode: { kind: 'army', army: 'golems' }, stage: 1 }, guise: 'orcGrunt' },
};
async function soak(name) {
  const m = MODES[name];
  if (m.war && !existsSync(`${PLAIN}/game.js`)) return console.log(`skip ${name}: no plain build at ${PLAIN}`);
  const srv = serve();
  const { context, page, cdp, errors } = await phone(browser);
  await page.addInitScript(() => { for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { if (P[k]) P[k] = function () {}; } });
  if (m.war) {
    const js = readFileSync(`${PLAIN}/game.js`, 'utf8');
    const on = js.replace(/(var NEMESIS\d* = \{ on: )false( \})/, '$1true$2');
    if (on === js) throw new Error('the War\'s switch was not found in the plain build');
    await page.route('**/game.js', (r) => r.fulfill({ body: on, contentType: 'text/javascript' }));
  }
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (MBPS * 1e6) / 8, uploadThroughput: 1e6 });
  await page.goto(`http://localhost:${srv.port()}/?nocool`, { waitUntil: 'commit', timeout: 300000 });
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 300000 });
  const behind = await page.evaluate(([mode, guise]) => {
    const g = window.__game;
    // (what the board draws, looked at four times a second: a fighter with no picture, and the kinds seen)
    window.__look = { empty: [], kinds: new Set(), worn: new Set(), fights: 0 };
    setInterval(() => {
      // (not under a card that holds the game before the fight's first moment: nothing has been drawn yet, nor can be seen)
      if (g.b?.phase !== 'fight' || g.homeUp || g.b.t <= 0) return;
      for (const [id, s] of g.sprites) {
        const u = g.b.units.find((x) => x.id === id);
        const src = s.body.texture?.source;
        if (!u || !u.alive) continue;
        window.__look.kinds.add(u.def);
        if ((src?.width ?? 0) <= 1) window.__look.empty.push(u.def);
        if (u.look) window.__look.worn.add(`${u.def} in ${String(src?.resource?.src ?? '').split('/').pop() || 'an in-between frame'}`);
      }
    }, 250);
    document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
    const r = JSON.parse(JSON.stringify(g.run));
    const party = ['knight', 'kitsune', 'cleric', 'archer', 'samurai'];
    Object.assign(r, { seed: 4321, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, pool: party, roster: party.map((k, i) => ({ id: 100 + i, kind: k, grade: 3, paid: 30 })), squad: [100, 101, 102, 103, 104], nextId: 200 }, mode);
    if (guise) { r.roster[1].form = [{ key: 'guise', left: 60000, full: 60000, def: guise, look: undefined }]; delete r.roster[1].form[0].look; }
    g.home.go(() => g.startRun(r));
    return window.__sheets().behind;
  }, [m.run, m.guise ?? null]);
  const step = () => page.evaluate(() => {
    const g = window.__game;
    const vis = (el) => !!el && !el.hidden && el.offsetParent !== null;
    // (the challenge: its first champion, and Accept)
    const duel = [...document.querySelectorAll('.omVeil')].find((v) => /accept/i.test(v.textContent) && v.querySelector('button'));
    if (duel) { duel.querySelector('.omChoice')?.click(); [...duel.querySelectorAll('button')].find((b) => /accept/i.test(b.textContent))?.click(); return 'card'; }
    for (const el of document.querySelectorAll('.omVeil .omPrimary, .rvRow button:last-child')) el.click();
    document.getElementById('bossCard')?.click();
    // (a scene or a card holds the game: a player cannot reach the board under it)
    if (g.sceneHold > 0) { document.querySelector('.efSkip, #cutscene:not([hidden]) button')?.click(); return 'held'; }
    if (g.homeUp) return 'home';
    if (g.b.phase === 'fight') { g.speed = 2; return 'fight'; }
    if (g.b.phase === 'deploy' && !window.__sheets().readying && !document.getElementById('loading')) {
      g.autoArrange(true);
      document.getElementById('fight').click();
      return 'deploy';
    }
    const res = document.getElementById('result');
    if (vis(res)) { res.dispatchEvent(new MouseEvent('click', { bubbles: true })); const next = document.getElementById('next'); if (vis(next) && !g.passing) next.click(); }
    return g.b.phase;
  });
  let fights = 0, was = null;
  for (let i = 0; i < 400 && fights <= m.waves; i++) {
    const at = await step();
    if (at === 'fight' && was !== 'fight') fights++;
    was = at === 'card' || at === 'held' ? was : at;
    // (the last fight wanted is watched to its end)
    if (fights === m.waves && at !== 'fight' && at !== 'card' && at !== 'held' && was !== 'deploy' && fights) break;
    if (at === 'home' && fights) break;
    await page.waitForTimeout(400);
  }
  const got = await page.evaluate(() => ({ empty: [...new Set(window.__look.empty)], kinds: [...window.__look.kinds], worn: [...window.__look.worn], s: window.__sheets(), run: JSON.parse(JSON.stringify({ mode: window.__game.run.mode, stage: window.__game.run.stage })), duel: !!window.__game.run.duel }));
  const wrong = [];
  if (fights < m.waves) wrong.push(`only ${fights} of ${m.waves} fights begun`);
  if (got.empty.length) wrong.push(`no picture for ${got.empty.join(', ')}`);
  if (got.s.misses) wrong.push(`${got.s.misses} frames asked of a sheet not in (${got.s.last})`);
  if (m.must && !got.kinds.includes(m.must)) wrong.push(`${m.must} never stood on the board`);
  if (m.war && !got.duel) wrong.push('no duel was fought');
  if (m.guise && !got.worn.some((w) => w.startsWith('kitsune'))) wrong.push('the guise was never worn');
  const then = m.then?.(got.run);
  if (typeof then === 'string') wrong.push(then);
  if (errors.length) wrong.push(`page errors: ${errors.slice(0, 2).join(' | ')}`);
  if (wrong.length) bad++;
  console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${name}: ${fights} fights, begun with ${behind} sheets still to come; ${got.kinds.length} kinds seen${got.worn.length ? `; worn: ${got.worn.join(', ')}` : ''}${wrong.length ? `; ${wrong.join('; ')}` : ''}`);
  await context.close();
  srv.server.close();
}
// (two at a time: each holds its own line)
const todo = [...ONLY];
await Promise.all([0, 1].map(async () => { while (todo.length) { const n = todo.shift(); await soak(n).catch((e) => { bad++; console.log(`FAIL ${n}: ${e.message.split('\n')[0]}`); }); } }));
await browser.close();
process.exit(bad ? 1 : 0);
