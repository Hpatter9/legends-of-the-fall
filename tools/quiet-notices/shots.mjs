// QUIET-NOTICES (docs/notes/quiet-notices.md): one card for spells unlocked, and no unlock or construction card in a run, at 393x852,
// 360x780 and 412x915 (SIZES=393 for one), with real taps. Shots into docs/samples/quiet-notices/:
//   1 tower-<w>      the camp: a Mage Tower upgrade finishes, its eight new spells one card ("New spell tier unlocked"), no toast a spell
//   2 midrun-<w>     a fight while the Treasury's upgrade finishes: it stands, and nothing shows in the fight
//   3 back-<w>       the app closed mid-run and opened again: the camp, and the Treasury's "Built" card, kept on the device, a beat later
//   4 two-a-<w>      the Mage Tower's first level finishes on the deploy screen (nothing shows); Home tapped: the Mage Tower's own card first
//   6 names-<w>      QUIET-NOTICES 2: every spell in the game on the card, at each of its three cell sizes: no name split inside a word
//   5 two-b-<w>      ... closed: then its fifteen spells, one card; never two cards at once
// Checks: one card for many spells; nothing in a run; shown at the camp; one at a time; the card never scrolls nor scrolls the page
// sideways; no page error.
//
//   npm run web && node tools/quiet-notices/shots.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/quiet-notices';
const PORT = Number(process.env.PORT ?? 8283);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics', 'recruit', 'warband', 'mana', 'kingSpells', 'runes'];
/** A save with three armies cleared, the Sanctum and the Hall standing, the Mage Tower at `tower`, and `works` going up. */
const save = (tower, works) => ({
  seed: 7, crowns: 6000, stones: 0, unlocked: PARTY, party: PARTY, xp: Object.fromEntries(PARTY.map((k) => [k, 40000])), bestStage: 10,
  armies: { orcs: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 7 }, first: 1, chests: [] }, undead: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 7 }, first: 1, chests: [] }, beasts: { waves: 10, best: 10, won: 10, clears: 1, stars: {}, met: { 0: 3 }, first: 1, chests: [] } },
  armySeen: ['orcs', 'undead', 'beasts'], opened: ['orcs', 'undead', 'beasts', 'castle'],
  castle: { treasury: 1, barracks: 0, armoury: 1, mageTower: tower, stable: 0, library: 0, sanctum: 1, heroHall: 1, shrine: 1 }, keep: { plots: tower ? { N2: 'mageTower', SW1: 'armoury', N1: 'shrine', E1: 'treasury' } : { SW1: 'armoury', N1: 'shrine', E1: 'treasury' } },
  tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true, gatesSettled: true, firstSteps: { done: [], ran: true, off: true },
  ...(works ? { works } : {}),
});
const QUIET = '.duchess, .say, [class*=bubble], [class*=Bubble], #quip, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 84 });
/** The notice cards up now, by id, and every toast's words (a tutorial's counsel that came up meanwhile is read and closed, as a player
 *  would: the notices wait for it). */
const cards = (page) => page.evaluate(() => (document.getElementById('tip')?.hidden === false && document.getElementById('tipGot')?.click(), {
  up: [...document.querySelectorAll('#spellTier, #builtPop, #gateOpened, #gateFirstRelic')].map((e) => e.id),
  toasts: [...document.querySelectorAll('.toast')].map((e) => e.textContent),
  owed: JSON.parse(localStorage.getItem('legends.notices') ?? '[]').map((n) => n.kind),
}));
/** The spells' card: its words, how many spells, whether it fits (no scroll inside, none sideways). */
const tierCard = (page) => page.evaluate(() => {
  const c = document.querySelector('#spellTier .om');
  const body = c?.querySelector('.omBody');
  const r = c?.getBoundingClientRect();
  return {
    title: c?.querySelector('.omTitle')?.textContent ?? '', heads: [...(c?.querySelectorAll('.stTier .omSectionHead') ?? [])].map((e) => e.textContent),
    spells: c?.querySelectorAll('.stSpell').length ?? 0, scrolls: !!body && body.scrollHeight > body.clientHeight + 1,
    inside: !!r && r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, sideways: document.documentElement.scrollWidth > innerWidth,
  };
});

