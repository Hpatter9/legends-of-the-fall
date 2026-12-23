// DUCHESS-EIDOLON: her chain played through its joints in the built page, where story.mjs shows each step alone: a deed done in the middle of a run and the run going on; the Old
// Road left half way, the page loaded again and the walk taken up; the top, the coming in and her place; and the road walked again with her bound and the horn full. It checks
// that the goat at the page's edge is never there while she is on the field, that the horn cannot call her to her own road, and that nothing faults.
//   npm run web && OUT=<folder> node tools/duchess-eidolon/played.mjs [393x852]      ONLY=deed,road,again,call,old,form,auto,hint
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.OUT ?? 'out/duchess-played';
const [W, H] = (process.argv[2] ?? '393x852').split('x').map(Number);
mkdirSync(OUT, { recursive: true });
const srv = serve('out/web', Number(process.env.PORT ?? 0));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let faults = 0;
const fault = (...a) => (faults++, console.log('FAULT', ...a));
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const SIX = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const done = { part: 5, progress: 0, trialWon: true, bound: true };
const PIECES = ['goatRing', 'goatShoe', 'goatLetter', 'goatSword', 'goatCrown'];
const save = (bound, chains = {}, pieces = []) => ({
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 180000])),
  bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead'], armies: Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal'].map((a) => [a, { best: 15, won: 15, clears: 1, stars: {} }])),
  stash: [], opened: ['castle', 'undead'], eidolons: { horn: 0, bound, chosen: bound.at(-1), confirmed: true }, quests: { chains: { ...Object.fromEntries(bound.map((c) => [c, done])), ...chains }, pieces },
});
async function open(m) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DPR ?? 1), hasTouch: true, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fault('page error', e.message));
  page.on('response', (r) => r.status() === 404 && fault('404', r.url()));
  await page.addInitScript((m) => {
    if (sessionStorage.getItem('ds')) return; // (a reload keeps what was played)
    sessionStorage.setItem('ds', '1');
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, ruler: 'iron_stag' }));
  }, { ...m, ...settled(m) });
  await page.goto(`http://localhost:${srv.address().port}/?seventh=1`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await clear(page);
  return { ctx, page };
}
/** Cards that are not hers, closed. */
async function clear(page) {
  for (let i = 0, quiet = 0; i < 16 && quiet < 2; i++) {
    const had = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[id^=chain]') && /^(Got it|Skip tutorial|Skip)$/.test(x.textContent?.trim() ?? ''));
      b?.click();
      return !!b;
    });
    quiet = had ? 0 : quiet + 1;
    await page.waitForTimeout(300);
  }
}
const shot = async (page, name, wait = 700) => {
  await page.waitForTimeout(wait);
  const cut = await page.evaluate(() => {
    const top = [...document.querySelectorAll('.om, .dbMoment, .dbRoad')].at(-1);
    if (!top) return '';
    const bad = [...top.querySelectorAll('*')].find((e) => e.offsetParent && e.childElementCount === 0 && e.textContent.trim() && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1));
    const scrolls = [...top.querySelectorAll('*'), top].filter((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    return bad ? `off the page: ${bad.textContent.slice(0, 40)}` : scrolls.length ? `SCROLLS ${scrolls[0].className} ${scrolls[0].scrollHeight}/${scrolls[0].clientHeight}` : '';
  });
  if (cut.startsWith('off')) fault(name, cut);
  else if (cut) console.log(' ', name, cut);
  await page.screenshot({ path: `${OUT}/${name}-${W}.png` });
};
const card = async (page, id, name) => {
  await page.waitForSelector(`#${id} .om`, { timeout: 30000 }).catch(() => fault(name, `no ${id}`));
  await shot(page, name);
};
const go = (page, id) => page.evaluate((id) => document.querySelector(`#${id} .omPrimary`)?.click(), id);
const ONLY = process.env.ONLY?.split(',');
const step = async (name, fn) => (ONLY && !ONLY.includes(name)) || fn().catch((e) => fault(name, e.message.split('\n')[0]));


/** The fight on the board, won at once: the foes nearly down, or (on the road) her a step from the top. */
const win = async (page) => {
  await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); });
  await page.waitForFunction(() => window.__game.b.phase !== 'deploy', null, { timeout: 30000 }).catch(() => fault('the fight did not begin'));
  await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') u.hp = 1, u.maxHp = Math.min(u.maxHp, 10); });
  await page.waitForFunction(() => window.__game.b.phase === 'won' || window.__game.b.phase === 'lost', null, { timeout: 90000 }).catch(() => fault('the fight did not end'));
};
const deploy = (page, stage) => page.waitForFunction((s) => window.__game.run.stage === s && window.__game.b.phase === 'deploy', stage, { timeout: 60000 }).then(() => true, () => (fault('no deploy of wave', stage), false));
const state = (page) => page.evaluate(() => { const g = window.__game; return { stage: g.run.stage, phase: g.b.phase, home: !document.getElementById('home').hidden, chain: g.meta.quests?.chains?.duchess, bound: g.meta.eidolons?.bound, chosen: g.meta.eidolons?.chosen, cards: [...document.querySelectorAll('.omVeil:not([hidden])')].map((x) => x.id) }; });
const tapWords = (page, re) => page.evaluate((re) => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled && new RegExp(re, 'i').test(x.textContent.trim())).at(-1); b?.click(); return b?.textContent.trim() ?? null; }, re);
/** Whether the page's own goat may be on the page while she is on the field: every fight set up is tried with a visit rolled. */
const twoOfHer = (page) => page.evaluate(() => { const g = window.__game; g.goat.rand = () => 0; g.goat.newFight(); const would = !!g.goat.plan; g.newBattle(); const n = !!g.goat.plan; g.goat.rand = Math.random; return { would, two: n }; });
const party5 = (r, stage) => Object.assign(r, { stage, over: false, cleared: false, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 4, paid: 30 })), squad: [], nextId: 200 });

