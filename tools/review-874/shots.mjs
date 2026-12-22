// REVIEW-874: before and after shots of the art consistency pass (PR #874) at 393x852, from a save with every tutorial seen:
//   ROOT=<web dir> TAG=before|after node tools/review-874/shots.mjs
// Writes docs/samples/review-874/<tag>-<scene>.png: the war table on its keep, the deploy screen, the fight with the spell fan open, a fight
// on water (swamp), ice (snow) and lava (volcano), the ruins' and the shrine's props, the ruin scenery on two armies' roads, a hero's talents and the spellbook.
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const TAG = process.env.TAG ?? 'after';
const OUT = 'docs/samples/review-874';
const PORT = Number(process.env.PORT ?? 8245);
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'relics', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop'];
const META = {
  seed: 7, crowns: 9000, stones: 5, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), bestStage: 30,
  opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true, firstSteps: { done: [], ran: true },
  armies: { orcs: { best: 10, won: 10, clears: 1, stars: {} }, undead: { best: 10, won: 10, clears: 1, stars: {} } },
  castle: { treasury: 4, barracks: 4, armoury: 3, mageTower: 3, stable: 2, library: 3, chapel: 2 },
};
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard, #tutorialCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let errors = 0;
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
const wait = (ms) => page.waitForTimeout(ms);
const shot = (name) => page.screenshot({ path: `${OUT}/${TAG}-${name}.png` });
await page.goto(`http://localhost:${PORT}/?x=1`);
await page.evaluate((meta) => {
  localStorage.clear();
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  localStorage.setItem('legends.meta', JSON.stringify(meta));
}, META);
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
await page.addStyleTag({ content: QUIET });
await wait(900);
const home = () => page.evaluate(() => {
  for (const id of ['party', 'result', 'recap']) { const e = document.getElementById(id); if (e) e.hidden = true; }
  document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove());
  window.__game.home.closeSheet?.();
  window.__game.home.open();
});
// ---- the war table, on its keep
await home();
await page.evaluate(() => window.__game.home.openArmies());
await wait(2500);
await shot('wartable');
// (closer on the keep: the table's own zoom on its heart)
await page.evaluate(() => { const t = document.querySelector('.wtRoot')?.table; if (t?.cam) { t.cam.z = (t.cam.z ?? 1) * 2.2; t.draw?.(); } });
await wait(900);
await shot('wartable-keep');
// ---- the spellbook and a hero's talents
await home();
await page.evaluate(() => window.__game.home.show('spells'));
await wait(1200);
await shot('spellbook');
await home();
await page.evaluate(() => window.__game.home.openSheet('knight', 'talents'));
await wait(1200);
await shot('talents');
// ---- a run on each land: the deploy, then four seconds into the fight
const run = (area, army) => page.evaluate(async ([area, army, party]) => {
  const g = window.__game;
  document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove());
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { ...(army ? { mode: { kind: 'army', army }, tier: 0, stage: 3, area: undefined } : { mode: { kind: 'run' }, stage: 3, area }), seed: 4242, over: false, cleared: false, gold: 300, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
}, [area, army, PARTY]);
await run(null, 'ogres');
await wait(1500);
await shot('deploy');
await page.evaluate(() => document.getElementById('fight')?.click());
await wait(5000);
await page.evaluate(() => document.getElementById('spellBtn')?.click());
await wait(700);
await shot('spellfan');
// (the ruin scenery along an army's road: the undead's and the labyrinth's)
for (const army of ['undead', 'labyrinth']) {
  await home();
  await run(null, army);
  await wait(1800);
  await shot(`road-${army}`);
}
for (const land of ['swamp', 'snow', 'volcano', 'ruins', 'shrine']) {
  await home();
  await run(land, null);
  await wait(1500);
  await page.evaluate(() => document.getElementById('fight')?.click());
  await wait(4000);
  await shot(`fight-${land}`);
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