async function open(w, h, meta, keep = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    // (the works fall due a moment from now, measured on the page's own clock)
    if (meta.works) meta.works.doneAt = Date.now() + meta.works.doneAt;
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, meta);
  void keep;
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.addStyleTag({ content: QUIET });
  await wait(page, 1200);
  return { ctx, page };
}
/** Into a run of the second army (as the War Council would start it), its heroes placed on the deploy screen. */
async function deploy(page) {
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'undead' }, stage: 12, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 800));
    g.autoArrange(true);
    g.refresh?.();
  });
  await wait(page, 1000);
}
/** The builders set to work in the run (as if begun just before it), due `ms` from now. */
const startWorks = (page, id, level, ms) => page.evaluate(([id, level, ms]) => {
  const m = window.__game.meta;
  m.works = { id, level, doneAt: Date.now() + ms };
  localStorage.setItem('legends.meta', JSON.stringify(m));
}, [id, level, ms]);
const closeCard = async (page) => {
  await page.locator('.omVeil .omBack').first().click();
  await wait(page, 300);
};

/** QUIET-NOTICES 2: every spell in the game (read from the sim's own list), for the names check. */
const ALL_SPELLS = JSON.parse(readFileSync('src/sim/spells.ts', 'utf8').match(/export const SPELL_IDS: SpellId\[\] = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
/** Every spell's name shown on the card in cards of `per` (the count picks the cell size: 6 large, 12 mid, more small); for each name, a
 *  word drawn on more than one line, or a name wider than its cell. */
const nameFaults = (page, per) => page.evaluate(async ([ids, per]) => {
  const faults = [];
  for (let i = 0; i < ids.length; i += per) {
    const spells = ids.slice(i, i + per);
    while (spells.length < per) spells.push(ids[spells.length % ids.length]);
    window.__game.notices.hooks.show({ kind: 'spells', tiers: [{ tier: 1, spells }] }, () => {});
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const card = document.querySelector('#spellTier .om');
    for (const n of card.querySelectorAll('.stName')) {
      const text = n.firstChild;
      const cell = n.parentElement.getBoundingClientRect();
      const r = n.getBoundingClientRect();
      if (n.scrollWidth > n.clientWidth + 1 || r.left < cell.left - 1 || r.right > cell.right + 1) faults.push(`${n.textContent} (too wide, ${card.dataset.size})`);
      let at = 0;
      for (const word of n.textContent.split(' ')) {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + word.length);
        const tops = new Set([...range.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top)));
        if (tops.size > 1) faults.push(`${n.textContent} (“${word}” split, ${card.dataset.size})`);
        at += word.length + 1;
      }
    }
    document.querySelector('#spellTier')?.dispatchEvent(new Event('omclose'));
    document.querySelector('#spellTier')?.remove();
  }
  return faults;
}, [ALL_SPELLS, per]);

