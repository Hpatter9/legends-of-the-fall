// SPELL-PEEK (docs/notes/spell-peek.md): the king's spell book in a fight at rest, its spells as small circles round it with their
// cooldowns (one ready, one cooling, one short of mana, the Decree filling), and open, at the three upright sizes; with --clip, a video of
// the fan opening and shutting at 393. Checks that each circle is on the screen, over the board, clear of the War Horn, the hero rows and
// the rune bar, and that a tap on one opens the fan. Exits 1 on a failed check. TAG=before with ROOT=<a build of main> shoots the old book.
//
//   npm run web && node tools/spell-peek/shots.mjs [--clip]
import { mkdirSync, readdirSync, renameSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/spell-peek';
const TAG = process.env.TAG ?? 'after';
const after = TAG !== 'before';
const CLIP = process.argv.includes('--clip');
const PORT = Number(process.env.PORT ?? 8153);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = CLIP ? [ALL[0]] : process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), spellAuto: false,
  king: { xp: 0, told: 1, converted: true, owned: ['iron_stag', 'ash_empress', 'sun_viper'], trees: { iron_stag: { nodes: { shieldBash: { r: 1 }, pikeWall: { r: 1 }, shield: { r: 1 } }, passives: {}, slots: ['shieldBash', 'pikeWall', 'shield'] } } },
  eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .coach, #coach { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, ...(CLIP ? { recordVideo: { dir: `${OUT}/video`, size: { width: w, height: h } } } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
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
  await page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 600));
  }, PARTY);
  await page.evaluate(() => document.getElementById('fight').click());
  await wait(page, 1500);
  // (a tutorial card a new save is shown holds the fight: sent away, as a player would)
  for (let i = 0; i < 6; i++) {
    const had = await page.evaluate(() => { const c = document.getElementById('tutorialCard'); if (!c || c.hidden || !c.offsetParent) return false; const b = [...c.querySelectorAll('button')].pop(); b?.click(); return !!b; });
    if (!had) break;
    await wait(page, 500);
  }
  // (mixed: the free Basic ready, Pike Wall cooling about half way, Shield short of mana; the foes made to last)
  const mixed = () => page.evaluate(() => {
    const b = window.__game.b;
    b.spells.mana = 0;
    const ids = Object.keys(b.spells.ready);
    for (const k of ids) b.spells.ready[k] = 0;
    if ('pikeWall' in b.spells.ready || true) b.spells.ready.pikeWall = b.t + 9000;
    for (const u of b.units) if (u.side === 'foe' && u.alive) { u.maxHp = Math.max(u.maxHp, 1e6); u.hp = u.maxHp; }
  });
  await mixed();
  await wait(page, 600);
  if (process.env.DEBUG) console.log('debug', await page.evaluate(() => { const e = document.querySelector('.sfNodes'); const g = window.__game; return JSON.stringify({ cls: e.className, hidden: e.hidden, phase: document.body.dataset.phase, on: document.body.classList.contains('spellFanOn'), peeks: [...e.children].map((n) => n.dataset.peek + ' ' + n.style.left), btn: document.getElementById('spellBtn').getBoundingClientRect().width, open: g.fan?.open, laid: g.fan?.laid, key: g.fan?.key, peekst: g.fan?.peeks, ids: g.fan?.ids, t: g.b.t }); }));
  await page.screenshot({ path: `${OUT}/${TAG}-rest-${w}.png` });
  if (after) {
    const read = await page.evaluate(() => {
      const box = (el) => { const r = el?.getBoundingClientRect(); return r && r.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null; };
      const nodes = [...document.querySelectorAll('.sfNodes.peek .sfNode')].filter((n) => !n.hidden).map((n) => ({ id: n.dataset.id ?? 'decree', peek: n.dataset.peek, ...box(n) }));
      const horn = box(document.querySelector('.ehFight'));
      const panel = document.getElementById('panel').getBoundingClientRect().top;
      const rune = box(document.getElementById('runeBand'));
      return { nodes, horn, panel, rune, W: innerWidth, H: innerHeight };
    });
    const hit = (a, b) => !!a && !!b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    check(read.nodes.length >= 3, `rest-${w}: ${read.nodes.length} circles at rest (${read.nodes.map((n) => `${n.id}:${n.peek ?? '-'}@${Math.round(n.l)},${Math.round(n.t)} ${Math.round(n.r - n.l)}px`).join(' ')})`);
    check(read.nodes.every((n) => n.r - n.l <= 30), `rest-${w}: each small (≤ 30 px)`);
    check(read.nodes.every((n) => n.l >= 0 && n.r <= read.W && n.t >= 0 && n.b <= read.panel), `rest-${w}: on the screen, over the board, clear of the hero rows (panel at ${Math.round(read.panel)})`);
    check(read.nodes.every((n) => !hit(n, read.horn)), `rest-${w}: clear of the War Horn`);
    check(read.nodes.every((n) => !hit(n, read.rune)), `rest-${w}: clear of the rune bar`);
    const states = new Set(read.nodes.map((n) => n.peek).filter(Boolean));
    check(states.has('ready') && states.has('cool') && states.has('mana'), `rest-${w}: ready, cooling and short of mana each shown (${[...states].join(', ')})`);
  }
  // (open: a tap on a small circle opens the fan, as the book does; then the book shuts it)
  const first = after ? await page.locator('.sfNodes.peek .sfNode').first().boundingBox() : null;
  if (first) await page.mouse.click(first.x + first.width / 2, first.y + first.height / 2);
  else await page.locator('#spellBtn').click();
  await wait(page, 700);
  if (after) check(await page.evaluate(() => document.body.classList.contains('spellFanOpen')), `open-${w}: a tap on a circle opens the fan`);
  await page.screenshot({ path: `${OUT}/${TAG}-open-${w}.png` });
  await page.locator('#spellBtn').click();
  await wait(page, 700);
  if (after) check(await page.evaluate(() => !document.body.classList.contains('spellFanOpen') && document.querySelectorAll('.sfNodes.peek .sfNode').length > 0), `close-${w}: the book shuts it, the circles back round it`);
  if (CLIP) {
    // (the clip: rest, open, rest again, slowly enough to see the travel)
    for (let i = 0; i < 2; i++) {
      await wait(page, 900);
      await page.locator('#spellBtn').click();
      await wait(page, 1300);
      await page.locator('#spellBtn').click();
    }
    await wait(page, 1000);
  }
  await ctx.close();
}
if (CLIP) for (const f of readdirSync(`${OUT}/video`)) renameSync(`${OUT}/video/${f}`, `${OUT}/clip-${TAG}.webm`);
console.log('errors', errors, 'failed', bad);
await browser.close();
srv.close();
if (bad || errors) process.exit(1);
