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
  const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis);
  const base = { phase, t: g.b?.t, stage: g.run?.stage, over: !!g.run?.over, mode: g.run?.mode?.kind, veilIds: veils.map((v) => v.id || txt(v.querySelector('.omTitle'))), home: !document.getElementById('home').hidden };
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
  // (any other layer the page can put up, from the Back rules' own list (`backRules.ts`): its way out by its words, else Back itself)
  const layers = ['#cutscene:not([hidden])', '#ask:not([hidden])', '#tip:not([hidden])', '.fhSheet:not([hidden])', '.chestShow', '.dayCard', '.qcWrap', '.ulBack', '.uiSheet:not([hidden])', 'dialog.heroArtViewer[open]', '.twOverlay:not([hidden])', '.spOverlay', '#settings:not([hidden])', '#shop', '#stall', '#hmSheet:not([hidden])', '#gacha:not([hidden])', '.ebLayer', '.earnedArrival'];
  for (const sel of layers) {
    const layer = [...document.querySelectorAll(sel)].filter(vis).at(-1);
    if (!layer) continue;
    const out = [...layer.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled && /^(‹ ?)?(Back|Close|Not now|Skip|Continue|Got it|OK|Done|Retain Hero)/.test(txt(b)))[0];
    return { ...base, kind: 'layer', id: sel, at: out ? mid(out) : null, words: txt(layer).slice(0, 120) };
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

/** RESTLESS: the things a restless finger can reach now (each a point on the screen), for the phase. */
const pokes = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const vis = (e) => !!e && !e.hidden && e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const mid = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
  const one = (sel) => [...document.querySelectorAll(sel)].filter((e) => vis(e) && !e.disabled).map(mid);
  const box = (u) => { const b = g.spriteBox?.(u.id); return b && b.y > 100 && b.y + b.h < innerHeight - 320 && b.x > 0 && b.x + b.w < innerWidth ? [Math.round(b.x + b.w / 2), Math.round(b.y + b.h / 2)] : null; };
  const units = g.b?.units ?? [];
  return {
    phase: g.b?.phase,
    pause: one('#pause'), gear: one('#gear'), speed: one('#speed'), mute: one('#mute'), spell: one('#spellBtn'), nodes: one('#spellFan .sfNode'), horn: one('.ehFight'),
    chips: one('.fhRow .fhChip'), rows: one('.fhRow .fhPic'), back: one('.fhlBack'), tactic: one('#tacticBtn'), form: one('#formBtn'), ultDock: one('#ultDock button'), advance: one('#advance'),
    traits: one('#traits .trait'), satchel: one('#satchelBtn'), seal: one('#relicSeal'), bench: one('#bench .card'), recycle: one('#bench .card .recycle'), home: one('#homeBtn'),
    heroes: units.filter((u) => u.side === 'hero' && u.alive).map(box).filter(Boolean), foes: units.filter((u) => u.side === 'foe' && u.alive).map(box).filter(Boolean),
    runes: one('.rfRune'),
  };
});

/** What is drawn against what is fought: every fighter of the battle has its sprite on the board, shown, at a real place and size; in a
 *  fight every hero of the player's has its row; nothing drawn for a fighter the battle no longer holds. */