for (const [w, h] of SIZES) {
  // ---- 1. the camp: a Mage Tower upgrade (level 2) finishes: its spells, one card
  {
    const { ctx, page } = await open(w, h, save(1, { id: 'mageTower', level: 2, doneAt: 2500 }));
    await page.locator('#hmTabs .hmTab:has(img[src*="tab-castle"])').click();
    let seen = [];
    for (let t = 0; t < 40; t++) {
      const c = await cards(page);
      seen = [...new Set([...seen, ...c.up])];
      if (c.up.includes('spellTier')) break;
      await wait(page, 150);
    }
    await wait(page, 700);
    const c = await cards(page);
    const tc = await tierCard(page);
    await shot(page, 'tower', w);
    check(c.up.length === 1 && c.up[0] === 'spellTier', `${w}: the tower's level stands: one card, the spells' (${JSON.stringify(seen)})`);
    check(/New spell tier unlocked/.test(tc.title) && tc.spells === 8 && tc.heads.length === 1, `${w}: "${tc.title}", ${tc.spells} spells, ${tc.heads.join(' | ')}`);
    check(!c.toasts.some((t) => /spell/i.test(t)), `${w}: no toast a spell (${JSON.stringify(c.toasts)})`);
    check(!tc.scrolls && tc.inside && !tc.sideways, `${w}: the card fits, nothing scrolls`);
    // (its button goes to the Spells page)
    await page.locator('#spellTier .omPrimary').click();
    await wait(page, 900);
    check(await page.evaluate(() => !document.getElementById('spellTier') && window.__game.home.tab === 'spells'), `${w}: To the spells opens the Spells page`);
    await ctx.close();
  }
  // ---- 2. a fight while the Treasury's upgrade finishes: nothing in the run; 3. the app opened again: its card at the camp
  {
    const { ctx, page } = await open(w, h, save(2));
    await deploy(page);
    await startWorks(page, 'treasury', 2, 3000);
    await page.locator('#fight').click();
    let during = [];
    for (let t = 0; t < 40; t++) {
      const c = await cards(page);
      during = [...new Set([...during, ...c.up])];
      await wait(page, 200);
    }
    const built = await page.evaluate(() => window.__game.meta.castle.treasury);
    const c = await cards(page);
    const fighting = await page.evaluate(() => window.__game.b.phase === 'fight' && document.getElementById('home').hidden);
    await shot(page, 'midrun', w);
    check(fighting, `${w}: still in the fight`);
    check(built === 2, `${w}: the Treasury stood mid-fight (level ${built})`);
    check(during.length === 0, `${w}: no card in the fight (${JSON.stringify(during)})`);
    check(c.owed.includes('built'), `${w}: its card is owed, kept on the device (${JSON.stringify(c.owed)})`);
    // (the app closed mid-run and opened again)
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
    await page.addStyleTag({ content: QUIET });
    let at = -1;
    const t0 = Date.now();
    for (let t = 0; t < 60; t++) {
      if ((await cards(page)).up.includes('builtPop')) { at = Date.now() - t0; break; }
      await wait(page, 100);
    }
    await wait(page, 600);
    const camp = await page.evaluate(() => !document.getElementById('home').hidden);
    await shot(page, 'back', w);
    check(camp && at >= 0, `${w}: back at the camp, the Treasury's card shows (${at} ms after the page)`);
    await closeCard(page);
    check((await cards(page)).owed.length === 0, `${w}: and nothing is owed once it closes`);
    await ctx.close();
  }
  // ---- 4, 5. the Mage Tower's first level finishes on the deploy screen; Home: its own card, then its spells, one at a time
  {
    const { ctx, page } = await open(w, h, save(0));
    await deploy(page);
    await startWorks(page, 'mageTower', 1, 2000);
    let during = [];
    for (let t = 0; t < 30; t++) {
      const c = await cards(page);
      during = [...new Set([...during, ...c.up])];
      await wait(page, 200);
    }
    const c = await cards(page);
    check(during.length === 0 && c.owed.join() === 'gate,spells', `${w}: on the deploy screen nothing shows; owed ${JSON.stringify(c.owed)}`);
    await page.locator('#homeBtn').click();
    let first = null;
    for (let t = 0; t < 40 && !first; t++) {
      const u = (await cards(page)).up;
      if (u.length) first = u;
      else await wait(page, 100);
    }
    await wait(page, 700);
    await shot(page, 'two-a', w);
    check(JSON.stringify(first) === '["gateOpened"]', `${w}: Home: the Mage Tower's own card first, alone (${JSON.stringify(first)})`);
    await closeCard(page);
    const between = (await cards(page)).up;
    let second = null;
    for (let t = 0; t < 40 && !second; t++) {
      const u = (await cards(page)).up;
      if (u.length) second = u;
      else await wait(page, 100);
    }
    await wait(page, 700);
    const tc = await tierCard(page);
    await shot(page, 'two-b', w);
    check(between.length === 0 && JSON.stringify(second) === '["spellTier"]', `${w}: closed, a beat, then the spells' card alone (${JSON.stringify(second)})`);
    check(tc.spells > 12 && !tc.scrolls && tc.inside && !tc.sideways, `${w}: its ${tc.spells} spells on one card that fits (${tc.heads.join(' | ')})`);
    await closeCard(page);
    check((await cards(page)).owed.length === 0, `${w}: nothing left owed`);
    await ctx.close();
  }
  // ---- 6. QUIET-NOTICES 2: every spell name in the game, at each cell size: never split inside a word, never wider than its cell
  {
    const { ctx, page } = await open(w, h, save(2));
    const faults = [...(await nameFaults(page, 6)), ...(await nameFaults(page, 12)), ...(await nameFaults(page, 15))];
    check(faults.length === 0, `${w}: all ${ALL_SPELLS.length} spell names whole at the three cell sizes${faults.length ? ': ' + faults.join('; ') : ''}`);
    // (the shot: the names at the smallest cell, the card that holds the most)
    await page.evaluate((ids) => window.__game.notices.hooks.show({ kind: 'spells', tiers: [{ tier: 1, spells: ids }] }, () => {}), ALL_SPELLS.filter((id, i) => i % 5 === 0).slice(0, 15));
    await wait(page, 700);
    await shot(page, 'names', w);
    await ctx.close();
  }
}

await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
