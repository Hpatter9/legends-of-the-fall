// RUNE-FLOOR (docs/notes/rune-floor.md): a boss wave won on the real page drops two runes at least, both popping out of the fallen boss and
// hanging where it fell; and with a full bag, an ordinary wave's rune still falls, then breaks into its gold. At 393x852 (SIZES=360,412 for
// more). The fight is played on the page's own clock, its foes then felled at a stroke (the sim's `hurt`), so the settle and its show are
// the game's.
//   boss-drop   the Wildwood's mid-boss wave (5) won: its runes hanging over the boss's tile
//   boss-rise   the next deploy: they rise from there to the row
//   full-break  a full bag of six level III runes: wave 2's level I rune falls, then breaks into "+5"
// Checks: two pops at least from the boss, at the boss's place; each risen into the row; the full bag's drop shown and broken; no page error.
//
//   npm run web && node tools/rune-floor/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/rune-floor';
const PORT = Number(process.env.PORT ?? 8199);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL.slice(0, 1);
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'quests', 'eidolonMarks'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard, .tcLayer { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);

/** Start an army run at `stage` with the bag given, place the party, begin the fight, let it run a moment, then fell every foe. */
async function winWave(page, stage, bag) {
  await page.evaluate(async ({ party, stage, bag }) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'wildwood' }, stage, best: stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200, runes: { bag, worn: {}, next: 1000 } });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 700));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
    // (the bag as given, once the heroes are placed: a new run's Auto runes would otherwise set them on the heroes)
    g.run.runes = { bag, worn: {}, next: 1000 };
    g.refitRunes([]);
    g.refresh();
  }, { party: PARTY, stage, bag });
  await page.evaluate(() => document.getElementById('fight').click());
  // (the fight plays until the boss (or the last foe) stands on the screen, in the board's middle band, so its fall is seen)
  await page.waitForFunction(() => {
    const g = window.__game;
    const foes = g.b.units.filter((u) => u.side === 'foe' && u.alive);
    // (the boss: the foe with the most health)
    const u = [...foes].sort((a, b) => b.maxHp - a.maxHp)[0];
    const sp = u && g.sprites.get(u.id);
    if (!sp) return false;
    const c = g.app.canvas.getBoundingClientRect();
    const k = c.width / g.app.renderer.screen.width;
    const p = sp.root.toGlobal({ x: 0, y: -30 });
    const x = c.left + p.x * k;
    const y = c.top + p.y * k;
    return x > 60 && x < innerWidth - 60 && y > 260 && y < innerHeight * 0.62;
  }, null, { timeout: 90000, polling: 250 }).catch(() => console.log('(the boss never came to the middle: felled where it was)'));
  // (every foe felled: the boss last, so the drop's place is the boss's)
  await page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units.filter((x) => x.side === 'foe' && x.alive)) {
      u.hp = 0;
      u.alive = false;
    }
  });
}

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ultFull: 'off' }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1500);
  await page.addStyleTag({ content: QUIET });

  // ---- a boss wave: the Wildwood's first mid-boss, wave 5 (not an eighth wave, so the floor adds the second to the boss's own) ----
  await winWave(page, 5, []);
  // (they pop where the boss fell, then ride with its tile (RUNE-FLOAT 2) as the victory's camera draws back over the whole board: the boss's
  // far end of the field comes to rest under the top bar and the wave's card; photographed once it has)
  const first = await page.waitForFunction(() => {
    const p = [...document.querySelectorAll('.rfPop')];
    if (!p.length) return null;
    const g = window.__game;
    return { pops: p.map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), e.style.transform]; }), at: g.lastFoeAt && [Math.round(g.lastFoeAt.x), Math.round(g.lastFoeAt.y)], cam: [g.world.x, g.world.y, g.world.scale.x] };
  }, null, { timeout: 60000, polling: 'raf' }).then((h) => h.jsonValue()).catch(() => null);
  if (process.env.DEBUG) console.log('first', JSON.stringify(first));
  check(!!first && first.pops.length >= 2 && first.pops.every(([x, y]) => Math.abs(y - first.at[1]) < 4 && Math.abs(x - first.at[0]) < 60), `${w}: they first appear at the boss's place (${JSON.stringify(first?.pops.map(([x, y]) => [x, y]))} by ${JSON.stringify(first?.at)})`);
  await wait(page, 900);
  const drop = await page.evaluate(() => {
    const g = window.__game;
    return { stage: g.run.stage, boss: g.lastFoeAt?.boss ?? null, dropped: g.run.dropped ?? null, pops: [...document.querySelectorAll('.rfPop')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top)]; }), at: g.lastFoeAt && [Math.round(g.lastFoeAt.x), Math.round(g.lastFoeAt.y)] };
  });
  console.log(`${w}: ${JSON.stringify(drop)}`);
  if (process.env.DEBUG) console.log(await page.evaluate(() => { const g = window.__game; const f = g.lastFoeAt; const L = f.world?.layer; const q = L?.toGlobal({ x: f.world.x, y: f.world.y }); return JSON.stringify({ q, lx: L?.x, ly: L?.y, ls: L?.scale?.x, label: L?.label, parent: L?.parent?.label, destroyed: L?.destroyed, children: L?.children?.length, wx: g.world.x, wy: g.world.y, ws: g.world.scale.x, same: L === g.world }); }));
  await page.screenshot({ path: `${OUT}/boss-drop-${w}.jpg`, type: 'jpeg', quality: 86 });
  check((drop.dropped?.length ?? 0) >= 2 && drop.pops.length >= 2, `${w}: the boss wave drops two runes at least, both popping (${drop.dropped?.length} dropped, ${drop.pops.length} shown)`);
  check(drop.boss === true, `${w}: they pop where the boss fell`);
  // (the next deploy: the result card closed, they rise to the row)
  await page.evaluate(() => document.getElementById('next')?.click());
  await wait(page, 3500);
  await page.evaluate(() => { for (const id of ['next', 'mcGo', 'marchGo']) document.getElementById(id)?.click(); });
  await page.waitForFunction(() => window.__game.b.phase === 'deploy', null, { timeout: 60000 }).catch(() => {});
  await wait(page, 600);
  const risen = await page.evaluate(() => ({ phase: window.__game.b.phase, row: [...document.querySelectorAll('#runeBand .rfRune')].length, pops: document.querySelectorAll('.rfPop').length }));
  await page.screenshot({ path: `${OUT}/boss-rise-${w}.jpg`, type: 'jpeg', quality: 86 });
  console.log(`${w}: rise ${JSON.stringify(risen)}`);
  check(risen.row >= 2 && risen.pops === 0, `${w}: at the next deploy they rise into the row (${risen.row} in the row)`);

  // ---- a full bag: wave 2's rune falls, then breaks into its gold ----
  let id = 900;
  const full = ['ember', 'bulwark', 'arcana', 'gale', 'hawk', 'wellspring'].map((kind) => ({ id: id++, kind, lv: 3 }));
  await winWave(page, 2, full);
  await page.waitForFunction(() => document.querySelectorAll('.rfPop').length > 0, null, { timeout: 60000 }).catch(() => {});
  await wait(page, 1900);
  const br = await page.evaluate(() => ({ dropped: window.__game.run.dropped ?? null, broke: [...document.querySelectorAll('.rfPop.broke')].length, gold: document.querySelector('.rfPop .rfGold')?.textContent, bag: window.__game.run.runes.bag.length }));
  await page.screenshot({ path: `${OUT}/full-break-${w}.jpg`, type: 'jpeg', quality: 86 });
  console.log(`${w}: full ${JSON.stringify(br)}`);
  check(br.dropped?.length === 1 && br.dropped[0].to === 'broke' && br.broke === 1 && br.gold === '+5' && br.bag === 6, `${w}: with a full bag the wave's rune still falls, then breaks into +5`);
  await wait(page, 1200);
  check(await page.evaluate(() => document.querySelectorAll('.rfPop').length === 0), `${w}: and is gone`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
