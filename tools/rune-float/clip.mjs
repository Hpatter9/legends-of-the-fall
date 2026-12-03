// RUNE-FLOAT's clip (docs/notes/rune-float.md): the rune system in use, filmed for the owner at 393x852, device pixel ratio 2, 30 frames a
// second, with a caption at the foot for each beat:
//   1. a foe falls and a rune pops out of it, hanging over its tile as the board pans, zooms and marches on (RUNE-FLOAT 2); at the next
//      deploy it rises from there to the row
//   2. the runes floating in their row over the board (RUNE-FLOAT 2): each bobbing at its own pace, its stones turning slowly, its flames
//      flickering, drops of flame falling
//   3. one dragged onto a match: the snap and its preview, and the merge: the new rune flares up, then settles (RUNE-MERGE-FLARE)
//   4. one dragged onto a hero: it wears it, its runes spaced evenly round it (RUNE-FLOAT 2), its feet lit
//   5. a worn rune dragged off a hero, back to the bar: the rest glide apart to their new spacing
// The bar is the page's own elements, its animations the stylesheet's and its timers the page's, so the film runs the page on a clock of
// its own: moved on a thirtieth of a second, a picture taken, frame after frame (this container draws WebGL in software, far slower than a
// phone). It plays at the game's own speed. The drags are the finger's, in steps between frames.
//
//   npm run web && node tools/rune-float/clip.mjs [--out docs/samples/rune-float/clips]
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = opt('--out', 'docs/samples/rune-float/clips');
const FRAMES = opt('--frames', '/tmp/rune-clip-frames');
const PORT = 8182;
const FPS = 30;
const DT = 1000 / FPS;
mkdirSync(OUT, { recursive: true });
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote, #result, #waveNotes, #hireHint { display: none !important; }';
const BAG = [['ember', 1], ['bulwark', 2], ['arcana', 3], ['gale', 4], ['wellspring', 5], ['hawk', 1]];
const WORN = { archer: [['hawk', 3]], knight: [['bulwark', 1], ['ember', 2]] };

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
// (wave 5 of the beasts, the five placed, the bag and the worn runes set, before the film begins)
await page.evaluate(async ({ party, bag, worn }) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 500));
  let id = 1;
  const runes = { bag: bag.map(([kind, lv]) => ({ id: id++, kind, lv })), worn: {}, next: 0 };
  for (const [hero, list] of Object.entries(worn)) runes.worn[hero] = list.map(([kind, lv]) => ({ id: id++, kind, lv }));
  runes.next = id;
  g.run.runes = runes;
  g.refitRunes(Object.keys(worn));
}, { party: PARTY, bag: BAG, worn: WORN });
await page.waitForTimeout(3500);

