// FIX-RUNS (docs/notes/fix-runs.md): whole runs played from the camp through the game's own menus, by touch, on a stepped clock, several
// pages at once. Each scenario is a save and a script; what a player would call broken is written to OUT/report.json and printed.
//
//   npm run web && node tools/fix-runs/runs.mjs [--only army,daily,road,loss,quit,reload,restless] [--armies 0,3] [--tiers 0,2] [--pages 3]
//                                               [--size 393x852] [--strong] [--real] [--seed 1] [--name runs]
//
//   army    every army (or --armies) at every tier (or --tiers) from the war table to the run's end and the camp
//   daily   the daily, from its card to its chest
//   road    the Long Road: set out, the boons' pick, a waystone, walk on, the loss, the start from the waystone
//   loss    a weak warband against a hard tier: every life spent, the loss card, the camp
//   quit    Home pressed in a deploy and in a fight, the run carried on from the camp
//   reload  the page loaded again mid-deploy, mid-fight, on a result card and on the run's recap; the run and the save compared
//   restless  an army run with every control poked on the way (pause, Settings, speed, spells, the horn, Back, drags, hero taps)
import { writeFileSync } from 'node:fs';
import { serve, launch, open, load, look, run, richSave, outDir, ARMIES } from './lib.mjs';
import { play } from './player.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', 'army,daily,road,loss,quit,reload,restless').split(',');
const ARMY_IS = opt('--armies', '0,1,2,3,4,5,6,7,8').split(',').map(Number);
const TIERS = opt('--tiers', '0,1,2,3,4').split(',').map(Number);
const PAGES = Number(opt('--pages', '3'));
const STRONG = args.includes('--strong');
/** `--real`: the page left to its own clock (slow under a software renderer, but its timers and frames are the real ones). */
const REAL = args.includes('--real');
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const OUT = outDir(opt('--name', 'runs'));
const server = await serve();
const port = server.address().port;
const browser = await launch();
const report = [];

/** Every tier open on every army. */
const allTiers = () => Object.fromEntries(ARMIES.map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7, 1: 7, 2: 7, 3: 7 } }]));

const tapAt = async (p, at) => { await p.page.touchscreen.tap(at[0], at[1]); await p.page.waitForTimeout(120); };
/** The middle of the first visible element matching a selector, or whose words start with the text, inside the top card when one is up. */
const find = (p, sel, i = 0) => p.page.evaluate(([s, i]) => {
  const vis = (e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const top = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis).at(-1) ?? document;
  let els = [];
  try { els = [...top.querySelectorAll(s)].filter(vis); } catch { /* (words, not a selector) */ }
  if (!els.length) els = [...top.querySelectorAll('button, [role=button], .omChoice, .omPick')].filter((b) => vis(b) && b.innerText.replace(/\s+/g, ' ').trim().startsWith(s));
  const e = els[i];
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)];
}, [sel, i]);
const tapOn = async (p, sel, i = 0, wait = 700) => {
  let at = await find(p, sel, i);
  // (a card fading in is not there to tap yet)
  for (let n = 0; !at && n < 8; n++) { await p.page.waitForTimeout(250); await run(p, 200); at = await find(p, sel, i); }
  if (!at) return false;
  await tapAt(p, at);
  await run(p, wait);
  return true;
};

/** The camp's own cards (notices owed, advice), each closed in its turn, until the camp is quiet. The cards met are returned. */
async function quiet(p, problems) {
  const seen = [];
  for (let q = 0, i = 0; q < 3 && i < 60; i++) {
    await p.page.waitForTimeout(450);
    await run(p, 300);
    const l = await look(p);
    for (const e of l.errors) problems.push({ kind: 'error', what: e, at: 'the camp' });
    const over = await p.page.evaluate(() => {
      const vis = (e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)]; };
      const skip = [...document.querySelectorAll('.efSkip')].filter(vis)[0];
      if (skip) return { id: 'film', at: mid(skip) };
      const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis);
      const top = veils.at(-1);
      if (top) {
        const b = [...top.querySelectorAll('.omPrimary')].filter((x) => vis(x) && !x.disabled).at(-1) ?? [...top.querySelectorAll('.omBack')].filter(vis)[0];
        return { id: `${top.id}:${top.querySelector('.omTitle')?.textContent ?? ''}`, at: b ? mid(b) : null, n: veils.length, ids: veils.map((v) => v.id) };
      }
      const rv = [...document.querySelectorAll('.rvCard, #recap')].filter(vis).at(-1);
      if (rv) { const b = [...rv.querySelectorAll('button')].filter(vis).at(-1); return { id: `${rv.id || rv.className}`, at: b ? mid(b) : null }; }
      return null;
    });
    if (!over) { q++; continue; }
    q = 0;
    seen.push(over.id);
    if (over.n > 1) problems.push({ kind: 'stack', what: over.ids.join(' + '), at: 'the camp' });
    if (over.at) await tapAt(p, over.at);
    else problems.push({ kind: 'stuck', what: `a card with no way out: ${over.id}`, at: 'the camp' });
  }
  return seen;
}

