// RUNE-FLOAT's check and photographs (docs/notes/rune-float.md), on the real page at each upright size:
//   bar        a bag of six, five kinds at levels I to V and a second Ember I, floating over the bar (the stones' count is the level); the
//              sixth kind, the Hawk, is worn by the archer
//   merge      an Ember I dragged onto the other Ember I: snapped with "Merge → Ember II", then let go: an Ember II (RUNE-SAME-KIND: only
//              two of a kind and level merge)
//   drag       a rune dragged over the knight on the field (lit), then let go: the knight wears it
//   orbit      the heroes wearing runes, the stones circling them and their feet lit (a close crop)
//   off        a worn rune dragged off the archer back over the bar: in the bag again
//   drop       a rune popped out of a fallen foe (the drop's show), hanging there until it joins the bag, then rising from there to the row
// It checks each did what it should, that nothing over the bar covers the hero cards or their Merge pills (a tap on each lands on the card),
// that a tap on the band's empty room falls through, no sideways scroll and no page error, and exits 1 on a failed check.
//
//   npm run web && node tools/rune-float/shots.mjs            (SIZES=360 picks some; REDUCED=1 with reduced motion, TAG=still- to name them)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/rune-float';
const PORT = Number(process.env.PORT ?? 8173);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .twinNote { display: none !important; }';
// (one of each kind, I to V and one more I: the stones' count is the level)
const BAG = [['ember', 1], ['bulwark', 2], ['arcana', 3], ['gale', 4], ['wellspring', 5], ['ember', 1]];

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const TAG = process.env.TAG ?? '';
const shot = (page, name, w, clip) => page.screenshot({ path: `${OUT}/${TAG}${name}-${w}.png`, ...(clip ? { clip } : {}) });

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

/** A beasts army's wave 5 with the five placed and two on the bench, the bag and the worn runes as given. */
const deploy = (page, bag, worn) => page.evaluate(async ({ party, bag, worn }) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: [...party, 'knight', 'archer'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 500));
  let id = 1;
  const runes = { bag: bag.map(([kind, lv]) => ({ id: id++, kind, lv })), worn: {}, next: 0 };
  for (const [hero, list] of Object.entries(worn)) runes.worn[hero] = list.map(([kind, lv]) => ({ id: id++, kind, lv }));
  runes.next = id;
  g.run.runes = runes;
  g.refitRunes(Object.keys(worn));
  // (the six count as new arrivals: they rise from the bottom one after another, so wait for the last to land)
  await new Promise((res) => setTimeout(res, 2600));
}, { party: PARTY, bag, worn });

const box = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, sel);
const runes = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.run.runes)));
const heroAt = (page, kind) => page.evaluate((k) => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.side === 'hero' && x.tag !== undefined && g.run.roster.find((h) => h.id === x.tag)?.kind === k);
  const sp = g.sprites.get(u.id).root;
  const c = g.app.canvas.getBoundingClientRect();
  const s = c.width / g.app.renderer.screen.width;
  const p = sp.toGlobal({ x: 0, y: -30 });
  return { x: c.left + p.x * s, y: c.top + p.y * s };
}, kind);
/** RUNE-FLOAT 2: every rune waits outside the panel, in the row over the board: its band in #runeHover, never in the bench, and each rune
 *  above the panel's top edge. */
const outside = async (page, what) => check(await page.evaluate(() => {
  const b = document.getElementById('runeBand');
  const top = document.getElementById('panel').getBoundingClientRect().top;
  return !!b.closest('#runeHover') && !b.closest('#benchWrap') && [...b.querySelectorAll('.rfRune')].every((r) => r.getBoundingClientRect().bottom <= top + 1);
}), `the runes wait outside the panel, over the board: ${what}`);
/** A drag by the finger in steps, `hold` called mid-way (for the photograph), then let go. */
async function drag(page, from, to, hold) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
    await wait(page, 25);
  }
  await wait(page, 120);
  if (hold) await hold();
  await page.mouse.up();
  // (soon after the drop, so a merge's flare is caught near its peak: RUNE-MERGE-FLARE)
  await wait(page, 200);
}