// (the film's own clock: the page's time, its animation frames and its timers run on a clock moved on a thirtieth of a second for each
// picture, and the stylesheet's animations are paused and moved on with it; the game's own loop stopped, and stepped with each picture.
// So the film plays at the game's own speed however slowly this machine draws)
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
    // (the film's camera, where a beat moves it)
    window.__camHook?.();
    g.app.render();
    for (const an of document.getAnimations()) an.pause();
  };
  for (const an of document.getAnimations()) an.pause();
});
let n = 0;
const beats = [];
/** The film's clock moved on one frame, and its picture kept. */
async function frame() {
  await page.evaluate((dt) => window.__fake.step(dt), DT);
  await page.screenshot({ path: `${FRAMES}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
}
const hold = async (secs) => { for (let i = 0; i < Math.round(secs * FPS); i++) await frame(); };
const beat = (text) => beats.push({ at: n, text });
/** A finger's drag over `secs`, a frame each step, held over the end for `stay` s before it lets go. */
async function drag(from, to, secs, stay = 0.6) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await frame();
  const k = Math.round(secs * FPS);
  for (let i = 1; i <= k; i++) {
    const q = i / k;
    const e = q * q * (3 - 2 * q);
    await page.mouse.move(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e);
    await frame();
  }
  await hold(stay);
  await page.mouse.up();
}
const box = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.right }; }, sel);
const heroAt = (kind) => page.evaluate((k) => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.side === 'hero' && x.tag !== undefined && g.run.roster.find((h) => h.id === x.tag)?.kind === k);
  const sp = g.sprites.get(u.id).root;
  const c = g.app.canvas.getBoundingClientRect();
  const s = c.width / g.app.renderer.screen.width;
  const p = sp.toGlobal({ x: 0, y: -30 });
  return { x: c.left + p.x * s, y: c.top + p.y * s };
}, kind);

// ---- 1. a foe falls and drops a rune; at the next deploy it rises to the bar ----
beat('A foe falls and drops a rune');
await page.evaluate(() => {
  const g = window.__game;
  document.getElementById('fight').click();
  // (held sturdy while the fight is filmed, so only the one chosen falls)
  for (const u of g.b.units) u.hp = u.maxHp = 1e6;
});
await hold(1.4);
// (the foe nearest the heroes falls; its rune pops out where it fell, as the wave's settle pops a dropped rune from the last foe down)
await page.evaluate(() => {
  const g = window.__game;
  const heroes = g.b.units.filter((u) => u.side === 'hero' && u.alive);
  const foes = g.b.units.filter((u) => u.side === 'foe' && u.alive);
  const d = (f) => Math.min(...heroes.map((h) => Math.abs(h.u - f.u) + Math.abs(h.v - f.v)));
  window.__felled = foes.sort((a, c) => d(a) - d(c))[0];
  window.__felled.hp = 0;
});
await hold(0.5);
await page.evaluate(() => {
  const g = window.__game;
  const sp = g.sprites.get(window.__felled.id);
  const c = g.app.canvas.getBoundingClientRect();
  const k = c.width / g.app.renderer.screen.width;
  const p = sp ? sp.root.toGlobal({ x: 0, y: -28 }) : null;
  const at = p ? { x: c.left + p.x * k, y: c.top + p.y * k } : (g.lastFoeAt ?? { x: innerWidth / 2, y: innerHeight * 0.35 });
  const r = { id: g.run.runes.next++, kind: 'wellspring', lv: 2 };
  window.__dropped = r;
  // (RUNE-FLOAT 2: anchored where the foe fell in the board's world, as the game anchors it: `Game.popRunes`)
  const layer = sp?.root.parent;
  const w = layer && p ? layer.toLocal(p) : null;
  const anchor = layer && w ? () => {
    if (layer.destroyed || !layer.parent) return null;
    const box = g.app.canvas.getBoundingClientRect();
    const q = layer.toGlobal(w);
    return { x: box.left + q.x * k, y: box.top + q.y * k };
  } : undefined;
  g.runeFloat.pop(r, at.x, at.y, 0, 1, anchor);
});
await hold(1.2);
// (the camera pans and zooms in a little and back: the rune stays over the foe's tile, moving with the board)
beat('It stays where it fell as the board moves');
await page.evaluate(() => {
  const g = window.__game;
  g.takeCam?.();
  const c = { cx: g.cx, cy: g.cy, z: g.zoom };
  let i = 0;
  window.__camHook = () => {
    const q = Math.sin(Math.min(1, i++ / 75) * Math.PI);
    g.held = null;
    g.cx = g.tx = c.cx + 46 * q;
    g.cy = g.ty = c.cy - 22 * q;
    g.zoom = g.tzoom = c.z * (1 + 0.18 * q);
    g.place();
  };
});
await hold(2.5);
await page.evaluate(() => { window.__camHook = null; });
// (the rest fall and the wave is won: the march to the next, the rune hanging over its tile as the board goes by)
await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') u.hp = 0; });
await page.evaluate((dt) => {
  const g = window.__game;
  for (let k = 0; k < 400 && !g.chain.active; k++) { if (g.b.phase === 'won') g.endWait = Math.max(g.endWait, 2000); window.__fake.step(dt); }
}, DT);
await hold(2.2);
beat('Next deploy: it rises to the row');
// (the wave settled and the next deploy up: the rune joins the bag and rises from the foot of the screen)
for (let i = 0; i < 400; i++) {
  if (await page.evaluate(() => window.__game.b.phase === 'deploy' && !window.__game.chain.active)) break;
  // (the wave's end and the march to the next, stepped unfilmed)
  await page.evaluate((dt) => { for (let k = 0; k < 3; k++) window.__fake.step(dt); }, DT);
}
await hold(0.3);
await page.evaluate(() => { const g = window.__game; g.run.runes.bag.push(window.__dropped); g.refresh(); });
await hold(2.2);

// ---- 2. the runes floating over the bar ----
beat('They float, turn, flicker and drip');
await hold(3.6);

// ---- 3. a merge ----
beat('Onto a match: snap, preview, then it flares');
const ember = await box('.rfRune[data-kind="ember"]');
const hawk = await box('.rfRune[data-kind="hawk"]');
if (ember && hawk) await drag(ember, { x: hawk.x, y: hawk.y + 30 }, 1.1, 0.9);
await hold(1.4);

// ---- 4. a rune set on a hero ----
// (the camera glides in on the knight, so its orbit reads: the runes it wears, spaced evenly)
await page.evaluate(() => {
  const g = window.__game;
  g.takeCam?.();
  const u = g.b.units.find((x) => x.side === 'hero' && x.tag !== undefined && g.run.roster.find((h) => h.id === x.tag)?.kind === 'knight');
  const sp = u && g.sprites.get(u.id)?.root;
  const c = { cx: g.cx, cy: g.cy, z: g.zoom };
  const to = sp ? { cx: sp.x + 20, cy: sp.y + 40, z: Math.min(g.camLimits().hi, c.z * 1.7) } : c;
  let i = 0;
  window.__camHook = () => {
    const q = Math.min(1, i++ / 20);
    const e = q * q * (3 - 2 * q);
    g.held = null;
    g.cx = g.tx = c.cx + (to.cx - c.cx) * e;
    g.cy = g.ty = c.cy + (to.cy - c.cy) * e;
    g.zoom = g.tzoom = c.z + (to.z - c.z) * e;
    g.place();
  };
});
await hold(0.8);
beat('Onto a hero: its runes space evenly round it');
const gale = await box('.rfRune[data-kind="gale"]');
const kn = await heroAt('knight');
if (gale) await drag(gale, { x: kn.x, y: kn.y + 44 }, 1.1, 0.5);
await hold(2.6);

// ---- 5. a worn rune taken off ----
beat('Drag one off: the rest glide apart');
const stone = await page.evaluate(() => { const g = window.__game; const id = g.run.runes.worn.knight?.find((r) => r.kind === 'ember')?.id; for (const r of g.runeOrbit.rings.values()) { const a = r.at.find((x) => x.id === id); if (a) return { x: a.x, y: a.y }; } return null; });
const band = await box('#runeBand');
await hold(0.3);
if (stone && band) await drag(stone, { x: band.r - 12, y: band.y + 44 }, 1.2, 0.3);
await hold(2.2);
await page.evaluate(() => { window.__camHook = null; });
const end = n;
const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__game.run.runes)));
console.log('runes at the end', JSON.stringify(state));
await browser.close();
srv.close();

// (the film: H.264, phone-playable, a caption at the foot for each beat; under 4 MB)
const font = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf';
const say = (t) => t.replace(/'/g, '').replace(/:/g, '\\:').replace(/,/g, '\\,');
const caps = beats.map((b, i) => `drawtext=fontfile=${font}:text='${say(b.text)}':enable='between(n,${b.at},${(beats[i + 1]?.at ?? end) - 1})':fontcolor=0xffe9b0:fontsize=28:borderw=3:bordercolor=0x1a1208:box=1:boxcolor=0x140e08@0.82:boxborderw=14:x=(w-text_w)/2:y=h-128`).join(',');
const mp4 = `${OUT}/rune-float.mp4`;
for (let crf = 24; ; crf += 2) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${FRAMES}/%04d.jpg`, '-vf', `scale=786:1704,${caps}`, '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', mp4]);
  const mb = statSync(mp4).size / 1048576;
  if (mb <= 3.9 || crf >= 36) {
    console.log(`${mp4}: ${mb.toFixed(2)} MB (crf ${crf}), ${(end / FPS).toFixed(1)} s`);
    break;
  }
}