/** From the camp: the war table, an army's camp, its tier, the War Council, the march. True once the run's first deploy is up. */
async function marchOn(p, armyI, tier, problems) {
  await quiet(p, problems);
  if (!(await tapOn(p, '#hmBattle', 0, 2500))) return false;
  await p.page.waitForSelector('.wtCanvas', { timeout: 20000 }).catch(() => {});
  await run(p, 1200);
  await quiet(p, problems);
  const at = await p.page.evaluate((i) => { const t = document.querySelector('.wtRoot')?.table; if (!t) return null; const c = t.campOnScreen(i); const r = t.canvas.getBoundingClientRect(); return [c[0] + r.left, c[1] + r.top]; }, armyI);
  if (!at) { problems.push({ kind: 'stuck', what: 'the war table did not open', at: 'the camp' }); return false; }
  await tapAt(p, at);
  await run(p, 1200);
  if (!(await tapOn(p, 'Tiers & rewards'))) { problems.push({ kind: 'stuck', what: `army ${ARMIES[armyI]}'s page did not open from its camp`, at: 'the war table' }); return false; }
  await tapOn(p, '.asTier', tier);
  await tapOn(p, 'Overview');
  if (!(await tapOn(p, '.asFight', 0, 1500))) { problems.push({ kind: 'stuck', what: 'no Prepare Battle on the army page', at: 'the army page' }); return false; }
  // (with a run going the button asks first, "Leave ...?": the second tap says yes)
  const ask = await p.page.evaluate(() => document.querySelector('.asFight')?.textContent ?? '');
  if (/^Leave /.test(ask)) { d_leave.push(ask); await tapOn(p, '.asFight', 0, 1500); }
  // (a tier far over the party's power asks first)
  for (let i = 0; i < 4 && !(await find(p, '#ptGo')); i++) {
    const l = await look(p);
    if (l.veils.length) await tapOn(p, '.omPrimary', (await p.page.evaluate(() => document.querySelectorAll('.omVeil:last-of-type .omPrimary').length)) - 1);
    await run(p, 600);
  }
  if (!(await tapOn(p, '#ptGo', 0, 2500))) {
    // (what stands there instead, for whoever reads the report)
    const there = await p.page.evaluate(() => { const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); return { council: vis(document.getElementById('ptGo')), fight: document.querySelector('.asFight')?.textContent, risk: document.querySelector('.asRisk')?.textContent?.slice(0, 160), veils: [...document.querySelectorAll('.omVeil')].filter(vis).map((v) => `${v.id}:${v.querySelector('.omTitle')?.textContent}`), buttons: [...document.querySelectorAll('button')].filter(vis).map((b) => (b.id || b.textContent).slice(0, 24)).slice(0, 24) }; });
    await p.page.screenshot({ path: `${process.env.OUT ?? 'out/fix-runs'}/no-march-${ARMIES[armyI]}-${tier}.png` }).catch(() => {});
    problems.push({ kind: 'stuck', what: `no March button on the War Council: ${JSON.stringify(there)}`, at: 'the War Council' });
    return false;
  }
  const l = await look(p);
  if (l.home || l.run?.mode !== 'army' || l.run.army !== ARMIES[armyI] || (l.run.tier ?? 0) !== tier || l.run.stage !== 1) {
    problems.push({ kind: 'wrong', what: `marched on ${ARMIES[armyI]} tier ${tier}, but the run is ${JSON.stringify(l.run)} (home ${l.home})`, at: 'the march' });
    return false;
  }
  return true;
}

