// KING-FIRST 7 (docs/notes/king-first-7.md): screenshots of a king's quest at the three phone sizes, its last part: the Gilded Necromancer's
// paper "Paid in Full" on the quest board, the story before (him speaking), the fight, the beat after the win (he joins your banner), its
// paper stamped Complete, and its claim: the Quest complete card with his row. (QUEST-BOARD: a quest is no longer offered from a giver's card in the
// tavern nor fought from the log; its paper on the board carries its Fight and its claim.) `npm run web`, then `node tools/king-first/shots7.mjs [port]`; pictures go to
// docs/samples/king-first-7/. The fight is hurried along by thinning the foes: a screenshot tool's shortcut, not the game's.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from '../battle-ui/lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const port = Number(process.argv[2] ?? 8827);
const server = serve('out/web', port);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const HEROES = ['knight', 'samurai', 'archer', 'kunoichi', 'wizard', 'peasant', 'samuraiCommander', 'cleric'];
const rec = () => ({ waves: 15, best: 15, won: 15, clears: 1, stars: { 15: 3 } });
// (every army cleared, as the quest battles' own tool has it: the stars open the Auto place helper, which the fight uses)
const ARMIES = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'].map((a) => [a, rec()]));
const SIZES = process.env.ONLY ? [process.env.ONLY.split('x').map(Number)] : [[393, 852], [360, 780], [412, 915]];
const log = (...a) => process.env.TRACE && console.log(...a);
const errors = [];
const XP = 4_000_000;
mkdirSync('docs/samples/king-first-7', { recursive: true });

async function boot(w, h, quests) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${w}x${h}: ${e.message}`));
  await page.goto(`http://localhost:${port}/?x=${Math.random()}`);
  await page.evaluate(([heroes, armies, quests, xp]) => {
    localStorage.clear();
    const d = new Date();
    const today = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const q = { ...quests, day: today, offers: quests.offers.map((id) => ({ id, giver: 'kNecro', day: today })), active: quests.active.map((a) => ({ ...a, took: today })), drawn: { patron: today, royal: today, duchess: today } };
    const m = { seed: 7, crowns: 4000, stones: 30, unlocked: heroes, party: ['knight', 'samurai', 'archer', 'kunoichi', 'wizard'], pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(heroes.map((k) => [k, xp])), bestStage: 14, tower: 0, daily: {}, bosses: [], achievements: [], armies, armySeen: Object.keys(armies), stash: [], scenes: ['opening'], heroesSeen: heroes, quests: q, tutorials: ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop'], featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], king: { xp: 3000, told: 5, owned: ['iron_stag', 'ash_empress', 'sun_viper'], quests: true, converted: true } };
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    // (the game's other cinematics off, so only the quest's own story and beat play: they play whatever this setting says)
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false }));
  }, [HEROES, ARMIES, quests, XP]);
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => document.getElementById('hmBattle'), {}, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  for (let i = 0; i < 16 && (await page.$('.earnedArrival')); i++) {
    await page.evaluate(() => document.querySelector('.earnedArrival')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForTimeout(700);
  }
  return { ctx, page };
}

const shot = (page, name, w) => page.screenshot({ path: `docs/samples/king-first-7/${name}-${w}.png` });
const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
const phase = (page) => page.evaluate(() => window.__game.b.phase);
const skipScenes = async (page) => {
  for (let i = 0; i < 30 && (await page.evaluate(() => window.__game.scenes.playing)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
};
/** Place the cast and the rest with the Auto place button, as a player would tap it. */
const autoPlace = (page) => page.evaluate(() => document.getElementById('auto').click());
/** Hurry a fight along: the foes (or, to lose, the heroes) thinned to a sliver. */
/** An event between waves: its last choice (Leave), as a player moving on would. */
const leaveEvent = (page) => page.evaluate(() => { const o = [...document.querySelectorAll('.evcard .opt, .evcard button')].filter((e) => e.getClientRects().length); o[o.length - 1]?.click(); });
const thin = (page, side) => page.evaluate((s) => { for (const u of window.__game.b.units) if (u.side === s && u.alive) { u.hp = Math.min(u.hp, 1); u.shield = 0; } }, side);

/** Put away a first-time tutorial card over the fight. */
const closeTips = (page) => page.evaluate(() => document.querySelectorAll('#tutorialCard').forEach((v) => v.dispatchEvent(new Event('omclose'))));
/** The quest board opened on a quest's paper, and a button of its pressed (by its words). */
async function onPaper(page, id, name, w, press) {
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.evaluate((q) => window.__game.home.openQuests('board', q), id);
  await page.waitForTimeout(1500);
  await shot(page, name, w);
  await page.evaluate((t) => [...document.querySelectorAll('.omVeil button')].find((b) => b.textContent.trim() === t && b.getClientRects().length)?.click(), press);
  await page.waitForTimeout(1200);
}

for (const [w, h] of SIZES) {
  const { ctx, page } = await boot(w, h, { active: [{ id: 'kqNecro3', progress: 0 }], offers: [], done: ['kqNecro1', 'kqNecro2'] });
  await onPaper(page, 'kqNecro3', 'paper', w, 'Fight');
  await page.evaluate(() => document.getElementById('ptGo').click());
  await page.waitForTimeout(3200);
  await shot(page, 'story', w);
  await page.waitForTimeout(3500);
  await shot(page, 'story-2', w);
  log('story');
  await skipScenes(page);
  await page.waitForTimeout(1200);
  await autoPlace(page);
    let fought = false;
    for (let i = 0; i < 400; i++) {
      // (a first-time tutorial card is put away; a story still playing before the fight is skipped, and only a scene after it is the beat)
      await closeTips(page);
      if (!fought && (await page.evaluate(() => window.__game.scenes.playing))) {
        await skipScenes(page);
        continue;
      }
      if (await page.evaluate(() => window.__game.scenes.playing)) {
        await page.waitForTimeout(1500);
        await shot(page, 'beat', w);
        await skipScenes(page);
        await page.waitForTimeout(1200);
        break;
      }
      const ph = await phase(page);
      log(i, ph);
      await leaveEvent(page);
      if (await visible(page, '#bossCard')) await page.evaluate(() => document.getElementById('bossCard').click());
      if (ph === 'deploy') {
        // (no required cast: the run begins as any does, with heroes to hire before they can be placed)
        if (await page.evaluate(() => document.getElementById('fight').disabled)) {
          for (let k = 0; k < 3; k++) await page.evaluate(() => document.getElementById('summon').click());
          await page.waitForTimeout(300);
          await autoPlace(page);
        }
        await page.evaluate(() => document.getElementById('fight').click());
        await page.waitForTimeout(400);
      } else if (ph === 'fight') {
        if (!fought) {
          await page.waitForTimeout(2500);
          await shot(page, 'fight', w);
          fought = true;
        }
        await thin(page, 'foe');
        await page.waitForTimeout(250);
      } else if (await visible(page, '#result')) {
        const txt = await page.evaluate(() => document.getElementById('next').textContent);
        if (txt === 'Onward') await shot(page, 'won', w);
        await page.evaluate(() => document.getElementById('next').click());
        await page.waitForTimeout(800);
      } else await page.waitForTimeout(500);
    }
  await page.waitForTimeout(800);
  // (won: the paper stamped Complete; its claim shows the Quest complete card)
  await onPaper(page, 'kqNecro3', 'stamped', w, 'Claim reward');
  await shot(page, 'handin', w);
  await ctx.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'no page errors');