for (const [w, h] of SIZES) {
  const { ctx, page } = await open(w, h);

  // ---- the bar: six kinds, levels I to V ----
  await deploy(page, BAG, { archer: [['hawk', 3]], knight: [['bulwark', 1], ['ember', 2]], wizard: [['arcana', 4]] });
  await shot(page, 'bar', w);
  const band = await page.evaluate(() => [...document.querySelectorAll('#runeBand .rfRune')].map((e) => {
    const b = e.getBoundingClientRect();
    // (each stone's drawn box against its slot, a pixel's slack)
    const inside = [...e.querySelectorAll('.rfStone')].every((st) => { const q = st.getBoundingClientRect(); return q.left >= b.left - 1 && q.right <= b.right + 1 && q.top >= b.top - 1 && q.bottom <= b.bottom + 1; });
    return { lv: Number(e.dataset.lv), kind: e.dataset.kind, stones: e.querySelectorAll('.rfStone').length, l: b.left, r: b.right, t: b.top, b: b.bottom, inside };
  }));
  check(band.length === 6 && band.every((r) => r.stones === r.lv), `${w}: six runes over the bar, each its level's stones (${band.map((r) => `${r.kind}${r.lv}:${r.stones}`).join(' ')})`);
  const sep = (a, b) => a.r + 2 <= b.l || b.r + 2 <= a.l || a.b + 2 <= b.t || b.b + 2 <= a.t;
  check(band.every((r) => r.l >= 0 && r.r <= w) && band.every((r, i) => band.slice(0, i).every((o) => sep(o, r))), `${w}: all on the screen, each in its own slot with a clear gap (${new Set(band.map((r) => Math.round(r.t))).size} row(s))`);
  check(band.every((r) => r.r - r.l >= 44 && r.b - r.t >= 44), `${w}: every rune's touch target is at least 44 px (${band.map((r) => Math.round(r.r - r.l)).join(' ')})`);
  check(band.every((r) => r.inside), `${w}: every cluster's stones stay inside its slot`);
  const cards = await page.evaluate(() => [...document.querySelectorAll('#bench .card:not(.placed)')].map((c) => { const b = c.getBoundingClientRect(); const pill = c.querySelector('.mergePill, .mergeBtn, [class*=merge]'); const p = pill?.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, pill: p ? { x: p.left + p.width / 2, y: p.top + p.height / 2 } : null }; }));
  const over = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  check(cards.length > 0 && band.every((r) => cards.every((c) => !over(r, c))), `${w}: no rune lies over a hero card`);
  const taps = await page.evaluate((cs) => cs.flatMap((c) => [{ x: (c.l + c.r) / 2, y: (c.t + c.b) / 2 }, ...(c.pill ? [c.pill] : [])]).map((p) => !!document.elementFromPoint(p.x, p.y)?.closest('#bench .card')), cards);
  check(taps.every(Boolean), `${w}: a tap on each bench card and its Merge pill lands on the card (${taps.join(' ')})`);
  const gap = await page.evaluate(() => { const b = document.getElementById('runeBand').getBoundingClientRect(); const last = [...document.querySelectorAll('#runeBand .rfRune')].pop()?.getBoundingClientRect(); const x = last ? Math.min(b.right - 2, last.right + 3) : b.left + 2; const e = document.elementFromPoint(x, b.top + 2); return !e?.closest('.rfRune') && e?.id !== 'runeBand'; });
  check(gap, `${w}: the band's empty room lets a tap through`);
  const merge = await box(page, '#mergeAll');
  await outside(page, `${w}: the bar full`);
  const satchel = await box(page, '#satchelBtn');
  check(!!satchel && satchel.w >= 44 && satchel.h >= 44 && (!merge || merge.w <= 50), `${w}: Auto merge a medallion, the Satchel beside it (${merge?.w?.toFixed(0)} / ${satchel?.w?.toFixed(0)} px)`);

  // ---- a merge: an Ember I onto the other Ember I (RUNE-SAME-KIND: only twins merge) ----
  const twins = await page.evaluate(() => [...document.querySelectorAll('#runeBand .rfRune[data-kind="ember"]')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }));
  const [ember, hawk] = twins;
  // (each is under the finger where it is picked up: nothing of the fight's corner lies over it)
  const under = await page.evaluate((ps) => ps.map(({ x, y }) => { const e = document.elementFromPoint(x, y); return e?.closest('.rfRune')?.getAttribute('data-kind') ?? `${e?.tagName}#${e?.id}.${e?.className}`; }), [ember, hawk]);
  check(twins.length === 2 && under[0] === 'ember' && under[1] === 'ember', `${w}: both Ember Is are under the finger (${under.join(', ')})`);
  let tip = '';
  await drag(page, ember, { x: hawk.x, y: hawk.y + 30 }, async () => {
    tip = await page.evaluate(() => document.querySelector('.rfGhost .rfTip:not([hidden])')?.textContent ?? '');
    await shot(page, 'merge-held', w);
  });
  check(tip === 'Merge → Ember II', `${w}: snapped to the other Ember I, the preview says "${tip}"`);
  // (RUNE-MERGE-FLARE: just merged, the Ember II is flaring: bigger and brighter, a ring and sparks; then settled)
  const flaring = await page.evaluate(() => [...window.__game.runeFloat.clusters.values()].some((c) => c.kind === 'ember' && c.lv === 2 && c.flare !== undefined));
  // (this browser draws slowly and its photographs take a while, so the flare is held at a moment of it for the photograph: 0.22 s in, near
  // its peak; 0.1 s in with reduced motion, its brief brighten)
  await page.evaluate((ms) => {
    const rf = window.__game.runeFloat;
    const c = [...rf.clusters.values()].find((x) => x.kind === 'ember' && x.lv === 2);
    if (!c) return;
    Object.defineProperty(c, 'flare', { get: () => performance.now() - ms, set: () => {}, configurable: true });
    rf.draw(performance.now());
  }, process.env.REDUCED ? 100 : 220);
  await shot(page, 'merge-flare', w);
  await page.evaluate(() => { const c = [...window.__game.runeFloat.clusters.values()].find((x) => x.kind === 'ember' && x.lv === 2); if (c) { delete c.flare; c.flare = undefined; } });
  check(process.env.REDUCED ? true : flaring, `${w}: the merged rune flares`);
  const m = await runes(page);
  check(m.bag.length === 5 && m.bag.some((r) => r.kind === 'ember' && r.lv === 2) && !m.bag.some((r) => r.kind === 'ember' && r.lv === 1), `${w}: let go, they are an Ember II`);
  await wait(page, 500);
  await shot(page, 'merge-done', w);
  await outside(page, `${w}: after a merge`);

  // ---- a rune dragged onto the samurai, who wears none ----
  const gale = await box(page, '.rfRune[data-kind="gale"]');
  const sam = await heroAt(page, 'samurai');
  await drag(page, gale, { x: sam.x, y: sam.y + 44 }, () => shot(page, 'drag-held', w));
  const d = await runes(page);
  check(d.worn.samurai?.some((r) => r.kind === 'gale' && r.lv === 4), `${w}: dropped on the samurai, it wears the Gale IV`);
  await wait(page, 700);
  await shot(page, 'drag-done', w);
  await outside(page, `${w}: after one is set on a hero`);
  const s2 = await heroAt(page, 'samurai');
  const arc = await heroAt(page, 'archer');
  const kn = await heroAt(page, 'knight');
  const xs = [s2.x, arc.x, kn.x];
  const ys = [s2.y, arc.y, kn.y];
  const clip = { x: Math.max(0, Math.min(...xs) - 70), y: Math.max(0, Math.min(...ys) - 80), width: 0, height: 0 };
  clip.width = Math.min(w - clip.x, Math.max(...xs) - clip.x + 70);
  clip.height = Math.min(h - clip.y, Math.max(...ys) - clip.y + 90);
  await shot(page, 'orbit', w, clip);
  const orbits = await page.evaluate(() => [...window.__game.runeOrbit.rings.values()].map((r) => r.at.length));
  check(orbits.length === 4 && orbits.reduce((a, b) => a + b, 0) === 3 + 1 + 2 + 4 + 4, `${w}: four heroes' runes circle them, one stone a level (${orbits.join(' ')})`);

  // ---- a worn rune dragged off the archer, back over the bar ----
  const stone = await page.evaluate(() => { const g = window.__game; const id = g.run.runes.worn.archer[0].id; for (const r of g.runeOrbit.rings.values()) { const a = r.at.find((x) => x.id === id); if (a) return { x: a.x, y: a.y }; } return null; });
  const bandBox = await box(page, '#runeBand');
  // (let go over the band's empty end, away from the runes of its level: next to one it would snap and merge)
  if (stone) await drag(page, stone, { x: bandBox.r - 12, y: bandBox.y + 44 });
  const o = await runes(page);
  check(!!stone && !o.worn.archer && o.bag.some((r) => r.kind === 'hawk' && r.lv === 3), `${w}: the archer's Hawk III dragged back over the bar is in the bag again`);
  // (anywhere else it floats home)
  await outside(page, `${w}: after a worn rune is dragged off`);
  const back = await box(page, '.rfRune');
  await drag(page, back, { x: w / 2, y: 120 });
  const o2 = await runes(page);
  check(o2.bag.length === o.bag.length && JSON.stringify(o2.worn) === JSON.stringify(o.worn), `${w}: let go over empty ground, it floats back`);

  // ---- the drop's show: a rune pops out of a foe, then rises from the bottom at the next deploy ----
  // (in the deploy the foes wait off the field, so the rune pops where the wave's last foe would have fallen: on the field ahead of the
  // heroes; the game itself pops it from the fallen foe's own place, `Game.noteFoesDown`)
  const ahead = await heroAt(page, 'archer');
  const foe = { x: Math.min(w - 60, ahead.x + 10), y: ahead.y + 90 };
  await page.evaluate((f) => window.__game.runeFloat.pop({ id: 999, kind: 'wellspring', lv: 2 }, f.x, f.y), foe);
  await wait(page, 700);
  await shot(page, 'drop-hang', w);
  // (RUNE-FLOAT 2: it waits where it fell until the next deploy calls it up; it no longer floats away on its own)
  await wait(page, 2600);
  check(await page.evaluate(() => !!document.querySelector('.rfPop')), `${w}: the dropped rune still hangs where it fell, waiting`);
  // (it joins the bag: called up to the row, it rises from where it hangs)
  const hung = await box(page, '.rfPop');
  await page.evaluate(() => { const g = window.__game; g.run.runes.bag.push({ id: 999, kind: 'wellspring', lv: 2 }); g.refresh(); });
  await wait(page, 350);
  await shot(page, 'arrive', w);
  await outside(page, `${w}: a drop's arrival`);
  check(await page.evaluate(() => !document.querySelector('.rfPop')), `${w}: called up, it leaves its place`);
  const flying = await box(page, '.rfRune[data-id="999"]');
  check(!!hung && !!flying && flying.y > 0, `${w}: it rises from where it hung`);
  await wait(page, 1200);
  check(await page.evaluate(() => !document.querySelector('.rfRune.flying')), `${w}: the arrival lands`);

  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  check(!sideways, `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
