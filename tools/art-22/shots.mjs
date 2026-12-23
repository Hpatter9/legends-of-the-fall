// ART-22 (docs/notes/art-22.md): the screens the owner's four batches of paintings changed, at the three upright phones, so a build from before and
// one from after can be laid side by side:
//   ROOT=<a build> OUT=<a folder> node tools/art-22/shots.mjs [--only=pick,badge,king,crown,scenes,raiden,council,ult,shop] [--w=393,360,412]
// pick: a new save's first choice of king; badge: the camp's badge; king: the King page; crown: the Castle; scenes: the Iron Stag and Raiden speaking,
// alone and together, as the shadow play and as the painted panels; raiden: his card, his painting whole, his arrival; council: his tile in the War
// Council; ult: his ultimate's show; shop: the Treasury's packs (the store builds' screen, `?shop=fake`). Fails on a page error.
// (The Boon pick has its own: tools/long-road/boons.mjs.)
import { mkdirSync } from 'node:fs';
import { serve, launch, arg, H } from '../shadow-scenes/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'out/art-22';
const only = arg('only', 'pick,badge,king,crown,scenes,raiden,council,ult,shop').split(',');
const PORT = Number(arg('port', 8871));
mkdirSync(OUT, { recursive: true });
const srv = await serve(ROOT, PORT);
const browser = await launch();
const errors = [];
const HEROES = ['warDrummer', 'knight', 'cleric', 'archer', 'wizard', 'samurai', 'kunoichi'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop', 'quests', 'eidolonMarks', 'recruit'];
const META = {
  seed: 7, crowns: 2000, stones: 24, unlocked: HEROES, party: HEROES.slice(0, 5), chapel: true, castle: { treasury: 1, barracks: 1, armoury: 1, mageTower: 5, stable: 0, library: 0 },
  xp: Object.fromEntries(HEROES.map((k) => [k, 119040])), armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, slotsTold: 4,
  king: { xp: 5200, told: 12, converted: true }, lecternGone: true, scenes: ['opening'], tutorials: TUTORIALS, opened: ['castle', 'undead', 'beasts'],
  spellbook: { owned: ['heal', 'meteor', 'haste', 'shieldBash', 'shield'], equipped: ['shieldBash', 'shield'], open: 'heal', school: 'iron_stag', slots: 4 },
};

async function open(w, { meta = META, query = '', calm = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors.push(`${w}: ${e.message}`); console.log('PAGE ERROR', e.message); });
  await page.addInitScript((m) => {
    if (sessionStorage.getItem('a22')) return;
    sessionStorage.setItem('a22', '1');
    localStorage.clear();
    if (!m) return;
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler: 'iron_stag', rulerPicked: true, music: 0, effects: 0, quips: false }));
    localStorage.setItem('legends.meta', JSON.stringify(m));
  }, meta);
  await page.goto(`http://localhost:${PORT}/${query}`);
  if (meta) {
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, .toast, #coachCard, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
    // (the castle's one-time notice, which would stand over everything)
    for (let quiet = 0, i = 0; quiet < 3 && i < 16; i++) {
      await page.waitForTimeout(500);
      if (await page.locator('.omVeil').count()) { quiet = 0; await shut(page); } else quiet++;
    }
  }
  return { ctx, page };
}
function shut(page) {
  return page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => { v.dispatchEvent(new Event('omclose')); v.remove(); }));
}
const decoded = (page, sel) => page.locator(sel).first().evaluate((i) => i.decode().catch(() => 0));

/** One line said by each, then the two of them together: as a scene is written (`src/sim/sceneKit.ts`). */
const SCENE = {
  id: 'art-22', title: 'The drum and the crown', blurb: '', moment: { kind: 'eidolon', chain: 'voltara' }, music: 'solemn',
  cast: { king: { role: 'unit:standKing', x: 150, facing: 'right' }, drum: { role: 'unit:warDrummer', x: 330, facing: 'left' } },
  shots: [
    { look: 'plains', cam: { x: 240, y: 200, zoom: 1.6 }, lines: [{ who: 'king', text: 'The gate will hold until morning. I have said so, and it will.' }] },
    { look: 'plains', cam: { x: 240, y: 200, zoom: 1.6 }, lines: [{ who: 'drum', text: 'Then I will beat the hours, so that they know it too.' }] },
    { look: 'plains', cam: { x: 240, y: 200, zoom: 1 }, lines: [{ who: 'king', text: 'Beat them slowly.' }] },
    { look: 'plains', cam: { x: 200, y: 200, zoom: 2 }, lines: [{ who: 'king', text: 'I have buried two sons from this gate. I will not bury the gate.' }] },
  ],
};

