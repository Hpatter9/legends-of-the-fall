// FIX-LATE-GAME, part 4 (docs/notes/fix-late-game-play.md): the late game played in the built page, by touch, on a maxed save: one
// top-tier army run to its end, the Long Road from the furthest waystone through a Boon pick and a stretch's boss, the daily, and
// auto-replay through its whole count. Watched: the console, every card and wave's end, the run's end, the run slots left behind, and
// the page's words for "NaN", "undefined", a number without end, or words cut off or off the screen.
//
//   node build.mjs --out out/late-play && node tools/fix-late-game/play-page.mjs [--only army,road,daily,auto,boons] [--army 8] [--stone 20]
//                                                                                [--auto-army 0] [--runs 10] [--size 393x852]
//   --only shots: the pages a run does not pass through (the road page at 36 waystones, the last Boons, a long walk's gold, a waystone's card)
//
// The pictures and report.json go to out/fix-late-game/page/ (OUT=).
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch, open, look, run, outDir, ARMIES } from './play-lib.mjs';
import { play } from './play-player.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ONLY = opt('--only', 'army,road,daily,auto').split(',');
const ARMY = Number(opt('--army', '8'));
const STONE = Number(opt('--stone', '20'));
const AUTO_ARMY = Number(opt('--auto-army', '0'));
const ONE = opt('--scene', ''); // (one scenario of those named by --only, by a part of its name)
const RUNS = Number(opt('--runs', '10'));
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const OUT = outDir(opt('--name', 'page'));

/** The late saves, made by the game's own rules (`play-save.ts`, bundled on the fly). */
esbuild.buildSync({ entryPoints: ['tools/fix-late-game/play-save.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: 'out/fix-late-game/play-save.cjs', loader: { '.png': 'empty', '.webp': 'empty' }, logLevel: 'silent' });
const saves = createRequire(import.meta.url)('../../out/fix-late-game/play-save.cjs');
const TUTORIALS = settled({}).tutorials;
/** A maxed save as the page keeps it (read back through the game's own loader, then as JSON). */
const maxed = (o = {}) => JSON.parse(JSON.stringify(saves.reread(saves.maxedMeta(7, { tutorials: TUTORIALS, ...o }))));

const server = await serve();
const port = server.address().port;
const browser = await launch();
const report = [];

const tapAt = async (p, at) => { await p.page.touchscreen.tap(at[0], at[1]); await p.page.waitForTimeout(120); };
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
  for (let n = 0; !at && n < 8; n++) { await p.page.waitForTimeout(250); await run(p, 200); at = await find(p, sel, i); }
  if (!at) return false;
  await tapAt(p, at);
  await run(p, wait);
  return true;
};

/** The words on the page a late save must never show, and words cut off or off the screen. */
const scan = (p) => p.page.evaluate(() => {
  const vis = (e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const bad = [];
  const path = (e) => { const out = []; for (let x = e; x && x !== document.body && out.length < 4; x = x.parentElement) out.unshift(x.id ? `#${x.id}` : `${x.tagName.toLowerCase()}${x.classList[0] ? `.${x.classList[0]}` : ''}`); return out.join(' > '); };
  for (const e of document.querySelectorAll('body *')) {
    if (e.children.length || !vis(e)) continue;
    const t = (e.textContent ?? '').trim();
    if (!t) continue;
    if (/NaN|undefined|Infinity|∞|\[object|\bnull\b/.test(t)) bad.push(`words: "${t.slice(0, 80)}" in ${path(e)}`);
    if (!/\d/.test(t)) continue;
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    if (r.right > innerWidth + 2 || r.left < -2) bad.push(`off the screen: "${t.slice(0, 40)}" in ${path(e)} (${Math.round(r.left)} to ${Math.round(r.right)})`);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflowX !== 'visible' && cs.display !== 'inline') bad.push(`cut off: "${t.slice(0, 40)}" in ${path(e)} (${e.scrollWidth} px of words in ${e.clientWidth})`);
  }
  return bad;
});

/** The camp's own cards, each closed in its turn, until the camp is quiet. */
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
        return { id: `${top.id}:${top.querySelector('.omTitle')?.textContent ?? ''}`, words: top.innerText.replace(/\s+/g, ' ').slice(0, 400), at: b ? mid(b) : null };
      }
      const rv = [...document.querySelectorAll('.rvCard, #recap, #autoSummary')].filter(vis).at(-1);
      if (rv) { const b = [...rv.querySelectorAll('button')].filter(vis).at(-1); return { id: `${rv.id || rv.className}`, words: rv.innerText.replace(/\s+/g, ' ').slice(0, 400), at: b ? mid(b) : null }; }
      return null;
    });
    if (!over) { q++; continue; }
    q = 0;
    seen.push(`${over.id} | ${over.words ?? ''}`);
    if (over.at) await tapAt(p, over.at);
    else { problems.push({ kind: 'stuck', what: `a card with no way out: ${over.id}`, at: 'the camp' }); break; }
  }
  return seen;
}

