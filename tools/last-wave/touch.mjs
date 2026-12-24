// LAST-WAVE RETRY by touch: an army's last wave lost by a weak band, the choice taken with a finger, the wave fought again; then lost again on a
// second save, the page closed on the choice and opened again. Each time a card is up, Duchess (made to visit) is asked for at her own spot: the
// card or its shade must have the tap (test/duchess-behind-cards.test.ts).
//   npm run web && node tools/last-wave/touch.mjs        (SIZE=360x780, PORT, OUT=folder)
import { mkdirSync } from 'node:fs';
import { serve } from '../lib/shots.mjs';
import { launchChromium } from '../lib/browser.mjs';

const [W, H] = (process.env.SIZE ?? '360x780').split('x').map(Number);
const PORT = Number(process.env.PORT ?? 8479);
const OUT = process.env.OUT ?? 'out/last-wave-touch';
mkdirSync(OUT, { recursive: true });
const server = serve('out/web', PORT);
const browser = await launchChromium({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await context.newPage();
p.on('pageerror', (e) => check(false, `page error: ${e.message}`));
const ready = async () => { await p.waitForFunction(() => window.__game?.b, null, { timeout: 120000 }); await p.waitForTimeout(3000); };
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 85 });
/** A finger on the middle of a control, only where the control itself would take it. */
const tap = async (sel, may = false) => {
  const at = await p.evaluate((s) => {
    const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width);
    if (!e) return null;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y);
    return { x, y, own: !!top && (e.contains(top) || top.contains(e)), top: top?.id || top?.className };
  }, sel);
  if (!at) return false;
  if (!at.own) { if (!may) check(false, `${sel} is covered by ${at.top}`); return false; }
  await p.touchscreen.tap(at.x, at.y);
  return true;
};
/** Duchess called on to the page, then who has a tap at her spot, and across the whole of each button of the card. */
const goatUnder = async (what) => {
  await p.evaluate(() => { const g = window.__game.goat; g.plan = { arrive: 0, stay: 600000 }; g.planned = true; g.planAt = performance.now() - 20000; g.wake(); });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const d = document.querySelector('.duchess'), b = d.getBoundingClientRect();
    const hits = [];
    for (let x = b.left + 2; x < b.right; x += 6) for (let y = b.top + 2; y < b.bottom; y += 6) if (d.contains(document.elementFromPoint(x, y))) hits.push([x, y]);
    return { shown: !d.hidden && getComputedStyle(d).visibility === 'visible' && b.width > 0, hits: hits.length, box: [b.left, b.top, b.width].map(Math.round) };
  });
  check(r.shown && r.hits === 0, `${what}: Duchess at ${r.box} is on the page (${r.shown}) and takes ${r.hits} taps`);
};
/** The Orc Warband's last wave with a band that wins or loses it. */
const lastWave = async (strong) => {
  await p.evaluate((strong) => {
    const g = window.__game;
    document.getElementById('home').hidden = true;
    const kinds = ['knight', 'ranger', 'cleric', 'wizard', 'mercenary'];
    const r = structuredClone(g.run);
    Object.assign(r, { mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, gold: 0, squad: [], nextId: 200, roster: kinds.map((kind, i) => ({ id: 100 + i, kind, grade: strong ? 4 : 1, paid: 30 })) });
    for (const k of ['cleared', 'chain', 'again', 'lastWave', 'fell', 'down']) delete r[k];
    g.meta.unlocked = kinds;
    g.meta.xp = Object.fromEntries(kinds.map((k) => [k, strong ? 4000 : 0]));
    g.startRun(r);
    g.autoArrange(true);
  }, strong);
  await p.waitForTimeout(5000);
};
const state = () => p.evaluate(() => {
  const g = window.__game;
  return { phase: g.b.phase, stage: g.run.stage, again: !!g.run.again, over: !!g.run.over, card: document.querySelector('#resultCard')?.innerText.replace(/\s+/g, ' ') ?? '' };
});
/** Taps through to the fight and waits for its end's card. */
const fight = async () => {
  for (let i = 0; i < 25 && (await state()).phase === 'deploy'; i++) {
    await p.evaluate(() => { const b = [...document.querySelectorAll('.omVeil .omFoot button')].find((e) => e.textContent.trim() === 'Skip'); b?.setAttribute('data-skip', '1'); });
    // (whatever is over the board first: the boss's card, the coach's, another's)
    for (const sel of ['#bossCard:not([hidden])', '[data-skip]', '#coachSkip', '.omVeil .omFoot button', '#fight']) if (await tap(sel, true)) break;
    await p.waitForTimeout(2000);
  }
  if ((await state()).phase === 'deploy') { await shot('stuck'); throw new Error('the fight was never begun'); }
  for (let i = 0; i < 400; i++) {
    await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelector('#filmHost .efSkip')?.click());
    const s = await state();
    if (s.phase !== 'fight' && s.card) { await p.waitForTimeout(2500); return state(); }
  }
  throw new Error('the fight did not end');
};

