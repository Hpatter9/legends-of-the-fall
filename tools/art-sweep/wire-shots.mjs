// ART-SWEEP wiring's browser check (docs/notes/art-sweep.md): each place the owner's painted icons went, cropped to the element, at a phone
// size. Run it on this build and on main's for the before and after.
//   npm run web && node tools/art-sweep/wire-shots.mjs [ROOT=out/web] [OUT=docs/samples/art-sweep/after] [W=393] [H=852]
// Writes <OUT>/<W>-<place>.png; fails on a page error, or on a place whose element is missing or a painted icon that did not load.
import { serve, launch } from '../battle-ui/lib.mjs';
import { mkdirSync } from 'node:fs';
const arg = (k, d) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
const ROOT = arg('ROOT', 'out/web');
const OUT = arg('OUT', 'docs/samples/art-sweep/after');
const W = Number(arg('W', 393));
const H = Number(arg('H', 852));
const PORT = 8773 + (W % 7);
mkdirSync(OUT, { recursive: true });
const server = serve(ROOT, PORT);
const browser = await launch();
const fails = [];
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric', 'ranger', 'samurai', 'kunoichi'];
const MID = {
  seed: 7, crowns: 1840, stones: 260, unlocked: PARTY, party: PARTY.slice(0, 5), pulls: 30, dry: 0, dryMythic: 0,
  castle: { treasury: 2, barracks: 2, armoury: 1, mageTower: 1, stable: 1, library: 1 }, shards: Object.fromEntries(PARTY.map((k) => [k, 300])),
  stars: {}, xp: Object.fromEntries(PARTY.map((k) => [k, 9000])), bestStage: 20, tower: 9, daily: {}, bosses: [], achievements: [], armies: {},
  armySeen: ['orcs', 'undead'], opened: ['orcs', 'undead', 'beasts'], tomes: { small: 3, medium: 1, large: 1 },
  stash: [{ army: 'orcs', at: 3, tier: 0, seed: 11 }, { army: 'orcs', at: 5, tier: 0, seed: 12 }, { army: 'orcs', at: 10, tier: 0, seed: 13 }],
};

async function boot() {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { fails.push(`page error ${e.message}`); console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate((meta) => {
    window.localStorage.clear();
    window.localStorage.setItem('legends.meta', JSON.stringify(meta));
    window.localStorage.setItem('lotf-tips-off', '1');
    window.localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, MID);
  await page.reload();
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }' });
  return { ctx, page };
}
async function dismiss(page) {
  for (let i = 0; i < 3; i++) {
    const b = page.getByRole('button', { name: /^(Got it|Not now|Later)$/ }).first();
    if (!(await b.isVisible().catch(() => false))) return;
    await b.click().catch(() => {});
    await page.waitForTimeout(600);
  }
}
/** Crop the first visible element of `sel` (with `pad` px round it) to <OUT>/<W>-<name>.png, and check its painted icons loaded. */
async function crop(page, name, sel, pad = 6) {
  const box = await page.evaluate(([sel, pad]) => {
    const e = [...document.querySelectorAll(sel)].find((x) => x.getBoundingClientRect().width > 0 && x.getBoundingClientRect().height > 0);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const bad = [...e.querySelectorAll('img[src^="ui/sweep/"]')].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.getAttribute('src'));
    const x = Math.max(0, r.left - pad), y = Math.max(0, r.top - pad);
    return { clip: { x, y, width: Math.min(innerWidth - x, r.width + pad * 2), height: Math.min(innerHeight - y, r.height + pad * 2) }, bad };
  }, [sel, pad]);
  if (!box || box.clip.width < 2 || box.clip.height < 2) { fails.push(`${name}: ${sel} not on screen`); console.log('MISS', name, sel); return; }
  if (box.bad.length) fails.push(`${name}: ${box.bad.join(', ')} did not load`);
  await page.screenshot({ path: `${OUT}/${W}-${name}.png`, clip: box.clip });
  console.log('ok  ', name);
}