/** From the camp to an army's page on a tier (the war table, the army's camp, Tiers & rewards). */
async function armyPage(p, armyI, tier, problems) {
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
  return true;
}

const metaOf = (p) => p.page.evaluate(() => { const m = window.__game.meta; return { crowns: m.crowns, stones: m.stones ?? 0, stash: (m.stash ?? []).length, tickets: m.autoTickets ?? null, road: JSON.parse(JSON.stringify(m.longRoad ?? {})), daily: JSON.parse(JSON.stringify(m.daily ?? {})), xp: Object.values(m.xp ?? {}).reduce((a, b) => a + b, 0), king: m.king?.xp, clears: Object.fromEntries(Object.entries(m.armies ?? {}).map(([k, v]) => [k, v.hard?.['4']?.clears ?? 0])) }; });
const slots = (p) => p.page.evaluate(() => Object.fromEntries(['legends.run', 'legends.road', 'legends.muster', 'legends.questRun'].map((k) => { let r = null; try { r = JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { r = 'unreadable'; } return [k, r && r !== 'unreadable' ? { mode: r.mode?.kind, stage: r.stage, over: !!r.over, cleared: !!r.cleared } : r]; })));
/** The fight's numbers as the sim holds them, for the diary (the most health and gold seen). */
const numbers = (p) => p.page.evaluate(() => { const g = window.__game; const b = g.b; return { gold: g.run?.gold, speed: g.speed, hp: Math.max(0, ...(b?.units ?? []).map((u) => u.maxHp)), t: b?.t, bad: (b?.units ?? []).filter((u) => !Number.isFinite(u.hp) || !Number.isFinite(u.maxHp)).length }; });
/** The fastest speed the fight allows, set by its own button. */
async function fastest(p) {
  for (let i = 0; i < 3; i++) {
    const s = await p.page.evaluate(() => { const g = window.__game; const e = document.getElementById('speed'); const r = e.getBoundingClientRect(); return { now: g.speed, top: g.fastest?.() ?? 3, at: [r.left + r.width / 2, r.top + r.height / 2], shown: r.width > 0 }; });
    if (s.now >= s.top || !s.shown) return s.now;
    await tapAt(p, s.at);
  }
  return p.page.evaluate(() => window.__game.speed);
}

/** The watch every scenario plays under: the words scanned at each look, pictures at the moments that matter, the top numbers kept. */
function watch(p, d) {
  const seen = new Set();
  let shots = 0;
  let fights = 0;
  return async (s) => {
    for (const w of await scan(p)) {
      const key = w.replace(/\d+/g, '#');
      if (seen.has(key)) continue;
      seen.add(key);
      (d.words ??= []).push(`${w} [${s.kind} ${s.id ?? ''} stage ${s.stage}]`);
      if (shots++ < 12) await p.page.screenshot({ path: `${d.out}/words-${shots}.png` }).catch(() => {});
    }
    if (s.kind === 'fight') {
      if (!d.speed || fights++ % 40 === 0) d.speed = await fastest(p);
      const n = await numbers(p);
      d.top = { hp: Math.max(d.top?.hp ?? 0, n.hp), gold: Math.max(d.top?.gold ?? 0, n.gold ?? 0), longest: Math.max(d.top?.longest ?? 0, n.t ?? 0) };
      if (n.bad) d.problems.push({ kind: 'wrong', what: `${n.bad} fighters with health that is not a number`, at: `stage ${s.stage}` });
      const key = `fight-${s.mode}-${s.stage}`;
      if (!seen.has(key) && (s.t ?? 0) > 4000 && (d.fightShots ?? 0) < (d.fightShotsMax ?? 4) && (d.shootAll || [1, 5, 10, 15].includes(s.stage))) { seen.add(key); d.fightShots = (d.fightShots ?? 0) + 1; await p.page.screenshot({ path: `${d.out}/${key}.png` }).catch(() => {}); }
    }
    if (s.kind === 'result' && !seen.has(`res-${s.stage}-${s.banner}`) && (d.resShots ?? 0) < 4 && [1, 5, 10, 15].includes(s.stage)) { seen.add(`res-${s.stage}-${s.banner}`); d.resShots = (d.resShots ?? 0) + 1; await p.page.screenshot({ path: `${d.out}/result-${s.stage}.png` }).catch(() => {}); }
    return undefined;
  };
}

const scenarios = [];

if (ONLY.includes('army'))
  scenarios.push({
    name: `army-${ARMIES[ARMY]}-mythic`,
    save: () => maxed(),
    async go(p, d) {
      const before = await metaOf(p);
      if (!(await armyPage(p, ARMY, 4, d.problems))) return;
      await p.page.screenshot({ path: `${d.out}/tiers.png` });
      d.tierPage = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 500));
      await tapOn(p, 'Overview');
      await p.page.screenshot({ path: `${d.out}/overview.png` });
      if (!(await tapOn(p, '.asFight', 0, 1500))) return void d.problems.push({ kind: 'stuck', what: 'no Prepare Battle on the army page' });
      if (!(await tapOn(p, '#ptGo', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no March on the War Council' });
      const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 4000, verbose: true, onLook: watch(p, d) });
      d.end = r.why;
      const l = await look(p);
      const after = await metaOf(p);
      d.result = { stage: l.run?.stage, over: l.run?.over, cleared: l.run?.cleared, crowns: after.crowns - before.crowns, stash: after.stash - before.stash, xp: Math.round(after.xp - before.xp), king: after.king - before.king, clears: after.clears[ARMIES[ARMY]] - before.clears[ARMIES[ARMY]] };
      if (!l.run?.over) d.problems.push({ kind: 'wrong', what: `the run did not reach its end: ${JSON.stringify(l.run)}` });
      if (!d.recap) d.problems.push({ kind: 'wrong', what: "the run's end card never showed" });
      if (l.run?.cleared && after.stash !== before.stash) d.problems.push({ kind: 'wrong', what: `a Mythic tier cleared before put ${after.stash - before.stash} chest(s) in the stash` });
      d.campCards = await quiet(p, d.problems);
      await p.page.screenshot({ path: `${d.out}/camp-after.png` });
      const s = await slots(p);
      d.slots = s;
      if (s['legends.run'] && !s['legends.run'].over) d.problems.push({ kind: 'wrong', what: `the run ended and the device still holds it as going: ${JSON.stringify(s['legends.run'])}` });
      if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue for a run that has ended' });
    },
  });

