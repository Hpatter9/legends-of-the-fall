// COMBAT-KING's photographs and checks of the king on the field (docs/notes/combat-king.md; since COMBAT-KING-ART the owner's painted
// sheets on each ruler's magic disc, docs/notes/combat-king-art.md). For each upright size and each ruler named (RULERS=iron_stag,frost_witch),
// the camera brought to the king behind the rows:
//   ground     the deploy: the king on its disc (two lands)
//   face-ne, face-nw   the fight with the foes to the right, then to the left: the king faces them
//   cast       a spell cast on a foe: the king raises and releases, its light streaking to the target in the king's colour
//   revive     a hero fallen with lives left, a beat before it rises: the king's hand raised, a thread of light running out to it
//   rise       the whole party down with lives left: both arms up, a thread to each hero rising
//   kneel      the party lost with no life left: the king on its knees under the loss card
// Exits 1 on a failed check.   npm run web && node tools/combat-king/king.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/combat-king-art';
const RULERS = (process.env.RULERS ?? 'iron_stag,frost_witch').split(',');
const PORT = Number(process.env.PORT ?? 8153);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), spellAuto: false,
  king: { xp: 0, told: 1, converted: true, owned: ['iron_stag', 'sun_viper', 'frost_witch', 'ash_empress', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress'], trees: { iron_stag: { nodes: { shieldBash: { r: 1 }, pikeWall: { r: 1 }, shield: { r: 1 } }, passives: {}, slots: ['shieldBash', 'pikeWall', 'shield'] } } },
  eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);

async function open(w, h, ruler) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate(([meta, ruler]) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    // (the two rulers sold in the Shop are owned by their entitlement: without it the game shows the default ruler)
    localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['ruler_ember', 'ruler_starlit'] }));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, [META, ruler]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

/** An army's wave with the five placed (the army picks the land). */
const deploy = (page, army) => page.evaluate(async ([party, army]) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 700));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 700));
}, [PARTY, army]);

/** The camera on the king (the player's own pan, as a drag would): the king a little below the middle of the screen. */
const camOnKing = (page) => page.evaluate(() => {
  const g = window.__game;
  const k = g.kingField;
  g.takeCam();
  g.held = null;
  // (close in, as a pinch would: the fight's own camera is wide)
  g.zoom = g.tzoom = Math.min(g.camLimits().hi, Math.max(g.zoom, 1.5));
  g.cx = g.tx = k.kx + (k.facing?.[1] === 'w' ? -40 : 40);
  g.cy = g.ty = k.ky - 150;
  g.place();
});

const king = (page) => page.evaluate(() => { const k = window.__game.kingField; return { on: k.root.visible, shown: k.shown, facing: k.facing, kx: k.kx, ky: k.ky, threads: k.threads.children?.length ?? 0, glow: k.glow.getLocalBounds().width, thread: k.threads.getLocalBounds().width }; });
/** The clip round the king and the rows ahead of it. */
const clip = async (page) => {
  const p = await page.evaluate(() => { const g = window.__game; const k = g.kingField; const q = k.king.getGlobalPosition(); const c = g.app.canvas.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; });
  return { x: 0, y: Math.max(0, p.y - 330), width: await page.evaluate(() => innerWidth), height: Math.min(380, 0 + 380) };
};
let RULER = '';
const shot = async (page, name, w) => page.screenshot({ path: `${OUT}/king-${RULER}-${name}-${w}.png`, clip: await clip(page) });
/** Foes kept alive and the fight held still, while the stage is set. */
const sturdy = (page) => page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e7; u.hp = 1e7; } });

