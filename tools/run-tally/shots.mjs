// RUN-TALLY's check and photographs (docs/notes/run-tally.md), on the real page at each upright size. A beasts army's wave 5 with four
// waves already in the run's recap; the knight wears two runes.
//   deploy    a tap on the knight while placing: its stats, the run's tally so far, its runes each with Take off
//   off       Take off on its first rune: the rune goes to the bag, one left on the knight
//   fight     the fight under way, the knight picked: the run's tally with this wave beside it, its runes read only
// Checks (on this branch; ROOT=<main's build> takes the before shots and skips them): the tally's heading names the run, the run's numbers
// include the four waves before, Take off moves a rune to the bag, no Take off mid-fight, no sideways scroll, no page error. Exits 1 on a fail.
//
//   npm run web && node tools/run-tally/shots.mjs      (SIZES=393 picks some; TAG=before names the shots)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/run-tally';
const TAG = process.env.TAG ?? 'after';
const PORT = Number(process.env.PORT ?? 8193);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
const CHECK = TAG !== 'before';
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote, #coachCard { display: none !important; }';
// (the four waves fought before: the knight's share of the run so far)
const BEFORE = { dealt: 4820, taken: 2210, healed: 0, kills: 23, casts: 18, grade: 1 };

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { if (!CHECK) return; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${TAG}-${w}.jpg`, type: 'jpeg', quality: 85 });

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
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
  await page.evaluate(async ({ party, before }) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    r.recap = { fights: 4, cleared: 4, ms: 160000, heroes: { knight: before, cleric: { dealt: 610, taken: 540, healed: 3120, kills: 2, casts: 21, grade: 1 } }, xp: {}, levels: {}, crowns: 0, chests: 0 };
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
    g.run.runes = { bag: [], worn: { knight: [{ id: 1, kind: 'bulwark', lv: 2 }, { id: 2, kind: 'ember', lv: 3 }] }, next: 3 };
    g.refitRunes(['knight']);
    await new Promise((res) => setTimeout(res, 800));
  }, { party: PARTY, before: BEFORE });
  return { ctx, page };
}

/** A tap on the knight on the board, somewhere on its body clear of its circling stones (as DEPLOY-INSPECT's tool does). */
const tapKnight = (page) => page.evaluate(() => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.side === 'hero' && x.def === 'knight' && x.owner === undefined);
  const c = g.app.canvas.getBoundingClientRect();
  const s = c.width / g.app.renderer.screen.width;
  const p = g.sprites.get(u.id).root.toGlobal({ x: 0, y: -24 });
  let x = c.left + p.x * s;
  let y = c.top + p.y * s;
  let best = null;
  for (let dy = -30; dy <= 24; dy += 3) for (let dx = -14; dx <= 14; dx += 3) {
    if (g.runeOrbit.hit(x + dx, y + dy) !== undefined || g.heroAtScreen(x + dx, y + dy) !== String(u.tag)) continue;
    const d = Math.hypot(dx, dy);
    if (!best || d < best.d) best = { dx, dy, d };
  }
  if (best) { x += best.dx; y += best.dy; }
  const ev = (type) => new PointerEvent(type, { clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true });
  g.app.canvas.dispatchEvent(ev('pointerdown'));
  g.app.canvas.dispatchEvent(ev('pointerup'));
});
/** The panel as the page shows it (the deploy's, or the fight's). */
const read = (page, sel) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  const shown = (q) => { const e = el?.querySelector(q); return !!e && getComputedStyle(e).display !== 'none' && !e.closest('[hidden]'); };
  return {
    vis: !!el && !el.hidden && getComputedStyle(el).display !== 'none',
    head: el?.querySelector('.fhlTally h5')?.textContent ?? '',
    tally: shown('.fhlFight') ? [...el.querySelectorAll('.fhlFight span')].map((s) => s.querySelector('b').textContent) : [],
    runes: shown('.fhlRunes') ? [...el.querySelectorAll('.fhlRune b')].map((b) => b.textContent) : [],
    offs: [...(el?.querySelectorAll('.fhlOff') ?? [])].length,
    worn: [...(el?.querySelectorAll('.fhlWornStone') ?? [])].length,
    later: el?.querySelector('.fhlWorn small')?.textContent ?? '',
    bag: window.__game.run.runes?.bag.length ?? 0,
    wide: document.documentElement.scrollWidth > innerWidth,
    over: el ? el.scrollHeight - el.clientHeight : 0,
  };
}, sel);
/** Close any notice the fight opens with (an Eidolon's mark, a tip). */
const quiet = (page) => page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));

for (const [w, h] of SIZES) {
  const { ctx, page } = await open(w, h);
  // ---- placing: a tap on the knight ----
  await wait(page, 1500);
  await tapKnight(page);
  await wait(page, 500);
  let p = await read(page, '#deployLive');
  await shot(page, 'deploy', w);
  console.log(`${w} deploy panel overflows by ${p.over}px`);
  check(p.vis && /This run so far/.test(p.head), `${w}: placing, the knight's panel heads its tally "This run so far" (${p.head})`);
  check(p.tally[0] === '4820' && p.tally[3] === '23', `${w}: the run's tally so far is the four waves before (${p.tally.join(' ')})`);
  check(p.worn === 2 && /take it off/.test(p.later), `${w}: its two runes on the tally's line, seen as the panel opens ("${p.later}")`);
  check(p.over <= 0 || (await page.evaluate(() => { const e = document.querySelector('#deployLive .fhlWorn'); const b = document.getElementById('deployLive').getBoundingClientRect(); const r = e?.getBoundingClientRect(); return !!r && r.bottom <= b.bottom; })), `${w}: the stones are in view without scrolling`);
  check(!p.wide, `${w}: nothing scrolls sideways`);
  // ---- Take off: the first rune back to the bag ----
  if (p.worn) {
    await page.locator('#deployLive .fhlWornStone').last().click();
    await wait(page, 300);
    await shot(page, 'deploy-rune', w);
    const tipOff = await page.evaluate(() => !!document.querySelector('#deployLive .fhlTip:not([hidden]) .fhlOff'));
    check(tipOff, `${w}: a tap on a stone opens its line with Take off`);
    const scrolled = await page.evaluate(() => document.getElementById('deployLive').scrollTop);
    await page.locator('#deployLive .fhlTip .fhlOff').click();
    await wait(page, 600);
    check(scrolled === 0 && (await page.evaluate(() => document.getElementById('deployLive').scrollTop)) === 0, `${w}: nothing scrolled to take it off`);
    p = await read(page, '#deployLive');
    await shot(page, 'off', w);
    check(p.vis && p.runes.length === 1 && p.bag === 1, `${w}: Take off puts the rune in the bag, one left on the knight, the panel still up (bag ${p.bag})`);
    check((await page.evaluate(() => window.__game.run.runes.worn.knight.length)) === 1, `${w}: the run's state agrees`);
  }
  // ---- the fight: a few seconds in, the knight picked ----
  await page.evaluate(() => document.getElementById('fight').click());
  await wait(page, 800);
  await quiet(page);
  await wait(page, 4000);
  await quiet(page);
  await page.evaluate(() => {
    const g = window.__game;
    const u = g.b.units.find((x) => x.side === 'hero' && x.def === 'knight' && x.owner === undefined);
    g.hud.pick(u.id);
  });
  await wait(page, 700);
  p = await read(page, '.fhLive:not(#deployLive)');
  await shot(page, 'fight', w);
  console.log(`${w} fight panel overflows by ${p.over}px`);
  check(p.vis && /^This run · wave 5/.test(p.head), `${w}: mid-fight the tally is the run's, "This run · wave 5" (${p.head})`);
  const dealt = p.tally[0] ?? '';
  check(Number(dealt.split('+')[0]) >= 4820 && /\+\d/.test(dealt), `${w}: the run's damage with this wave's beside it (${p.tally.join(' | ')})`);
  check(p.worn === 1 && p.offs === 0 && /between waves/.test(p.later), `${w}: its one rune left read only mid-fight, "${p.later}"`);
  check(p.over <= 0, `${w}: mid-fight the panel fits without scrolling (${p.over}px over)`);
  // (a tap on the stone says what it gives and when it comes off)
  if (p.worn) {
    await page.locator('.fhLive:not(#deployLive) .fhlWornStone').first().click();
    await wait(page, 300);
    const tip = await page.evaluate(() => document.querySelector('.fhLive:not(#deployLive) .fhlTip')?.textContent ?? '');
    check(/Take it off between waves/.test(tip), `${w}: a tap on the stone says "${tip}"`);
    await shot(page, 'fight-rune', w);
  }
  check(!p.wide, `${w}: nothing scrolls sideways mid-fight`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(CHECK ? (bad || errors ? `${bad} failed, ${errors} page errors` : 'all passed') : `before shots in ${OUT}`);
process.exit(bad || errors ? 1 : 0);
