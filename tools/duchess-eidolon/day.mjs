// DUCHESS-EIDOLON, day to day, in the built page (docs/notes/duchess-eidolon.md, stage 4): her looks at the camp with the line said of each, the tap, the walk to the hero worst hurt, the
// vigil beside one who has fallen for good, and the great beast in the rare visit. Fails on a page error or a step that does not happen.
//   npm run web && OUT=<folder> node tools/duchess-eidolon/day.mjs [393x852]      ONLY=camp,fight,castle,fan,beast   REDUCED=1
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.OUT ?? 'out/duchess-day';
const [W, H] = (process.argv[2] ?? '393x852').split('x').map(Number);
const ONLY = process.env.ONLY?.split(',');
mkdirSync(OUT, { recursive: true });
const srv = serve('out/web');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let faults = 0;
const fault = (...a) => (faults++, console.log('FAULT', ...a));
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const SIX = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
async function open(bound, query = '?seventh=1', hat = 'none') {
  const m = {
    seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 180000])), bestStage: 14, daily: {}, bosses: [],
    armySeen: ['orcs', 'undead'], armies: { orcs: { best: 15, won: 15, clears: 1, stars: {} } }, stash: [], opened: ['castle', 'undead'], duchessTaps: 9, duchessLucky: true, duchessHay: true, eidolons: { horn: 0, bound, chosen: bound.at(-1), confirmed: true },
  };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DPR ?? 1), hasTouch: true, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fault('page error', e.message));
  await page.addInitScript(([m, hat]) => {
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, duchessHat: hat }));
  }, [{ ...m, ...settled(m) }, hat]);
  await page.goto(`http://localhost:${srv.address().port}/${query}`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  return { ctx, page };
}
const gotIt = (page) => page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Skip tutorial)$/.test(x.textContent?.trim() ?? ''))?.click());
const shot = async (page, name) => {
  await gotIt(page);
  await page.waitForTimeout(250);
  await snap(page, name);
};
const snap = (page, name) => page.screenshot({ path: `${OUT}/${name}-${W}.png` });
async function camp(n, hat) {
  const { ctx, page } = await open(SIX.slice(0, n), '?seventh=1', hat);
  if (n >= 2) await page.waitForFunction(() => !!window.__game.meta.duchessLook, null, { timeout: 20000 }).catch(() => fault('no line for the look at', n));
  else await page.waitForTimeout(2500);
  await page.waitForTimeout(300);
  await shot(page, `camp-${n}`);
  if (n === 6) {
    // (tapped: she comes nearer)
    const y = await page.evaluate(() => {
      const c = window.__game.home.camp;
      const box = c.canvas.getBoundingClientRect();
      const g = c.goatGround(c.camp);
      const x = box.left + c.goat.x * c.unit;
      const y = box.top + (g.y - 12) * c.unit;
      c.canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true }));
      c.canvas.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, bubbles: true }));
      c.canvas.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true }));
      return c.goat.mode;
    });
    if (y !== 'come') fault('a tap did not bring her nearer:', y);
    await page.waitForTimeout(1000);
    await shot(page, 'camp-tapped');
  }
  await ctx.close();
}
async function fight(page, stage) {
  await page.evaluate(([party, stage]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [party, stage]);
  await page.waitForTimeout(1200);
  await page.evaluate(() => (document.getElementById('bossCard')?.click(), document.getElementById('fight').click()));
  await page.waitForFunction(() => window.__game.b.phase === 'fight', null, { timeout: 20000 });
}
const step = async (name, fn) => (ONLY && !ONLY.includes(name)) || fn().catch((e) => fault(name, e.message.split('\n')[0]));
await Promise.all([
  step('camp', async () => { await camp(0, 'crown'); await camp(2, 'wizard'); }),
  step('camp', async () => { await camp(4, 'quiver'); await camp(6, 'none'); }),
  step('fight', async () => {
    const { ctx, page } = await open(SIX);
    await fight(page, 6);
    await page.waitForTimeout(1200);
    // (a hero hurt, the foes held off so the pictures are of her)
    const set = await page.evaluate(() => {
      const g = window.__game;
      for (const u of g.b.units) if (u.side === 'foe') { u.maxHp = u.hp = 1e7; u.atk = 1; }
      const h = g.b.units.find((u) => u.def === 'archer');
      h.hp = Math.round(h.maxHp * 0.25);
      const was = h.hp;
      g.goat.plan = { arrive: 0, stay: 60000 };
      g.goat.planAt = performance.now() - 4000;
      g.goat.wake();
      g.goat.tap();
      return { id: h.id, was, out: g.goat.out, done: g.meta.duchessLucky };
    });
    if (set.out !== 'mend') fault('she did not set out', JSON.stringify(set));
    await page.waitForFunction(() => window.__game.goat.errand?.arrived !== undefined, null, { timeout: 15000 }).catch(() => fault('she did not arrive'));
    await page.waitForTimeout(350);
    await shot(page, 'mend');
    await page.waitForFunction(() => !window.__game.goat.errand, null, { timeout: 15000 }).catch(() => fault('she did not go back'));
    const again = await page.evaluate(() => (window.__game.goat.tap(), window.__game.goat.out));
    if (again) fault('she went twice in one fight');
    // (a hero falls with no life left)
    await page.evaluate(() => {
      const b = window.__game.b;
      if (b.lives) b.lives.left = 0;
      const h = b.units.find((u) => u.def === 'wizard');
      h.hp = 0;
      h.alive = false;
      h.diedAt = b.t;
    });
    await page.waitForFunction(() => window.__game.goat.out === 'vigil' && window.__game.goat.errand.arrived !== undefined, null, { timeout: 20000 }).catch(() => fault('no vigil'));
    await page.waitForTimeout(400);
    await shot(page, 'vigil');
    await ctx.close();
  }),
  step('castle', async () => {
    const { ctx, page } = await open(SIX, '?seventh=1', 'crown');
    await page.evaluate(() => window.__game.home.show('castle'));
    await page.waitForFunction(() => window.__game.home.castle.map.goat && window.__game.home.castle.map.goatArt, null, { timeout: 20000 });
    await page.waitForTimeout(800);
    const got = await page.evaluate(() => {
      const m = window.__game.home.castle.map;
      const g = m.goat;
      g.mode = 'graze';
      const was = window.__game.meta.duchessTaps;
      const box = m.root.getBoundingClientRect();
      const x = (g.px - m.cam.x) * m.cam.s + m.vw / 2;
      const y = (g.py - 12 - m.cam.y) * m.cam.s + m.vh / 2;
      m.tap(x, y, box.left + x, box.top + y);
      return { mode: g.mode, more: window.__game.meta.duchessTaps - was };
    });
    if (got.mode !== 'come' || got.more !== 1) fault('the castle: a tap', JSON.stringify(got));
    await page.waitForTimeout(900);
    await shot(page, 'castle');
    await page.waitForFunction(() => window.__game.home.castle.map.goat.mode !== 'come', null, { timeout: 15000 }).catch(() => fault('the castle: she did not go back to her day'));
    await ctx.close();
  }),
  step('fan', async () => {
    // (the horn full: its fan of seven)
    const { ctx, page } = await open([...SIX, 'duchess']);
    await page.evaluate(() => (window.__game.meta.eidolons.horn = 1000));
    await fight(page, 6);
    await gotIt(page);
    await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelector('.ehFight').click());
    await page.waitForTimeout(900);
    const cut = await page.evaluate(() => {
      const n = [...document.querySelectorAll('.hfLayer.hfOpen .hfNode')].map((e) => ({ id: e.dataset.id, r: e.getBoundingClientRect() }));
      const over = n.flatMap((a, i) => n.slice(i + 1).filter((b) => Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1).map((b) => `${a.id}/${b.id}`));
      return { n: n.length, off: n.filter((a) => a.r.left < 0 || a.r.right > innerWidth || a.r.top < 0).map((a) => a.id), over };
    });
    if (cut.n !== 7 || cut.off.length || cut.over.length) fault('the fan', JSON.stringify(cut));
    await snap(page, 'fan');
    await ctx.close();
  }),
  step('beast', async () => {
    const { ctx, page } = await open(SIX, '?seventh=1&duchess=1');
    await fight(page, 6);
    await page.waitForTimeout(3500);
    if (!(await page.evaluate(() => window.__game.b.units.some((u) => u.def === 'duchess')))) fault('she did not come');
    await shot(page, 'beast');
    await ctx.close();
  }),
]);
await browser.close();
srv.close();
console.log(faults ? `${faults} FAULTS` : `no faults at ${W}x${H}`);
process.exit(faults ? 1 : 0);
