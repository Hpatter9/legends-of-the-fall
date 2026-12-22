// OWNER-LIST A shots and checks (docs/notes/owner-list-a.md). After `npm run web`:
//   node tools/owner-list-a/shots.mjs                       (the branch: docs/samples/owner-list-a/after-*)
//   ROOT=<main's out/web> TAG=before node tools/owner-list-a/shots.mjs     (main, for the before shots)
// SIZES=393 for one. At 393x852, 360x780 and 412x915:
//   entrance-<w>   the Beastmasters' last wave (the Boar King) against a save that has met it before, 2.6 s in: on the branch it walks out
//                  of the far rim (the full entrance), on main only its card and a shake
//   stash-<w>      the camp's chest stash, three chests waiting, with its "×3"
//   stars-<w>      an army's Tiers & rewards: the star chests and their milestones
//   altar-<w>      the Relic Altar after ten pulls: each bundle's "×n"
//   stall-<w>      Hester's Relic shelf: each bundle's count
// and checks (the branch only): the final boss plays the full entrance though met; each count is cream-gold on a dark outline, 13 px or
// more, with enough contrast against what is behind it; no page error.
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const TAG = process.env.TAG ?? 'after';
const OUT = 'docs/samples/owner-list-a';
const PORT = Number(process.env.PORT ?? 8233);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
const AFTER = TAG === 'after';
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop', 'quests', 'eidolonMarks', 'decree'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: { 0: 3 }, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 } }]));
const RELIQUARY = { ranks: { squireSignet: 2, barracksQuilt: 1, scribeInkwell: 3, scoutLedger: 1, runeLoupe: 2, heraldHorn: 1, weakCodex: 1, phoenixFeather: 1 }, shards: { astroLens: 4, graveBell: 2 }, set: ['scoutLedger', 'squireSignet', 'phoenixFeather'], pulls: 7, draws: 0, seen: { squireSignet: 2, barracksQuilt: 1, scribeInkwell: 3, scoutLedger: 1, runeLoupe: 2, heraldHorn: 1, weakCodex: 1, phoenixFeather: 1 } };
const STASH = [3, 5, 10].map((at, i) => ({ army: 'beasts', at, tier: 0, seed: 11 + i }));
// (the Boar King, the Beastmasters' last boss, met before: on main its wave plays the short card; the branch walks it in)
const META = { seed: 7, crowns: 20000, stones: 30, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, castle: { treasury: 3, barracks: 4, armoury: 2, mageTower: 1, stable: 0, library: 2, chapel: 2 }, reliquary: RELIQUARY, stash: STASH, entrances: ['boarKing'], cards: ['boarKing'] };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w, clip) => page.screenshot({ path: `${OUT}/${TAG}-${name}-${w}.jpg`, type: 'jpeg', quality: 85, ...(clip ? { clip } : {}) });
const closeMenus = (page) => page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')) || v.remove()));

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, bossEntrance: 'full' }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await wait(page, 1500);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

/** What a count looks like: its colour, outline, size and box (the first of `sel` on the screen). */
const countLook = (page, sel) => page.evaluate((sel) => {
  const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length);
  if (!e) return null;
  const s = getComputedStyle(e);
  const r = e.getBoundingClientRect();
  const rgb = s.color.match(/\d+/g).map(Number);
  const lum = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return { text: e.textContent, color: s.color, light: 0.2126 * lum(rgb[0]) + 0.7152 * lum(rgb[1]) + 0.0722 * lum(rgb[2]), px: parseFloat(s.fontSize), outlined: /rgb\(0, 0, 0\)/.test(s.textShadow), box: { x: r.left, y: r.top, width: r.width, height: r.height } };
}, sel);
const readable = (c) => !!c && c.light > 0.6 && c.px >= 13 && c.outlined;
const around = (b, w, h, padX = 90, padY = 70) => {
  const x = Math.max(0, b.x - padX);
  const y = Math.max(0, b.y - padY);
  return { x, y, width: Math.min(w - x, b.width + padX * 2), height: Math.min(h - y, b.height + padY * 2) };
};

