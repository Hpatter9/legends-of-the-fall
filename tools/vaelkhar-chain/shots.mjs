// VAELKHAR-CHAIN (docs/notes/vaelkhar-chain.md): the three cards of Vaelkhar's chain at 393 x 852, as EIDOLON-CINE-OFF shows every chain's:
// the opening card from the Summoner's plaque (the other five bound), a part's card before its battle (The Guest Wing), and the binding's
// card from the Pact Gallery. Fails on a film on the page or a page error.
// Writes docs/samples/vaelkhar-chain/<card>-393.png.   npm run web && node tools/vaelkhar-chain/shots.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = 'docs/samples/vaelkhar-chain';
mkdirSync(out, { recursive: true });
const srv = serve('out/web');
const base = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const won = { best: 15, won: 15, clears: 1, stars: {} };
const FIVE = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm'];
const done = { part: 5, progress: 0, trialWon: true, bound: true };
const base0 = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead'],
  armies: Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal'].map((a) => [a, won])), stash: [], opened: ['castle', 'undead'],
  eidolons: { horn: 0, bound: FIVE, chosen: 'gorm' },
  quests: { chains: Object.fromEntries(FIVE.map((c) => [c, done])) },
};
const errors = [];
/** A film's player, or the binding's ceremony, on the page. */
const film = (page) => page.evaluate(() => !!document.querySelector('.pcRoot, .ebLayer, .scene, #scene, .cineRoot'));

async function open(save) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((m) => {
    if (sessionStorage.getItem('ec')) return;
    sessionStorage.setItem('ec', '1');
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: true, ruler: 'iron_stag' }));
  }, { ...save, ...settled(save) });
  await page.goto(base);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(2000);
  // (every first-load card closed: the shot is of the chain's card)
  for (let i = 0, quiet = 0; i < 20 && quiet < 3; i++) {
    const had = await page.evaluate(() => {
      const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .om, .rvCard')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
      if (!card) return false;
      const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
      const b = btns.find((x) => /^(Close|Got it|Skip|Continue)$/.test(x.textContent?.trim() ?? '')) ?? btns.find((x) => x.classList.contains('omPrimary'));
      b?.click();
      return !!b;
    });
    quiet = had ? 0 : quiet + 1;
    await page.waitForTimeout(400);
  }
  return { ctx, page };
}
const cardUp = (page, id) => page.waitForSelector(`#${id} .om`, { timeout: 20000 });
const words = (page, id) => page.evaluate((id) => document.getElementById(id)?.innerText.replace(/\s+/g, ' ') ?? '', id);
const res = {};

// 1: the prologue from the Summoner's plaque (the chain begins as it closes)
{
  const { ctx, page } = await open(base0);
  await page.evaluate(() => void window.__game.home.summonerTap());
  await cardUp(page, 'chainPrologue');
  await page.waitForTimeout(500);
  res.prologue = { words: await words(page, 'chainPrologue'), film: await film(page) };
  await page.screenshot({ path: `${out}/prologue-393.png` });
  await page.click('#chainPrologue .omPrimary');
  await page.waitForTimeout(800);
  res.begun = await page.evaluate(() => window.__game.meta.quests?.chains?.vaelkhar ?? null);
  await ctx.close();
}
// 2: the chain's battle (The Guest Wing, its second part), its card over the deploy
{
  const { ctx, page } = await open({ ...base0, quests: { chains: { ...base0.quests.chains, vaelkhar: { part: 1, progress: 0 } }, pieces: ['blackScale'] } });
  await page.evaluate(() => window.__game.openQuestBattle('guestWing'));
  // (the battle's party is picked first: its march button)
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Skip tutorial)$/.test(x.textContent?.trim() ?? ''))?.click();
    const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && /^(To the quest|March|Fight|Begin)/i.test(x.textContent?.trim() ?? ''));
    b?.click();
  });
  await cardUp(page, 'chainBattle');
  await page.waitForTimeout(800);
  res.part = { words: await words(page, 'chainBattle'), film: await film(page) };
  await page.screenshot({ path: `${out}/part-393.png` });
  await ctx.close();
}
// 3: the binding, read again from the Pact Gallery (all six bound)
{
  const { ctx, page } = await open({ ...base0, eidolons: { horn: 0, bound: [...FIVE, 'vaelkhar'], chosen: 'vaelkhar' }, quests: { chains: { ...base0.quests.chains, vaelkhar: done } } });
  await page.evaluate(() => window.__game.home.openGallery());
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Vaelkhar/.test(x.textContent ?? ''));
    b?.click();
  });
  await page.waitForTimeout(600);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent?.trim() === 'The binding')?.click());
  await cardUp(page, 'chainBinding');
  await page.waitForFunction(() => document.querySelector('#chainBinding img.eccArt')?.complete, null, { timeout: 10000 });
  await page.waitForTimeout(500);
  res.binding = { words: await words(page, 'chainBinding'), film: await film(page) };
  await page.screenshot({ path: `${out}/binding-393.png` });
  await ctx.close();
}
await browser.close();
srv.close();
console.log(JSON.stringify(res, null, 1));
for (const k of ['prologue', 'part', 'binding']) assert.equal(res[k].film, false, `${k}: no film on the page`);
assert.ok(res.begun, 'the chain begins as its prologue card closes');
assert.match(res.prologue.words, /The Guest's Things.*The Summoner.*Vaelkhar/);
assert.match(res.part.words, /The Guest Wing.*The Chamberlain/);
assert.match(res.binding.words, /Vaelkhar is bound/);
assert.deepEqual(errors, [], 'no page errors');
