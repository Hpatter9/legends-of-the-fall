// FIX-SOUND (docs/notes/fix-sound.md): the page's sound through a phone's life, in headless Chromium at 393x852 with a phone's own rule on
// (no sound before a tap). Nobody hears it: it reads `__audioDebug()` and `__sfxLog` and says what the engine did.
//   npm run web && node tools/fix-sound/probe.mjs [scene ...]     (scenes: tap boss away home volume mute filmEarly filmLate offline quiet; three at a time)
//   ROOT=<another build's out/web> node tools/fix-sound/probe.mjs   (an older build, for a before and after)
import { createRequire } from 'node:module';
import { serve } from '../battle-ui/lib.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const port = Number(process.env.PORT ?? 8761);
const server = serve(process.env.ROOT ?? 'out/web', port);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=document-user-activation-required'] });
const HEROES = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard'];
const META = { seed: 7, crowns: 1200, unlocked: HEROES, party: HEROES, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 0, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['castle'], films: ['orcs-warlord'], cards: [] };

async function open(settings = {}) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(([meta, set]) => {
    if (!localStorage.getItem('legends.meta')) {
      localStorage.setItem('legends.meta', JSON.stringify(meta));
      localStorage.setItem('legends.settings', JSON.stringify(set));
    }
    window.__sfxLog = [];
    // (the page put out of sight and back, as a phone does it)
    let away = false;
    Object.defineProperty(document, 'hidden', { get: () => away });
    Object.defineProperty(document, 'visibilityState', { get: () => (away ? 'hidden' : 'visible') });
    window.__away = (on) => { away = on; document.dispatchEvent(new Event('visibilitychange')); };
  }, [META, { cinematics: false, ...settings }]);
  await page.goto(`http://localhost:${port}/?seed=42`);
  await page.waitForFunction(() => window.__game?.b && !document.getElementById('loading')?.offsetParent);
  await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  return page;
}
/** Taps until the sound runs, and says how many it took (a guard may swallow a tap on a card just come up). */
async function start(page, say) {
  for (let n = 1; n <= 6; n++) {
    await page.touchscreen.tap(200, 90);
    await page.waitForTimeout(500);
    if ((await dbg(page)).state === 'running') return say(`the sound runs after ${n} tap${n > 1 ? 's' : ''}`);
  }
  say('!! no sound after six taps');
  // (an older build, whose guards kept the taps from the sound: told of one directly, so the rest can be seen)
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown')));
  await page.waitForTimeout(1500);
}
const dbg = (page) => page.evaluate(() => window.__audioDebug());
const line = (d) => (d.started ? `${d.state} track=${d.track} level=${d.level.toFixed(2)} sounding=${d.sounding.join('+') || '-'} sting=${d.sting ?? '-'} master=${d.master.toFixed(2)} bed=${d.bed}/${d.beds} duck=${d.duckGain.toFixed(2)} (${d.ducked.join(',') || 'none'})` : 'not started');
async function wave(page, w, army) {
  await page.evaluate(([w, party, army]) => {
    const g = window.__game;
    document.getElementById('home').hidden = true;
    if (army) { g.run.mode = { kind: 'army', army, tier: 0 }; }
    g.run.stage = w;
    g.run.roster = party.map((kind, i) => ({ id: i + 1, kind, grade: 1 }));
    g.run.nextId = party.length + 1;
    g.run.squad = party.map((_, i) => i + 1);
    g.newBattle();
    g.refresh();
  }, [w, HEROES, army]);
  await page.waitForTimeout(500);
}
const fight = (page) => page.evaluate(() => { const g = window.__game; g.autoArrange(true); g.begin(); });
const win = async (page) => {
  await page.evaluate(() => { const b = window.__game.b; for (const u of b.units) if (u.side === 'foe') u.hp = 1; else u.power = 50; });
  // (a card that holds the fight is closed as it comes)
  await page.waitForFunction(() => {
    for (const b of document.querySelectorAll('.omVeil button')) if (/close|continue|got it|resume/i.test(b.textContent)) { b.click(); break; }
    // (and whoever comes late, a boss's call or its next form, falls as easily)
    for (const u of window.__game.b.units) if (u.side === 'foe') u.hp = Math.min(u.hp, 1);
    return window.__game.b.phase === 'won';
  }, {}, { timeout: 25000, polling: 400 }).catch(async () => {
    throw new Error(`the fight did not end: ${JSON.stringify(await page.evaluate(() => { const g = window.__game; return { phase: g.b.phase, t: g.b.t, paused: g.paused, hold: g.sceneHold, veil: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].map((v) => `${v.id} ${v.textContent.slice(0, 90)}`), foes: g.b.units.filter((u) => u.side === 'foe' && u.alive).length }; }))}`);
  });
};