await p.goto(`http://localhost:${PORT}/?seed=5&duchess=1`);
await ready();
await lastWave(false);
await shot('1-deploy');
let s = await fight();
check(s.phase === 'lost', `the last wave is lost (${s.phase}, wave ${s.stage})`);
await goatUnder('the loss card');
await shot('2-lost');
check(await tap('#lastWave'), 'the choice is taken by a finger');
await p.waitForTimeout(5000);
s = await state();
check(s.phase === 'deploy' && s.stage === 15 && s.again, `the wave opens again (${s.phase}, wave ${s.stage}, again ${s.again})`);
await shot('3-again');
s = await fight();
check(s.phase === 'lost' || s.phase === 'won', `the second try ends (${s.phase}): ${s.card.slice(0, 160)}`);
check(!(await p.evaluate(() => document.getElementById('lastWave').getBoundingClientRect().width)), 'the choice is not offered twice');
await goatUnder('the second card');
await shot('4-second');

// (a second run, and the page closed on the choice)
await lastWave(false);
s = await fight();
check(s.phase === 'lost', `lost again on another run (${s.phase})`);
await p.goto(`http://localhost:${PORT}/`); // (a page of a set seed starts its own run and reads none)
await ready();
// (the set-up handed this save its five heroes at once: their arrivals, and any notice of them, are tapped through first)
for (let i = 0; i < 40; i++) {
  if (await tap('.earnedArrival', true)) { await p.waitForTimeout(900); continue; }
  if (!(await p.evaluate(() => !!document.querySelector('.omVeil .omFoot button')))) { await p.waitForTimeout(1500); if (!(await p.evaluate(() => !!document.querySelector('.earnedArrival, .omVeil .omFoot button')))) break; continue; }
  console.log('a card over the camp:', await p.evaluate(() => document.querySelector('.omVeil .omFoot').closest('.omVeil').innerText.replace(/\s+/g, ' ').slice(0, 120)));
  await tap('.omVeil .omFoot button', true);
  await p.waitForTimeout(900);
}
await shot('5-opened');
console.log('the camp says:', await p.evaluate(() => (document.getElementById('home').hidden ? '(no camp)' : document.getElementById('home').innerText.replace(/\s+/g, ' ').slice(0, 260))));
await p.evaluate(() => { const b = [...document.querySelectorAll('#home button')].find((e) => /once more/i.test(e.textContent) && e.getBoundingClientRect().width); b?.setAttribute('data-touch', 'continue'); });
check(await tap('[data-touch=continue]'), 'Continue is tapped');
await p.waitForTimeout(2500);
await shot('6-asked');
await p.evaluate(() => { const b = [...document.querySelectorAll('.omVeil button')].find((e) => /Fight the last wave again/.test(e.textContent)); b?.setAttribute('data-touch', 'again'); });
check(await tap('[data-touch=again]'), 'it asks again, and is taken');
await p.waitForTimeout(6000);
s = await state();
check(s.phase === 'deploy' && s.stage === 15 && s.again, `the wave opens again after the page was closed (${s.phase}, wave ${s.stage}, again ${s.again})`);
await shot('7-reopened');
await browser.close();
server.close();
console.log(bad ? `${bad} wrong` : 'all right');
process.exit(bad ? 1 : 0);