await Promise.all([
  step('deed', async () => {
    const { ctx, page } = await open(save(SIX, { duchess: { part: 0, progress: 4 } }));
    await page.evaluate(([party]) => {
      const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 50, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 4, paid: 30 })), squad: [], nextId: 200, clearLog: [{ s: 1, h: party, fl: false, fe: ['knight'] }] });
      document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true);
    }, [party]);
    await page.waitForTimeout(1500); await clear(page);
    await win(page);
    await page.waitForFunction(() => window.__game.meta.quests.chains.duchess.part === 1, null, { timeout: 30000 }).catch(() => fault('the ring was not counted'));
    await shot(page, '01-ring-done', 3000);
    console.log('ring', JSON.stringify(await state(page)));
    // (as a player: see the piece, then on, then the next thing found)
    console.log(await tapWords(page, '^See the piece'));
    await shot(page, '02-piece', 900);
    console.log(await tapWords(page, '^(Continue|Go on)'));
    await shot(page, '03-next-found', 1500);
    console.log(await tapWords(page, '^Go out'));
    await deploy(page, 3); await shot(page, '04-run-goes-on', 1500);
    const s = await state(page);
    if (s.stage !== 3 || s.home || s.cards.length) fault('the run does not go on', JSON.stringify(s));
    await win(page); await deploy(page, 4);
    await ctx.close();
  }),
  step('road', async () => {
    const { ctx, page } = await open(save(SIX, { duchess: { part: 5, progress: 0 } }, PIECES));
    await page.evaluate(() => window.__game.home.openQuests('eidolons'));
    await shot(page, '10-log', 900);
    if (!(await tapWords(page, '^Fight: The Old Road'))) fault('no way to the road in the ledger');
    await page.waitForTimeout(1500); await clear(page);
    await tapWords(page, '^(To the quest|March|Begin)');
    await page.waitForSelector('#chainBattle .om', { timeout: 30000 }).catch(() => fault('no evening'));
    await go(page, 'chainBattle'); await page.waitForTimeout(900); await clear(page);
    await page.evaluate((party) => { const g = window.__game, r = g.run; r.roster = party.map((kind, i) => ({ id: 100 + i, kind, grade: 4, paid: 30 })); r.squad = []; r.nextId = 200; g.startRun(r); g.autoArrange(true); }, party);
    await page.waitForTimeout(1200); await clear(page);
    const two = await twoOfHer(page); console.log('two of her', JSON.stringify(two)); if (!two.would || two.two) fault('the goat at the edge comes while she is on the road');
    await page.evaluate(() => window.__game.autoArrange(true));
    await win(page); await deploy(page, 2); await shot(page, '11-second', 1500);
    // (left half way: Home, then the page loaded again)
    await page.evaluate(() => window.__game.goHome()); await page.waitForTimeout(900);
    await page.reload(); await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 }); await page.waitForTimeout(1500); await clear(page);
    await page.evaluate(() => window.__game.home.openQuests('eidolons')); await shot(page, '12-left', 900);
    if (!(await tapWords(page, '^Continue: The Old Road'))) fault('the road left half way is not offered to go on with');
    await page.waitForTimeout(1800); await clear(page);
    let s = await state(page); console.log('taken up', JSON.stringify(s)); if (s.stage !== 2 || s.home) fault('the road was not taken up at its second wave');
    await shot(page, '13-taken-up', 300);
    await win(page); await deploy(page, 3); await page.waitForTimeout(1500); await win(page);
    await page.waitForFunction(() => window.__game.meta.quests.chains.duchess.trialWon, null, { timeout: 30000 }).catch(() => fault('the top was not counted'));
    await shot(page, '14-won', 3500); console.log(await tapWords(page, '^(Continue|To the|Go on|Next|On)'));
    await card(page, 'chainTop', '15-top');
    // (the page closed on the last card before she has come in: she is still at the door)
    await page.reload(); await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 }); await page.waitForTimeout(1500); await clear(page);
    await page.evaluate(() => window.__game.home.tapFixed('sanctum')); await shot(page, '16-at-the-door', 2000);
    await page.evaluate(() => void window.__game.home.summonerTap());
    await card(page, 'chainTop', '17-top-again'); await go(page, 'chainTop'); await card(page, 'chainBinding', '18-come-in'); await go(page, 'chainBinding');
    await page.waitForSelector('#pactGallery .ecnSeventh.bound', { timeout: 20000 }).catch(() => fault('the gallery does not show her come'));
    await page.evaluate(() => document.querySelector('.ecnSeventh').click()); await shot(page, '19-her-place', 1500);
    s = await state(page); if (s.bound.length !== 7 || s.chosen !== 'duchess') fault('she is not bound and chosen', JSON.stringify(s));
    await ctx.close();
  }),
  step('again', async () => {
    const m = save([...SIX, 'duchess'], {}, PIECES); m.eidolons.horn = 1000; m.quests.battles = ['oldRoad']; m.quests.won = ['oldRoad'];
    const { ctx, page } = await open(m);
    await page.evaluate((party) => { const g = window.__game; document.getElementById('home').hidden = true; g.beginQuestTry('oldRoad', party); }, party);
    await page.waitForTimeout(1500); await go(page, 'chainBattle'); await page.waitForTimeout(700); await clear(page);
    await page.evaluate((party) => { const g = window.__game, r = g.run; r.roster = party.map((kind, i) => ({ id: 100 + i, kind, grade: 4, paid: 30 })); r.squad = []; r.nextId = 200; document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true); }, party);
    await page.waitForTimeout(1200); await clear(page);
    await page.evaluate(() => document.getElementById('fight').click()); await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('.ehFight')?.click()); await shot(page, '30-fan', 1600);
    const nodes = await page.evaluate(() => [...document.querySelectorAll('.hfOpen .hfNode')].map((n) => ({ id: n.dataset.id, shut: n.classList.contains('off') || n.disabled || n.getAttribute('aria-disabled'), words: n.textContent })));
    console.log('fan', JSON.stringify(nodes)); const hers = nodes.find((n) => n.id === 'duchess'); if (!hers) fault('she is not in the fan'); else if (!hers.shut || hers.shut === 'false') fault('the horn would call her to the road she is walking');
    await ctx.close();
  }),
  // an older version's keep, left in the middle of an army run with the horn full: taken up at its wave, six in the fan, none of her in it, and the light in the stable at the Rookery
  step('old', async () => {
    const m = save(SIX); m.eidolons.horn = 1000;
    const { ctx, page } = await open(m);
    await page.evaluate(([party]) => {
      const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 6, over: false, cleared: false, gold: 40, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true);
    }, [party]);
    await page.waitForTimeout(1200); await clear(page); await page.evaluate(() => window.__game.goHome()); await page.waitForTimeout(800);
    await page.addInitScript(() => { if (sessionStorage.getItem('aged')) return; sessionStorage.setItem('aged', '1'); const k = JSON.parse(localStorage.getItem('legends.meta')); k.format = 1; for (const x of ['duchessLook', 'costumesTold']) delete k[x]; localStorage.setItem('legends.meta', JSON.stringify(k)); });
    await page.reload(); await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 }); await page.waitForTimeout(1500); await clear(page);
    const go2 = await tapWords(page, '^Continue'); await page.waitForTimeout(1800); await clear(page);
    const s = await state(page); console.log('old', go2, JSON.stringify(s)); if (s.home || s.stage !== 6) fault('the old run was not taken up');
    await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); }); await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelector('.ehFight')?.click()); await shot(page, '40-old-fan', 1500);
    const ids = await page.evaluate(() => [...document.querySelectorAll('.hfOpen .hfNode')].map((n) => n.dataset.id)); if (ids.length !== 6 || ids.includes('duchess')) fault('the fan', JSON.stringify(ids));
    await ctx.close();
  }),
  // the Long Barn, where she is a guest: drawn small until she has come in, great after it
  ...[['small', SIX.slice(0, 1), 'duchess_grown'], ['great', [...SIX, 'duchess'], 'duchess_beast']].map(([name, bound, sheet]) => step('form', async () => {
    const m = save(bound, {}, name === 'great' ? PIECES : []), five = ['peasant', 'knight', 'cleric', 'wizard', 'archer']; Object.assign(m, { unlocked: five, party: five, xp: Object.fromEntries(five.map((k) => [k, 180000])) }); m.quests.won = ['hayInspection'];
    const { ctx, page } = await open(m);
    await page.evaluate((five) => { const g = window.__game; document.getElementById('home').hidden = true; g.beginQuestTry('hayInspection', five); }, five);
    await page.waitForTimeout(2500); await clear(page);
    await page.evaluate((five) => { const g = window.__game, r = g.run; r.roster = five.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })); r.squad = []; r.nextId = 200; document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true); }, five);
    await page.waitForTimeout(1500); await clear(page);
    await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); });
    await page.waitForFunction(() => window.__game.sprites.has(window.__game.b.guard), null, { timeout: 30000 }).catch(() => fault('she never joined the Long Barn'));
    await shot(page, `50-barn-${name}`, 1200);
    const got = await page.evaluate(() => { const g = window.__game, s = g.sprites.get(g.b.guard); return { sheet: s?.ownSheet, tall: Math.round(s?.tall ?? 0), hp: s?.unit.maxHp }; }); console.log('form', name, JSON.stringify(got)); if (got.sheet !== sheet) fault(name, 'she is drawn as', got.sheet);
    await ctx.close();
  })),
  // a part of her chain done under an auto-replay: no card in it, and its cards at the camp once the replay's summary is closed
  step('auto', async () => {
    const m = save(SIX, { duchess: { part: 4, progress: 4, roll: party.slice(0, 4) } }, PIECES.slice(0, 4)); m.xp = Object.fromEntries(party.map((k) => [k, 400000]));
    const { ctx, page } = await open(m);
    await page.evaluate((party) => { const g = window.__game; for (const a of Object.values(g.meta.armies)) Object.assign(a, { stars: { 1: 3 }, clears: 3 }); const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 1, over: false, cleared: false, gold: 200, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 4, paid: 30 })), squad: [], nextId: 200 }); document.getElementById('home').hidden = true; g.startRun(r); g.beginAuto({ army: 'orcs', tier: 0 }, 1); }, party);
    if (!(await page.evaluate(() => !!window.__game.auto))) fault('the replay did not begin');
    let over = 0; for (let i = 0; i < 240; i++) { const s = await page.evaluate(() => { const g = window.__game; for (const u of g.b?.units ?? []) if (u.side === 'foe' && g.b.phase === 'fight') u.hp = Math.min(u.hp, 1); return { auto: !!g.auto, part: g.meta.quests.chains.duchess.part, card: !!document.querySelector('#questComplete, #chainFound') }; }); if (s.auto && s.card) over++; if (s.part === 5 && !s.owed) { await page.waitForTimeout(2500); if (await page.evaluate(() => !!window.__game.auto && !!document.querySelector('#questComplete, #chainFound'))) over++; break; } await page.waitForTimeout(500); }
    if (over) fault('a card came up in the replay'); const owed = await page.evaluate(() => localStorage.getItem('legends.notices')); console.log('owed', owed); if (!/"found"/.test(owed ?? '')) fault('the piece is not owed');
    await page.evaluate(() => document.getElementById('autoStop').click()); await shot(page, '60-summary', 1200); if (await page.evaluate(() => !!document.querySelector('#questComplete'))) fault('its card is over the summary');
    await page.evaluate(() => document.querySelector('#autoSum .omPrimary, #autoSum button')?.click()); await page.waitForTimeout(700); await page.evaluate(() => window.__game.goHome());
    await page.waitForSelector('#questComplete .om', { timeout: 20000 }).catch(() => fault('its card never came')); await shot(page, '61-at-the-camp', 900); if (await page.evaluate(() => !!document.querySelector('#quip.on'))) fault('a bubble lies over its card');
    await tapWords(page, '^See the piece'); await page.waitForTimeout(700); await tapWords(page, '^Continue'); await page.waitForTimeout(900);
    if (await page.evaluate(() => /found/.test(localStorage.getItem('legends.notices') ?? ''))) fault('it is still owed'); await ctx.close();
  }),
  // the deploy's hint for every trait at every tier, in its own box: no line longer than three lines of it
  step('hint', async () => {
    const { ctx, page } = await open(save(SIX.slice(0, 1)));
    await page.evaluate(([party]) => { const g = window.__game, r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 }); document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true); }, [party]);
    await page.waitForTimeout(1500); await clear(page); await page.evaluate(() => { const g = window.__game; g.traitTiers = undefined; g.refreshTraits(); g.refreshTraits(); }); await shot(page, '70-hint', 600);
    console.log('hint', await page.evaluate(() => { const h = document.getElementById('traitHint'); return `${h.textContent} | ${Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight))} lines, panel off the page: ${document.getElementById('panel').getBoundingClientRect().bottom > innerHeight + 1}`; }));
    const long = await page.evaluate(() => { const h = document.getElementById('traitHint'), was = h.textContent; h.textContent = "Frontier: 1 more hero wakes Regicide's Price. The crown's fall stuns the foes and fills the heir's ultimate"; const n = Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)); h.textContent = was; return n; }); console.log('longest', long, 'lines'); if (long > 3) fault('the hint is too long');
    await ctx.close();
  }),
  // her call on a whole party, a hurt one, and one nearly dead with a hero down: what each hero is given, against what her card says
  ...[['whole', 1, 0], ['hurt', 0.5, 0], ['nearly dead', 0.08, 1]].map(([name, share, down]) => step('call', async () => {
    const m = save([...SIX, 'duchess'], {}, PIECES); Object.assign(m.eidolons, { horn: 1000, seen: [...SIX, 'duchess'], calls: 3 });
    const { ctx, page } = await open(m);
    await page.evaluate(([party]) => {
      const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 14, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true);
    }, [party]);
    await page.waitForTimeout(1500); await clear(page);
    await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); }); await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector('.ehFight').click()); await page.waitForTimeout(900);
    // (the fight is held under the fan: the party is hurt now, and what the strike gives is caught as the page is told of it)
    await page.evaluate(([share, down]) => {
      const g = window.__game, b = g.b, hs = b.units.filter((u) => u.side === 'hero' && u.alive);
      hs.forEach((u, i) => { u.hp = Math.max(1, Math.round(u.maxHp * share)); if (i < down) { u.hp = 0; u.alive = false; u.diedAt = b.t; } });
      window.__was = hs.map((u) => ({ id: u.id, lost: u.maxHp - u.hp, max: u.maxHp, down: !u.alive })); window.__left = b.lives?.left; window.__given = null;
      const show = g.fx.show.bind(g.fx); g.fx.show = (bb, ev) => { if (!window.__given && ev.some((e) => e.kind === 'eidolon' && e.phase === 'call')) window.__given = { ev: ev.filter((e) => e.kind === 'heal' && e.by === 0 || e.kind === 'revive'), left: bb.lives?.left }; return show(bb, ev); };
      document.querySelector('.hfOpen .hfNode[data-id="duchess"]').click();
    }, [share, down]);
    await page.waitForFunction(() => window.__given, null, { timeout: 90000 }).catch(() => fault(name, 'she never struck'));
    const r = await page.evaluate(() => ({ was: window.__was, given: window.__given, before: window.__left }));
    for (const h of r.was) {
      const heal = r.given.ev.filter((e) => e.kind === 'heal' && e.to === h.id).reduce((n, e) => n + e.amount, 0), rose = r.given.ev.find((e) => e.kind === 'revive' && e.to === h.id);
      if (h.down ? !rose || Math.abs(rose.hp - h.max / 2) > 1 : Math.abs(heal - h.lost * 0.4) > 1) fault(name, 'gave', heal, 'of', h.lost, JSON.stringify(rose ?? null));
    }
    if (r.given.left !== r.before) fault(name, 'a life was spent'); console.log('call', name, JSON.stringify(r.given.ev.map((e) => e.kind === 'revive' ? `up at ${e.hp}` : `+${e.amount}`)), 'lives', r.before, r.given.left);
    await page.waitForFunction(() => !window.__game.eid.playing, null, { timeout: 90000 }).catch(() => fault(name, 'her call never ended'));
    await ctx.close();
  })),
]);
await browser.close();
srv.close();
console.log(faults ? `${faults} FAULTS` : `no faults at ${W}x${H}`);
process.exit(faults ? 1 : 0);
