// FIX-RUNS (docs/notes/fix-runs.md): a player for whole runs. It reads the screen for what is up (a card, the result, the recap, an
// event, the deploy, a fight) and answers it with a real tap where a player's finger would go, stepping the game's clock in between, and
// it keeps a diary: every card met, every wave's end, and every thing a player would call broken:
//   error      a page error, an unhandled rejection, a fault the page logged
//   stack      two cards up at once
//   stuck      the same screen for a long while with nothing answering the taps
//   mismatch   the run on the device not the run on the page after a wave was settled
import { look, run } from './lib.mjs';

/** What to tap, read from the page: the first thing in this order that is up. */
const read = (p, opts = {}) => p.page.evaluate((opts) => {
  const g = window.__game;
  const vis = (e) => !!e && !e.hidden && e.getBoundingClientRect().width > 0 && (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : e.offsetParent !== null);
  const mid = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + Math.min(r.height / 2, 40))]; };
  const txt = (e) => (e?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const phase = g.b?.phase;
  const veils = [...document.querySelectorAll('.omVeil')].filter(vis);
  const base = { phase, t: g.b?.t, stage: g.run?.stage, mode: g.run?.mode?.kind, veilIds: veils.map((v) => v.id || txt(v.querySelector('.omTitle'))), home: !document.getElementById('home').hidden };
  // (a film playing over everything: watched, or skipped by its own button)
  const skip = [...document.querySelectorAll('.efSkip')].filter(vis)[0];
  if (skip) return { ...base, kind: 'film', at: mid(skip) };
  // (a skill's sheet, opened by a stray tap on a row: closed by its own button)
  const sheet = [...document.querySelectorAll('.fsCard .fsClose')].filter(vis)[0];
  if (sheet) return { ...base, kind: 'over', id: 'fsCard', at: mid(sheet), words: '' };
  // (the camp is up: the run's part is over; the camp's own cards are the caller's to answer)
  if (base.home && !opts.campCards) return { ...base, kind: 'home' };
  const veil = veils.at(-1);
  if (veil) {
    const title = txt(veil.querySelector('.omTitle')) || veil.id;
    const choice = [...veil.querySelectorAll('.omChoice, .omPick, .bnPick, .rlPick, [data-pick]')].filter((e) => vis(e) && !e.disabled && !e.classList.contains('on'));
    const prim = [...veil.querySelectorAll('.omPrimary')].filter((b) => vis(b) && !b.disabled);
    const back = [...veil.querySelectorAll('.omBack')].filter(vis);
    return { ...base, kind: 'card', id: veil.id, title, words: txt(veil).slice(0, 300), choices: choice.map((c) => ({ at: mid(c), text: txt(c).slice(0, 60) })), primary: prim.length ? { at: mid(prim.at(-1)), text: txt(prim.at(-1)) } : null, back: back.length ? { at: mid(back[0]), text: txt(back[0]) } : null };
  }
  const ev = [...document.querySelectorAll('#events button')].filter((b) => vis(b) && !b.disabled);
  if (ev.length && vis(document.getElementById('events')) && document.getElementById('events').classList.contains('open')) return { ...base, kind: 'event', at: mid(ev[0]), words: txt(document.getElementById('events')).slice(0, 200) };
  const rc = [...document.querySelectorAll('#recap button')].filter(vis);
  if (rc.length) return { ...base, kind: 'recap', at: mid(rc.at(-1)), words: txt(document.getElementById('recap')).slice(0, 400) };
  const boss = document.getElementById('bossCard');
  if (vis(boss)) return { ...base, kind: 'bossCard', at: mid(boss), words: txt(boss).slice(0, 100) };
  // (anything else over the page that waits for a tap: a reveal, a film, a king's moment)
  const over = [...document.querySelectorAll('.rvCard, #reveal, #revealHost, .kmVeil, .scLayer, #sceneLayer, .pvRoot, .rdLoss, .rdCheck, .rbCard, .duelCard, #autoSummary')].filter(vis);
  if (over.length) {
    const b = [...over.at(-1).querySelectorAll('button')].filter((x) => vis(x) && !x.disabled);
    return { ...base, kind: 'over', id: over.at(-1).id || over.at(-1).className, at: b.length ? mid(b.at(-1)) : [innerWidth / 2, innerHeight / 2], buttons: b.map(txt), words: txt(over.at(-1)).slice(0, 200) };
  }
  const res = document.getElementById('result');
  if (vis(res)) {
    const nx = document.getElementById('next');
    const leave = document.getElementById('qbLeave');
    return { ...base, kind: 'result', at: vis(nx) ? mid(nx) : mid(res), next: vis(nx) ? txt(nx) : null, leave: vis(leave) ? mid(leave) : null, passing: !!g.passing, banner: txt(document.getElementById('banner')), summary: txt(document.getElementById('summary')), notes: txt(document.getElementById('waveNotes')).slice(0, 300) };
  }
  if (base.home) return { ...base, kind: 'home' };
  const btn = (id) => { const e = document.getElementById(id); return vis(e) && !e.disabled ? mid(e) : null; };
  // (the War Council, up before a run begins: march with the party as it stands)
  if (btn('ptGo')) return { ...base, kind: 'over', id: 'council', at: btn('ptGo'), words: 'War Council' };
  if (phase === 'deploy') {
    const gold = g.run.gold;
    const hire = document.getElementById('summon');
    const cost = Number(txt(hire).replace(/\D/g, '') || 9999);
    return { ...base, kind: 'deploy', fight: btn('fight'), hire: vis(hire) && !hire.disabled && gold >= cost ? mid(hire) : null, auto: btn('auto'), merge: btn('mergeAll'), placed: g.b.units.filter((u) => u.side === 'hero').length, roster: g.run.roster.length, status: txt(document.getElementById('status')), move: document.body.dataset.move ?? null, intro: !!g.intro };
  }
  const ready = [...document.querySelectorAll('.fhRow.ready .fhPic')].filter(vis).map(mid);
  return { ...base, kind: phase === 'fight' ? 'fight' : 'ended', ready, paused: g.paused ?? null, picked: g.hud?.picked ?? null, endWait: Math.round(g.endWait ?? 0), settled: !!g.settled };
}, { campCards: !!opts.campCards });

