// FIX-RUNS (docs/notes/fix-runs.md): every army's page, on every tier, with Auto off and on, for a weak party (so the page carries its warning),
// a middling and a strong one: is each button of the battle's foot whole, on the page and what a finger there would touch?
//
//   npm run web && node tools/fix-runs/war-room.mjs [--sizes 393x852,360x780,412x915] [--shots dir]
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave, ARMIES } from './lib.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SHOTS = opt('--shots', '');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const stars = { 0: 7, 1: 7, 2: 7, 3: 7, 4: 7 };
const hard = Object.fromEntries([1, 2, 3, 4].map((t) => [t, { waves: 15, best: 15, won: 15, clears: 1, stars: {} }]));
const all = Object.fromEntries(ARMIES.map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: stars, hard }]));
const server = await serve();
const browser = await launch();
let faults = 0;
for (const [width, height] of opt('--sizes', '360x780').split(',').map((s) => s.split('x').map(Number)))
  for (const level of [6, 34, 90]) {
    const p = await open(browser, server.address().port, { width, height, save: richSave({ level, extra: { armies: all } }) });
    const bad = [];
    let n = 0;
    let least = 1e9;
    for (const army of ARMIES)
      for (const tier of [0, 1, 2, 3, 4])
        for (const auto of [false, true]) {
          const r = await p.page.evaluate(async ([army, tier, auto]) => {
            const g = window.__game;
            document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
            g.home.openArmies(army);
            await new Promise((f) => setTimeout(f, 30));
            const page = () => [...document.querySelectorAll('.wtPage, .omVeil')].filter((v) => v.querySelector('.asFight')).at(-1);
            const t = page()?.querySelectorAll('.asTier')[tier];
            if (!t || t.disabled) return { skip: `no tier ${tier}` };
            t.click();
            const b = page().querySelector('.asAuto');
            if (b && (b.getAttribute('aria-pressed') === 'true') !== auto) b.click();
            if (!b && auto) return { skip: 'no Auto' };
            await new Promise((f) => setTimeout(f, 10));
            const foot = page().querySelector('.omFoot').getBoundingClientRect();
            const out = [];
            let room = 1e9;
            for (const e of page().querySelectorAll('.asFight, .asAuto, .asCounts button, .wrSuggest:not(.wrPicked)')) {
              const q = e.getBoundingClientRect();
              if (!q.width) continue;
              room = Math.min(room, foot.top - q.bottom);
              const at = [[0.5, 0.5], [0.5, 0.9]].map(([x, y]) => document.elementFromPoint(q.x + q.width * x, q.y + q.height * y));
              if (q.bottom > foot.top + 0.5 || at.some((x) => !x || !e.contains(x))) out.push(`${e.className.split(' ').at(-1)} ${Math.round(q.bottom - foot.top)} px under the foot`);
            }
            return { out, room, risk: !!page().querySelector('.asRisk') };
          }, [army, tier, auto]);
          if (r.skip) { if (!/Auto/.test(r.skip)) bad.push(`${army} ${tier}: ${r.skip}`); continue; }
          n++;
          least = Math.min(least, r.room);
          if (r.out.length) {
            bad.push(`${army} ${tier}${auto ? ' auto' : ''}${r.risk ? ' risk' : ''}: ${r.out.join(', ')}`);
            if (SHOTS && bad.length < 4) await p.page.screenshot({ path: `${SHOTS}/room-${width}-${level}-${army}-${tier}${auto ? 'a' : ''}.png` });
          }
        }
    console.log(`${width} level ${level}: ${n} pages, ${bad.length} at fault, least room ${Math.round(least)} px${bad.length ? `\n  ${bad.slice(0, 8).join('\n  ')}` : ''}`);
    if (bad.length || p.errors.length) faults++;
    if (p.errors.length) console.log(p.errors.join('\n'));
    if (SHOTS) await p.page.screenshot({ path: `${SHOTS}/room-${width}-${level}.png` });
    await p.context.close();
  }
await browser.close();
server.close();
process.exit(faults ? 1 : 0);