if (ONLY.includes('road'))
  scenarios.push({
    name: `road-from-waystone-${STONE}`,
    save: () => maxed({ road: { paid: STONE, best: STONE * 10 + 3 } }),
    async go(p, d) {
      const before = await metaOf(p);
      await quiet(p, d.problems);
      await p.page.screenshot({ path: `${d.out}/camp.png` });
      if (!(await tapOn(p, '#hmRoad', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no road signpost at the camp' });
      await run(p, 1500);
      await p.page.screenshot({ path: `${d.out}/road-page.png` });
      d.roadPage = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 700));
      for (const w of await scan(p)) (d.words ??= []).push(`${w} [the road page]`);
      if (!(await tapOn(p, `Start from stage ${STONE * 10 + 1}`, 0, 2500))) return void d.problems.push({ kind: 'stuck', what: `the road page has no "Start from stage ${STONE * 10 + 1}": ${d.roadPage}` });
      let boons = 0;
      let stones = 0;
      d.fightShotsMax = 8;
      d.shootAll = true;
      const seeLook = watch(p, d);
      const r = await play(p, {
        diary: d, out: d.out, label: d.name, maxSteps: 5000, verbose: true,
        answer: async (s) => {
          if (s.id === 'roadBoons') { boons++; d.boonCard = s.words; await p.page.screenshot({ path: `${d.out}/boons-${boons}.png` }); }
          if (s.id === 'roadLoss') { d.lossCard = s.words; await p.page.screenshot({ path: `${d.out}/loss.png` }); return 'stop'; }
          return undefined;
        },
        onLook: async (s) => {
          await seeLook(s);
          // (a stretch's boss beaten and two waves of the next: far enough)
          return stones >= 1 && s.kind === 'deploy' && s.stage >= 3 && !s.move ? 'stop' : undefined;
        },
        onWave: async (s) => { if (/Walk on|Checkpoint/i.test(`${s.next ?? ''} ${s.banner ?? ''} ${s.notes ?? ''}`) || s.stage === 1) stones = (await metaOf(p)).road.paid - STONE; },
      });
      d.end = r.why;
      const after = await metaOf(p);
      d.result = { boons, stones: after.road.paid - STONE, road: after.road, crowns: after.crowns - before.crowns, ravens: after.stones - before.stones, stage: await p.page.evaluate(() => { const r = window.__game.run; return r.mode?.kind === 'road' ? (r.mode.leg - 1) * 10 + r.stage : -1; }) };
      await p.page.screenshot({ path: `${d.out}/end.png` });
      if (boons < 1) d.problems.push({ kind: 'wrong', what: 'no Boon pick was met' });
      // (home, and the waystone's card at the camp; the run waits in its own slot)
      await p.page.evaluate(() => document.getElementById('homeBtn')?.click());
      await run(p, 1500);
      d.campCards = await quiet(p, d.problems);
      d.slots = await slots(p);
      await tapOn(p, '#hmRoad', 0, 2500);
      await run(p, 1500);
      await p.page.screenshot({ path: `${d.out}/road-page-after.png` });
      d.roadPageAfter = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 700));
    },
  });

