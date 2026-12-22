// FIX-RUNS, the deploy screen (docs/notes/fix-runs.md): at the deploy camera's own framing, on army sections turned each of the four ways, is
// every control clear of every other, and is every placement tile and every placed hero clear of every control and on the screen?
//
//   npm run web && node tools/fix-runs/deploy.mjs [--sizes 393x852,360x780,412x915] [--saves new,mid,full] [--shots dir] [--quick]
//
// For each size and save it takes an army's waves until each turn has been seen (`rot` 0 to 3), sets five heroes out with the game's own
// Auto place, lets the camera settle, and measures the page. Prints a line for each fault and fails (exit 1) on any. `--shots` keeps a picture of each.
import { mkdirSync } from 'node:fs';
import { serve, launch, open, richSave, ARMIES } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SIZES = opt('--sizes', '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const SAVES = opt('--saves', 'new,mid,full').split(',');
const SHOTS = opt('--shots', '');
const STAGES = args.includes('--quick') ? [2, 3, 4, 9] : Array.from({ length: 15 }, (_, i) => i + 1);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const met = (ids) => Object.fromEntries(ids.map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7, 1: 7, 2: 7, 3: 7 } }]));
const save = (name) =>
  name === 'full' ? richSave({ level: 60, castle: true, extra: { armies: met(ARMIES) } })
  : name === 'mid' ? richSave({ level: 25, extra: { armies: met(ARMIES.slice(0, 3)), opened: ['undead', 'beasts', 'wildwood'] } })
  : richSave({ level: 1, extra: { armies: {}, opened: [], crowns: 0, eidolons: undefined, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0 } } });

const server = await serve();
const browser = await launch();
let faults = 0;
const tally = {};
async function one([w, h], name) {
  const p = await open(browser, server.address().port, { width: w, height: h, save: save(name) });
  const turns = {};
  for (const army of name === 'new' ? ['orcs'] : ['orcs', 'undead', 'beasts']) for (const stage of STAGES) {
    const r = await p.page.evaluate(([army, stage, seed, first]) => {
      const g = window.__game;
      const run = JSON.parse(JSON.stringify(g.run));
      const party = g.meta.party.slice(0, 5);
      Object.assign(run, { seed, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 60, event: undefined, duel: undefined, area: undefined, nemesis: undefined,
        roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      run.runes ??= { bag: [], worn: {}, next: 1 };
      document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
      document.getElementById('home').hidden = true;
      g.startRun(run);
      g.endIntro?.();
      g.autoArrange(true);
      window.__run(first ? 12000 : 5000);
      const rot = (() => { const c = g.boardView; return c.rot ?? c.turn ?? null; })();
      const vis = (e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      // (a chip of the row that scrolls is as tall and wide as what the row shows of it)
      const box = (id, e) => { const q = e.getBoundingClientRect(); const c = e.closest('#traits')?.getBoundingClientRect() ?? { left: -1e4, top: -1e4, right: 1e4, bottom: 1e4 }; return { id, x0: Math.max(q.left, c.left), y0: Math.max(q.top, c.top), x1: Math.min(q.right, c.right), y1: Math.min(q.bottom, c.bottom) }; };
      const ctl = [];
      for (const sel of ['#formBtn', '#relicSeal', '#tacticBtn', '#ultDock', '#mute', '#gear', '#speed', '#satchelBtn', '#mergeAll', '#summon', '#auto', '#homeBtn', '#fight', '.ehFight', '#spellBtn', '#traits .trait', '.rfRune'])
        document.querySelectorAll(sel).forEach((e, i) => vis(e) && ctl.push(box(sel + (i ? i : ''), e)));
      const hit = (a, b) => a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.y0 < b.y1 - 1 && b.y0 < a.y1 - 1;
      const bad = [];
      for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) if (hit(ctl[i], ctl[j]) && !(ctl[i].id.startsWith('#traits') && ctl[j].id.startsWith('#traits')) && !(ctl[i].id.startsWith('.rf') && ctl[j].id.startsWith('.rf'))) bad.push(`${ctl[i].id} over ${ctl[j].id}`);
      const over = [...ctl, ...['#top', '#panel'].map((s) => box(s, document.querySelector(s)))];
      const k = g.world.scale.x;
      let hid = 0; const under = {};
      const tops = g.placementTops();
      for (const t of tops) {
        const x = g.world.x + t.x * k, y = g.world.y + t.y * k;
        const c = x < 0 || x > innerWidth ? { id: 'the edge' } : over.find((o) => { const dx = Math.max(o.x0 - x, 0, x - o.x1), dy = Math.max(o.y0 - y, 0, y - o.y1); return dx / (32 * k) + dy / (16 * k) < 0.6; });
        if (c) { hid++; under[c.id] = (under[c.id] ?? 0) + 1; }
      }
      if (hid) bad.push(`${hid} of ${tops.length} placement tiles under ${JSON.stringify(under)}`);
      for (const u of g.b.units) if (u.side === 'hero') { const s = g.spriteBox(u.id); const me = { x0: s.x + s.w * 0.2, y0: s.y + s.h * 0.15, x1: s.x + s.w * 0.8, y1: s.y + s.h }; const c = over.find((o) => hit(me, o)); if (c) bad.push(`hero ${u.def} under ${c.id}`); }
      const f = g.kingField.feet();
      const ky = g.world.y + f.y * k, kx = g.world.x + f.x * k;
      const bar = document.querySelector('#top').getBoundingClientRect().bottom;
      return { rot, bad, zoom: +(k).toFixed(3), king: ky - 92 * k < bar - 4 || kx < 0 || kx > innerWidth ? `off (${Math.round(kx)},${Math.round(ky)})` : 'seen', ctl: ctl.map((c) => c.id), errs: window.__wd.errors.splice(0) };
    }, [army, stage, 4000 + stage, !Object.keys(turns).length]);
    await p.page.waitForTimeout(30);
    const key = r.rot;
    turns[key] = (turns[key] ?? 0) + 1;
    const t = (tally[`${w} ${name} rot ${key}`] ??= { n: 0, bad: 0, kingOff: 0, zoom: [] });
    t.n++; t.zoom.push(r.zoom);
    if (r.king !== 'seen') t.kingOff++;
    if (r.bad.length || r.errs.length) { t.bad++; faults++; if (t.bad <= 2) console.log(`${w} ${name} ${army} ${stage} rot ${key}: ${[...r.bad, ...r.errs].join('; ')}`); }
    if (SHOTS && turns[key] === 1) await p.page.screenshot({ path: `${SHOTS}/${w}-${name}-rot${key}-${army}-${stage}.png` });
  }
  await p.context.close();
}
const jobs = SIZES.flatMap((s) => SAVES.map((n) => [s, n]));
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await one(...jobs.shift()); }));
for (const [k, t] of Object.entries(tally).sort()) console.log(`${k}: ${t.n} deploys, ${t.bad} with a fault, the king off the screen in ${t.kingOff}, px a world px ${Math.min(...t.zoom)} to ${Math.max(...t.zoom)}`);
console.log(faults ? `FAULTS in ${faults} deploys` : 'every control, tile and hero clear');
await browser.close(); server.close();
process.exit(faults ? 1 : 0);
