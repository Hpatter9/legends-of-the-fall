// DUCHESS-EIDOLON: "What the Goat Carries" walked through in the built page (docs/notes/duchess-eidolon.md), a picture of every step: the light in the
// stable, each thing found, a deed done, the evening, the Old Road (its lines, the grey dead, a loss, the top), the coming in, and a bow. It checks as it goes that
// each step leads to the next, that no words are cut off or run out of the page, and that nothing faults.
//   npm run web && OUT=<folder> node tools/duchess-eidolon/story.mjs [393x852]      ONLY=stable,found,road,top,bow   REDUCED=1
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.OUT ?? 'out/duchess-story';
const [W, H] = (process.argv[2] ?? '393x852').split('x').map(Number);
mkdirSync(OUT, { recursive: true });
const srv = serve('out/web', Number(process.env.PORT ?? 0));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let faults = 0;
const fault = (...a) => (faults++, console.log('FAULT', ...a));
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const SIX = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const done = { part: 5, progress: 0, trialWon: true, bound: true };
const PIECES = ['goatRing', 'goatShoe', 'goatLetter', 'goatSword', 'goatCrown'];
const save = (bound, chains = {}, pieces = []) => ({
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 180000])),
  bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead'], armies: Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal'].map((a) => [a, { best: 15, won: 15, clears: 1, stars: {} }])),
  stash: [], opened: ['castle', 'undead'], eidolons: { horn: 0, bound, chosen: bound.at(-1), confirmed: true }, quests: { chains: { ...Object.fromEntries(bound.map((c) => [c, done])), ...chains }, pieces },
});
async function open(m) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DPR ?? 1), hasTouch: true, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fault('page error', e.message));
  page.on('response', (r) => r.status() === 404 && fault('404', r.url()));
  await page.addInitScript((m) => {
    if (sessionStorage.getItem('ds')) return;
    sessionStorage.setItem('ds', '1');
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, ruler: 'iron_stag' }));
  }, { ...m, ...settled(m) });
  await page.goto(`http://localhost:${srv.address().port}/?seventh=1`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await clear(page);
  return { ctx, page };
}
/** Cards that are not hers, closed. */
async function clear(page) {
  for (let i = 0, quiet = 0; i < 16 && quiet < 2; i++) {
    const had = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[id^=chain]') && /^(Got it|Skip tutorial|Skip)$/.test(x.textContent?.trim() ?? ''));
      b?.click();
      return !!b;
    });
    quiet = had ? 0 : quiet + 1;
    await page.waitForTimeout(300);
  }
}
const shot = async (page, name, wait = 700) => {
  await page.waitForTimeout(wait);
  const cut = await page.evaluate(() => {
    const top = [...document.querySelectorAll('.om, .dbMoment, .dbRoad')].at(-1);
    if (!top) return '';
    const bad = [...top.querySelectorAll('*')].find((e) => e.offsetParent && e.childElementCount === 0 && e.textContent.trim() && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1));
    const scrolls = [...top.querySelectorAll('*'), top].filter((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    return bad ? `off the page: ${bad.textContent.slice(0, 40)}` : scrolls.length ? `SCROLLS ${scrolls[0].className} ${scrolls[0].scrollHeight}/${scrolls[0].clientHeight}` : '';
  });
  if (cut.startsWith('off')) fault(name, cut);
  else if (cut) console.log(' ', name, cut);
  await page.screenshot({ path: `${OUT}/${name}-${W}.png` });
};
const card = async (page, id, name) => {
  await page.waitForSelector(`#${id} .om`, { timeout: 30000 }).catch(() => fault(name, `no ${id}`));
  await shot(page, name);
};
const go = (page, id) => page.evaluate((id) => document.querySelector(`#${id} .omPrimary`)?.click(), id);
const ONLY = process.env.ONLY?.split(',');
const step = async (name, fn) => (ONLY && !ONLY.includes(name)) || fn().catch((e) => fault(name, e.message.split('\n')[0]));

await Promise.all([
  step('stable', async () => {
    const { ctx, page } = await open(save(SIX));
    await page.evaluate(() => window.__game.home.tapFixed('sanctum'));
    await shot(page, '01-plaque', 2500);
    await page.evaluate(() => void window.__game.home.summonerTap());
    await card(page, 'chainPrologue', '02-stable');
    await go(page, 'chainPrologue');
    await card(page, 'chainFound', '03-ring');
    await go(page, 'chainFound');
    await shot(page, '04-log', 1500);
    if (!(await page.evaluate(() => window.__game.meta.quests?.chains?.duchess))) fault('the chain did not begin');
    await page.evaluate(() => {
      const g = window.__game;
      const c = g.meta.quests.chains.duchess;
      c.part = 1;
      (g.meta.quests.pieces ??= []).push('goatRing');
      g.showPartDone({ chain: 'duchess', part: 0, piece: { id: 'goatRing', name: 'The Ring', lines: ['A thin gold ring on grey thread. It weighs almost nothing.', 'Hold it for long, and you find that you are thinking of someone.'], art: 'ironRing' } });
    });
    await shot(page, '05-done', 1500);
    await ctx.close();
  }),
  step('found', async () => {
    const { ctx, page } = await open(save(SIX, { duchess: { part: 4, progress: 6, roll: party } }, PIECES.slice(0, 4)));
    await page.evaluate(() => window.__game.home.openQuests('eidolons'));
    await shot(page, '10-log-crown', 1200);
    for (let i = 1; i < 5; i++) {
      await page.evaluate((i) => (window.__game.meta.quests.chains.duchess.part = i), i);
      await page.evaluate(() => window.__game.home.openQuests('eidolons'));
      await page.waitForTimeout(500);
      const ok = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /story|again|read/i.test(x.textContent)).at(-1);
        b?.click();
        return !!b;
      });
      if (!ok) fault('no way to read part', i + 1, 'again');
      await card(page, 'chainFound', `1${i}-found`);
      await go(page, 'chainFound');
      await page.waitForTimeout(400);
      // (the crown's telling goes on to a second card)
      if (i === 4) {
        await card(page, 'chainFound', '15-found');
        await go(page, 'chainFound');
      }
    }
    await ctx.close();
  }),
  step('road', async () => {
    const { ctx, page } = await open(save(SIX, { duchess: { part: 5, progress: 0 } }, PIECES));
    await page.evaluate(() => window.__game.openQuestBattle('oldRoad'));
    await page.waitForTimeout(1500);
    await clear(page);
    await shot(page, '20-party', 300);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && /^(To the quest|March|Fight|Begin)/i.test(x.textContent?.trim() ?? ''))?.click());
    await card(page, 'chainBattle', '21-evening');
    await go(page, 'chainBattle');
    await page.waitForTimeout(600);
    await clear(page);
    const fight = async (stage, name) => {
      await page.evaluate(([stage, party]) => {
        const g = window.__game;
        const r = JSON.parse(JSON.stringify(g.run));
        Object.assign(r, { stage, over: false, cleared: false, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
        document.getElementById('home').hidden = true;
        g.startRun(r);
        g.autoArrange(true);
      }, [stage, party]);
      await page.waitForTimeout(1200);
      await clear(page);
      if (name) await shot(page, name, 300);
      await page.evaluate(() => (document.getElementById('bossCard')?.click(), document.getElementById('fight').click()));
    };
    await fight(1, '22-deploy');
    await page.waitForSelector('.dbRoad', { timeout: 30000 }).catch(() => fault('no line as she sets out'));
    await shot(page, '23-out', 500);
    await fight(3, '24-last');
    await page.waitForTimeout(2500);
    await shot(page, '25-grey', 0);
    // (hurt, she stops)
    await page.evaluate(() => { const b = window.__game.b; const u = b.units.find((x) => x.id === b.guard); u.hp = u.maxHp * 0.3; });
    await page.waitForFunction(() => /ground|stopp|breath/i.test(document.querySelector('.dbRoad')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => console.log('  the stop was not caught'));
    await shot(page, '26-stopped', 200);
    // (she falls)
    await page.evaluate(() => { const b = window.__game.b; const u = b.units.find((x) => x.id === b.guard); u.hp = 0; u.alive = false; });
    await page.waitForSelector('#resultCard .om', { timeout: 30000 }).catch(() => fault('no card for the loss'));
    await shot(page, '27-lost', 1500);
    await ctx.close();
  }),
  step('top', async () => {
    const { ctx, page } = await open(save(SIX, { duchess: { part: 5, progress: 0, trialWon: true } }, PIECES));
    await page.evaluate(() => void window.__game.home.bindAfterTrial());
    await card(page, 'chainTop', '30-top');
    await go(page, 'chainTop');
    await card(page, 'chainBinding', '31-come-in');
    await go(page, 'chainBinding');
    await page.waitForSelector('#pactGallery .ecnSeventh', { timeout: 15000 }).catch(() => fault('the gallery did not open'));
    await page.evaluate(() => document.querySelector('.ecnSeventh')?.scrollIntoView({ block: 'end' }));
    await shot(page, '32-gallery', 900);
    if ((await page.evaluate(() => window.__game.meta.eidolons.chosen)) !== 'duchess') fault('she was not chosen');
    await ctx.close();
  }),
  step('bow', async () => {
    const { ctx, page } = await open(save(SIX.slice(0, 5), { vaelkhar: { part: 5, progress: 0, trialWon: true } }));
    await page.evaluate(() => void window.__game.home.bindAfterTrial());
    await card(page, 'chainBinding', '40-vaelkhar');
    await go(page, 'chainBinding');
    await page.waitForSelector('.dbMoment', { timeout: 15000 }).catch(() => fault('no bow'));
    await shot(page, '41-bow', 3800);
    // (nothing lies over her: a bubble from the camp under it did)
    if (await page.evaluate(() => [...document.querySelectorAll('.goat.on')].some((e) => e.getClientRects().length))) fault('a bubble lies over the bow');
    await page.evaluate(() => document.querySelector('.dbMoment')?.click());
    await page.waitForSelector('.dbMoment.stable', { timeout: 15000 }).catch(() => fault('no light in the stable'));
    await shot(page, '42-light', 2500);
    await page.evaluate(() => document.querySelector('.dbMoment.stable')?.click());
    await page.waitForSelector('#pactGallery .ecnSeventh', { timeout: 15000 }).catch(() => fault('the gallery did not open after the bow'));
    await ctx.close();
  }),
]);
await browser.close();
srv.close();
console.log(faults ? `${faults} FAULTS` : `no faults at ${W}x${H}`);
process.exit(faults ? 1 : 0);