const metaOf = (p) => p.page.evaluate(() => { const m = window.__game.meta; return { crowns: m.crowns, stones: m.stones ?? 0, stash: (m.stash ?? []).length, armies: JSON.parse(JSON.stringify(m.armies ?? {})), daily: JSON.parse(JSON.stringify(m.daily ?? {})), road: JSON.parse(JSON.stringify(m.longRoad ?? {})), xp: Object.values(m.xp ?? {}).reduce((a, b) => a + b, 0) }; });
const slots = (p) => p.page.evaluate(() => Object.fromEntries(['legends.run', 'legends.road', 'legends.muster', 'legends.questRun'].map((k) => { let r = null; try { r = JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { r = 'unreadable'; } return [k, r && r !== 'unreadable' ? { mode: r.mode?.kind, stage: r.stage, over: !!r.over, cleared: !!r.cleared, gold: r.gold, lives: r.lives, roster: r.roster?.length, seed: r.seed } : r]; })));

/* ------------------------------------------------------------------------------------------------------------------ the scenarios */

const scenarios = [];
/** The "Leave ...?" questions met on the way to a march. */
const d_leave = [];

if (ONLY.includes('army'))
  for (const ai of ARMY_IS)
    for (const tier of TIERS)
      scenarios.push({
        name: `army-${ARMIES[ai]}-t${tier}`,
        // (the higher tiers want the higher levels: the party is levelled to match, so most runs reach the boss)
        // (`--strong`: level 100, rank 4, talents and the castle at its top on every tier, so the later armies are played to their bosses)
        save: () => (STRONG ? richSave({ level: 100, castle: true, strong: true, extra: { armies: allTiers() } }) : richSave({ level: [34, 50, 70, 90, 100][tier], castle: tier > 0, extra: { armies: allTiers() } })),
        async go(p, d) {
          const before = await metaOf(p);
          if (!(await marchOn(p, ai, tier, d.problems))) return;
          const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 2500 });
          d.end = r.why;
          const l = await look(p);
          const after = await metaOf(p);
          d.result = { stage: l.run.stage, over: l.run.over, cleared: l.run.cleared, crowns: after.crowns - before.crowns, stash: after.stash - before.stash };
          // (a run that ended pays: crowns never go down over a run; a cleared one is marked on the army)
          if (after.crowns < before.crowns) d.problems.push({ kind: 'wrong', what: `crowns fell over the run: ${before.crowns} to ${after.crowns}` });
          if (l.run.cleared && !(after.armies[ARMIES[ai]]?.clears > (before.armies[ARMIES[ai]]?.clears ?? 0)) && tier === 0) d.problems.push({ kind: 'wrong', what: 'a cleared run did not count a clear on its army' });
          if (r.why === 'home') {
            const cards = await quiet(p, d.problems);
            d.campCards = cards;
            const s = await slots(p);
            if (s['legends.run'] && !s['legends.run'].over) d.problems.push({ kind: 'wrong', what: `the run ended but the device still holds it as going: ${JSON.stringify(s['legends.run'])}` });
            if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue for a run that has ended' });
          }
        },
      });


/** What a reload must keep: the run on the page (and on the device), and the save's purse. */
const snap = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const r = g.run;
  const m = g.meta;
  return {
    run: { mode: r.mode?.kind, leg: r.mode?.leg, army: r.mode?.army, tier: r.mode?.tier ?? 0, seed: r.seed, stage: r.stage, gold: r.gold, lives: r.lives ?? 0, over: !!r.over, cleared: !!r.cleared, roster: r.roster.map((h) => `${h.kind}${h.grade}`).sort().join(','), squad: r.squad.length, relics: (r.relics ?? []).join(','), runes: r.runes?.bag?.length ?? 0, boons: (r.boons ?? []).join(','), event: r.event ? JSON.stringify(r.event).slice(0, 60) : '' },
    meta: { crowns: m.crowns, stones: m.stones ?? 0, stash: (m.stash ?? []).length, xp: Object.values(m.xp ?? {}).reduce((a, b) => a + b, 0), horn: Math.round(m.eidolons?.horn ?? 0), road: JSON.stringify(m.longRoad ?? {}), daily: JSON.stringify(m.daily ?? {}) },
  };
});
const differ = (a, b, skip = []) => Object.keys(a).filter((k) => !skip.includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => `${k}: ${JSON.stringify(a[k])} became ${JSON.stringify(b[k])}`);