for (const w of arg('w', '393,360,412').split(',').map(Number)) {
  const shot = async (page, name) => { await page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 86 }); console.log(name, w); };
  if (only.includes('pick')) {
    const { ctx, page } = await open(w, { meta: null });
    // (the title's Begin, then the intro film, skipped)
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!document.querySelector('#kingPick .kpKing'))); i++) {
      const at = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 0 && /^(Skip|Begin)/.test(x.textContent.trim())); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (at) await page.touchscreen.tap(...at);
      await page.waitForTimeout(1000);
    }
    await page.waitForSelector('#kingPick .kpKing', { timeout: 20000 });
    await page.waitForTimeout(1500);
    await page.click('#kingPick .kpKing[data-king="iron_stag"]');
    await page.waitForTimeout(700);
    await shot(page, 'pick');
    await ctx.close();
  }
  if (['badge', 'king', 'crown', 'raiden'].some((k) => only.includes(k))) {
    const { ctx, page } = await open(w);
    const tab = async (id) => { await page.evaluate((id) => { window.__game.home.open(); window.__game.home.show(id); }, id); await page.waitForTimeout(1500); await shut(page); await page.waitForTimeout(400); };
    if (only.includes('badge')) { await tab('battle'); await shot(page, 'badge'); }
    if (only.includes('king')) { await tab('spells'); await shot(page, 'king'); }
    if (only.includes('crown')) { await tab('castle'); await page.waitForTimeout(1500); await shot(page, 'crown'); }
    if (only.includes('raiden')) {
      await tab('heroes');
      await page.evaluate(() => window.__game.home.openSheet('warDrummer'));
      await decoded(page, '.heroDetail .heroAnimeArt');
      await page.waitForTimeout(700);
      await shot(page, 'raiden-card');
      await page.locator('.heroArtOpen').click();
      await decoded(page, 'dialog.heroArtViewer img');
      await page.waitForTimeout(500);
      await shot(page, 'raiden-painting');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      await page.evaluate(() => { void window.__earned.earnedArrival(window.__game.meta, 'warDrummer', { hold: 4 }); });
      await page.waitForSelector('.earnedArrival .eaArtwork', { timeout: 20000 });
      await decoded(page, '.earnedArrival .eaArtwork');
      await page.waitForTimeout(3500);
      await shot(page, 'raiden-arrival');
      await page.evaluate(() => document.querySelectorAll('.earnedArrival').forEach((e) => e.remove()));
    }
    await ctx.close();
  }
  if (only.includes('council')) {
    const { ctx, page } = await open(w);
    await page.evaluate(() => window.__game.party.open('start', () => {}, { army: 'orcs', tier: 0 }));
    await page.waitForTimeout(4000);
    await shot(page, 'council');
    await ctx.close();
  }
  if (only.includes('scenes')) for (const style of ['shadow', 'painted']) {
    const { ctx, page } = await open(w);
    await page.evaluate(([s, style]) => { const g = window.__game; document.getElementById('home').hidden = true; g.scenes.style = style; g.scenes.pace = 'moving'; void g.scenes.play(s, { party: ['warDrummer', 'knight', 'cleric', 'archer', 'wizard'] }); }, [SCENE, style]);
    if (style === 'shadow') await page.waitForFunction(() => window.__game.scenes.run?.shadow?.whole, null, { timeout: 60000 }).catch(() => errors.push('the shadow play was not all made'));
    await page.waitForTimeout(1500);
    for (const [name, at] of [['king', [0, 0, 2.2]], ['drum', [1, 0, 2.2]], ['both', [2, 0, 1.6]], ['king-near', [3, 0, 2.2]]]) {
      await page.evaluate((a) => window.__game.scenes.seek(...a), at);
      await page.waitForTimeout(450);
      await shot(page, `scene-${style}-${name}`);
    }
    await ctx.close();
  }
  if (only.includes('ult')) {
    const { ctx, page } = await open(w);
    await page.evaluate((party) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      g.autoArrange(true);
    }, HEROES.slice(0, 5));
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.getElementById('fight').click());
    await page.waitForTimeout(2500);
    await shot(page, 'fight-rows');
    await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'hero') u.charge2 = u.def === 'warDrummer' ? 100 : 0; });
    await page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.def === 'warDrummer'); document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(700); await shot(page, `ult-${i}`); }
    await ctx.close();
  }
  if (only.includes('shop')) {
    const { ctx, page } = await open(w, { query: '?shop=fake' });
    await page.evaluate(() => { window.__game.home.open(); window.__game.home.show('battle'); });
    await page.waitForTimeout(800);
    await shut(page);
    await page.locator('#hmShop').click();
    await page.waitForTimeout(1500);
    const tut = page.locator('#tutorialCard .omPrimary');
    if (await tut.isVisible()) { await tut.click(); await page.waitForTimeout(500); }
    await shot(page, 'shop');
    await ctx.close();
  }
}
console.log(errors.length ? `PAGE ERRORS\n${errors.join('\n')}` : 'no page errors');
await browser.close();
srv.close();
process.exit(errors.length ? 1 : 0);