const SCENES = {
  // the first tap on a fresh page: is the sound on by the time the finger is up, and is the button's own tap heard?
  async tap(say) {
    const page = await open();
    await page.evaluate(() => { const b = document.createElement('button'); b.id = 'probeB'; b.style.cssText = 'position:fixed;left:0;top:0;width:60px;height:60px;z-index:99999'; document.body.append(b); });
    for (const n of [1, 2]) {
      await page.touchscreen.tap(30, 30);
      await page.waitForTimeout(900);
      say(`after tap ${n}: ${line(await dbg(page))}; cues ${await page.evaluate(() => window.__sfxLog.splice(0).join(' ') || 'none')}`);
    }
    return page;
  },
  // a boss's entrance on the deploy: the boss track comes in as its name lands, and must stay for the fight
  async boss(say) {
    const page = await open();
    await start(page, say);
    await page.waitForTimeout(400);
    await wave(page, 1, 'orcs');
    await fight(page);
    await page.waitForTimeout(1500);
    await win(page);
    say(`wave 1 won: ${line(await dbg(page))}; cues at the end ${await page.evaluate(() => window.__sfxLog.filter((c) => c === 'victory' || c === 'defeat').join(' ') || 'no stinger')}`);
    const last = 15;
    await wave(page, last, 'orcs');
    let was = '';
    for (let i = 0; i < 60; i++) {
      const d = await page.evaluate(() => ({ ...window.__audioDebug(), intro: !!window.__game.intro?.started, wait: window.__game.intro?.wait, veil: document.querySelector('.omVeil, #cutscene:not([hidden]), #events:not([hidden])')?.id ?? '' }));
      if (d.veil) await page.evaluate(() => { for (const b of document.querySelectorAll('.omVeil button')) if (/close|on|continue|got it|begin/i.test(b.textContent)) return b.click(); });
      const now = `track=${d.track} level=${d.level.toFixed(2)} intro=${d.intro}${d.veil ? ` under ${d.veil}` : ''} (${d.ducked.join(',') || 'none'})`;
      if (now !== was) say(`deploy +${(i / 4).toFixed(1)}s ${now}`);
      was = now;
      if (i > 30 && !d.intro) { await page.evaluate(() => window.__game.refresh()); }
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => window.__sfxLog.splice(0));
    await fight(page);
    await page.waitForTimeout(2500);
    say(`boss fight (${await page.evaluate(() => window.__game.b.phase)}): ${line(await dbg(page))}`);
    await win(page);
    await page.waitForTimeout(700);
    say(`boss won: ${line(await dbg(page))}; stingers ${await page.evaluate(() => window.__sfxLog.filter((c) => c === 'victory' || c === 'defeat').join(' ') || 'none beside the fanfare')}`);
    return page;
  },
  // the game put away while the fanfare rings, and back: one music at a time
  async away(say) {
    const page = await open();
    await start(page, say);
    await page.waitForTimeout(2500);
    await wave(page, 5);
    await page.evaluate(() => { window.__audioApi.playSting('victory'); });
    await page.waitForTimeout(900);
    say(`fanfare: ${line(await dbg(page))}`);
    await page.evaluate(() => window.__away(true));
    await page.waitForTimeout(12000);
    say(`away 12 s: ${line(await dbg(page))}`);
    await page.evaluate(() => window.__away(false));
    await page.waitForTimeout(900);
    const d = await dbg(page);
    say(`back: ${line(d)}${d.sting && d.sounding.length ? '   <- two musics at once' : ''}`);
    return page;
  },
  // the home screen opened over a running fight: the fight goes on behind it, unseen; is it heard?
  async home(say) {
    const page = await open();
    await start(page, say);
    await page.waitForTimeout(500);
    await wave(page, 6);
    await fight(page);
    await page.waitForTimeout(2500);
    await page.evaluate(() => { window.__sfxLog.length = 0; document.getElementById('homeBtn').click(); });
    await page.waitForTimeout(500);
    await page.evaluate(() => { window.__sfxLog.length = 0; });
    await page.waitForTimeout(5000);
    say(`at the camp, phase ${await page.evaluate(() => window.__game.b.phase)}: ${line(await dbg(page))}; fight cues in 5 s: ${await page.evaluate(() => window.__sfxLog.length)}`);
    return page;
  },
  // the Music slider to 0 and back in a fight; and both sliders at 0
  async volume(say) {
    const page = await open();
    await start(page, say);
    await page.waitForTimeout(500);
    await wave(page, 6);
    await fight(page);
    await page.waitForTimeout(3000);
    say(`fight: ${line(await dbg(page))}`);
    const set = (k, v) => page.evaluate(async ([k, v]) => {
      document.getElementById('gear')?.click();
      await new Promise((r) => setTimeout(r, 300));
      [...document.querySelectorAll('#settings button')].find((b) => /^\s*Sound/.test(b.textContent))?.click();
      await new Promise((r) => setTimeout(r, 300));
      const r = document.querySelector(`input[aria-label="${k} volume"]`);
      if (!r) return false;
      r.value = v;
      r.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }, [k, v]);
    say(`slider found: ${await set('Music', 0)}`);
    await page.waitForTimeout(1000);
    say(`music 0: ${line(await dbg(page))}`);
    await set('Music', 100);
    await page.waitForTimeout(2500);
    say(`music back: ${line(await dbg(page))}`);
    return page;
  },
};
// the mute at the camp: what still runs with nothing to hear; and the page's own loops
SCENES.mute = async (say) => {
  const page = await open();
  await start(page, say);
  await page.waitForTimeout(2000);
  const raf = () => page.evaluate(() => new Promise((ok) => { const real = window.requestAnimationFrame; let n = 0; const seen = {}; window.requestAnimationFrame = (f) => { if (/syncFromAudio|syncParam|lastSyncTime/.test(String(f))) n++; return real(f); }; setTimeout(() => { window.requestAnimationFrame = real; ok(n); }, 1000); }));
  say(`sound on: ${line(await dbg(page))}; the library's read-back loop: ${await raf()} turns in a second; recordings decoded ${(await dbg(page)).cueFiles}`);
  await page.evaluate(() => document.getElementById('mute').click());
  await page.waitForTimeout(800);
  say(`muted: ${line(await dbg(page))}`);
  await page.evaluate(() => document.getElementById('mute').click());
  await page.waitForTimeout(800);
  say(`unmuted: ${line(await dbg(page))}`);
  // (a call: the phone takes the clock away with the page still in sight)
  await page.evaluate(() => { const real = AudioContext.prototype.resume; window.__ctxs = []; AudioContext.prototype.resume = function () { window.__ctxs.push(this); return real.call(this); }; window.__away(true); window.__away(false); });
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__ctxs[0]?.suspend());
  await page.waitForTimeout(1500);
  say(`after a call took the clock: ${line(await dbg(page))}`);
  return page;
};
// a brand-new save: the title, Begin (as soon as it can be tapped, or once the game is loaded), the intro film with a tap in the middle of it, and the
// king's pick: is the film alone, and does the game's music come in after it?
const film = (early) => async (say) => {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(() => { const A = window.AudioContext; window.__ctx = []; window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctx.push(this); } }; });
  await page.goto(`http://localhost:${port}/`);
  const go = page.locator('#titleBeat button').last();
  await go.waitFor();
  if (!early) await page.waitForFunction(() => window.__audioDebug, {}, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(early ? 500 : 1500);
  const box = await go.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  const look = async (what) => {
    const r = await page.evaluate(() => { const v = document.querySelector('#filmHost video, .filmClear video'); const d = window.__audioDebug?.() ?? { started: false }; return { film: v ? `film at ${v.currentTime.toFixed(1)} s${v.paused ? ' paused' : ''}${v.muted ? ' muted' : ''} volume ${v.volume.toFixed(2)}` : 'no film', on: !!v && !v.paused && !v.muted, d, clocks: window.__ctx.map((c) => c.state).join(','), up: [...document.querySelectorAll('.omVeil, .om')].map((x) => x.id).filter(Boolean).join(',') }; });
    say(`${what}: ${r.film}; sound clock ${r.clocks || 'none'}; ${r.d.started ? `track=${r.d.track} sounding=${r.d.sounding.join('+') || '-'} master=${r.d.master.toFixed(2)}` : 'engine not started'}; up: ${r.up || '-'}${r.on && r.d.started && r.d.state === 'running' && r.d.master > 0.05 ? '   <- the game sounds under the film' : ''}`);
  };
  await page.waitForFunction(() => (document.querySelector('#filmHost video')?.currentTime ?? 0) > 0.5, {}, { timeout: 40000 }).catch(() => say('the film never began'));
  await look('film begun');
  await page.touchscreen.tap(200, 500);
  await page.waitForTimeout(2500);
  await look('after a tap on the film');
  const skip = await page.locator('#filmHost .efSkip').boundingBox().catch(() => null);
  if (skip) await page.touchscreen.tap(skip.x + skip.width / 2, skip.y + skip.height / 2);
  await page.waitForTimeout(150);
  await look('skipped, 0.15 s');
  await page.waitForTimeout(3000);
  await look('skipped, 3 s');
  return page;
};
// on a plane: every sound in the worker's keeping, the server gone, the page loaded again: does every recording, spell and track not only
// come from the worker but decode and play?
SCENES.offline = async (say) => {
  const own = serve(process.env.ROOT ?? 'out/web', port + 7);
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(([meta]) => { if (!localStorage.getItem('legends.meta')) { localStorage.setItem('legends.meta', JSON.stringify(meta)); localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false })); } }, [META]);
  await page.goto(`http://localhost:${port + 7}/?seed=42`);
  const sw = await (await fetch(`http://localhost:${port + 7}/sw.js`)).text();
  const want = [...new Set(sw.match(/(?:audio|sfx)\/[\w/.-]+\.opus/g))];
  // (the worker keeps what a page has used: every sound is asked for once, the page's own files come with it, and it is loaded twice)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await page.reload();
  await page.waitForFunction(() => window.__game?.b && navigator.serviceWorker.controller);
  await page.evaluate(async (files) => { for (let i = 0; i < files.length; i += 24) await Promise.all(files.slice(i, i + 24).map((f) => fetch(f).then((r) => r.arrayBuffer()))); }, want);
  await page.waitForTimeout(1500);
  own.closeAllConnections?.();
  await new Promise((r) => own.close(r));
  await page.reload();
  await page.waitForFunction(() => window.__game?.b && window.__audioApi && !document.getElementById('loading')?.offsetParent);
  await start(page, say);
  await page.waitForFunction(() => window.__audioDebug().cueFiles >= 132, {}, { timeout: 20000 }).catch(() => {});
  const bad = await page.evaluate(async (files) => { const oc = new OfflineAudioContext(2, 1, 32000); const bad = []; for (const f of files) try { const r = await fetch(f); if (!r.ok) throw new Error(String(r.status)); const b = await oc.decodeAudioData(await r.arrayBuffer()); if (!(b.duration > 0.02)) throw new Error('empty'); } catch (e) { bad.push(`${f} (${e.message})`); } return bad; }, want);
  say(`server gone: ${want.length} sound files asked of the worker and decoded, ${bad.length} failed${bad.length ? `: ${bad.slice(0, 5).join(', ')}` : ''}; the page decoded ${(await dbg(page)).cueFiles} recordings for itself`);
  const played = [];
  for (const t of ['camp', 'deploy', 'battle', 'boss', 'triumph', 'opening', 'villain', 'comic', 'solemn', 'spire', 'tavern', 'warend']) {
    await page.evaluate((t) => window.__audioApi.setMusic(t), t);
    const ok = await page.waitForFunction((t) => window.__audioDebug().sounding.includes(t), t, { timeout: 12000 }).then(() => true, () => false);
    played.push(`${t}${ok ? '' : ' SILENT'}`);
  }
  say(`tracks: ${played.join(', ')}; stand-ins ${(await dbg(page)).fallback.join(',') || 'none'}`);
  return page;
};
// the quiet moments: the sound each makes as it comes up, and how often a trait's waking is heard over three deploys
SCENES.quiet = async (say) => {
  const page = await open();
  await start(page, say);
  const cues = () => page.evaluate(() => window.__sfxLog.splice(0).join(' ') || 'none');
  await page.waitForTimeout(800);
  await cues();
  await page.evaluate(() => window.__kingMoment(1, 2));
  await page.waitForTimeout(1300);
  say(`the king's level: ${await cues()}`);
  for (const w of [2, 3, 4]) { await wave(page, w, 'orcs'); await page.evaluate(() => window.__game.autoArrange(true)); await page.waitForTimeout(900); say(`wave ${w}'s deploy laid out: ${await cues()}; "${await page.evaluate(() => document.querySelector('.wake')?.textContent?.slice(0, 60) ?? '')}"`); }
  await page.evaluate(() => window.__game.home.open());
  await page.waitForTimeout(1200);
  await cues();
  for (const [what, tab, canvas] of [['the hero field', 'heroes', '#home canvas'], ['the castle', 'castle', '#home canvas']]) {
    await page.evaluate((t) => window.__game.home.show(t), tab);
    await page.waitForTimeout(2500);
    await cues();
    const boxes = await page.evaluate((c) => [...document.querySelectorAll(c)].map((x) => x.getBoundingClientRect()).filter((r) => r.width > 300 && r.height > 300 && r.left > -5 && r.left < 50).map((r) => [r.left, r.top, r.width, r.height]), canvas);
    const b = boxes[0];
    let heard = 'none';
    if (b) for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.45], [0.5, 0.6], [0.3, 0.6], [0.7, 0.65], [0.4, 0.7]]) { await page.touchscreen.tap(b[0] + b[2] * fx, b[1] + b[3] * fy); await page.waitForTimeout(400); heard = await cues(); if (heard !== 'none') break; }
    say(`${what} tapped: ${heard}`);
  }
  return page;
};
SCENES.filmEarly = film(true);
SCENES.filmLate = film(false);
const asked = process.argv.slice(2);
const names = asked.length ? asked : Object.keys(SCENES);
const outs = [];
const one = async (n) => {
  const out = [];
  try {
    const page = await SCENES[n]((t) => out.push(`  ${t}`));
    if (page.errors.length) out.push(`  page errors: ${page.errors.slice(0, 3).join(' | ')}`);
    await page.context().close();
  } catch (e) {
    out.push(`  FAILED: ${e.message.split('\n')[0]}`);
  }
  outs.push(`${n}:\n${out.join('\n')}`);
};
const left = [...names];
await Promise.all([0, 1, 2].map(async () => { while (left.length) await one(left.shift()); }));
console.log(outs.join('\n'));
await browser.close();
server.close();
