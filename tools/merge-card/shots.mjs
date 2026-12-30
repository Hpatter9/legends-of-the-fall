// MERGE-CARD in the built page (docs/notes/merge-card.md):   npm run web && node tools/merge-card/shots.mjs [--out dir]   (ROOT= another build)
// A merge onto a hero on the board, one on the bench, one to three stars, and Auto merge with four pairs: at each phone size a picture, and a check
// that one card a hero tells it (large for one or two, small for a crowd), no card covers another or leaves the board's band, and nothing else is written over the board.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave } from '../fix-runs/lib.mjs';

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'docs/samples/merge-card';
mkdirSync(out, { recursive: true });
const server = await serve();
const browser = await launch();
let faults = 0;
const HEROES = ['knight', 'banneret', 'wizard', 'cleric', 'siegeBot'];
const CASES = {
  one: { pairs: [['banneret', 1]], board: true },
  three: { pairs: [['knight', 2]], board: true },
  bench: { pairs: [['wizard', 1]], board: false },
  auto: { pairs: [['knight', 1], ['banneret', 1], ['wizard', 1], ['cleric', 1]], board: true, auto: true },
};
await Promise.all([[393, 852], [360, 780], [412, 915]].map(async ([width, height]) => {
  const p = await open(browser, server.address().port, { width, height, save: richSave({ castle: true, extra: { party: HEROES, films: ['intro', 'the-ending'] } }) });
  await p.page.evaluate(() => setInterval(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))), 60));
  for (const [name, c] of Object.entries(CASES)) {
    await p.page.evaluate(async (c) => {
      const g = window.__game;
      document.querySelector('.rsLayer')?.replaceChildren();
      const run = JSON.parse(JSON.stringify(g.run));
      Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, lastWave: undefined, castle: { ...g.meta.castle }, squad: [], nextId: 200,
        roster: c.pairs.flatMap(([kind, grade], i) => [{ id: 100 + i * 2, kind, grade, paid: 30 }, { id: 101 + i * 2, kind, grade, paid: 30 }]) });
      document.getElementById('home').hidden = true;
      g.startRun(run);
      await new Promise((r) => setTimeout(r, 900));
      g.endIntro?.();
      if (c.board) {
        const b = g.b.board;
        let i = 0;
        for (let v = b.d - 2; v >= b.d - 3; v--) for (const u of [3, 5, 1, 6, 2]) if (i < c.pairs.length && g.canPut(String(100 + i * 2), [u, v])) g.put(String(100 + i++ * 2), [u, v]);
        g.refresh();
      }
      window.__run(2500);
      if (c.auto) document.getElementById('mergeAll').click();
      else g.mergeHeroes(101, 100);
      window.__run(200);
    }, c);
    // (the cards are held once every one is fully in, so a slow picture never misses them)
    await p.page.waitForFunction((n) => {
      const up = [...document.querySelectorAll('.rsPlate')].filter((e) => Number(getComputedStyle(e).opacity) > 0.95);
      if (up.length < n) return false;
      for (const e of up) { e.style.animationPlayState = 'paused'; e.remove = () => {}; }
      return true;
    }, c.pairs.length, { timeout: 8000, polling: 30 }).catch(() => {});
    await p.page.screenshot({ path: `${out}/${name}-${width}.png` });
    const seen = await p.page.evaluate(() => {
      const g = window.__game;
      const cards = [...document.querySelectorAll('.rsPlate')].filter((e) => Number(getComputedStyle(e).opacity) > 0.2).map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, words: e.innerText.replace(/\s+/g, ' '), stars: e.querySelectorAll('.rsStars .swIco, .rsName .swIco').length }; });
      const written = [];
      const walk = (o) => { if (typeof o.text === 'string' && o.visible && /Grade|more health/.test(o.text)) written.push(o.text); o.children?.forEach(walk); };
      walk(g.app.stage);
      return { cards, written, queued: document.querySelectorAll('.rsPlate').length };
    });
    const over = seen.cards.some((a, i) => seen.cards.some((b, j) => j > i && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b));
    const inside = seen.cards.every((a) => a.l >= 0 && a.r <= width && a.t >= 0 && a.b <= height);
    const ok = seen.queued === c.pairs.length && seen.cards.length > 0 && seen.cards.every((x) => x.stars === c.pairs[0][1] + 1) && !over && inside && !seen.written.length;
    if (!ok) faults++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${width}: ${seen.cards.map((x) => `${x.stars}★ ${x.words}`).join(' | ')} (${seen.queued} in all)${seen.written.length ? ` also written: ${seen.written.join(' | ')}` : ''}${over ? ' OVERLAP' : ''}`);
  }
  if (p.errors.length) { faults++; console.log(p.errors.join('\n')); }
  await p.context.close();
}));
await browser.close();
server.close();
process.exit(faults ? 1 : 0);
