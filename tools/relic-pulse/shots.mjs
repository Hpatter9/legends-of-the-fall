// RELIC-PULSE (docs/notes/relic-pulse.md): a relic acting in a fight shows nothing on the board; the king's seal pulses once and its count
// (the relics' triggers this fight, the three together) rises. Real fights, real triggers (the Blooded Whetstone counts each foe felled),
// at 393x852, 360x780 and 412x915 (SIZES=393 for one): the seal at rest, mid-pulse with its count risen, and its card after a few triggers.
// Checks: nothing of the relics on the board at any moment watched; the start relics (Signet, Quilt) never count; the badge is the sum of
// the card's triggers; reduced motion changes the number with no pulse; no sideways scroll; no page error.
//
//   npm run web && node tools/relic-pulse/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/relic-pulse';
const PORT = Number(process.env.PORT ?? 8271);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics', 'recruit', 'warband', 'mana'];
const META = {
  seed: 7, crowns: 600, stones: 0, unlocked: PARTY, party: PARTY, xp: Object.fromEntries(PARTY.map((k) => [k, 40000])), bestStage: 10,
  armies: { orcs: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 7 }, first: 1, chests: [] } }, armySeen: ['orcs'], opened: ['orcs'],
  castle: { treasury: 0, barracks: 0, armoury: 1, mageTower: 1, stable: 0, library: 0, sanctum: 1, heroHall: 1 }, tutorials: TUTORIALS,
  featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true, gatesSettled: true, firstSteps: { done: [], ran: true, off: true },
  reliquary: { ranks: { squireSignet: 2, barracksQuilt: 2, bloodWhetstone: 1 }, shards: {}, set: ['squireSignet', 'barracksQuilt', 'bloodWhetstone'], pulls: 0, draws: 0, seen: { squireSignet: 2, barracksQuilt: 2, bloodWhetstone: 1 } },
};
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard, #tutorialCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 84 });
/** What the board and the seal show now. */
const look = (page) => page.evaluate(() => {
  const s = document.getElementById('relicSeal');
  return {
    pip: Number(s?.querySelector('.krSealPip')?.textContent ?? -1),
    pulse: !!s?.classList.contains('krSealPulse'),
    scale: s ? getComputedStyle(s).transform : '',
    board: document.querySelectorAll('#relicFlourish, .krFlourish, .rfMoment').length,
  };
});

async function fight(w, h, reduced = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 2 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.addStyleTag({ content: QUIET });
  await wait(page, 1200);
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 7, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200, keptRelics: undefined });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 800));
    g.autoArrange(true);
    g.refresh?.();
  });
  await wait(page, 1200);
  return { ctx, page };
}

for (const [w, h] of SIZES) {
  const { ctx, page } = await fight(w, h);
  await page.locator('#fight').click();
  // ---- 1. at rest: the fight begun, the Signet and the Quilt set their numbers (no trigger), the badge 0
  await wait(page, 900);
  const rest = await look(page);
  await shot(page, 'rest', w);
  check(rest.pip === 0, `${w}: at rest the badge is 0, the start relics not counted (${rest.pip})`);
  check(rest.board === 0, `${w}: nothing of the relics on the board`);
  // ---- 2. mid-pulse: the first Whetstone kill; caught while the seal swells, the count risen
  let mid = null;
  for (let t = 0; t < 900 && !mid; t++) {
    const l = await look(page);
    if (l.board) check(false, `${w}: something of a relic showed on the board`);
    if (l.pulse && l.pip > 0) mid = l;
    else await wait(page, 25);
  }
  if (mid) {
    // (the swell held at its height for the picture: the stylesheet's pulse paused at 35% of its run, then let go)
    mid = await page.evaluate(() => {
      const s = document.getElementById('relicSeal');
      const a = s.getAnimations().find((x) => x.animationName === 'krSealPulse');
      if (a) { a.pause(); a.currentTime = 147; }
      return { pip: Number(s.querySelector('.krSealPip').textContent), pulse: s.classList.contains('krSealPulse'), scale: getComputedStyle(s).transform, board: document.querySelectorAll('#relicFlourish, .krFlourish, .rfMoment').length };
    });
    await shot(page, 'pulse', w);
    await page.evaluate(() => document.getElementById('relicSeal').getAnimations().forEach((a) => a.play()));
  }
  check(!!mid && mid.scale !== 'none' && mid.scale !== 'matrix(1, 0, 0, 1, 0, 0)', `${w}: a trigger pulses the seal (swelling) and its count rises (${JSON.stringify(mid)})`);
  // ---- 3. the card after a few triggers
  // (opened as soon as three have fired, while the same fight is on: the count is this fight's, and a new wave starts it again)
  for (let t = 0; t < 800 && (await look(page)).pip < 3; t++) await wait(page, 40);
  await page.locator('#relicSeal').click();
  await wait(page, 700);
  await shot(page, 'card', w);
  const card = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#krSealCard .krSealRow')].map((r) => ({ id: r.dataset.relic, did: r.querySelector('.krSealDid')?.textContent ?? '' }));
    return { rows, pip: Number(document.querySelector('#relicSeal .krSealPip')?.textContent ?? -1), paused: document.body.classList.contains('inspectPaused') };
  });
  const did = Object.fromEntries(card.rows.map((r) => [r.id, r.did]));
  const n = (s) => (s === 'Once' ? 1 : /^×(\d+)$/.test(s) ? Number(s.slice(1)) : 0);
  check(did.squireSignet === 'Since the start' && did.barracksQuilt === 'Since the start', `${w}: the start relics say "Since the start" (${JSON.stringify(did)})`);
  check(card.pip >= 3 && n(did.bloodWhetstone) === card.pip, `${w}: the badge is the card's triggers (${card.pip} = ${did.bloodWhetstone})`);
  check(card.paused, `${w}: the fight waits while the card is up`);
  check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
  await ctx.close();
}
// ---- reduced motion: the number changes, no pulse
{
  const [w, h] = SIZES[0];
  const { ctx, page } = await fight(w, h, true);
  await page.locator('#fight').click();
  let seen = null;
  for (let t = 0; t < 900 && !seen; t++) {
    const l = await look(page);
    if (l.pip > 0) seen = l;
    else await wait(page, 25);
  }
  const anim = await page.evaluate(() => getComputedStyle(document.getElementById('relicSeal')).animationName);
  check(!!seen && anim === 'none', `${w}: reduced motion: the count rises (${seen?.pip}) with no pulse (animation ${anim})`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