/** Load the page again, close the camp's cards, and carry the run on by the camp's own way (Continue; the road's page for a road run). */
async function reloadAndResume(p, d, mode = 'army') {
  await load(p, true);
  await run(p, 800);
  const l = await look(p);
  if (!l.home) d.problems.push({ kind: 'wrong', what: `after a reload the camp is not up: ${JSON.stringify(l).slice(0, 300)}` });
  await quiet(p, d.problems);
  if (mode === 'road') {
    if (!(await tapOn(p, '#hmRoad', 0, 1800))) return void d.problems.push({ kind: 'wrong', what: 'no road signpost at the camp after a reload' });
    if (!(await tapOn(p, 'Continue', 0, 2000))) return void d.problems.push({ kind: 'wrong', what: 'the road page offers no Continue after a reload mid-run' });
  } else if (mode === 'daily') {
    if (!(await tapOn(p, '.hmCont', 0, 2000)) && !(await tapOn(p, '#hmDaily', 0, 2000))) return void d.problems.push({ kind: 'wrong', what: 'no way back into the daily after a reload' });
  } else if (!(await tapOn(p, '.hmCont', 0, 2000))) return void d.problems.push({ kind: 'wrong', what: 'the camp offers no Continue after a reload mid-run' });
  await run(p, 600);
  return true;
}

if (ONLY.includes('daily'))
  scenarios.push({
    name: 'daily',
    save: () => richSave({ level: 60, castle: true, extra: { armies: allTiers() } }),
    async go(p, d) {
      const before = await metaOf(p);
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmDaily', 0, 1500))) return void d.problems.push({ kind: 'stuck', what: 'no Daily at the camp' });
      d.dailyCard = await p.page.evaluate(() => document.querySelector('#dailyCard')?.innerText.replace(/\s+/g, ' ').slice(0, 300));
      if (!(await tapOn(p, 'Fight!', 0, 2000))) return void d.problems.push({ kind: 'stuck', what: 'no Fight! on the daily card' });
      // (three waves, then a reload mid-deploy: the daily carries on where it stood)
      await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 600, onLook: (s) => (s.kind === 'deploy' && s.stage === 4 && !s.move ? 'stop' : undefined) });
      const a = await snap(p);
      if (a.run.mode === 'daily' && !a.run.over) {
        if (!(await reloadAndResume(p, d, 'daily'))) return;
        const b = await snap(p);
        const diff = [...differ(a.run, b.run, ['squad']), ...differ(a.meta, b.meta)];
        if (diff.length) d.problems.push({ kind: 'wrong', what: `the daily after a reload mid-deploy: ${diff.join('; ')}` });
      }
      const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 2500 });
      d.end = r.why;
      const l = await look(p);
      const after = await metaOf(p);
      d.result = { stage: l.run.stage, cleared: l.run.cleared, crowns: after.crowns - before.crowns, stash: after.stash - before.stash, daily: after.daily };
      const rec = Object.values(after.daily)[0];
      if (!rec) d.problems.push({ kind: 'wrong', what: 'the daily played and the save holds no record of it' });
      if (l.run.cleared && after.stash - before.stash < 1) d.problems.push({ kind: 'wrong', what: 'the daily was cleared and no chest reached the stash' });
      d.campCards = await quiet(p, d.problems);
      if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue for a daily that has ended' });
      // (a second go the same day is practice: the card says so, and it pays nothing)
      await tapOn(p, '#hmDaily', 0, 1500);
      d.dailyCard2 = await p.page.evaluate(() => document.querySelector('#dailyCard')?.innerText.replace(/\s+/g, ' ').slice(0, 300));
      if (await tapOn(p, '.omPrimary', 0, 2000)) {
        const c0 = (await metaOf(p)).crowns;
        const st0 = (await metaOf(p)).stash;
        await play(p, { diary: d, out: d.out, label: `${d.name}-practice`, maxSteps: 400, onLook: (s) => (s.kind === 'deploy' && s.stage === 3 && !s.move ? 'stop' : undefined) });
        const m2 = await metaOf(p);
        d.practice = { crowns: m2.crowns - c0, stash: m2.stash - st0, mode: (await look(p)).run };
      }
    },
  });