if (ONLY.includes('daily'))
  scenarios.push({
    name: 'daily',
    save: () => maxed(),
    async go(p, d) {
      const before = await metaOf(p);
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmDaily', 0, 1500))) return void d.problems.push({ kind: 'stuck', what: 'no Daily at the camp' });
      d.dailyCard = await p.page.evaluate(() => document.querySelector('#dailyCard')?.innerText.replace(/\s+/g, ' ').slice(0, 400));
      await p.page.screenshot({ path: `${d.out}/daily-card.png` });
      if (!(await tapOn(p, 'Fight!', 0, 2000))) return void d.problems.push({ kind: 'stuck', what: 'no Fight! on the daily card' });
      const r = await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 3000, verbose: true, onLook: watch(p, d) });
      d.end = r.why;
      const l = await look(p);
      const after = await metaOf(p);
      d.result = { stage: l.run?.stage, cleared: l.run?.cleared, scale: await p.page.evaluate(() => window.__game.run.mode?.scale), crowns: after.crowns - before.crowns, stash: after.stash - before.stash, daily: after.daily };
      if (l.run?.cleared && after.stash - before.stash < 1) d.problems.push({ kind: 'wrong', what: 'the daily was cleared and no chest reached the stash' });
      if (!l.run?.over) d.problems.push({ kind: 'wrong', what: `the daily did not reach its end: ${JSON.stringify(l.run)}` });
      d.campCards = await quiet(p, d.problems);
      d.slots = await slots(p);
      if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue for a daily that has ended' });
      await tapOn(p, '#hmDaily', 0, 1500);
      d.dailyCard2 = await p.page.evaluate(() => document.querySelector('#dailyCard')?.innerText.replace(/\s+/g, ' ').slice(0, 400));
      await p.page.screenshot({ path: `${d.out}/daily-card-after.png` });
    },
  });

