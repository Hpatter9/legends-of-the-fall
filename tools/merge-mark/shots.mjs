// MERGE-MARK's check and photographs (docs/notes/merge-mark.md), on the real page at each upright size, a wave's deploy with five on the
// field and heroes on the bench:
//   none     no match ready: no badge, no rim
//   one      a pair of paladins on the bench: both wear the rising-star badge and the gold rim
//   two      the paladins, and a knight on the bench whose match stands on the field
//   thread   a tap on a paladin's card mid-show: the match's rim flaring, the thread of gold running to it
// It checks the cards that may merge wear the badge and the rim and the others do not, that the badge stays off the portrait (in the card's
// top corner), that a tap on a ready card merges the pair, no Merge button across a face, no sideways scroll and no page error; exits 1 on a
// failed check. SIZES=360 picks some; REDUCED=1 with reduced motion (TAG=still- names them).
//
//   npm run web && node tools/merge-mark/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/merge-mark';
const TAG = process.env.TAG ?? '';
const PORT = Number(process.env.PORT ?? 8183);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: [...PARTY, 'paladin'], party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${TAG}${name}-${w}.png` });

/** A beasts army's wave 5 with the five placed and `bench` heroes besides (kinds), on the bench. */
const deploy = (page, bench) => page.evaluate(async ({ party, bench }) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 400 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 400));
  bench.forEach((kind, i) => g.run.roster.push({ id: 300 + i, kind, grade: 1, paid: 30 }));
  g.refresh();
  await new Promise((res) => setTimeout(res, 700));
}, { party: PARTY, bench });

/** Each bench card: its id, whether it wears the badge, the rim and the sparkles, and where the badge is against the portrait. */
const cards = (page) => page.evaluate(() => [...document.querySelectorAll('#bench .card:not(.placed)')].map((c) => {
  const b = c.querySelector('.mergeBadge')?.getBoundingClientRect();
  const face = c.querySelector('.heroFace, .face, img, canvas')?.getBoundingClientRect();
  const box = c.getBoundingClientRect();
  return {
    id: Number(c.dataset.id),
    badge: !!b,
    rim: c.classList.contains('mergeReady'),
    oldButton: !!c.querySelector('.mergeBtn'),
    // (the badge's middle in the card's top corner: its top fifth and right fifth)
    corner: b ? b.top + b.height / 2 <= box.top + box.height * 0.2 && b.left + b.width / 2 >= box.right - box.width * 0.25 : null,
    delay: getComputedStyle(c).animationDelay,
    face: !!face,
  };
}));
const roster = (page) => page.evaluate(() => window.__game.run.roster.map((h) => `${h.id}:${h.kind}${h.grade}`).join(' '));

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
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

  // ---- none ready ----
  await deploy(page, ['paladin']);
  await shot(page, 'none', w);
  let cs = await cards(page);
  check(cs.length >= 1 && cs.every((c) => !c.badge && !c.rim), `${w}: no match ready, no badge and no rim (${cs.length} cards)`);

  // ---- one pair ----
  await deploy(page, ['paladin', 'paladin']);
  await shot(page, 'one', w);
  cs = await cards(page);
  const pal = cs.filter((c) => c.id === 300 || c.id === 301);
  check(pal.length === 2 && pal.every((c) => c.badge && c.rim), `${w}: the pair both wear the badge and the gold rim`);
  check(pal.every((c) => c.corner), `${w}: the badge sits in the card's top corner, off the face`);
  check(cs.every((c) => !c.oldButton), `${w}: no Merge button across a hero's face`);

  // ---- two pairs: the paladins, and a bench knight with its match on the field ----
  await deploy(page, ['paladin', 'paladin', 'knight']);
  await shot(page, 'two', w);
  cs = await cards(page);
  const ready = cs.filter((c) => c.badge).map((c) => c.id).sort();
  check(JSON.stringify(ready) === JSON.stringify([300, 301, 302]), `${w}: every card that can merge wears the badge (${ready})`);

  // ---- the tap's show: the thread mid-play, then the merge ----
  const c = await page.locator('#bench .card[data-id="300"]').boundingBox();
  await page.mouse.click(c.x + c.width / 2, c.y + c.height * 0.6);
  await wait(page, process.env.REDUCED ? 50 : 120);
  const thread = await page.evaluate(() => !!document.querySelector('.mergeThread'));
  const flare = await page.evaluate(() => !!document.querySelector('#bench .card.mergeFlare'));
  await shot(page, 'thread', w);
  if (!process.env.REDUCED) check(thread && flare, `${w}: a tap runs a thread of gold to the match, its rim flaring`);
  else check(!thread, `${w}: reduced motion: no thread, the merge straight away`);
  await wait(page, 1000);
  const r = await roster(page);
  check(/30[01]:paladin2/.test(r) && !/paladin1/.test(r), `${w}: then the pair merges (${r})`);
  await shot(page, 'merged', w);

  check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