if (ONLY.includes('road'))
  scenarios.push({
    name: 'road',
    save: () => richSave({ level: 50, castle: true, extra: { armies: allTiers() } }),
    async go(p, d) {
      const before = await metaOf(p);
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmRoad', 0, 2000))) return void d.problems.push({ kind: 'stuck', what: 'no road signpost at the camp' });
      if (!(await tapOn(p, 'Start from the beginning', 0, 2000))) return void d.problems.push({ kind: 'stuck', what: 'the road page has no Start from the beginning' });
      let boons = 0;
      let stones = 0;
      let reloads = 0;
      const seenStage = new Set();
      const r = await play(p, {
        diary: d, out: d.out, label: d.name, maxSteps: 6000, verbose: true,
        answer: async (s) => {
          if (s.id === 'roadBoons') boons++;
          // (the loss card: its choices are read, and the run is left for the camp)
          if (s.id === 'roadLoss') { d.lossCard = s.words; return 'stop'; }
          return undefined;
        },
        onLook: async (s) => {
          // (a reload at the boons' pick, once; at the first deploy past a waystone, once; mid-fight on stage 13, once)
          const stage = s.mode === 'road' ? await p.page.evaluate(() => { const r = window.__game.run; return (r.mode.leg - 1) * 10 + r.stage; }) : 0;
          const key = s.kind === 'card' && s.id === 'roadBoons' ? 'boons' : s.kind === 'deploy' && stage === 11 && !s.move ? 'past-stone' : s.kind === 'fight' && stage === 13 && s.t > 3000 ? 'mid-fight' : null;
          if (!key || seenStage.has(key)) return undefined;
          seenStage.add(key);
          const a = await snap(p);
          if (!(await reloadAndResume(p, d, 'road'))) return 'stop';
          reloads++;
          const b = await snap(p);
          const diff = [...differ(a.run, b.run, ['squad', ...(key === 'mid-fight' ? ['lives'] : [])]), ...differ(a.meta, b.meta, ['horn'])];
          if (diff.length) d.problems.push({ kind: 'wrong', what: `the road after a reload (${key}): ${diff.join('; ')}` });
          return undefined;
        },
        onWave: async (s, diary, sv) => { if (/Walk on/.test(s.next ?? '')) stones++; },
      });
      d.end = r.why;
      const after = await metaOf(p);
      const road = after.road;
      d.result = { boons, stones, reloads, road, crowns: after.crowns - before.crowns, stonesWon: after.stones - before.stones };
      if (road.paid !== stones) d.problems.push({ kind: 'wrong', what: `the run passed ${stones} waystones and the save has ${road.paid} paid` });
      if (boons < Math.min(1, stones)) d.problems.push({ kind: 'wrong', what: 'a stretch was walked and no boons were offered' });
      if (r.why !== 'answer') return;
      // (the loss card: from the waystone, the run as it stood there)
      if (stones > 0) {
        const taken = (await tapOn(p, 'Restart from the waystone', 0, 2500)) || (await tapOn(p, 'From waystone', 0, 2500));
        d.afterLoss = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 200) ?? '');
        if (!taken) d.problems.push({ kind: 'wrong', what: `the loss card offers no start from the waystone: ${d.lossCard}` });
        else {
          const l = await look(p);
          const stage = await p.page.evaluate(() => { const r = window.__game.run; return r.mode?.kind === 'road' ? (r.mode.leg - 1) * 10 + r.stage : -1; });
          if (stage !== stones * 10 + 1) d.problems.push({ kind: 'wrong', what: `started from waystone ${stones}, and the run stands at stage ${stage}: ${JSON.stringify(l.run)}` });
          // (two waves of it, then Home, and the camp)
          await play(p, { diary: d, out: d.out, label: `${d.name}-again`, maxSteps: 500, onLook: (s) => (s.kind === 'deploy' && s.stage === 3 && !s.move ? 'stop' : undefined) });
          await tapOn(p, '#homeBtn', 0, 1500);
          await quiet(p, d.problems);
          const s2 = await slots(p);
          if (!s2['legends.road'] || s2['legends.road'].over) d.problems.push({ kind: 'wrong', what: `Home pressed mid-road, and the road's slot does not hold the run: ${JSON.stringify(s2['legends.road'])}` });
        }
      }
    },
  });

