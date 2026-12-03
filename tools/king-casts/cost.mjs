// KING-CASTS (docs/notes/king-casts.md): what the king's casts cost a frame. A real fight at 393x852 (device pixel ratio 2), its loop
// stopped and stepped by hand a thirtieth of a second at a time (this container draws WebGL in software), each frame's work timed in the
// page (the game's frame and the picture's draw, `Game.frame` and the renderer): 300 frames with the king casting a spell every 0.7 s
// (the ways in turn: lobbed, dropped, struck from the sky, run along the ground, fallen, swarming, thrown, woven, swept, walls, wards, a
// whirl, a gust and a cry), and 300 with no cast, each twice. ROOT=<another build> measures that one (main's casts are its streak).
//
//   npm run web && node tools/king-casts/cost.mjs [--ruler frost_witch]
import { serve, launch } from '../calmap/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const RULER = opt('--ruler', 'frost_witch');
const PORT = 8179;
const SPELLS = ['ember', 'iceShard', 'chain', 'snare', 'fallingStar', 'graveBolt', 'spearThrow', 'viperStrike', 'glacier', 'firewall', 'bulwark', 'gravityWell', 'gale', 'rally', 'hail', 'eyeOfStorm'];
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ALL = ['iron_stag', 'ash_empress', 'sun_viper', 'frost_witch', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, king: { xp: 0, told: 1, converted: true, owned: ALL, trees: {} } };

const srv = serve(process.env.ROOT ?? 'out/web', PORT);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
await page.goto(`http://localhost:${PORT}/?x=1`);
await page.evaluate(([m, r]) => {
  localStorage.clear();
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['ruler_ember', 'ruler_starlit'] }));
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler: r }));
  localStorage.setItem('legends.meta', JSON.stringify(m));
}, [META, RULER]);
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
await page.waitForTimeout(1200);
await page.evaluate(async (party) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
}, PARTY);
await page.waitForTimeout(2500);
await page.evaluate(() => document.getElementById('fight').click());
await page.waitForTimeout(600);
await page.evaluate(() => {
  const g = window.__game;
  for (const u of g.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e6; u.hp = 1e6; }
  for (const u of g.b.units) if (u.side === 'hero') { u.maxHp = 1e6; u.hp = 1e6; }
  g.app.ticker.stop();
  g.watchLoop = () => {};
});
/** `n` frames stepped, timed; casting every 21 frames when `cast`. */
const run = (cast) => page.evaluate(([cast, spells]) => {
  const g = window.__game;
  const b = g.b;
  const times = [];
  for (let i = 0; i < 300; i++) {
    const t0 = performance.now();
    if (cast && i % 21 === 0) {
      const foe = b.units.find((u) => u.side === 'foe' && u.alive);
      g.kingField.events([{ kind: 'spell', id: spells[(i / 21) % spells.length], u: foe ? foe.u : 3, v: foe ? foe.v : 3 }], b);
    }
    g.frame(33.3, 33.3);
    g.app.render();
    // (the draw's own wait: a pixel read makes the graphics card finish the frame)
    g.app.renderer.gl?.readPixels(0, 0, 1, 1, 0x1908, 0x1401, new Uint8Array(4));
    times.push(performance.now() - t0);
  }
  const s = [...times].sort((a, c) => a - c);
  return { mean: +(times.reduce((a, c) => a + c, 0) / times.length).toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), worst: +s[s.length - 1].toFixed(1) };
}, [cast, SPELLS]);
// (warmed: one pass of each spell, unmeasured)
await run(true);
const rows = [];
for (const k of [0, 1]) for (const cast of [true, false]) rows.push([cast ? 'casting' : 'no casts', await run(cast)]);
console.log(`${process.env.ROOT ?? 'out/web'} · ${RULER} · 300 frames each, ms a frame (this machine, software WebGL)`);
for (const [k, v] of rows) console.log(`  ${k.padEnd(9)} mean ${String(v.mean).padStart(6)}   95th ${String(v.p95).padStart(6)}   worst ${String(v.worst).padStart(6)}`);
await browser.close();
srv.close();
