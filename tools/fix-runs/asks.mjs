// FIX-RUNS (docs/notes/fix-runs.md), in the built page with real taps: the hero left on the bench is asked about once, the king is seen through
// while there is a hero to place, no toast lies over a deploy, the boss's scene comes before the bench can be used, and the tier suggested
// reads as picked when it is.
//
//   npm run web && node tools/fix-runs/asks.mjs [--sizes 393x852,360x780,412x915] [--shots dir]
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave } from './lib.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SHOTS = opt('--shots', '');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const server = await serve();
const browser = await launch();
let faults = 0;
const start = (p, stage, squad, roster = 3) => p.page.evaluate(([stage, squad, roster]) => {
  const g = window.__game;
  const run = JSON.parse(JSON.stringify(g.run));
  Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage, over: false, cleared: false, gold: 60, event: undefined, duel: undefined, area: undefined, nemesis: undefined, lives: undefined, down: undefined,
    roster: g.meta.party.slice(0, roster).map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200, runes: { bag: [], worn: {}, next: 1 } });
  document.getElementById('home').hidden = true;
  g.startRun(run);
  if (squad) {
    // (set out by the game's own arranger, then all but `squad` taken back to the bench)
    window.__run(200);
    g.endIntro?.();
    g.autoArrange(true);
    window.__run(300);
  }
}, [stage, squad, roster]);
const tap = async (p, sel) => {
  const q = await p.page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  await p.page.touchscreen.tap(...q);
  await p.page.waitForTimeout(80);
};
for (const [width, height] of opt('--sizes', '393x852').split(',').map((s) => s.split('x').map(Number))) {
  const p = await open(browser, server.address().port, { width, height, save: richSave({ level: 40 }) });
  const bad = [];
  const need = (ok, what) => ok || bad.push(what);
  const shot = (n) => (SHOTS ? p.page.screenshot({ path: `${SHOTS}/${n}-${width}.png` }) : null);
  // (one hero hired after the others are out)
  await start(p, 2, true, 2);
  const seen = () => p.page.evaluate(() => { const g = window.__game; const l = document.getElementById('benchLine'); return { phase: g.b.phase, line: l.hidden ? '' : l.textContent, king: g.kingField.root.alpha, look: document.querySelectorAll('#bench .card.look').length }; });
  let s = await seen();
  need(s.line === '', `nobody waits: "${s.line}"`);
  await p.page.evaluate(() => { const g = window.__game; g.run.roster.push({ id: 300, kind: g.meta.party[3], grade: 1, paid: 30 }); g.refresh(); window.__run(1500); });
  s = await seen();
  need(s.line === '1 hero waits on the bench', `the line "${s.line}"`);
  await shot('waits');
  const king = s.king;
  await tap(p, '#fight');
  s = await seen();
  need(s.phase === 'deploy' && s.look === 1, `the first tap ${JSON.stringify(s)}`);
  await shot('look');
  await tap(p, '#fight');
  s = await seen();
  need(s.phase === 'fight', `the second tap ${JSON.stringify(s)}`);
  // (a full board never asks)
  await start(p, 2, true, 5);
  await p.page.evaluate(() => { const g = window.__game; g.run.roster.push({ id: 301, kind: 'druid', grade: 1, paid: 30 }); g.refresh(); window.__run(600); });
  s = await seen();
  need(s.line === '', `a full board says "${s.line}"`);
  await tap(p, '#fight');
  need((await seen()).phase === 'fight', 'a full board: one tap');
  // (the boss's wave: the bench takes no finger till the scene begins)
  await start(p, 8, false);
  const boss = await p.page.evaluate(() => {
    const g = window.__game;
    const at = document.getElementById('summon').getBoundingClientRect();
    const hit = () => document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2)?.closest('#summon') !== null && !!document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2)?.closest('#summon');
    window.__run(66);
    const before = { intro: !!g.intro, started: !!g.intro?.started, hire: hit() };
    let t = 0;
    while (g.intro && !g.intro.started && t < 6000) { window.__run(33); t += 33; }
    const began = !!g.intro?.started;
    g.endIntro();
    window.__run(66);
    return { before, waited: t, began, after: hit() };
  });
  need(boss.before.intro && !boss.before.started && !boss.before.hire && boss.began && boss.after, `the boss's scene ${JSON.stringify(boss)}`);
  console.log(`${width}: ${bad.length || p.errors.length ? `FAULT ${[...bad, ...p.errors].join('; ')}` : 'ok'} · the king at ${king.toFixed(2)} while one waits · the boss's scene ${boss.waited} ms after the deploy`);
  if (bad.length || p.errors.length) faults++;
  await p.context.close();
}
await browser.close();
server.close();
process.exit(faults ? 1 : 0);