if (ONLY.includes('loss'))
  for (const [ai, tier] of [[8, 0], [1, 3]])
    scenarios.push({
      name: `loss-${ARMIES[ai]}-t${tier}`,
      save: () => richSave({ level: tier ? 20 : 6, extra: { armies: allTiers() } }),
      async go(p, d) {
        const before = await metaOf(p);
        if (!(await marchOn(p, ai, tier, d.problems))) return;
        const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 2500 });
        d.end = r.why;
        const l = await look(p);
        const after = await metaOf(p);
        d.result = { stage: l.run.stage, over: l.run.over, cleared: l.run.cleared, lives: l.run.lives, crowns: after.crowns - before.crowns, recap: (d.recap ?? '').slice(0, 160) };
        if (!l.run.over || l.run.cleared) d.problems.push({ kind: 'note', what: 'the weak warband did not lose' });
        if (l.run.over && !l.run.cleared && !/DEFEAT/.test(d.recap ?? '')) d.problems.push({ kind: 'wrong', what: 'a lost run showed no defeat recap' });
        d.campCards = await quiet(p, d.problems);
        if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue for a run that was lost' });
        // (and a new run can be marched at once)
        if (!(await marchOn(p, 0, 0, d.problems))) d.problems.push({ kind: 'wrong', what: 'no new run could be marched after the loss' });
      },
    });

if (ONLY.includes('quit'))
  scenarios.push({
    name: 'quit',
    save: () => richSave({ level: 40, castle: true, extra: { armies: allTiers() } }),
    async go(p, d) {
      if (!(await marchOn(p, 2, 0, d.problems))) return;
      // (to wave 3's deploy, heroes hired and set: Home, the camp, Continue)
      await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 600, onLook: (s) => (s.kind === 'deploy' && s.stage === 3 && !s.move && s.placed >= 1 ? 'stop' : undefined) });
      let a = await snap(p);
      await tapOn(p, '#homeBtn', 0, 1500);
      let l = await look(p);
      if (!l.home) d.problems.push({ kind: 'wrong', what: 'Home pressed in a deploy and the camp did not open' });
      await quiet(p, d.problems);
      d.contWords = await p.page.evaluate(() => document.querySelector('.hmCont')?.innerText.replace(/\s+/g, ' '));
      if (!/wave 3\/15/.test(d.contWords ?? '')) d.problems.push({ kind: 'wrong', what: `the camp's Continue reads "${d.contWords}" for a run at wave 3 of 15` });
      if (!(await tapOn(p, '.hmCont', 0, 2000))) return void d.problems.push({ kind: 'wrong', what: 'no Continue at the camp after Home' });
      let b = await snap(p);
      let diff = [...differ(a.run, b.run, ['squad']), ...differ(a.meta, b.meta)];
      if (diff.length) d.problems.push({ kind: 'wrong', what: `Home and Continue in a deploy: ${diff.join('; ')}` });
      // (into the fight, Home pressed mid-fight: the camp; Continue takes the wave up again from its deploy, with what the run held)
      await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 300, onLook: (s) => (s.kind === 'fight' && s.t > 4000 ? 'stop' : undefined) });
      a = await snap(p);
      d.homeInFight = await tapOn(p, '#homeBtn', 0, 1500);
      l = await look(p);
      if (d.homeInFight && l.home) {
        await quiet(p, d.problems);
        // (a look round the camp's tabs while the fight waits)
        for (const tab of ['Heroes', 'Castle', 'Spells', 'Rookery', 'Battle']) { await tapOn(p, `.hmTab`, ['Rookery', 'Heroes', 'Battle', 'Castle', 'Spells'].indexOf(tab), 900); await quiet(p, d.problems); }
        if (!(await tapOn(p, '.hmCont', 0, 2000))) d.problems.push({ kind: 'wrong', what: 'no Continue at the camp after Home mid-fight' });
        b = await snap(p);
        diff = [...differ(a.run, b.run, ['squad', 'lives']), ...differ(a.meta, b.meta, ['horn'])];
        if (diff.length) d.problems.push({ kind: 'wrong', what: `Home and Continue mid-fight: ${diff.join('; ')}` });
        l = await look(p);
        d.afterFightHome = { phase: l.phase, t: l.t, stage: l.run.stage };
      }
      // (a wave more, then another army is marched over the run in progress: what the game says, and what becomes of the run)
      await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 400, onLook: (s) => (s.kind === 'deploy' && s.stage === 5 && !s.move ? 'stop' : undefined) });
      await tapOn(p, '#homeBtn', 0, 1500);
      d.marchOver = await marchOn(p, 0, 0, d.problems);
      d.leaveAsked = [...d_leave];
      if (!d_leave.length) d.problems.push({ kind: 'wrong', what: 'another army was marched over a run in progress and nothing asked first' });
      d.marchOverRun = (await look(p)).run;
      const r = await play(p, { diary: d, out: d.out, label: `${d.name}-second`, maxSteps: 2500 });
      d.end = r.why;
      d.campCards = await quiet(p, d.problems);
    },
  });

