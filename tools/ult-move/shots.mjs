// ULT-MOVE's check and photographs (docs/notes/ult-move.md; the owner: "The auto ultimate button should be on the bottom left above
// tactics"): the Auto ultimates switch at the top of the bottom-left column, right above the tactic button (Advance), which stands over the
// War Horn. At each upright size:
//   deploy   the deploy screen: the switch does not show (nor the column)
//   off      the fight with the switch off
//   on       the switch tapped: lit, Auto ultimates on, in the same place
//   fan      the spell button tapped: no node over the switch
// It prints each part's box and exits 1 on a failed check. TAG=before with ROOT=<a build of main> photographs main.
//
//   npm run web && node tools/ult-move/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/ult-move';
const TAG = process.env.TAG ?? 'after';
const after = TAG !== 'before';
const PORT = Number(process.env.PORT ?? 8153);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), spellAuto: false,
  king: { xp: 0, told: 1, converted: true, owned: ['iron_stag', 'ash_empress', 'sun_viper'], trees: { iron_stag: { nodes: { shieldBash: { r: 1 }, pikeWall: { r: 1 }, shield: { r: 1 } }, passives: {}, slots: ['shieldBash', 'pikeWall', 'shield'] } } },
  eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tutorialCard, #tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast { display: none !important; }';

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
    spell: q('#spellBtn'), horn: q('#panel > .ehFight'), tactic: q('#tacticBtn'), ult: q('.fhAutoUlt'), ultOn: !!document.querySelector('.fhAutoUlt.on'), mana: q('#mana'), top: q('#top'),
    rows: q('#fightHud'), panel: q('#panel'), boss: q('#bossBar'), combo: q('#comboBar'),
    nodes: [...document.querySelectorAll('.sfNodes .sfNode')].map(shown).filter(Boolean), decree: q('.sfNodes .sfDecree'),
  };
});

const overlap = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const fill = (page) => page.evaluate(() => { const b = window.__game.b; b.spells.mana = 10; for (const k of Object.keys(b.spells.ready)) b.spells.ready[k] = 0; for (const u of b.units) if (u.side === 'foe' && u.alive) { u.maxHp = Math.max(u.maxHp, 1e6); u.hp = u.maxHp; } });
const centreX = (b) => (b.l + b.r) / 2;

for (const [w, h] of SIZES) {
  const { ctx, page } = await open(w, h);
  await deploy(page);
  const d = await read(page);
  await shot(page, 'deploy', w);
  await page.evaluate(() => document.getElementById('fight').click());
  await wait(page, 1500);
  await fill(page);
  // (off to begin with, whatever the save says)
  await page.evaluate(() => { const e = document.querySelector('.fhAutoUlt'); if (e?.classList.contains('on')) e.click(); });
  await wait(page, 400);
  const f = await read(page);
  await shot(page, 'off', w);
  console.log(`${TAG} ${w}: ult ${JSON.stringify(f.ult)} tactic ${JSON.stringify(f.tactic)} horn ${JSON.stringify(f.horn)} rows top ${f.rows?.t} panel top ${f.panel?.t}`);
  await page.evaluate(() => document.querySelector('.fhAutoUlt')?.click());
  await wait(page, 400);
  const o = await read(page);
  const autoOn = await page.evaluate(() => !!window.__game.meta.ultAuto);
  await shot(page, 'on', w);
  if (after) {
    check(!d.ult, `${w}: the switch does not show while placing`);
    check(!!f.ult && !f.ultOn, `${w}: the switch shows, unlit, in the fight`);
    check(!!f.ult && !!f.tactic && Math.abs(centreX(f.ult) - centreX(f.tactic)) <= 2 && f.ult.b <= f.tactic.t && f.tactic.t - f.ult.b <= 12, `${w}: right above Advance, centred on it (${JSON.stringify(f.ult)})`);
    check(!!f.ult && !!f.tactic && Math.abs((f.ult.r - f.ult.l) - (f.tactic.r - f.tactic.l)) <= 1 && Math.abs((f.ult.b - f.ult.t) - (f.tactic.b - f.tactic.t)) <= 1, `${w}: the same size as Advance`);
    check(!!f.tactic && !!f.horn && Math.abs((f.horn.t - f.tactic.b) - (f.tactic.t - f.ult.b)) <= 1, `${w}: the same gap as between Advance and the horn (${f.horn.t - f.tactic.b}, ${f.tactic.t - f.ult.b})`);
    const others = Object.entries({ spell: f.spell, horn: f.horn, tactic: f.tactic, top: f.top, rows: f.rows, panel: f.panel, boss: f.boss, combo: f.combo }).filter(([, b]) => overlap(f.ult, b)).map(([k]) => k);
    check(!others.length, `${w}: it lies over nothing else (${others.join(' ')})`);
    check(o.ultOn && autoOn && JSON.stringify(o.ult) === JSON.stringify(f.ult), `${w}: a tap lights it and turns Auto ultimates on, in the same place`);
  }
  if (o.spell) {
    await page.evaluate(() => document.getElementById('spellBtn').click());
    await wait(page, 600);
    const n = await read(page);
    await shot(page, 'fan', w);
    if (after) check(n.nodes.length >= 1 && n.nodes.every((x) => !overlap(x, n.ult)), `${w}: no spell node over the switch (${n.nodes.length} nodes)`);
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
