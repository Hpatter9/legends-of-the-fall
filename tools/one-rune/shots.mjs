// ONE-RUNE (docs/notes/one-rune.md): the runes given by touch in the built page at the three phones: a rune tapped (what it gives told, each hero
// marked), a hero tapped (given it, its old rune back over the bar), a twin given to its wearer (merged), a twin tapped over the bar (merged),
// and a tap on the empty board (put back down). Fails on any step that did not do so. Needs `npm run web` first.
//
//   node tools/one-rune/shots.mjs [outDir] [393x852]
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const OUT = process.argv[2] ?? 'out/one-rune';
const SIZES = process.argv[3] ? [process.argv[3].split('x').map(Number)] : [[393, 852], [360, 780], [412, 915]];
const PARTY = ['knight', 'archer', 'wizard', 'cleric'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const SAVE = { ...META, party: PARTY, unlocked: PARTY };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote { display: none !important; }';
const layDeploy = async ({ party, bag, worn }) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: [...party, 'knight', 'archer'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 500));
  let id = 1;
  const runes = { bag: bag.map(([kind, lv]) => ({ id: id++, kind, lv })), worn: {}, next: 0 };
  for (const [hero, list] of Object.entries(worn)) runes.worn[hero] = list.map(([kind, lv]) => ({ id: id++, kind, lv }));
  runes.next = id;
  g.run.runes = runes;
  g.refitRunes(Object.keys(worn));
  // (the six count as new arrivals: they rise from the bottom one after another, so wait for the last to land)
  await new Promise((res) => setTimeout(res, 2600));
};

mkdirSync(OUT, { recursive: true });
const server = serve('out/web', 8311);
const browser = await launch();
let bad = 0;
const check = (size, ok, what, more = '') => {
  if (!ok) bad++;
  console.log(`${size} ${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` ${more}`}`);
};
await Promise.all(
  SIZES.map(async ([w, h]) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check(w, false, 'page error', e.message));
    await page.addInitScript((m) => {
      if (sessionStorage.k) return;
      sessionStorage.k = 1;
      localStorage.clear();
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, music: 0, effects: 0 }));
      localStorage.setItem('legends.meta', JSON.stringify(m));
    }, SAVE);
    await page.goto('http://localhost:8311/');
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
    await page.addStyleTag({ content: QUIET });
    await page.waitForTimeout(900);
    const shut = () => page.evaluate(() => [...document.querySelectorAll('.omVeil button')].filter((b) => /Close/.test(b.textContent)).forEach((b) => b.click()));
    await shut();
    await page.evaluate(layDeploy, { party: PARTY, bag: [['ember', 1], ['gale', 1], ['bulwark', 2], ['gale', 1]], worn: { knight: [['bulwark', 2]], archer: [['hawk', 1]], wizard: [['arcana', 1]] } });
    await shut();
    await page.evaluate(() => (__game.run.runes.slots = 1));
    await page.waitForTimeout(1800);
    const shot = (n) => page.screenshot({ path: `${OUT}/${n}-${w}.png` });
    const runes = () => page.evaluate(() => {
      const s = __game.run.runes;
      const n = (r) => r.kind + r.lv;
      return { bag: s.bag.map(n), worn: Object.fromEntries(Object.entries(s.worn).map(([k, l]) => [k, l.map(n).join()])), choosing: __game.runeFloat.choosing, say: document.querySelector('.rfSay:not([hidden])')?.innerText ?? '' };
    });
    const tapRune = async (kind, lv, nth = 0) => {
      const b = await page.locator(`.rfRune[data-kind=${kind}][data-lv="${lv}"]`).nth(nth).boundingBox({ timeout: 2000 }).catch(() => null);
      if (!b) return check(w, false, `no ${kind} ${lv} over the bar`);
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(450);
    };
    /** Tap a hero's body on the board, as the page itself says where it stands. */
    const tapHero = async (kind) => {
      const p = await page.evaluate((k) => __game.runeFloat.hooks.over(k), kind);
      await page.touchscreen.tap(p.x, (p.foot + p.top) / 2);
      await page.waitForTimeout(450);
    };

    await shot('0-first-rune');
    const got = page.getByText('Got it', { exact: true });
    if (await got.count()) await got.first().tap();
    await page.waitForTimeout(600);
    await shot('1-before');
    await tapRune('ember', 1);
    let r = await runes();
    check(w, r.choosing && /\+14% attack/.test(r.say), 'a tap on a rune chooses it and says what it gives', JSON.stringify(r));
    // (each mark whole on the screen, over none other, over no rune)
    const laid = await page.evaluate(() => {
      const box = (e) => e.getBoundingClientRect();
      const m = [...document.querySelectorAll('.rfMark:not([hidden])')].map(box);
      const r = [...document.querySelectorAll('.rfRune')].map(box);
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const say = box(document.querySelector('.rfSay'));
      return { n: m.length, off: m.filter((a) => a.left < 0 || a.right > innerWidth || a.top < 0).length, over: m.filter((a, i) => m.some((b, j) => j > i && hit(a, b)) || r.some((b) => hit(a, b))).length, say: r.some((b) => hit(say, b)) };
    });
    check(w, laid.n === 4 && !laid.off && !laid.over && !laid.say, 'a mark over each hero, none over another or a rune, the words clear of the runes', JSON.stringify(laid));
    await shot('2-rune-chosen');
    await tapHero('archer');
    r = await runes();
    check(w, r.worn.archer === 'ember1' && r.bag.includes('hawk1') && !r.choosing, 'a tap on a hero gives it, the old rune back in the bag', JSON.stringify(r));
    await shot('3-given');
    await tapRune('bulwark', 2);
    await tapHero('knight');
    r = await runes();
    check(w, r.worn.knight === 'bulwark3', 'a rune given to the hero that carries its twin merges', JSON.stringify(r));
    await tapRune('gale', 1);
    await shot('4-twin-chosen');
    await tapRune('gale', 1, 1);
    r = await runes();
    check(w, r.bag.includes('gale2') && !r.bag.includes('gale1') && !r.choosing, 'its twin tapped merges the two', JSON.stringify(r));
    await tapRune('gale', 2);
    await tapHero('cleric');
    r = await runes();
    check(w, r.worn.cleric === 'gale2', 'a hero with none takes one', JSON.stringify(r));
    await tapRune('hawk', 1);
    await tapRune('hawk', 1);
    r = await runes();
    check(w, !r.choosing && r.bag.join() === 'hawk1', 'the same rune tapped again is put back down', JSON.stringify(r));
    // (the hero's own card, with its rune)
    await tapHero('cleric');
    await page.waitForTimeout(400);
    await shot('5-hero-card');
    await ctx.close();
  }),
);
await browser.close();
server.close();
console.log(bad ? `${bad} failed` : 'all as they should be');
process.exit(bad ? 1 : 0);