if (ONLY.includes('reload'))
  scenarios.push({
    name: 'reload',
    save: () => richSave({ level: 45, castle: true, extra: { armies: allTiers() } }),
    async go(p, d) {
      if (!(await marchOn(p, 3, 0, d.problems))) return;
      const done = new Set();
      const check = async (key, skip = [], metaSkip = []) => {
        const a = await snap(p);
        if (!(await reloadAndResume(p, d))) return false;
        const b = await snap(p);
        const diff = [...differ(a.run, b.run, ['squad', ...skip]), ...differ(a.meta, b.meta, metaSkip)];
        d.reloads = [...(d.reloads ?? []), key];
        if (diff.length) d.problems.push({ kind: 'wrong', what: `after a reload (${key}): ${diff.join('; ')}` });
        return true;
      };
      const r = await play(p, {
        diary: d, out: d.out, label: d.name, maxSteps: 3500,
        onLook: async (s) => {
          const key =
            s.kind === 'deploy' && s.stage === 1 && s.placed >= 2 && !s.move ? 'deploy-1'
            : s.kind === 'fight' && s.stage === 2 && s.t > 3000 ? 'fight-2'
            : s.kind === 'result' && s.stage === 4 && /Wave 3/.test(s.banner) ? 'result-3'
            : s.kind === 'ended' && s.stage === 5 && !s.settled ? 'won-unsettled-5'
            : s.kind === 'deploy' && s.stage === 6 && s.move ? 'march-6'
            : s.kind === 'event' ? 'event'
            : s.kind === 'fight' && s.stage === 8 && s.t > 6000 ? 'fight-8'
            : s.kind === 'bossCard' ? 'boss-card'
            : s.kind === 'fight' && s.stage === 15 && s.t > 5000 ? 'fight-15'
            : null;
          if (!key || done.has(key)) return undefined;
          done.add(key);
          // (a fight taken up again starts its wave afresh: the lives it spent stay spent, the horn's share is the fight's own)
          const fight = /fight|won-unsettled/.test(key);
          if (!(await check(key, fight ? ['lives'] : [], fight ? ['horn'] : []))) return 'stop';
          return undefined;
        },
      });
      d.end = r.why;
      // (the run's end: the recap is up, or the camp. Loaded again here, the run is over, its pay kept once)
      const a = await snap(p);
      await load(p, true);
      await run(p, 800);
      d.campCards = await quiet(p, d.problems);
      const b = await snap(p);
      const diff = differ(a.meta, b.meta);
      if (diff.length) d.problems.push({ kind: 'wrong', what: `after a reload at the run's end: ${diff.join('; ')}` });
      if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue after a reload at the end of a finished run' });
      d.result = { reloads: d.reloads, over: a.run.over, cleared: a.run.cleared, stage: a.run.stage };
    },
  });

if (ONLY.includes('restless'))
  for (const [i, ai] of ARMY_IS.entries())
    scenarios.push({
      name: `restless-${ARMIES[ai]}`,
      save: () => richSave({ level: 100, castle: true, strong: true, extra: { armies: allTiers() } }),
      async go(p, d) {
        const before = await metaOf(p);
        if (!(await marchOn(p, ai, ai % 2, d.problems))) return;
        const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 6000, restless: true, campCards: true, seed: 777 + i * 31 + Number(opt('--seed', '0')), stuckAfter: 150, onLook: (s) => (s.home && s.over ? 'stop' : undefined) });
        d.end = r.why;
        const l = await look(p);
        const after = await metaOf(p);
        d.result = { stage: l.run.stage, over: l.run.over, cleared: l.run.cleared, crowns: after.crowns - before.crowns, did: d.did };
        if (after.crowns < before.crowns) d.problems.push({ kind: 'wrong', what: `crowns fell over the run: ${before.crowns} to ${after.crowns}` });
      },
    });