const drawn = (p) => p.page.evaluate(() => {
  const g = window.__game;
  const b = g.b;
  if (!b || !g.sprites || g.homeUp) return [];
  const bad = [];
  // (a boss waits unseen for its entrance: not a fighter missing)
  const entrance = !!g.intro;
  // (a deploy at rest: a hero of the player's whose middle lies under a button of the HUD cannot be seen or picked up)
  if (b.phase === 'deploy' && !entrance && Math.abs((g.zoom ?? 1) - (g.tzoom ?? 1)) < 0.01) {
    const covers = ['formBtn', 'tacticBtn', 'top', 'relicSeal'].map((id) => [id, document.getElementById(id)]).filter(([, e]) => e && !e.hidden && e.getBoundingClientRect().width > 0).map(([id, e]) => [id, e.getBoundingClientRect()]);
    for (const u of b.units) {
      if (u.side !== 'hero' || !u.alive) continue;
      const box = g.spriteBox?.(u.id);
      if (!box) continue;
      const x = box.x + box.w / 2;
      const y = box.y + box.h / 2;
      for (const [id, r] of covers) if (x > r.left && x < r.right && y > r.top && y < r.bottom) bad.push(`COVERED a placed hero stands under #${id} at the deploy's own framing`);
      if (x < 0 || x > innerWidth || y < 0) bad.push('COVERED a placed hero stands off the screen at the deploy\'s own framing');
    }
  }
  for (const u of b.units) {
    const s = g.sprites.get(u.id);
    if (!s) { bad.push(`no sprite for ${u.side} ${u.def} (alive ${u.alive})`); continue; }
    const r = s.root;
    if (r.destroyed || !r.parent) { bad.push(`${u.def}'s sprite is off the stage`); continue; }
    if (u.alive && u.u >= 0 && (!r.visible || !(r.alpha > 0.05)) && !u.hidden && !u.stealth && b.phase === 'deploy' && !entrance) bad.push(`${u.side} ${u.def} is alive and not shown (visible ${r.visible}, alpha ${r.alpha})`);
    if (!Number.isFinite(r.x) || !Number.isFinite(r.y) || !Number.isFinite(r.scale.x) || r.scale.x === 0) bad.push(`${u.def}'s sprite has no real place or size (${r.x}, ${r.y}, x${r.scale.x})`);
    if (u.alive && u.u >= 0 && b.phase === 'deploy' && !entrance) { const box = g.spriteBox?.(u.id); if (!box || !(box.w > 4) || !(box.h > 4)) bad.push(`${u.side} ${u.def} has no box on the screen in a deploy (${JSON.stringify(box)})`); }
  }
  for (const id of g.sprites.keys()) if (!b.units.some((u) => u.id === id)) bad.push(`a sprite for a fighter that is gone (${id})`);
  if (b.phase === 'fight') {
    const mine = b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.tag !== undefined).length;
    const rows = document.querySelectorAll('#fightHud .fhRow, .fhRow').length;
    if (rows && mine && rows < mine && g.hud?.picked == null) bad.push(`${mine} heroes fight and the fight HUD has ${rows} rows`);
  }
  return bad;
});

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
  let seed = (opts.seed ?? 12345) >>> 0;
  const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  let last = '';
  let same = 0;
  let lastWave = '';
  for (let step = 0; step < (opts.maxSteps ?? 4000); step++) {
    diary.steps++;
    const s = await read(p, opts);
    for (const e of await p.page.evaluate(() => window.__wd.errors.splice(0))) note('error', e, { at: `${s.mode} stage ${s.stage} ${s.kind}` });
    for (const e of p.errors.splice(0)) note('error', e, { at: `${s.mode} stage ${s.stage} ${s.kind}` });
    for (const w of await p.page.evaluate(() => window.__wd.swallowed.splice(0))) if (!(diary.swallowed ??= []).includes(w)) diary.swallowed.push(w);
    if (s.veilIds.length > 1) {
      const key = s.veilIds.join(' + ');
      if (!diary.stacks?.includes(key)) { (diary.stacks ??= []).push(key); note('stack', key, { at: `${s.mode} stage ${s.stage}` }); await shot(`stack-${diary.stacks.length}`); }
    }
    if ((s.kind === 'fight' || s.kind === 'deploy') && !s.move && step % 2 === 0) {
      for (const w of await drawn(p)) {
        const key = w.replace(/\d+/g, 'N');
        // (a hero under a button: counted, by the wave, not flagged each time)
        if (w.startsWith('COVERED')) { { const l = ((diary.covered ??= {})[w] ??= []); if (!l.includes(s.stage)) l.push(s.stage); } if (!diary.coveredShot) { diary.coveredShot = true; await shot('covered'); } continue; }
        if ((diary.drawnSeen ??= []).includes(key)) continue;
        diary.drawnSeen.push(key);
        note('drawn', w, { at: `${s.mode} stage ${s.stage} ${s.kind} t ${s.t}` });
        await shot(`drawn-${diary.problems.length}`);
      }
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
    // (BACK-ONLY: everything that is up is answered with the phone's Back (Escape), never its own button; the War Council is marched, a
    //  pick that must be made is made, and a screen Back cannot leave shows as stuck)
    if (opts.backOnly && ['film', 'card', 'layer', 'event', 'recap', 'bossCard', 'over', 'result'].includes(s.kind) && s.id !== 'council' && !(s.kind === 'result' && s.passing) && same < 30) {
      const key = `back:${s.kind}:${s.id ?? ''}:${s.title ?? ''}`;
      if (!diary.cards.includes(key)) diary.cards.push(key);
      if (s.kind === 'result' && key !== lastWave) { lastWave = key + s.banner; diary.waves.push({ banner: s.banner, summary: s.summary, notes: s.notes, next: s.next }); }
      if (s.kind === 'recap') diary.recap = s.words;
      if (s.kind === 'film') await p.page.waitForTimeout(1200);
      await p.page.keyboard.press('Escape');
      await p.page.waitForTimeout(160);
      await run(p, 450);
      continue;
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
    if (s.kind === 'layer') {
      const key = `layer:${s.id}`;
      if (!diary.cards.includes(key)) diary.cards.push(key);
      if (s.at && same % 4 !== 3) await tap(p, s.at);
      else await p.page.keyboard.press('Escape');
      await p.page.waitForTimeout(150);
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
        // (the card's pay against the purse: "+41 · +23 · 0:14" is gold and crowns; what the purse gained beyond the card is listed, to be read)
        const said = /^\+(\d+) · \+(\d+)/.exec(s.summary ?? '');
        if (said && diary.crownsWas !== undefined && sv.crowns - diary.crownsWas !== Number(said[2])) (diary.payOdd ??= []).push(`${s.banner}: the card says +${said[2]} crowns, the purse moved ${sv.crowns - diary.crownsWas} (${s.notes})`);
        diary.crownsWas = sv.crowns;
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
    if (s.kind === 'home') {
      // (RESTLESS: Back in a deploy is Home: the run is carried on from the camp's Continue)
      if (opts.restless && !(await p.page.evaluate(() => window.__game.run.over)) && same < 12) {
        const cont = await p.page.evaluate(() => { const e = document.querySelector('.hmCont'); if (!e || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        if (cont) { (diary.did ??= {}).continue = (diary.did.continue ?? 0) + 1; await tap(p, cont); await p.page.waitForTimeout(200); await run(p, 1500); continue; }
        await p.page.waitForTimeout(300); await run(p, 600);
        continue;
      }
      return { diary, state: s, why: 'home' };
    }
    // (RESTLESS: something poked, as a finger that cannot keep still pokes it)
    if (opts.restless && (s.kind === 'fight' || s.kind === 'deploy') && !s.move && !s.intro && rnd() < (s.kind === 'fight' ? 0.45 : 0.35)) {
      const k = await pokes(p);
      const pick = (a) => a[Math.floor(rnd() * a.length)];
      const did = (name) => { (diary.did ??= {})[name] = (diary.did[name] ?? 0) + 1; diary.last = [...(diary.last ?? []).slice(-12), `${name}@${s.kind}${s.stage}`]; };
      const drag = async (a, b) => {
        const cdp = (p.cdp ??= await p.context.newCDPSession(p.page));
        const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
        await touch('touchStart', [a]);
        for (let i = 1; i <= 8; i++) { await touch('touchMove', [[a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8]]); await p.page.waitForTimeout(12); }
        await touch('touchEnd', []);
      };
      const fightActs = ['pause', 'gear', 'speed', 'mute', 'spell', 'horn', 'chip', 'hero', 'foe', 'escape', 'tactic', 'ultDock', 'row', 'hide'];
      const deployActs = ['form', 'trait', 'satchel', 'seal', 'dragHero', 'dragBench', 'heroTap', 'benchTap', 'gear', 'speed', 'escape', 'recycle', 'rune', 'foe', 'hide'];
      const act = pick(s.kind === 'fight' ? fightActs : deployActs);
      if (act === 'escape') { did(act); await p.page.keyboard.press('Escape'); }
      else if (act === 'hide') { did(act); await p.page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }); await p.page.waitForTimeout(150); await p.page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }); }
      else if (act === 'spell' && k.spell.length) {
        did(act);
        await tap(p, k.spell[0]); await p.page.waitForTimeout(120); await run(p, 200);
        const k2 = await pokes(p);
        if (k2.nodes.length) { await tap(p, pick(k2.nodes)); await run(p, 200); const to = pick([...k2.foes, ...k2.heroes]); if (to) await tap(p, to); }
      } else if (act === 'horn' && k.horn.length) { did(act); await tap(p, k.horn[0]); }
      else if (act === 'chip' && k.chips.length) { did(act); await tap(p, pick(k.chips)); }
      else if (act === 'row' && k.rows.length) { did(act); await tap(p, pick(k.rows)); }
      else if ((act === 'hero' || act === 'heroTap') && k.heroes.length) { did(act); await tap(p, pick(k.heroes)); }
      else if (act === 'foe' && k.foes.length) { did(act); await tap(p, pick(k.foes)); }
      else if (act === 'dragHero' && k.heroes.length > 1) { did(act); await drag(k.heroes[0], k.heroes[1]); }
      else if (act === 'dragBench' && k.heroes.length && k.bench.length) { did(act); if (rnd() < 0.5) await drag(pick(k.heroes), pick(k.bench)); else await drag(pick(k.bench), pick(k.heroes)); }
      else if (act === 'benchTap' && k.bench.length) { did(act); await tap(p, pick(k.bench)); }
      else if (act === 'recycle' && k.recycle.length && rnd() < 0.3) { did(act); await tap(p, pick(k.recycle)); }
      else if (act === 'rune' && k.runes.length && k.heroes.length) { did(act); await drag(pick(k.runes), pick(k.heroes)); }
      else if (act === 'trait' && k.traits.length) { did(act); await tap(p, pick(k.traits)); }
      else if (k[act]?.length) { did(act); await tap(p, pick(k[act])); }
      await p.page.waitForTimeout(120);
      await run(p, 300);
      continue;
    }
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
      // (a fight held with no card up to let it go: flagged once it has stayed so for a few looks, then let go so the run can be played on)
      if (s.paused && same >= 6) { note('paused', `a fight held (${s.paused}) with no card up`, { at: `stage ${s.stage}`, detail: (diary.last ?? []).join(' ') }); await shot(`paused-${diary.problems.length}`); await p.page.evaluate(() => window.__game.resumeFight()); }
      // (the live stats pause the fight by design: closed by their own way back)
      if (s.picked != null) { const back = await p.page.evaluate(() => { const e = document.querySelector('.fhlBack'); if (!e || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (back) await tap(p, back); else await p.page.evaluate(() => window.__game.hud.pick(null)); }
      if ((opts.ults ?? true) && s.ready.length && step % 3 === 0) await tap(p, s.ready[0]);
      await run(p, opts.fightStep ?? 1500);
      continue;
    }
    // (the fight has ended and nothing is up yet: the end's wait, a show finishing)
    await run(p, 500);
  }
  return { diary, state: await look(p), why: 'steps' };
}