for (const [w, h] of SIZES) for (const ruler of RULERS) {
  RULER = ruler;
  const { ctx, page } = await open(w, h, ruler);
  // (two lands: the ground under the king is each land's own)
  const grounds = [];
  for (const army of ['undead', 'beasts']) {
    await deploy(page, army);
    await wait(page, 1500);
    await camOnKing(page);
    await wait(page, 400);
    const k = await king(page);
    grounds.push(await page.evaluate(() => { const g = window.__game; return { area: g.b.board.area, disc: g.kingField.disc.visible, painted: /^p:/.test(g.kingField.shown) }; }));
    await shot(page, `ground-${army}`, w);
    check(k.on, `${w}: the king stands behind the rows at the deploy (${army})`);
  }
  check(grounds.every((g) => g.disc && g.painted), `${w} ${ruler}: the king's painted sheet on its disc, on both lands (${grounds.map((g) => g.area).join(', ')})`);
  // (the fight, the foes moved to the right of the board, then to the left)
  await page.evaluate(() => document.getElementById('fight').click());
  await wait(page, 900);
  await sturdy(page);
  const facings = [];
  const sides = [];
  for (const corner of ['a', 'b', 'c', 'd']) {
    await page.evaluate((corner) => {
      const b = window.__game.b;
      // (every foe on the far rows at one corner of the board, then the other; which is left or right on the screen depends on how the
      // board is turned, so the check reads the foes' own place on the screen)
      let i = 0;
      for (const u of b.units.filter((x) => x.side === 'foe' && x.alive)) {
        u.u = corner === 'a' || corner === 'c' ? b.board.w - 1 - (i % 2) : i % 2;
        u.v = corner === 'a' || corner === 'b' ? Math.floor(i / 2) % 3 : b.board.d - 6 + (Math.floor(i / 2) % 3);
        i++;
        u.step = undefined;
      }
    }, corner);
    await wait(page, 500);
    await camOnKing(page);
    await wait(page, 300);
    const k = await king(page);
    const east = await page.evaluate(() => {
      const g = window.__game;
      const xs = g.b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => g.sprites.get(u.id)?.root.getGlobalPosition().x).filter((x) => x !== undefined);
      return xs.reduce((a, b) => a + b, 0) / xs.length > g.kingField.king.getGlobalPosition().x;
    });
    facings.push(k.facing);
    sides.push(east);
    if (!sides.slice(0, -1).includes(east)) await shot(page, `face-${east ? 'east' : 'west'}`, w);
  }
  check(facings.every((f, i) => (f[1] === 'e') === sides[i]) && sides.includes(true) && sides.includes(false), `${w}: the king faces the foes (${facings.join(' then ')}; foes to the ${sides.map((e) => (e ? 'east' : 'west')).join(' then ')})`);
  // (a spell cast on a foe)
  await sturdy(page);
  const cast = await page.evaluate(() => {
    const g = window.__game;
    const b = g.b;
    b.spells.mana = 10;
    for (const k of Object.keys(b.spells.ready)) b.spells.ready[k] = 0;
    const foe = b.units.find((u) => u.side === 'foe' && u.alive);
    return window.__castSpell(b, 'pikeWall', foe.u, foe.v) || window.__castSpell(b, 'shieldBash', foe.u, foe.v);
  });
  await wait(page, 420);
  await camOnKing(page);
  const kc = await king(page);
  await shot(page, 'cast', w);
  check(cast && /cast/.test(kc.shown), `${w}: a spell cast, the king casts (${kc.shown})`);
  // (one hero down with lives left: a beat before it rises)
  const downId = await page.evaluate(() => {
    const g = window.__game;
    const b = g.b;
    const u = b.units.find((x) => x.side === 'hero' && x.alive && x.owner === undefined);
    u.alive = false;
    u.hp = 0;
    u.diedAt = b.t;
    b.lives.left = Math.max(b.lives.left, 3);
    return u.id;
  });
  // (to 0.6 s before the rise, on the fight's own clock)
  await page.waitForFunction((id) => { const g = window.__game; const u = g.b.units.find((x) => x.id === id); return !u || u.alive || g.b.t >= u.diedAt + (g.b.reviveMs ?? 5000) - 600; }, downId, { timeout: 15000, polling: 30 });
  await camOnKing(page);
  const kr = await king(page);
  await shot(page, 'revive', w);
  check(kr.thread > 20 && /revive/.test(kr.shown), `${w}: a fallen hero being raised: the king's hand up, a thread of light running out (${kr.shown}, ${Math.round(kr.thread)} px)`);
  await wait(page, 1500);
  const up = await page.evaluate((id) => !!window.__game.b.units.find((x) => x.id === id)?.alive, downId);
  check(up, `${w}: and it rose (the sim's own revive)`);
  // (the whole party down, lives left: both arms up, a thread to each)
  await page.evaluate(() => {
    const g = window.__game;
    const b = g.b;
    b.lives.left = Math.max(b.lives.left, 6);
    for (const u of b.units.filter((x) => x.side === 'hero' && x.alive)) { u.hp = 0; u.alive = false; u.diedAt = b.t; }
  });
  await page.waitForFunction(() => window.__game.kingField.rise !== null, null, { timeout: 5000, polling: 20 }).catch(() => {});
  await wait(page, 250);
  await camOnKing(page);
  const ka = await king(page);
  await shot(page, 'rise', w);
  check(ka.thread > 20 && /rise/.test(ka.shown) && !!(await page.evaluate(() => window.__game.kingField.rise)), `${w}: the whole party rises: both arms, a thread to each (${Math.round(ka.thread)} px)`);
  // (the party lost, no life left: on its knees under the card)
  await wait(page, 1500);
  await page.evaluate(() => {
    const g = window.__game;
    const b = g.b;
    b.lives.left = 0;
    for (const u of b.units.filter((x) => x.side === 'hero' && x.alive)) { u.hp = 0; u.alive = false; u.diedAt = b.t; }
  });
  await page.waitForFunction(() => window.__game.b.phase === 'lost', null, { timeout: 8000, polling: 50 }).catch(() => {});
  await wait(page, 2600);
  const kk = await king(page);
  await page.screenshot({ path: `${OUT}/king-${ruler}-kneel-${w}.png` });
  check(kk.on && /hurt|kneel/.test(kk.shown), `${w}: the party lost: the king on its knees under the loss card (${kk.shown})`);
  await ctx.close();
}
await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