if (ONLY.includes('restless-modes')) {
  scenarios.push({
    name: 'restless-daily',
    save: () => richSave({ level: 100, castle: true, strong: true, extra: { armies: allTiers() } }),
    async go(p, d) {
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmDaily', 0, 1500)) || !(await tapOn(p, 'Fight!', 0, 2000))) return void d.problems.push({ kind: 'stuck', what: 'the daily did not start' });
      const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 6000, restless: true, campCards: true, seed: 4242 + Number(opt('--seed', '0')), stuckAfter: 150, onLook: (s) => (s.home && s.over ? 'stop' : undefined) });
      d.end = r.why;
      const l = await look(p);
      d.result = { stage: l.run.stage, over: l.run.over, cleared: l.run.cleared, did: d.did, daily: (await metaOf(p)).daily };
    },
  });
  scenarios.push({
    name: 'restless-road',
    save: () => richSave({ level: 100, castle: true, strong: true, extra: { armies: allTiers() } }),
    async go(p, d) {
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmRoad', 0, 2000)) || !(await tapOn(p, 'Start from the beginning', 0, 2000))) return void d.problems.push({ kind: 'stuck', what: 'the road did not start' });
      // (two stretches and a little of the third, then the camp by Home)
      const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 6000, restless: true, campCards: true, seed: 9090 + Number(opt('--seed', '0')), stuckAfter: 150,
        // (the road is carried on from its own page, not the camp's Continue)
        onLook: async (s) => {
          if (s.mode === 'road' && s.kind === 'deploy' && (await p.page.evaluate(() => window.__game.run.mode.leg)) >= 3 && s.stage >= 2) return 'stop';
          if (s.kind === 'home' && !s.veilIds.length) {
            if (s.over) return 'stop';
            await quiet(p, d.problems);
            if (!(await tapOn(p, '#hmRoad', 0, 1800)) || !(await tapOn(p, 'Continue', 0, 2000))) { d.problems.push({ kind: 'wrong', what: 'Home pressed on the road, and the road page offers no Continue' }); return 'stop'; }
          }
          return undefined;
        },
      });
      d.end = r.why;
      const l = await look(p);
      d.result = { run: l.run, did: d.did, road: (await metaOf(p)).road };
    },
  });
}

/** Write the report as it stands. */
const keep = () => writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));

// (`--match loss-undead`: only the scenarios whose name holds it)
const MATCH = opt('--match', '');
if (MATCH) scenarios.splice(0, scenarios.length, ...scenarios.filter((x) => x.name.includes(MATCH)));

async function runOne(sc) {
  const d = { name: sc.name, cards: [], waves: [], problems: [], steps: 0, out: OUT };
  report.push(d);
  const t0 = Date.now();
  let p;
  try {
    p = await open(browser, port, { width: W, height: H, save: sc.save(), slots: sc.slots?.() ?? {}, settings: sc.settings ?? {}, stepped: !REAL });
    await run(p, 800);
    await sc.go(p, d);
    for (const e of p.errors.splice(0)) d.problems.push({ kind: 'error', what: e, at: 'the end' });
    for (const e of await p.page.evaluate(() => window.__wd.errors.splice(0))) d.problems.push({ kind: 'error', what: e, at: 'the end' });
    if (d.problems.length) await p.page.screenshot({ path: `${OUT}/${sc.name}-end.png` }).catch(() => {});
  } catch (e) {
    d.problems.push({ kind: 'driver', what: String(e.stack ?? e).slice(0, 600) });
    await p?.page.screenshot({ path: `${OUT}/${sc.name}-driver.png` }).catch(() => {});
  }
  await p?.context.close().catch(() => {});
  d.secs = Math.round((Date.now() - t0) / 1000);
  delete d.out;
  console.log(`${sc.name}: ${d.end ?? '-'} ${JSON.stringify(d.result ?? {})} waves ${d.waves.length} cards [${d.cards.map((c) => c.slice(0, 40)).join('; ')}] problems ${d.problems.length} (${d.secs}s)`);
  for (const pr of d.problems) console.log(`   ${pr.kind}: ${String(pr.what).slice(0, 500)}${pr.at ? ` @ ${pr.at}` : ''}`);
  keep();
}

export { scenarios, marchOn, quiet, tapOn, tapAt, find, metaOf, slots, allTiers, load };

const queue = [...scenarios];
await Promise.all(Array.from({ length: PAGES }, async () => { while (queue.length) await runOne(queue.shift()); }));
const bad = report.filter((d) => d.problems.length);
console.log(`\n${report.length} scenarios, ${bad.length} with problems: ${bad.map((d) => d.name).join(', ') || 'none'}`);
await browser.close();
server.close();
