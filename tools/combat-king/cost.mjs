// COMBAT-KING-ART: what the king on its disc costs a frame on a throttled phone (docs/notes/combat-king-art.md). At 393x852, the CPU slowed
// as a phone's is (`--cpu 4`), the deploy and then a fight, each measured for a few seconds twice: with the king on the field (its painted
// sheets, its disc turning, its aura breathing) and with Settings' king switched off. Frames a second, the mean and 95th frame time (ms,
// requestAnimationFrame to requestAnimationFrame) and the main thread's long tasks; then the march's frames with the disc gliding and
// shedding its trail.
//
//   npm run web && node tools/combat-king/cost.mjs [--cpu 4] [--ruler frost_witch]      (ROOT=<another build> measures that one)
import { serve, launch } from '../calmap/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const CPU = Number(opt('--cpu', '4'));
const RULER = opt('--ruler', 'frost_witch');
const PORT = 8175;
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, king: { xp: 0, told: 1, converted: true, owned: [RULER], trees: {} } };

const srv = serve(process.env.ROOT ?? 'out/web', PORT);
const browser = await launch();

async function run(king) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2.75, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate(([m, r, k]) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    // (the two rulers sold in the Shop are owned by their entitlement: without it the game shows the default ruler)
    localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['ruler_ember', 'ruler_starlit'] }));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler: r, kingField: k }));
    localStorage.setItem('legends.meta', JSON.stringify(m));
  }, [META, RULER, king]);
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
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const measure = (ms) => page.evaluate((ms) => new Promise((done) => {
    const gaps = [];
    let last = performance.now();
    let long = 0;
    const obs = new PerformanceObserver((l) => (long += l.getEntries().length));
    try { obs.observe({ entryTypes: ['longtask'] }); } catch {}
    const end = last + ms;
    const step = (t) => {
      gaps.push(t - last);
      last = t;
      if (t < end) requestAnimationFrame(step);
      else {
        obs.disconnect();
        gaps.sort((a, b) => a - b);
        done({ fps: Math.round((gaps.length / ms) * 1000), mean: +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), long });
      }
    };
    requestAnimationFrame(step);
  }), ms);
  const deploy = await measure(5000);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(800);
  await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e6; u.hp = 1e6; } });
  const fight = await measure(6000);
  await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') u.hp = 0; });
  await page.waitForFunction(() => window.__game.chain.active, null, { timeout: 20000 }).catch(() => {});
  const march = await measure(3000);
  const specks = await page.evaluate(() => window.__game.kingField.specks?.length ?? 0);
  await ctx.close();
  return { deploy, fight, march, specks };
}

for (const king of [true, false]) {
  const r = await run(king);
  const row = (k, v) => `${k.padEnd(8)} ${String(v.fps).padStart(3)} fps   mean ${String(v.mean).padStart(5)} ms   95th ${String(v.p95).padStart(5)} ms   long tasks ${v.long}`;
  console.log(`\n${king ? `the king on its disc (${RULER})` : 'the king switched off'} · CPU x${CPU}`);
  console.log(row('deploy', r.deploy));
  console.log(row('fight', r.fight));
  console.log(row('march', r.march) + (king ? `   trail specks live ${r.specks}` : ''));
}
await browser.close();
srv.close();
