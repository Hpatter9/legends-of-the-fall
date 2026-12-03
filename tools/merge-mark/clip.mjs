// MERGE-MARK's clip (docs/notes/merge-mark.md): the bench cards' merge marks in use, filmed for the owner at 393x852, device pixel ratio 2,
// 30 frames a second, a caption at the foot for each beat:
//   1. two pairs ready: each card's rising-star badge and gold rim breathing in step, sparkles rising
//   2. a tap on a ready card: its match's rim flares, a thread of gold runs to it, the merge
//   3. a tap on a badge whose match stands on the field: the thread runs to the hero on the board, the merge
// As tools/rune-float/clip.mjs, the page runs on a clock of its own (its time, animation frames, timers and the stylesheet's animations moved
// on a thirtieth of a second a picture) and the game is stepped with it, so the film plays at the game's own speed however slowly this
// container draws.
//
//   npm run web && node tools/merge-mark/clip.mjs [--out docs/samples/merge-mark/clips]
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = opt('--out', 'docs/samples/merge-mark/clips');
const FRAMES = opt('--frames', '/tmp/merge-clip-frames');
const PORT = 8185;
const FPS = 30;
const DT = 1000 / FPS;
mkdirSync(OUT, { recursive: true });
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: [...PARTY, 'paladin'], party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote, #hireHint { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto(`http://localhost:${PORT}/?x=1`);
await page.evaluate((meta) => {
  localStorage.clear();
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  localStorage.setItem('legends.meta', JSON.stringify(meta));
}, META);
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
await page.waitForTimeout(1200);
await page.addStyleTag({ content: QUIET });
// (wave 5 of the beasts, the five placed; two paladins on the bench, and a knight whose match stands on the field)
await page.evaluate(async (party) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 400 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 400));
  g.run.roster.push({ id: 300, kind: 'paladin', grade: 1, paid: 30 }, { id: 301, kind: 'paladin', grade: 1, paid: 30 }, { id: 302, kind: 'knight', grade: 1, paid: 30 });
  g.refresh();
}, PARTY);
await page.waitForTimeout(2500);

// (the film's own clock, as tools/rune-float/clip.mjs)
await page.evaluate(() => {
  const g = window.__game;
  g.app.ticker.stop();
  g.watchLoop = () => {};
  const f = (window.__fake = { t: performance.now(), raf: [], timers: [], id: 1e6 });
  performance.now = () => f.t;
  window.requestAnimationFrame = (cb) => { f.raf.push(cb); return ++f.id; };
  window.cancelAnimationFrame = () => {};
  window.setTimeout = (cb, ms = 0, ...a) => { const id = ++f.id; f.timers.push({ id, at: f.t + (+ms || 0), cb, a }); return id; };
  window.clearTimeout = (id) => { f.timers = f.timers.filter((x) => x.id !== id); };
  f.step = (dt) => {
    for (const an of document.getAnimations()) { an.pause(); an.currentTime = (an.currentTime ?? 0) + dt; }
    f.t += dt;
    for (;;) {
      const due = f.timers.filter((x) => x.at <= f.t).sort((x, y) => x.at - y.at)[0];
      if (!due) break;
      f.timers = f.timers.filter((x) => x !== due);
      try { if (typeof due.cb === 'function') due.cb(...due.a); } catch (e) { console.error(e); }
    }
    const q = f.raf;
    f.raf = [];
    for (const cb of q) try { cb(f.t); } catch (e) { console.error(e); }
    g.frame(dt, dt);
    g.app.render();
    for (const an of document.getAnimations()) an.pause();
  };
  for (const an of document.getAnimations()) an.pause();
});
let n = 0;
const beats = [];
async function frame() {
  await page.evaluate((dt) => window.__fake.step(dt), DT);
  await page.screenshot({ path: `${FRAMES}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
}
const hold = async (secs) => { for (let i = 0; i < Math.round(secs * FPS); i++) await frame(); };
const beat = (text) => beats.push({ at: n, text });
/** A finger's tap at (x, y): down, a frame, up. */
async function tap(p) {
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await frame();
  await page.mouse.up();
}
const centre = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);

beat('Ready to merge: a badge and a gold rim, in step');
await hold(3.2);
beat('Tap a ready card: a thread of gold, then the merge');
const card = await centre('#bench .card[data-id="300"]');
if (card) await tap({ x: card.x, y: card.y + 12 });
await hold(2.6);
beat('Or its badge: the thread runs to its match on the field');
const badge = await centre('#bench .card[data-id="302"] .mergeBadge');
if (badge) await tap(badge);
await hold(2.8);
const end = n;
console.log('roster at the end', await page.evaluate(() => window.__game.run.roster.map((h) => `${h.id}:${h.kind}${h.grade}`).join(' ')));
await browser.close();
srv.close();

const font = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf';
const say = (t) => t.replace(/'/g, '').replace(/:/g, '\\:').replace(/,/g, '\\,');
const caps = beats.map((b, i) => `drawtext=fontfile=${font}:text='${say(b.text)}':enable='between(n,${b.at},${(beats[i + 1]?.at ?? end) - 1})':fontcolor=0xffe9b0:fontsize=26:borderw=3:bordercolor=0x1a1208:box=1:boxcolor=0x140e08@0.82:boxborderw=12:x=(w-text_w)/2:y=h-128`).join(',');
const mp4 = `${OUT}/merge-mark.mp4`;
for (let crf = 24; ; crf += 2) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${FRAMES}/%04d.jpg`, '-vf', `scale=786:1704,${caps}`, '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', mp4]);
  const mb = statSync(mp4).size / 1048576;
  if (mb <= 3.9 || crf >= 36) {
    console.log(`${mp4}: ${mb.toFixed(2)} MB (crf ${crf}), ${(end / FPS).toFixed(1)} s`);
    break;
  }
}
