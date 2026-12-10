// COMBAT-KING's HUD check and photographs (docs/notes/combat-king.md): the fight's corners as the owner asked for them. At each upright size:
//   fight          the fight: the spell button at the bottom right, the War Horn at the bottom left with Advance right above it and the
//                  Auto ultimates switch above that (ULT-MOVE), no mana bar at the top
//   fan            the spell button tapped: its nodes burst up and to the left, all on the screen, none over the hero rows or the horn;
//                  the Decree (cast from the mana box until it went) is the last node
//   cast           a node tapped, then the board: the spell is cast (the fan still casts from the right)
//   deploy         the deploy screen (the bench, the merge drag's lifted hero over the board): nothing of the fight's corners shows there
// It prints each part's box and what it lies over, and exits 1 on a failed check. TAG=before with ROOT=<a build of main> photographs main.
//
//   npm run web && node tools/combat-king/hud.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/combat-king';
const TAG = process.env.TAG ?? 'after';
const after = TAG !== 'before';
const PORT = Number(process.env.PORT ?? 8152);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), spellAuto: false,
  king: { xp: 0, told: 1, converted: true, owned: ['iron_stag', 'ash_empress', 'sun_viper'], trees: { iron_stag: { nodes: { shieldBash: { r: 1 }, pikeWall: { r: 1 }, shield: { r: 1 } }, passives: {}, slots: ['shieldBash', 'pikeWall', 'shield'] } } },
  eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${TAG}-${name}-${w}.png` });

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(() => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

/** A beasts army's wave 5 with the five placed, a second knight on the bench. */
const deploy = (page) => page.evaluate(async (party) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: [...party, 'knight'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 600));
}, PARTY);

/** Each part's box (null when it does not show), and the screen. */
const read = (page) => page.evaluate(() => {
  const shown = (e) => {
    if (!e || e.hidden || e.closest('[hidden]')) return null;
    const b = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return b.width > 0 && b.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05 ? { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) } : null;
  };
  const q = (sel) => shown(document.querySelector(sel));
  return {
    W: innerWidth, H: innerHeight,
    spell: q('#spellBtn'), horn: q('#panel > .ehFight'), tactic: q('#tacticBtn'), ult: q('.fhAutoUlt'), mana: q('#mana'), top: q('#top'),
    rows: q('#fightHud'), panel: q('#panel'), boss: q('#bossBar'), combo: q('#comboBar'),
    nodes: [...document.querySelectorAll('.sfNodes .sfNode')].map(shown).filter(Boolean), decree: q('.sfNodes .sfDecree'),
  };
});

const overlap = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const fill = (page) => page.evaluate(() => { const b = window.__game.b; b.spells.mana = 10; for (const k of Object.keys(b.spells.ready)) b.spells.ready[k] = 0; for (const u of b.units) if (u.side === 'foe' && u.alive) { u.maxHp = Math.max(u.maxHp, 1e6); u.hp = u.maxHp; } });

for (const [w, h] of SIZES) {
  const { ctx, page } = await open(w, h);
  await deploy(page);
  const d = await read(page);
  await shot(page, 'deploy', w);
  await page.evaluate(() => document.getElementById('fight').click());
  await wait(page, 1500);
  await fill(page);
  await wait(page, 300);
  const f = await read(page);
  await shot(page, 'fight', w);
  console.log(`${TAG} ${w}: spell ${JSON.stringify(f.spell)} horn ${JSON.stringify(f.horn)} tactic ${JSON.stringify(f.tactic)} ult ${JSON.stringify(f.ult)} mana ${JSON.stringify(f.mana)} rows top ${f.rows?.t} panel top ${f.panel?.t}`);
  if (after) {
    check(!!f.spell && f.W - f.spell.r <= 10 && f.spell.b <= f.panel.t && f.panel.t - f.spell.b <= 14, `${w}: the spell button sits at the bottom right, on the hero rows' edge`);
    check(!!f.horn && f.horn.l <= 10 && f.horn.b <= f.panel.t && f.panel.t - f.horn.b <= 14, `${w}: the War Horn sits at the bottom left, on the hero rows' edge`);
    check(!!f.tactic && Math.abs((f.tactic.l + f.tactic.r) / 2 - (f.horn.l + f.horn.r) / 2) <= 6 && f.tactic.b <= f.horn.t && f.horn.t - f.tactic.b <= 12, `${w}: Advance stands on the left right above the Horn (${JSON.stringify(f.tactic)})`);
    // (ULT-MOVE: the Auto ultimates switch at the top of the column, right above Advance)
    check(!!f.ult && Math.abs((f.ult.l + f.ult.r) / 2 - (f.tactic.l + f.tactic.r) / 2) <= 2 && f.ult.b <= f.tactic.t && f.tactic.t - f.ult.b <= 12, `${w}: the Auto ultimates switch at the bottom left, right above Advance (${JSON.stringify(f.ult)})`);
    check(!f.mana, `${w}: no mana bar at the top`);
    for (const [name, box] of [['spell', f.spell], ['horn', f.horn], ['tactic', f.tactic], ['ult', f.ult]]) {
      const others = Object.entries({ spell: f.spell, horn: f.horn, tactic: f.tactic, ult: f.ult, top: f.top, rows: f.rows, boss: f.boss, combo: f.combo }).filter(([k, b]) => k !== name && overlap(box, b)).map(([k]) => k);
      check(!others.length, `${w}: ${name} lies over nothing else (${others.join(' ')})`);
    }
    check(!d.spell && !d.horn, `${w}: neither the spell button nor the horn shows while placing (the bench and the merge drag have the bottom)`);
  }
  // (the fan)
  if (f.spell) {
    await page.locator('#spellBtn').click();
    await wait(page, 600);
    await fill(page);
    const o = await read(page);
    await shot(page, 'fan', w);
    if (after) {
      check(o.nodes.length >= 3 && o.nodes.every((n) => n.l >= 0 && n.r <= w && n.t >= 0 && n.b <= o.panel.t), `${w}: ${o.nodes.length} nodes on the screen, over the board`);
      check(o.nodes.every((n) => n.r <= o.spell.r && (n.l + n.r) / 2 < (o.spell.l + o.spell.r) / 2 + 30), `${w}: they burst up and to the left`);
      check(o.nodes.every((n) => !overlap(n, o.horn) && !overlap(n, o.tactic) && !overlap(n, o.rows)), `${w}: none over the horn, Advance or the hero rows`);
      check(!!o.decree && !overlap(o.decree, o.spell) && !overlap(o.decree, o.horn) && o.decree.b <= o.panel.t, `${w}: the Decree's crown is the fan's last node (it left the mana box)`);
      // (a node, then a foe: cast)
      // (a spell that costs mana: a Basic is free and gives one back)
      const node = o.nodes.find((n, i) => i > 0) ?? o.nodes[0];
      await page.mouse.click((node.l + node.r) / 2, (node.t + node.b) / 2);
      await wait(page, 200);
      const foe = await page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.side === 'foe' && x.alive && g.sprites.get(x.id)); const p = g.sprites.get(u.id).root.getGlobalPosition(); return { x: p.x, y: p.y }; });
      await page.mouse.move(foe.x, foe.y);
      await wait(page, 150);
      await shot(page, 'aim', w);
      const m0 = await page.evaluate(() => window.__game.b.spells.mana);
      await page.mouse.click(foe.x, foe.y);
      await wait(page, 300);
      const m1 = await page.evaluate(() => window.__game.b.spells.mana);
      check(m1 < m0 - 0.5, `${w}: a node and a tap on the board cast it (mana ${m0.toFixed(1)} → ${m1.toFixed(1)})`);
    }
  }
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  check(!sideways, `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
