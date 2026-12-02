// ART-SWEEP's browser pass (docs/notes/art-sweep.md): the screens a player sees most, at 393x852, for the audit of code-drawn and
// stand-in art. A fresh save's camp, then a mid-game save's camp tabs, deploy, a fight and the bench after a wave.
//   npm run web && node tools/art-sweep/shots.mjs [fresh|mid|fight]      writes docs/samples/art-sweep/raw/*.png
import { serve, launch } from '../battle-ui/lib.mjs';
import { mkdirSync } from 'node:fs';
const PORT = 8772;
const server = serve('out/web', PORT);
const browser = await launch();
const OUT = 'docs/samples/art-sweep/raw';
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric', 'ranger', 'samurai', 'kunoichi'];
const only = process.argv[2];

async function boot(meta) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate((meta) => {
    window.localStorage.clear();
    if (meta) window.localStorage.setItem('legends.meta', JSON.stringify(meta));
    window.localStorage.setItem('lotf-tips-off', '1');
    window.localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, meta);
  await page.reload();
  if (meta) await page.waitForFunction(() => !!window.__game, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });
/** Clear a first-visit advice card ("Got it") so the screen under it shows. */
async function dismiss(page) {
  for (let i = 0; i < 3; i++) {
    const b = page.getByRole('button', { name: /^(Got it|Close|Not now|Later)$/ }).first();
    if (!(await b.isVisible().catch(() => false))) return;
    await b.click().catch(() => {});
    await page.waitForTimeout(700);
  }
}

if (!only || only === 'fresh') {
  // a fresh save: what the first minutes look like
  const { ctx, page } = await boot(null);
  await shot(page, 'fresh-01');
  // (the first band, then its button: the camp a new player lands in)
  await page.locator('.omChoice, .omPick').first().click().catch(() => {});
  await page.waitForTimeout(600);
  await page.getByText('Choose a pack').click().catch(() => {});
  await page.waitForTimeout(4000);
  for (let i = 2; i < 7; i++) {
    await shot(page, `fresh-0${i}`);
    const next = page.locator('#tipSkip:visible, .omFoot button:visible').first();
    if (!(await next.count())) break;
    await next.click().catch(() => {});
    await page.waitForTimeout(2000);
  }
  await ctx.close();
}

const MID = { seed: 7, crowns: 1840, stones: 260, unlocked: PARTY, party: PARTY.slice(0, 5), pulls: 30, dry: 0, dryMythic: 0, castle: { treasury: 2, barracks: 2, armoury: 1, mageTower: 1, stable: 1, library: 1 }, shards: Object.fromEntries(PARTY.map((k) => [k, 300])), stars: {}, xp: Object.fromEntries(PARTY.map((k) => [k, 9000])), bestStage: 20, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: ['orcs', 'undead'], stash: [], opened: ['orcs', 'undead', 'beasts'] };

if (!only || only === 'mid') {
  const { ctx, page } = await boot(MID);
  await page.evaluate(() => window.__game.home?.open?.());
  await page.waitForTimeout(1200);
  await shot(page, 'mid-camp');
  const n = await page.$$eval('.hmTab', (t) => t.length);
  for (let i = 0; i < n; i++) {
    await page.locator('.hmTab').nth(i).click().catch(() => {});
    await page.waitForTimeout(1800);
    await dismiss(page);
    await shot(page, `mid-tab-${i}`);
  }
  // the tavern's rooms (emotes, the rank-up chevron, Hester's coin), then the armies, the codex and the quest log
  await page.locator('.hmTab').nth(1).click().catch(() => {});
  await page.waitForTimeout(1500);
  await dismiss(page);
  for (const [n, sel] of [['tavern-services', 'text=Tavern services'], ['tavern-heroes', 'text=Your heroes']]) {
    await page.locator(sel).first().click().catch(() => {});
    await page.waitForTimeout(1800);
    await dismiss(page);
    await shot(page, n);
  }
  for (const [n, fn] of [['armies', 'openArmies'], ['codex', 'openCodex'], ['quests', 'openQuests'], ['roster', 'openRoster'], ['sheet', 'openSheet']]) {
    await page.evaluate((fn) => window.__game.home[fn]?.(fn === 'openSheet' ? 'archer' : undefined), fn).catch((e) => console.log(fn, e.message));
    await page.waitForTimeout(1800);
    await dismiss(page);
    await shot(page, n);
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__game.home.open());
    await page.waitForTimeout(800);
  }
  await page.locator('#hmShop').click().catch(() => {});
  await page.waitForTimeout(1500);
  await shot(page, 'shop');
  await ctx.close();
}

if (!only || only === 'fight') {
  const { ctx, page } = await boot(MID);
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4243, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 37, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: i < 2 ? 2 : 1, paid: 30 })).concat([{ id: 120, kind: 'knight', grade: 1, paid: 30 }]), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, PARTY);
  await page.waitForTimeout(1500);
  await shot(page, 'deploy');
  await page.evaluate(() => document.getElementById('fight').click());
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(450);
    await shot(page, `fight-${String(i).padStart(2, '0')}`);
    if (await page.evaluate(() => window.__game.b.phase !== 'fight')) break;
  }
  await page.waitForTimeout(2500);
  await shot(page, 'after-wave');
  await ctx.close();
}
await browser.close();
server.close();