if (ONLY.includes('auto'))
  scenarios.push({
    name: `auto-${ARMIES[AUTO_ARMY]}-mythic-x${RUNS}`,
    save: () => maxed(),
    async go(p, d) {
      const before = await metaOf(p);
      if (!(await armyPage(p, AUTO_ARMY, 4, d.problems))) return;
      await tapOn(p, 'Overview');
      if (!(await tapOn(p, '.asAuto'))) return void d.problems.push({ kind: 'stuck', what: 'no Auto on a tier already cleared' });
      // (the count: the button with that number in the row of counts)
      const at = await p.page.evaluate((n) => { const b = [...document.querySelectorAll('.asCounts button')].find((x) => x.textContent.trim() === String(n)); if (!b || b.disabled) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, RUNS);
      if (!at) return void d.problems.push({ kind: 'stuck', what: `no count of ${RUNS} to pick` });
      await tapAt(p, at);
      await run(p, 300);
      d.autoPage = await p.page.evaluate(() => [...document.querySelectorAll('.asCounts, .asHint, .asFight')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '));
      await p.page.screenshot({ path: `${d.out}/auto-pick.png` });
      if (!(await tapOn(p, '.asFight', 0, 1500))) return void d.problems.push({ kind: 'stuck', what: 'no Auto-fight button' });
      // (the War Council first, as before any march)
      if (await find(p, '#ptGo')) await tapOn(p, '#ptGo', 0, 2500);
      // (the replay plays itself: the clock is stepped and it is watched to its end)
      d.runs = [];
      let last = '';
      let still = 0;
      let seenWords = new Set();
      for (let i = 0; i < 40000; i++) {
        await run(p, 3000);
        const a = await p.page.evaluate(() => { const g = window.__game; const a = g.auto; return { auto: a ? { run: a.run, count: a.count, ended: a.ended ?? null, totals: a.totals } : null, stage: g.run?.stage, phase: g.b?.phase, t: g.b?.t, speed: g.speed, home: !document.getElementById('home').hidden, errors: window.__wd.errors.splice(0), summary: (() => { const e = document.getElementById('autoSummary'); return e && e.getBoundingClientRect().width > 0 ? e.innerText.replace(/\s+/g, ' ') : null; })(), banner: document.getElementById('autoBar')?.innerText?.replace(/\s+/g, ' ') ?? null, veils: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((v) => v.getBoundingClientRect().width > 0).map((v) => `${v.id}: ${v.innerText.replace(/\s+/g, ' ').slice(0, 300)}`) }; });
        for (const e of [...a.errors, ...p.errors.splice(0)]) d.problems.push({ kind: 'error', what: e, at: `auto run ${a.auto?.run}` });
        if (a.auto && a.auto.run !== d.runs.length) { d.runs.push({ run: a.auto.run, at: i, totals: { ...a.auto.totals } }); console.log(`  auto run ${a.auto.run}/${a.auto.count} · totals ${JSON.stringify(a.auto.totals)} · ×${a.speed}`); if ([1, 5, 10].includes(a.auto.run)) await p.page.screenshot({ path: `${d.out}/auto-run-${a.auto.run}.png` }); }
        if (i % 25 === 0) for (const w of await scan(p)) { const k = w.replace(/\d+/g, '#'); if (!seenWords.has(k)) { seenWords.add(k); (d.words ??= []).push(`${w} [auto run ${a.auto?.run}]`); } }
        const sign = JSON.stringify([a.auto?.run, a.stage, a.phase, Math.floor((a.t ?? 0) / 2000), a.summary, a.veils]);
        still = sign === last ? still + 1 : 0;
        last = sign;
        if (!a.auto || a.auto.ended || a.summary || a.veils.length) { d.ended = a; break; }
        if (still > 30) { d.problems.push({ kind: 'stuck', what: `the auto-replay stands still: ${JSON.stringify(a).slice(0, 400)}` }); break; }
      }
      await run(p, 1500);
      await p.page.screenshot({ path: `${d.out}/auto-end.png` });
      d.endCard = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil, #autoSummary, #recap')].filter((v) => v.getBoundingClientRect().width > 0).map((v) => `${v.id}: ${v.innerText.replace(/\s+/g, ' ').slice(0, 500)}`));
      for (const w of await scan(p)) (d.words ??= []).push(`${w} [the auto-replay's end]`);
      const after = await metaOf(p);
      d.result = { crowns: after.crowns - before.crowns, tickets: after.tickets, clears: after.clears[ARMIES[AUTO_ARMY]] - before.clears[ARMIES[AUTO_ARMY]], xp: Math.round(after.xp - before.xp), stash: after.stash - before.stash };
      if (d.result.clears !== RUNS) d.problems.push({ kind: 'wrong', what: `asked for ${RUNS} runs and the army counts ${d.result.clears} more clears` });
      if ((after.tickets?.used ?? 0) !== RUNS) d.problems.push({ kind: 'wrong', what: `asked for ${RUNS} runs and ${after.tickets?.used} tickets are spent` });
      // (out of the summary to the camp: no run left going, no Continue)
      const r = await play(p, { diary: d, out: d.out, label: `${d.name}-after`, maxSteps: 60, campCards: false });
      d.after = r.why;
      d.campCards = await quiet(p, d.problems);
      d.slots = await slots(p);
      await p.page.screenshot({ path: `${d.out}/camp-after.png` });
      const s = d.slots['legends.run'];
      if (s && !s.over) d.problems.push({ kind: 'wrong', what: `the auto-replay ended and the device still holds a run as going: ${JSON.stringify(s)}` });
      if (await find(p, '.hmCont')) d.problems.push({ kind: 'wrong', what: 'the camp offers Continue after the auto-replay' });
    },
  });

/** `--only shots`: the late save's pages a run does not pass through: the road page with thirty-six waystones claimed, a Boon pick with
 *  one and two Boons left to find, a fight's HUD with a long walk's gold, and a waystone's card on a save with every hero collected. */
if (ONLY.includes('shots')) {
  scenarios.push({
    name: 'shots-road-36',
    save: () => maxed({ road: { paid: 36, best: 363 } }),
    async go(p, d) {
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmRoad', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no road signpost at the camp' });
      await run(p, 1500);
      await p.page.screenshot({ path: `${d.out}/road-page-36.png` });
      d.roadPage = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].at(-1)?.innerText.replace(/\s+/g, ' ').slice(0, 700));
      // (the page never scrolls: its Back and its ways on must be on the screen)
      d.fit = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:last-of-type button, .omVeil:last-of-type .omChoice')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return { words: e.innerText.replace(/\s+/g, ' ').slice(0, 40), top: Math.round(r.top), foot: Math.round(r.bottom), on: r.top >= 0 && r.bottom <= innerHeight + 1 }; }));
      for (const f of d.fit) if (!f.on) d.problems.push({ kind: 'wrong', what: `on the road page "${f.words}" is off the screen (${f.top} to ${f.foot} of ${H})` });
      for (const w of await scan(p)) (d.words ??= []).push(`${w} [the road page]`);
      // (a tap on the next waystone, unlit: its line)
      const at = await p.page.evaluate(() => { const c = document.querySelector('.omVeil:last-of-type canvas'); const r = c?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; });
      d.mapBox = at;
      if (!(await tapOn(p, 'Start from stage 361', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no start from stage 361' });
      if (!(await tapOn(p, '#ptGo', 0, 2500))) d.note = 'no War Council before the road';
      await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 400, onLook: (s) => (s.kind === 'fight' && (s.t ?? 0) > 6000 ? 'stop' : undefined) });
      // (a long walk's gold, as the sim's bot held it at stage 330)
      await p.page.evaluate(() => { const g = window.__game; g.run.gold = 64055; g.refresh(); });
      await run(p, 300);
      await p.page.screenshot({ path: `${d.out}/fight-361-gold.png` });
      d.gold = await p.page.evaluate(() => { const e = document.getElementById('gold'); const r = e.getBoundingClientRect(); const n = e.nextElementSibling?.getBoundingClientRect(); return { words: e.innerText, right: Math.round(r.right), next: n ? Math.round(n.left) : null, cut: e.scrollWidth > e.clientWidth + 1 }; });
      for (const w of await scan(p)) (d.words ??= []).push(`${w} [the fight at stage 361]`);
      d.top = await numbers(p);
    },
  });
  for (const left of [1, 2])
    scenarios.push({
      name: `shots-boons-${left}-left`,
      save: () => maxed({ road: { paid: 2, best: 23 } }),
      async go(p, d) {
        await quiet(p, d.problems);
        if (!(await tapOn(p, '#hmRoad', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no road signpost at the camp' });
        if (!(await tapOn(p, 'Start from stage 21', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no start from stage 21' });
        await tapOn(p, '#ptGo', 0, 2500);
        // (the run holds every Boon but `left`: the pick at its mid-boss is of what is left)
        await p.page.evaluate(([ids, left]) => { window.__game.run.relics = ids.slice(0, ids.length - left); }, [saves.ROAD_BOON_IDS, left]);
        let seen = 0;
        await play(p, {
          diary: d, out: d.out, label: d.name, maxSteps: 1500,
          answer: async (s) => {
            if (s.id !== 'roadBoons') return undefined;
            seen++;
            await p.page.waitForTimeout(1500);
            await p.page.screenshot({ path: `${d.out}/boons-${left}-left.png` });
            d.boonCard = s.words;
            d.picks = await p.page.evaluate(() => [...document.querySelectorAll('.omVeil:last-of-type .rbCard, .omVeil:last-of-type [data-pick], .omVeil:last-of-type .omPick')].filter((e) => e.getBoundingClientRect().width > 0).length);
            return undefined;
          },
          onLook: (s) => (seen && s.kind === 'deploy' && s.stage >= 6 && !s.move ? 'stop' : undefined),
        });
        if (!seen) d.problems.push({ kind: 'wrong', what: `no Boon pick with ${left} left` });
        d.held = await p.page.evaluate(() => window.__game.run.relics?.length);
        if (d.held !== saves.ROAD_BOON_IDS.length - left + 1) d.problems.push({ kind: 'wrong', what: `after the pick the run holds ${d.held} Boons, not ${saves.ROAD_BOON_IDS.length - left + 1}` });
      },
    });
  scenarios.push({
    name: 'shots-waystone-2-collected',
    save: () => maxed({ road: { paid: 1, best: 13 } }),
    async go(p, d) {
      const before = await metaOf(p);
      await quiet(p, d.problems);
      if (!(await tapOn(p, '#hmRoad', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no road signpost at the camp' });
      if (!(await tapOn(p, 'Start from stage 11', 0, 2500))) return void d.problems.push({ kind: 'stuck', what: 'no start from stage 11' });
      await tapOn(p, '#ptGo', 0, 2500);
      let paid = 1;
      await play(p, { diary: d, out: d.out, label: d.name, maxSteps: 2500, onWave: async () => { paid = (await metaOf(p)).road.paid; }, onLook: (s) => (paid >= 2 && s.kind === 'deploy' && !s.move ? 'stop' : undefined) });
      await p.page.screenshot({ path: `${d.out}/past-waystone-2.png` });
      await p.page.evaluate(() => document.getElementById('homeBtn')?.click());
      await run(p, 1500);
      // (the camp's card for the waystone passed: its words kept, and its picture)
      await p.page.waitForTimeout(800);
      await run(p, 600);
      await p.page.screenshot({ path: `${d.out}/waystone-2-card.png` });
      d.campCards = await quiet(p, d.problems);
      const after = await metaOf(p);
      d.result = { road: after.road, crowns: after.crowns - before.crowns, ravens: after.stones - before.stones };
      if (!d.campCards.some((c) => /nothing left to learn|renewed oath/.test(c))) d.problems.push({ kind: 'wrong', what: `the waystone's card does not say where its shard went: ${JSON.stringify(d.campCards)}` });
      if (d.campCards.some((c) => /plea from a hero/.test(c))) d.problems.push({ kind: 'wrong', what: 'the card names a plea from a hero on a save with none left to plead' });
    },
  });
}

for (const sc of scenarios.filter((x) => x.name.includes(ONE))) {
  const d = { name: sc.name, cards: [], waves: [], problems: [], steps: 0, out: `${OUT}/${sc.name}` };
  outDir(`${opt('--name', 'page')}/${sc.name}`);
  const t0 = Date.now();
  console.log(`\n== ${sc.name}`);
  const p = await open(browser, port, { width: W, height: H, save: sc.save(), settings: { speed: 2 } });
  try {
    await sc.go(p, d);
  } catch (err) {
    d.problems.push({ kind: 'error', what: `the scenario threw: ${String(err?.stack ?? err).slice(0, 600)}` });
    await p.page.screenshot({ path: `${d.out}/threw.png` }).catch(() => {});
  }
  for (const e of p.errors.splice(0)) d.problems.push({ kind: 'error', what: e, at: 'the end' });
  d.secs = Math.round((Date.now() - t0) / 1000);
  await p.context.close().catch(() => {});
  const { diary, ...rest } = d;
  report.push(rest);
  console.log(`   ${d.secs} s · ${d.waves.length} waves · ${d.cards.length} cards · ${d.problems.length} problem(s) · result ${JSON.stringify(d.result ?? null)}`);
  for (const w of d.words ?? []) console.log(`   words: ${w}`);
  for (const x of d.problems) console.log(`   !! ${x.kind}: ${x.what}${x.at ? ` (${x.at})` : ''}`);
  writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
}
await browser.close();
server.close();
const bad = report.reduce((n, d) => n + d.problems.length, 0);
console.log(`\n${report.length} scenario(s), ${bad} problem(s); the report and pictures are in ${OUT}/`);
process.exit(bad ? 1 : 0);