for (const [w, h] of SIZES) {
  console.log(`${TAG} ${w}x${h}`);
  // ---- 1. the final boss's entrance: the Beastmasters' fifteenth wave, the Boar King met before
  {
    const { ctx, page } = await open(w, h);
    await page.evaluate(() => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      const roster = ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 }));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 15, over: false, cleared: false, gold: 40, event: undefined, roster, squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
    });
    // (the entrance waits for a quiet screen: up to a few seconds for the board, then it runs)
    await page.waitForFunction(() => !!window.__game.intro || document.querySelector('.beLayer:not([hidden])'), null, { timeout: 20000 }).catch(() => undefined);
    const mode = await page.evaluate(() => window.__game.intro?.mode ?? null);
    await wait(page, 2600);
    await shot(page, 'entrance', w);
    console.log(`  the entrance: ${mode}`);
    if (AFTER) check(mode === 'full', `${w}: the last wave's boss walks in with the full entrance, though met before (${mode})`);
    await ctx.close();
  }
  // ---- 2. the counts
  const { ctx, page } = await open(w, h);
  // the camp's stash
  await page.evaluate(() => window.__game.home.open());
  await wait(page, 1500);
  const stash = await countLook(page, '.csCount');
  console.log(`  stash: ${JSON.stringify(stash && { text: stash.text, color: stash.color, px: stash.px })}`);
  if (stash) await shot(page, 'stash', w, around(stash.box, w, h, 120, 110));
  if (AFTER) check(readable(stash), `${w}: the stash's "${stash?.text}" reads (${stash?.color}, ${stash?.px} px, outlined ${stash?.outlined})`);
  // an army's Tiers & rewards: its star chests
  await page.evaluate(() => window.__game.home.openArmies('beasts'));
  await page.waitForSelector('#armyPage', { timeout: 10000 });
  await wait(page, 600);
  await page.evaluate(() => document.querySelector('#armyPage [data-tab="tiers"]')?.click());
  await wait(page, 700);
  const star = await countLook(page, '#armyPage .asChest small');
  const track = await page.evaluate(() => { const r = document.querySelector('#armyPage .asStars')?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, width: r.width, height: r.height } : null; });
  if (track) await shot(page, 'stars', w, around(track, w, h, 10, 30));
  if (AFTER) check(readable(star), `${w}: a star chest's "${star?.text}" reads (${star?.color}, ${star?.px} px)`);
  await page.evaluate(() => document.querySelector('#armyPage .omBack')?.click());
  await wait(page, 300);
  await closeMenus(page);
  // the Relic Altar: ten pulls
  await page.evaluate(() => { document.getElementById('armies')?.remove(); window.__game.home.open(); window.__game.home.openReliquary(); });
  await wait(page, 600);
  await page.evaluate(() => document.querySelector('#krReliquary .omPrimary')?.click());
  await wait(page, 600);
  await page.evaluate(() => document.querySelector('#krAltar .omPrimary')?.click());
  await wait(page, 1800);
  const altar = await countLook(page, '#krAltar .krPull > span:is(.countMark, :not([class]))');
  const pulls = await page.evaluate(() => { const r = document.querySelector('#krAltar .krPulls')?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, width: r.width, height: r.height } : null; });
  if (pulls) await shot(page, 'altar', w, around(pulls, w, h, 10, 20));
  if (AFTER) check(readable(altar), `${w}: an altar bundle's "${altar?.text}" reads (${altar?.color}, ${altar?.px} px)`);
  await page.evaluate(() => document.querySelector('#krAltar .omBack')?.click());
  await wait(page, 300);
  for (let i = 0; i < 12 && (await page.evaluate(() => !!document.getElementById('krRevealCard'))); i++) {
    await page.evaluate(() => document.querySelector('#krRevealCard .omPrimary')?.click());
    await wait(page, 250);
  }
  await closeMenus(page);
  // Hester's Relic shelf
  await page.evaluate(() => { window.__game.home.open(); window.__game.home.show('castle'); window.__game.home.openShop(); });
  await wait(page, 900);
  await page.evaluate(() => [...document.querySelectorAll('#stall button')].find((b) => /Relics/.test(b.textContent ?? '') || b.getAttribute('aria-label') === 'Relics')?.click());
  await wait(page, 900);
  const shelf = await page.evaluate(() => { const r = document.querySelector('#stall .hsShelf')?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, width: r.width, height: Math.min(r.height, 330) } : null; });
  if (shelf) await shot(page, 'stall', w, around(shelf, w, h, 4, 8));
  if (AFTER) {
    const c = await countLook(page, '#stall .hsCount');
    check(readable(c), `${w}: a relic bundle's "${c?.text}" reads on its picture (${c?.color}, ${c?.px} px)`);
    check(await page.evaluate(() => [...document.querySelectorAll('#stall .hsWare')].filter((x) => x.querySelector('.hsCount')).every((x) => { const n = x.querySelector('.hsWareName').getBoundingClientRect(); const k = x.querySelector('.hsCount').getBoundingClientRect(); return k.bottom <= n.top + 1; })), `${w}: each count sits clear of its bundle's name`);
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
  }
  await ctx.close();
}

await browser.close();
srv.close();
console.log(errors || bad ? `${errors} page errors, ${bad} checks failed` : 'all checks passed');
process.exit(errors || bad ? 1 : 0);
