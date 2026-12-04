// RUNE-FLOAT-END (docs/notes/rune-float-end.md): no rune drop or held rune outlives a run, and none ever draws over a full-screen card. On the
// real page at 393x852 (SIZES=360,412 for more), the fights played on the page's own clock, their foes then felled at a stroke:
//   daily-end    a Daily's wave 9 won (its drop hanging), wave 10 won: the end card, clean
//   cut-short    a Daily's wave 9 won, its drop hanging, then the run ended with no deploy between (the owner's case: a drop with no next
//                deploy to call it up): the end card, clean
//   army-end     an army's last wave won: the end card, clean
// And the layer's order: a drop hung on purpose under the wave's card (#result), the run's end card (#recap), Settings and the codex: each
// card is what shows there, not the drop. Checks: no .rfPop or .rfGhost on the page at any end card; the order; no page error.
//
//   npm run web && node tools/rune-float-end/check.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/rune-float-end';
const TAG = process.env.TAG ?? '';
const PORT = Number(process.env.PORT ?? 8213);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL.slice(0, 1);
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'quests', 'eidolonMarks'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {} } }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard, .tcLayer { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ultFull: 'off' }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1500);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

/** A run of `mode` at `stage`, the party placed, worn runes on two heroes (an Ember and a Wellspring, as in the owner's picture). */
const startAt = (page, mode, stage) => page.evaluate(async ({ party, mode, stage }) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode, stage, best: stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 700));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 500));
  g.run.runes = { bag: [], worn: { samurai: [{ id: 50, kind: 'ember', lv: 2 }], cleric: [{ id: 51, kind: 'wellspring', lv: 2 }] }, next: 1000 };
  g.refitRunes(['samurai', 'cleric']);
  g.refresh();
}, { party: PARTY, mode, stage });

async function winWave(page) {
  await page.evaluate(() => document.getElementById('fight').click());
  await wait(page, 2500);
  await page.evaluate(() => { const g = window.__game; for (const u of g.b.units.filter((x) => x.side === 'foe' && x.alive)) { u.hp = 0; u.alive = false; } });
  await page.waitForFunction(() => window.__game.b.phase !== 'fight', null, { timeout: 60000 });
  await wait(page, 1500);
}
const tapOn = (page) => page.evaluate(() => { for (const id of ['next', 'mcGo', 'marchGo']) { const e = document.getElementById(id); if (e && !e.hidden) e.click(); } });
async function toEndCard(page) {
  for (let i = 0; i < 15 && !(await page.evaluate(() => !document.getElementById('recap').hidden)); i++) {
    await tapOn(page);
    await wait(page, 1200);
  }
  await wait(page, 1500);
}
async function toDeploy(page) {
  for (let i = 0; i < 15 && (await page.evaluate(() => window.__game.b.phase)) !== 'deploy'; i++) {
    await tapOn(page);
    await wait(page, 1200);
  }
  await wait(page, 800);
}
const leftOver = (page) => page.evaluate(() => ({ pops: document.querySelectorAll('.rfPop').length, ghost: document.querySelectorAll('.rfGhost').length, recap: !document.getElementById('recap').hidden }));

/** Whether a drop hung at the middle of the screen shows over `what`, or the card shows over it (the drop made hittable for the question). */
const onTop = (page, what) => page.evaluate((what) => {
  const g = window.__game;
  g.runeFloat.pop({ id: 7777, kind: 'ember', lv: 2 }, innerWidth / 2, innerHeight / 2);
  return new Promise((res) => setTimeout(() => {
    const e = [...document.querySelectorAll('.rfPop')].pop();
    e.style.pointerEvents = 'auto';
    const b = e.getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    const top = hit?.closest('.rfPop') ? 'drop' : `${what}: ${hit?.closest('[id]')?.id}`;
    g.runeFloat.dropAll(true);
    res(top);
  }, 700));
}, what);

for (const [w, h] of SIZES) {
  // ---- a Daily played to its end ----
  {
    const { ctx, page } = await open(w, h);
    await startAt(page, { kind: 'daily', date: 20261204 }, 9);
    await winWave(page);
    const hung = await leftOver(page);
    check(hung.pops >= 1, `${w}: the Daily's wave 9 drop hangs (${hung.pops})`);
    // (z-order: the wave's card)
    check((await onTop(page, 'result')) !== 'drop', `${w}: a drop never draws over the wave's card`);
    await toDeploy(page);
    await winWave(page);
    await toEndCard(page);
    const end = await leftOver(page);
    await page.screenshot({ path: `${OUT}/${TAG}daily-end-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(end.recap && end.pops === 0 && end.ghost === 0, `${w}: the Daily's end card: no drop, no held rune (${JSON.stringify(end)})`);
    // (z-order: the run's end card)
    check((await onTop(page, 'recap')) !== 'drop', `${w}: a drop never draws over the run's end card`);
    await ctx.close();
  }
  // ---- the owner's case: a drop still hanging as the run ends, with no deploy between ----
  {
    const { ctx, page } = await open(w, h);
    await startAt(page, { kind: 'daily', date: 20261204 }, 9);
    await winWave(page);
    const hung = await leftOver(page);
    check(hung.pops >= 1, `${w}: a drop hangs (${hung.pops})`);
    // (the run ends here: its end card, with no deploy to call the drop up)
    await page.evaluate(() => { const g = window.__game; document.getElementById('result').hidden = true; g.run.cleared = true; g.run.over = true; g.showRunRecap(); });
    await wait(page, 1500);
    const end = await leftOver(page);
    await page.screenshot({ path: `${OUT}/${TAG}cut-short-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(end.recap && end.pops === 0 && end.ghost === 0, `${w}: a run ended with a drop hanging: the end card is clean (${JSON.stringify(end)})`);
    // (and a held rune: a press on a worn stone, never let go, as the run ends)
    await ctx.close();
  }
  // ---- an army's end ----
  {
    const { ctx, page } = await open(w, h);
    await startAt(page, { kind: 'army', army: 'orcs' }, 14);
    await winWave(page);
    await toDeploy(page);
    await winWave(page);
    await toEndCard(page);
    const end = await leftOver(page);
    await page.screenshot({ path: `${OUT}/${TAG}army-end-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(end.recap && end.pops === 0 && end.ghost === 0, `${w}: the army's end card: no drop, no held rune (${JSON.stringify(end)})`);
    // (z-order: Settings and the codex, over the home screen)
    await page.evaluate(() => { const g = window.__game; document.getElementById('recap').hidden = true; g.home.open(); });
    await wait(page, 800);
    await page.evaluate(() => document.getElementById('gear')?.click() ?? document.querySelector('#hmGear, [aria-label="Settings"]')?.click());
    await wait(page, 800);
    check((await onTop(page, 'settings')) !== 'drop', `${w}: a drop never draws over Settings`);
    await page.evaluate(() => { document.getElementById('settings')?.setAttribute('hidden', ''); window.__game.home.openCodex(); });
    await wait(page, 800);
    check((await onTop(page, 'codex')) !== 'drop', `${w}: a drop never draws over the codex`);
    await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