const tap = async (p, at) => { await p.page.touchscreen.tap(at[0], at[1]); await p.page.waitForTimeout(40); };

/** Compare the run kept on the device with the page's, once a wave has settled. */
const savedRun = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const r = g.run;
  const key = r.mode?.kind === 'quest' ? 'legends.questRun' : r.mode?.kind === 'muster' ? 'legends.muster' : r.mode?.kind === 'road' ? 'legends.road' : 'legends.run';
  let s = null;
  try { s = JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { /* (unreadable) */ }
  const pick = (x) => x && { seed: x.seed, stage: x.stage, gold: x.gold, over: !!x.over, cleared: !!x.cleared, lives: x.lives, roster: x.roster?.length, mode: x.mode?.kind };
  return { page: pick(r), saved: pick(s), crowns: g.meta.crowns, stones: g.meta.stones ?? 0 };
});

/**
 * Play until `until(state, diary)` says stop, the camp is reached, or `maxSteps` looks have been taken.
 * opts: hires (how eagerly to hire: 1 always), ults (tap ready ultimates), onLook(s) (a hook each look, may return 'stop'),
 *       answer(s) (choose what to tap on a card: return {at} or undefined for the default), label.
 */
export async function play(p, opts = {}) {
  const diary = opts.diary ?? { cards: [], waves: [], problems: [], steps: 0 };
  const note = (kind, what, more = {}) => {
    diary.problems.push({ kind, what, ...more });
    console.log(`  !! ${opts.label ?? ''} ${kind}: ${what} ${more.detail ? `| ${String(more.detail).slice(0, 700)}` : ''}`);
  };
  const shot = async (name) => { if (opts.out) await p.page.screenshot({ path: `${opts.out}/${name}.png` }).catch(() => {}); };
  let last = '';
  let same = 0;
  let lastWave = '';
  for (let step = 0; step < (opts.maxSteps ?? 4000); step++) {
    diary.steps++;
    const s = await read(p, opts);
    for (const e of await p.page.evaluate(() => window.__wd.errors.splice(0))) note('error', e, { at: `${s.mode} stage ${s.stage} ${s.kind}` });
    for (const e of p.errors.splice(0)) note('error', e, { at: `${s.mode} stage ${s.stage} ${s.kind}` });
    if (s.veilIds.length > 1) {
      const key = s.veilIds.join(' + ');
      if (!diary.stacks?.includes(key)) { (diary.stacks ??= []).push(key); note('stack', key, { at: `${s.mode} stage ${s.stage}` }); await shot(`stack-${diary.stacks.length}`); }
    }
    const stop = await opts.onLook?.(s, diary);
    if (stop === 'stop') return { diary, state: s, why: 'hook' };
    // (the same screen, look after look: something is not answering)
    const sign = s.kind === 'film' && opts.films === 'watch' ? `film${Math.floor(same / 200)}` : JSON.stringify([s.kind, s.id, s.title, s.phase, s.stage, s.kind === 'fight' ? Math.floor((s.t ?? 0) / 3000) : 0, s.banner, s.next, s.words?.slice(0, 80), s.placed, s.roster]);
    same = sign === last ? same + 1 : 0;
    last = sign;
    if (same === (opts.stuckAfter ?? 40)) {
      note('stuck', `${s.kind} ${s.id ?? ''} ${s.title ?? ''} ${s.banner ?? ''} ${s.status ?? ''}`, { at: `${s.mode} stage ${s.stage}`, detail: JSON.stringify(s) });
      await shot(`stuck-${diary.problems.length}`);
      return { diary, state: s, why: 'stuck' };
    }
    if (s.kind === 'film') {
      diary.films = (diary.films ?? 0) + 1;
      // (films play on the real clock: watched to the end, or a moment and then Skip)
      if (opts.films === 'watch' && same < 120) await p.page.waitForTimeout(1000);
      else { await p.page.waitForTimeout(1500); await tap(p, s.at); }
      await run(p, 300);
      continue;
    }
    if (s.kind === 'card') {
      if (!diary.cards.includes(`${s.id}:${s.title}`)) diary.cards.push(`${s.id}:${s.title}`);
      const mine = await opts.answer?.(s, diary);
      if (mine === 'stop') return { diary, state: s, why: 'answer' };
      if (mine?.at) await tap(p, mine.at);
      else if (s.primary) {
        // (a card with a choice to make and a way on: the first choice, then the way on)
        if (s.choices.length && /choose|pick|take|which/i.test(s.words) && !same) await tap(p, s.choices[0].at);
        else await tap(p, s.primary.at);
      } else if (s.choices.length && same < 3) await tap(p, s.choices[same % s.choices.length].at);
      else if (s.back) await tap(p, s.back.at);
      else if (s.choices.length) await tap(p, s.choices[same % s.choices.length].at);
      await p.page.waitForTimeout(120);
      await run(p, 400);
      continue;
    }
    if (s.kind === 'event' || s.kind === 'recap' || s.kind === 'bossCard' || s.kind === 'over') {
      const key = `${s.kind}:${s.id ?? ''}:${(s.words ?? '').slice(0, 50)}`;
      if (!diary.cards.includes(key)) diary.cards.push(key);
      if (s.kind === 'recap') { diary.recap = s.words; await shot(`recap-${diary.waves.length}`); }
      await tap(p, s.at);
      await p.page.waitForTimeout(150);
      await run(p, 500);
      continue;
    }
    if (s.kind === 'result') {
      const key = `${s.mode}:${s.stage}:${s.banner}`;
      if (key !== lastWave) {
        lastWave = key;
        const sv = await savedRun(p);
        diary.waves.push({ banner: s.banner, summary: s.summary, notes: s.notes, next: s.next, ...sv });
        if (opts.verbose) console.log(`  ${opts.label ?? ''} ${s.banner} | ${s.summary} | next: ${s.next} | crowns ${sv.crowns}`);
        if (sv.saved && sv.page && !sv.page.over && JSON.stringify(sv.saved) !== JSON.stringify(sv.page)) note('mismatch', 'the saved run is not the page\'s run after a wave settled', { detail: JSON.stringify(sv) });
        await opts.onWave?.(s, diary, sv);
      }
      // (a passing card goes by itself; tapped now and then, as a player in a hurry does)
      if (!s.passing || (opts.tapPassing ?? true)) await tap(p, s.at);
      await p.page.waitForTimeout(80);
      await run(p, 500);
      continue;
    }
    if (s.kind === 'home') return { diary, state: s, why: 'home' };
    if (s.kind === 'deploy') {
      if (s.move || s.intro) { await run(p, 700); continue; }
      if (s.hire && (opts.hires ?? 1) && s.roster < 10) { await tap(p, s.hire); await run(p, 200); continue; }
      if (s.merge && same < 6) { await tap(p, s.merge); await run(p, 300); continue; }
      if (s.auto && s.placed < Math.min(5, s.roster) && same < 4) { await tap(p, s.auto); await run(p, 400); continue; }
      if (s.fight) { await tap(p, s.fight); await run(p, 400); continue; }
      // (no Auto place on this save, or nothing to place: the sim's own arranger, as the soak does)
      if (s.roster && !s.placed) await p.page.evaluate(() => window.__game.autoArrange(true));
      await run(p, 400);
      continue;
    }
    if (s.kind === 'fight') {
      if (s.paused) { note('paused', `a fight held (${s.paused}) with no card up`, { at: `stage ${s.stage}` }); await p.page.evaluate(() => window.__game.resumeFight()); }
      if (s.picked != null) await p.page.evaluate(() => window.__game.hud.pick(null));
      if ((opts.ults ?? true) && s.ready.length && step % 3 === 0) await tap(p, s.ready[0]);
      await run(p, opts.fightStep ?? 1500);
      continue;
    }
    // (the fight has ended and nothing is up yet: the end's wait, a show finishing)
    await run(p, 500);
  }
  return { diary, state: await look(p), why: 'steps' };
}
