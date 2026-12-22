// FIX-RUNS: where the time between two waves goes, with no tap (docs/notes/fix-runs.md): from the last kill to the next deploy, on the game's own
// clock stepped by hand. A line a hand-over: the hold after the kill, the march, the card's stay once it has arrived.
//
//   npm run web && node tools/fix-runs/between.mjs [--waves 7] [--size 360x780] [--shots dir]
//
// Also the rune bag's warning: the bag is filled a rune at a time, and the count over the row and the card's line kept as pictures.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave } from './lib.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [width, height] = opt('--size', '360x780').split('x').map(Number);
const WAVES = Number(opt('--waves', '7'));
const SHOTS = opt('--shots', '');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const server = await serve();
const browser = await launch();
const p = await open(browser, server.address().port, { width, height, save: richSave({ level: 60 }) });
await p.page.evaluate(() => {
  const g = window.__game;
  const run = JSON.parse(JSON.stringify(g.run));
  Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 1, over: false, cleared: false, gold: 60, event: undefined, duel: undefined, area: undefined, nemesis: undefined,
    roster: g.meta.party.slice(0, 5).map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200, runes: { bag: [], worn: {}, next: 50 } });
  document.getElementById('home').hidden = true;
  g.startRun(run);
  g.autoArrange(true);
  window.__run(1500);
});
const rows = [];
for (let w = 1; w <= WAVES; w++) {
  const r = await p.page.evaluate(() => {
    const g = window.__game;
    // (the wave ended at once: the time after it is what is measured)
    document.getElementById('fight').click();
    window.__run(1500);
    for (const u of g.b.units) if (u.side === 'foe') { u.alive = false; u.hp = 0; }
    let n = 0;
    while (g.b.phase === 'fight' && n++ < 400) window.__run(33);
    const was = g.b;
    const t = { hold: 0, march: 0, stay: 0 };
    let notes = '';
    for (n = 0; g.b === was && n < 900; n++) {
      window.__run(33);
      const card = document.getElementById('result');
      if (card.hidden && !document.body.dataset.move) t.hold += 33;
      else if (document.body.dataset.move) t.march += 33;
      else t.stay += 33;
      if (!card.hidden) notes = document.getElementById('waveNotes').innerText.replace(/\s+/g, ' ');
    }
    return { wave: g.run.stage - 1, ...t, notes, bag: g.run.runes?.bag.length, count: document.querySelector('.rfCount')?.textContent ?? '' };
  });
  rows.push(r);
  console.log(`wave ${r.wave}: hold ${(r.hold / 1000).toFixed(1)} s, march ${(r.march / 1000).toFixed(1)} s, card ${(r.stay / 1000).toFixed(1)} s = ${((r.hold + r.march + r.stay) / 1000).toFixed(1)} s · bag ${r.bag} ${r.count} · ${r.notes.slice(0, 160)}`);
}
const mean = (k) => (rows.reduce((n, r) => n + r[k], 0) / rows.length / 1000).toFixed(1);
console.log(`mean: hold ${mean('hold')} s, march ${mean('march')} s, card ${mean('stay')} s`);
if (SHOTS) {
  for (const n of [5, 6]) {
    await p.page.evaluate((n) => { const g = window.__game; g.endIntro?.(); g.run.runes.bag = ['ember', 'gale', 'arcana', 'wellspring', 'bulwark', 'ember'].slice(0, n).map((kind, i) => ({ id: 300 + i, kind, lv: i === 5 ? 2 : 1 })); g.runeFloat.sync(true); window.__run(1500); }, n);
    await p.page.waitForTimeout(300);
    await p.page.screenshot({ path: `${SHOTS}/bag-${n}-${width}.png` });
  }
}
if (p.errors.length) console.log('errors', p.errors.join('\n'));
await browser.close();
server.close();
process.exit(p.errors.length ? 1 : 0);
