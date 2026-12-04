// DROP-VIEW (docs/notes/drop-view.md): after a win, the runes a fallen foe dropped stay clear of the top bar, the wave's card and the panel.
// A real boss wave on the page (the Wildwood's mid-boss, wave 5), its boss felled at the far end of the field the moment the fight begins,
// so its tile ends under the top bar once the victory's camera has drawn back. At 393x852, 360x780 and 412x915 (SIZES=393 for one).
// Every frame for three seconds after the drop, each hanging rune's glow is checked against every cover; a shot at the end of it:
//   drop-far-<w>.jpg   the two drops held clear, under the wave's card
// Checks: two drops at least; none ever under a cover once it has settled (a drop eases to its clear spot over about a tenth of a second);
// each on the screen; no page error.
//
//   npm run web && node tools/drop-view/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/drop-view';
const TAG = process.env.TAG ?? '';
const PORT = Number(process.env.PORT ?? 8201);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
const CHECK = process.env.CHECK !== '0';
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'quests', 'eidolonMarks'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard, .tcLayer { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);

for (const [w, h] of SIZES) {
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
  await page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'wildwood' }, stage: 5, best: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 700));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
    g.run.runes = { bag: [], worn: {}, next: 1000 };
    g.refitRunes([]);
    g.refresh();
  }, PARTY);
  await page.evaluate(() => document.getElementById('fight').click());
  // (the boss felled at the far end, as soon as it stands on the field: the rest with it)
  await page.waitForFunction(() => {
    const g = window.__game;
    const foes = g.b.units.filter((u) => u.side === 'foe' && u.alive);
    const boss = [...foes].sort((a, b) => b.maxHp - a.maxHp)[0];
    return !!boss && !!g.sprites.get(boss.id);
  }, null, { timeout: 60000, polling: 100 });
  await wait(page, 600);
  const fell = await page.evaluate(() => {
    const g = window.__game;
    const foes = g.b.units.filter((u) => u.side === 'foe' && u.alive);
    const boss = [...foes].sort((a, b) => b.maxHp - a.maxHp)[0];
    const at = [boss.u, boss.v, g.b.board.d];
    // (the boss last, so the drop's place is the boss's)
    for (const u of [...foes.filter((x) => x !== boss), boss]) {
      u.hp = 0;
      u.alive = false;
    }
    return at;
  });
  await page.waitForFunction(() => document.querySelectorAll('.rfPop').length > 0, null, { timeout: 60000, polling: 'raf' });
  // (every frame for three seconds: each drop's glow, a box of DROP_HALF round its middle, against each cover)
  const track = await page.evaluate(async () => {
    const covers = () => ['top', 'bossBar', 'result', 'panel'].map((id) => document.getElementById(id)).filter((e) => e && !e.hidden && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, l: r.left, t: r.top, r: r.right, b: r.bottom }; });
    const t0 = performance.now();
    const out = { frames: 0, under: [], off: [], pops: 0 };
    while (performance.now() - t0 < 3000) {
      await new Promise((r) => requestAnimationFrame(r));
      const ms = performance.now() - t0;
      const pops = [...document.querySelectorAll('.rfPop')];
      out.pops = Math.max(out.pops, pops.length);
      out.frames++;
      // (a drop eases to its clear spot: counted once it has had a few frames to get there)
      if (ms < 250) continue;
      for (const e of pops) {
        const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(e.style.transform);
        if (!m || Number(e.style.opacity) < 0.2) continue;
        const x = Number(m[1]);
        const y = Number(m[2]);
        for (const c of covers()) if (x + 30 > c.l && x - 30 < c.r && y + 30 > c.t && y - 30 < c.b) out.under.push([Math.round(ms), c.id, Math.round(x), Math.round(y)]);
        if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) out.off.push([Math.round(ms), Math.round(x), Math.round(y)]);
      }
    }
    return out;
  });
  await page.screenshot({ path: `${OUT}/${TAG}drop-far-${w}.jpg`, type: 'jpeg', quality: 86 });
  const where = await page.evaluate(() => {
    const g = window.__game;
    const f = g.lastFoeAt;
    const tile = f?.world && !f.world.layer.destroyed && f.world.layer.parent ? (() => { const box = g.app.canvas.getBoundingClientRect(); const k = box.width / (g.app.renderer.screen.width || box.width); const q = f.world.layer.toGlobal({ x: f.world.x, y: f.world.y }); return [Math.round(box.left + q.x * k), Math.round(box.top + q.y * k)]; })() : null;
    return { tile, pops: [...document.querySelectorAll('.rfPop')].map((e) => e.style.transform) };
  });
  console.log(`${w}: boss at ${JSON.stringify(fell)}; its tile now at ${JSON.stringify(where.tile)}; ${track.frames} frames; drops ${JSON.stringify(where.pops)}`);
  check(track.pops >= 2, `${w}: the boss dropped two runes at least (${track.pops})`);
  const xs = where.pops.map((t) => Number(/translate\(([-\d.]+)px/.exec(t)?.[1])).sort((a, b) => a - b);
  check(xs.every((x, i) => i === 0 || x - xs[i - 1] >= 44), `${w}: the drops stand apart, none on another (${xs.map(Math.round).join(', ')})`);
  if (CHECK) {
    check(track.under.length === 0, `${w}: no drop under the top bar, the wave's card or the panel once settled (${track.under.length} frame-hits${track.under.length ? `: first ${JSON.stringify(track.under[0])}` : ''})`);
    check(track.off.length === 0, `${w}: every drop on the screen (${track.off.length})`);
  } else console.log(`${w}: (before) frames with a drop under a cover: ${track.under.length}${track.under.length ? `, e.g. ${JSON.stringify(track.under[0])}` : ''}`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