const { ctx, page } = await boot();
// the camp: the tab bar, the chest stash, the summoning's stones, the roster's cards, a hero's page, the Armies page
await page.evaluate(() => window.__game.home.open());
await page.waitForTimeout(1200);
await dismiss(page);
await crop(page, 'camp-stash', '#hmStash, .hmStash, [class*=Stash]:not(.empty)');
await page.locator('.hmTab').nth(0).click();
await page.waitForTimeout(1500);
await dismiss(page);
await crop(page, 'summon-stones', '.hlBar', 4);
await page.evaluate(() => window.__game.home.openRoster());
await page.waitForTimeout(1500);
await dismiss(page);
await crop(page, 'roster-cards', '.heroCard, .rosterCard, [class*=heroCard]', 4);
await page.evaluate(() => window.__game.home.openSheet('archer'));
await page.waitForTimeout(1800);
await dismiss(page);
await crop(page, 'sheet-stars-xp-shards', '.stars');
await crop(page, 'sheet-level-line', '.lv');
await page.keyboard.press('Escape');
await page.evaluate(() => window.__game.home.open());
await page.evaluate(() => window.__game.home.openArmies());
await page.waitForTimeout(1800);
await dismiss(page);
await crop(page, 'armies-weak-resist', '.asMatchRow, .asMatch', 4);
await page.evaluate(() => document.querySelector('.asStars, .asChests, .asRules')?.scrollIntoView({ block: 'center' }));
await page.waitForTimeout(500);
await crop(page, 'armies-stars-chests', '.asChests, .asStars');
await crop(page, 'armies-first-clear', '.asPay, [class*=asPay]');
await page.keyboard.press('Escape');

// an army run: the deploy's top bar (gold), Hire, the chip, the bench's marks; a fight's high-ground arrow and picked hero; the wave's end
await page.evaluate((party) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4243, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 37, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: i < 2 ? 2 : 1, paid: 30 })).concat([{ id: 120, kind: 'knight', grade: 1, paid: 30 }]), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  g.autoArrange(true);
}, PARTY);
await page.waitForTimeout(1800);
await crop(page, 'deploy-gold', '#gold');
await crop(page, 'deploy-hire', '#summon');
await crop(page, 'deploy-chip', '#traits .armyMatch');
await crop(page, 'deploy-bench', '#bench');
await page.evaluate(() => document.getElementById('fight').click());
await page.waitForTimeout(3000);
// (a blow from the heights shown over the first hero, and that hero picked, as a tap would; then the fight paused for the shot)
const spot = await page.evaluate(() => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.side === 'hero' && x.alive);
  const s = g.sprites.get(u.id);
  g.hud?.pick?.(u.id);
  // (a number lasts under a second, and a screenshot here can take longer: they are made afresh until the shot is taken)
  const pop = () => {
    g.fx.number(27, s.x, s.y - s.tall - 10, false, false, true);
    g.fx.number(41, s.x + 22, s.y - s.tall - 4, true, false, true);
  };
  pop();
  window.__popTimer = setInterval(pop, 200);
  // (the stage's global position is the page's, in CSS pixels)
  const p = s.root.getGlobalPosition();
  return { x: p.x, y: p.y };
}).catch((e) => (console.log('spot', e.message), null));
await page.waitForTimeout(350);
if (spot) await page.screenshot({ path: `${OUT}/${W}-fight-high-ground-pick.png`, clip: { x: Math.max(0, Math.min(W - 200, spot.x - 100)), y: Math.max(0, spot.y - 120), width: 200, height: 150 } });
await page.evaluate(() => clearInterval(window.__popTimer));
await page.waitForFunction(() => window.__game.b.phase !== 'fight', null, { timeout: 170000, polling: 500 }).catch(() => {});
await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 4000 && g.b.phase === 'fight'; i++) g.frame(100, 100); });
// (the wave's card comes in after the last blow: wait for its line, a slow machine takes a while)
await page.waitForFunction(() => { const e = document.getElementById('summary'); return !!e && e.getBoundingClientRect().height > 0 && !!e.textContent; }, null, { timeout: 60000, polling: 300 }).catch(() => {});
await page.waitForTimeout(1200);
await crop(page, 'wave-summary', '#summary');
await crop(page, 'wave-stars', '#stars');
await crop(page, 'after-bench', '#bench');
await ctx.close();
await browser.close();
server.close();
if (fails.length) { console.log('FAILED:', fails.join('; ')); process.exit(1); }
console.log('all places shot');
