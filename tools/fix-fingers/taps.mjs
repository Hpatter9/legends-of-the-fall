// FIX-FINGERS (docs/notes/fix-fingers.md): no meant tap is ever dropped. The page counts a finger's tap and its bounce as one click
// (`src/tapGuard.ts`), which changes how every tap is read; this proves on the built game that it eats bounces and nothing else.
//   1. on two buttons side by side laid over the page, a long run of meant taps of every kind (quick ones, neighbours, two thumbs, long
//      presses, a drag that ends where it began, a mouse, Enter, a click with no touch before it): every one must arrive; then bounces:
//      each must make one click;
//   2. on the game itself: a pager's arrow tapped fast, one merge after another, a spell's node then a tile, a tap as a card closes.
//
//   npm run web && node tools/fix-fingers/taps.mjs [--size 360]      (ROOT=<folder> for another build)
import { serve, launch, phone, rng, SAVES } from './lib.mjs';
import { ready } from '../fix-saves/lib.mjs';

const W = Number(process.argv[process.argv.indexOf('--size') + 1]) || 360;
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
let bad = 0;
const say = (ok, name, why = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${why ? `: ${why}` : ''}`); };

/** Touches with the finger's own times, sent without waiting on the page: [ms, type, points]. */
async function play(p, steps) {
  const t0 = Date.now() / 1000;
  const from = Date.now();
  await Promise.all(steps.map(async ([ms, type, pts]) => {
    // (sent at its own time, never held back by a page that is slow to answer)
    const wait = from + ms - Date.now();
    if (wait > 0) await new Promise((ok) => setTimeout(ok, wait));
    await p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: q.id ?? i, radiusX: 8, radiusY: 8, force: 1 })), timestamp: t0 + ms / 1000 }).catch(() => {});
  }));
}
const tap = (at, ms, long = 40) => [[ms, 'touchStart', [at]], [ms + long, 'touchEnd', []]];

async function buttons() {
  const p = await phone(browser, base, { w: W, h: 780, save: SAVES.rich() });
  await p.page.goto(base);
  await ready(p.page);
  await p.page.evaluate(() => {
    const d = document.createElement('div');
    d.id = 'tapPad';
    d.style.cssText = 'position:fixed;left:40px;top:300px;z-index:9999;display:flex;touch-action:manipulation';
    window.__n = { a: 0, b: 0 };
    for (const k of ['a', 'b']) {
      const b = document.createElement('button');
      b.id = `pad-${k}`;
      b.style.cssText = 'width:60px;height:60px;margin:0;padding:0;border:0;min-width:0';
      b.textContent = k;
      b.addEventListener('click', () => window.__n[k]++);
      d.append(b);
    }
    document.body.append(d);
  });
  const a = { x: 70, y: 330 }, b = { x: 130, y: 330 };
  const al = { x: 96, y: 330 }, bl = { x: 105, y: 330 };
  const count = () => p.page.evaluate(() => ({ n: { ...window.__n }, eaten: window.__tapGuard?.eaten.length ?? 0, raw: window.__raw.length }));
  let meant = 0;
  let dropped = 0;
  const expect = async (name, na, nb, go) => {
    const w = await count();
    await go();
    // (until the page has caught up, however busy)
    await p.page.waitForFunction(([x, y]) => window.__n.a >= x && window.__n.b >= y, [w.n.a + na, w.n.b + nb], { timeout: 6000 }).catch(() => {});
    await p.wait(350);
    const c = await count();
    const got = [c.n.a - w.n.a, c.n.b - w.n.b];
    const raw = c.raw - w.raw;
    if (!name.startsWith('bounce')) { meant += na + nb; dropped += Math.max(0, na + nb - got[0] - got[1]); }
    // (between two buttons the browser itself says which one a finger near the line meant: only the sum is the game's)
    say(name.includes('either side') ? got[0] + got[1] === na + nb : got[0] === na && got[1] === nb, name, `${got[0]} + ${got[1]} clicks of ${na} + ${nb} meant (the browser made ${raw}), ${c.eaten - w.eaten} eaten`);
  };
  const r = rng(11);
  const series = (n, next) => { const s = []; let t = 0; const c = [0, 0]; for (let i = 0; i < n; i++) { const [at, gap, long] = next(i); s.push(...tap(at, t, long)); t += long + gap; c[at.x > 100 ? 1 : 0]++; } return { s, c }; };
  // (one button as fast as thumbs go: 80 to 200 ms off the glass, 25 to 70 ms on it)
  const fast = series(60, () => [a, 80 + r.int(120), 25 + r.int(45)]);
  await expect('quick taps on one button', ...fast.c, () => play(p, fast.s));
  const swap = series(60, (i) => [i % 2 ? b : a, 10 + r.int(60), 25 + r.int(45)]);
  await expect('quick taps, two buttons in turn', ...swap.c, () => play(p, swap.s));
  const near = series(40, (i) => [i % 2 ? bl : al, 10 + r.int(60), 25 + r.int(45)]);
  await expect('quick taps either side of the line between two buttons', ...near.c, () => play(p, near.s));
  await expect('a long press', 1, 0, () => play(p, tap(a, 0, 420)));
  await expect('a tap that slips a little and comes back', 1, 0, () => play(p, [[0, 'touchStart', [a]], [30, 'touchMove', [{ x: a.x + 4, y: a.y }]], [60, 'touchMove', [a]], [90, 'touchEnd', []]]));
  // (a drag off and back makes no click in the browser itself: what matters is that the next tap still counts)
  await expect('a drag that ends where it began, then a tap', 1, 0, async () => {
    const w = (await count()).n.a;
    await play(p, [[0, 'touchStart', [a]], ...[1, 2, 3, 4, 5].map((i) => [i * 25, 'touchMove', [{ x: a.x + 60 * Math.sin((i * Math.PI) / 5), y: a.y + 40 * Math.sin((i * Math.PI) / 5) }]]), [170, 'touchEnd', []]]);
    await p.wait(500);
    const own = (await count()).n.a - w;
    await p.page.evaluate((own) => { window.__n.a -= own; }, own);
    console.log(`  (the drag itself: ${own} clicks)`);
    await p.wait(1000);
    await play(p, tap(a, 0));
  });
  // (two thumbs: the second lands while the first is still down. The browser itself may make no click of either; the next tap must count)
  await expect('two thumbs at once, then a tap', 1, 0, async () => {
    const w = (await count()).n;
    await play(p, [[0, 'touchStart', [{ ...a, id: 0 }]], [15, 'touchStart', [{ ...a, id: 0 }, { ...b, id: 1 }]], [60, 'touchEnd', [{ ...b, id: 1 }]], [75, 'touchEnd', []]]);
    await p.wait(500);
    const g = (await count()).n;
    console.log(`  (two thumbs at once: ${g.a - w.a} + ${g.b - w.b} clicks, as the browser makes them)`);
    await p.page.evaluate(([x, y]) => { window.__n.a = x; window.__n.b = y; }, [w.a, w.b]);
    await play(p, tap(a, 0));
  });
  await expect('a mouse clicked twice at once', 2, 0, async () => { await p.page.mouse.move(a.x, a.y); for (let i = 0; i < 2; i++) { await p.page.mouse.down(); await p.page.mouse.up(); } });
  await expect('Enter pressed three times', 3, 0, async () => { await p.page.focus('#pad-a'); for (let i = 0; i < 3; i++) await p.page.keyboard.press('Enter'); });
  await expect('a screen reader’s clicks, no touch before them, straight after a bounce', 4, 0, async () => {
    await p.fingers.double(a, 20);
    await p.wait(60);
    await p.page.evaluate(() => { const b = document.getElementById('pad-a'); for (let i = 0; i < 3; i++) b.click(); });
  });
  const nB = 30;
  await expect('bounces: thirty stuttering taps', nB, 0, async () => {
    const s = [];
    for (let i = 0; i < nB; i++) { const g = 5 + r.int(50); s.push(...tap(a, i * 400, 15), ...tap({ x: a.x + r.int(5), y: a.y }, i * 400 + 15 + g, 15)); }
    await play(p, s);
  });
  console.log(`meant taps on the pad: ${meant}, dropped: ${dropped}`);
  await p.context.close();
}

async function game() {
  const p = await phone(browser, base, { w: W, h: 780, save: SAVES.rich() });
  await p.page.goto(base);
  await ready(p.page);
  const at = (sel) => p.page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0 && !x.disabled); const r = e?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  // (a card closed, and the thing beneath it tapped as it goes)
  await p.page.evaluate(() => window.__game.home.hooks.onDaily && window.__game.home.go(window.__game.home.hooks.onDaily));
  await p.page.waitForSelector('#dailyCard .omBack', { timeout: 15000 });
  await p.wait(900);
  await p.page.evaluate(() => { window.__clicks = []; addEventListener('click', (e) => window.__clicks.push(e.target.id || String(e.target.className).slice(0, 30)), true); });
  const close = await at('#dailyCard .omBack');
  const gear = { x: W - 32, y: 56 };
  await play(p, [...tap(close, 0), ...tap(gear, 110)]);
  await p.wait(1500);
  const c1 = await p.page.evaluate(() => ({ clicks: window.__clicks, eaten: window.__tapGuard.eaten.length, card: !!document.querySelector('#dailyCard') }));
  say(c1.clicks.length === 2 && !c1.eaten && !c1.card, 'a tap on the page as a card closes', JSON.stringify(c1));
  // (a run with two pairs to merge: each badge tapped, one after the other)
  await p.page.evaluate(() => { document.querySelector('#settingsClose')?.click(); const g = window.__game; const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 1001, mode: { kind: 'army', army: 'orcs' }, stage: 1, gold: 900 }); g.home.go(() => g.startRun(r)); });
  await p.wait(1500);
  await p.page.evaluate(() => { for (let i = 0; i < 4; i++) document.getElementById('summon').click(); const g = window.__game; const ks = ['knight', 'knight', 'wizard', 'wizard']; g.run.roster.forEach((h, i) => { h.kind = ks[i] ?? h.kind; h.grade = 1; }); g.refresh(); });
  for (let i = 0; i < 4 && (await at('#tip')); i++) { await p.fingers.back(); await p.wait(500); }
  await p.wait(500);
  const n = () => p.page.evaluate(() => ({ n: window.__game.run.roster.length, eaten: window.__tapGuard.eaten.length }));
  const w = await n();
  await p.page.evaluate(() => { window.__clicks = []; });
  // (a hero of each pair, by its badge; the second tapped while the first pair's thread of gold still runs)
  const ids = await p.page.evaluate(() => { const r = window.__game.run.roster; return [r[0].id, r[2].id]; });
  const spots = [];
  for (const id of ids) spots.push(await p.page.evaluate((id) => { const e = document.querySelector(`#bench .card[data-id="${id}"] .mbStar`) ?? document.querySelector(`#bench .card[data-id="${id}"]`); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id));
  await play(p, [...tap(spots[0], 0), ...tap(spots[1], 160)]);
  await p.page.waitForFunction((k) => window.__game.run.roster.length <= k, w.n - 2, { timeout: 8000 }).catch(() => {});
  const m = await n();
  say(m.eaten === w.eaten && m.n === w.n - 2, 'one merge after another', `${w.n} heroes to ${m.n}, ${m.eaten - w.eaten} eaten`);
  // (the spell fan: its button, a node, then a tile near it, a fifth of a second apart)
  await p.page.evaluate(() => { window.__game.autoArrange(true); document.getElementById('fight').click(); });
  await p.page.waitForFunction(() => window.__game.b.phase === 'fight' && window.__game.b.t > 0, null, { timeout: 60000 });
  await p.page.evaluate(() => { const b = window.__game.b; b.spells.mana = 50; for (const u of b.units) if (u.side === 'foe') u.hp = u.maxHp = 1e6; });
  const mid = (sel) => p.page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const casts = () => p.page.evaluate(() => (window.__game.b.log ?? []).filter((x) => x.kind === 'spell').length);
  const foe = () => p.page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.side === 'foe' && x.alive); const b = g.sprites.get(u.id).root.getBounds(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height * 0.8) }; });
  const e0 = (await n()).eaten;
  // (the free first spell taken in hand by its node, then cast by a tap on the board: patiently, then as fast as a thumb goes)
  const cast = async (gap) => {
    await p.page.waitForFunction(() => { const x = document.querySelector('.sfNode[data-id="shieldBash"]'); return x && !x.classList.contains('dim') && !(parseFloat(x.style.getPropertyValue('--cd')) > 0); }, null, { timeout: 60000 }).catch(() => {});
    if (!(await p.page.evaluate(() => window.__game.fan.open))) { await p.fingers.tap(await mid('#spellBtn')); await p.page.waitForFunction(() => window.__game.fan.open, null, { timeout: 8000 }).catch(() => {}); await p.wait(1200); }
    const k = await casts();
    const [node, tile] = [await mid('.sfNode[data-id="shieldBash"]'), await foe()];
    // (patiently: the foe is looked for again before the tap, as it walks on)
    if (gap > 500) { await play(p, tap(node, 0)); await p.wait(gap); await play(p, tap(await foe(), 0)); } else await play(p, [...tap(node, 0), ...tap(tile, gap)]);
    await p.page.waitForFunction((k) => (window.__game.b.log ?? []).filter((x) => x.kind === 'spell').length > k, k, { timeout: 8000 }).catch(() => {});
    return (await casts()) - k;
  };
  const slow = await cast(1000);
  const fast = await cast(150);
  say(slow === 1 && fast === 1 && (await n()).eaten === e0, 'a spell’s node, then a tile', `${slow} cast patiently, ${fast} at 150 ms apart; ${(await n()).eaten - e0} eaten`);
  // (the party's hero list: its pager tapped three times, fast)
  await p.page.evaluate(() => { const g = window.__game; g.home.open(); g.home.go(g.home.hooks.onParty); });
  await p.wait(1800);
  const next = await p.page.evaluate(() => { const e = [...document.querySelectorAll('#party button')].find((x) => /next|›|▶/i.test(`${x.getAttribute('aria-label') ?? ''}${x.textContent}`) && !x.disabled && x.getBoundingClientRect().width > 0); const r = e?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (!next) console.log('  not covered: the party’s pager (one page of heroes on this save)');
  else {
    await p.page.evaluate(() => { window.__clicks = []; });
    const e1 = (await n()).eaten;
    await play(p, [...tap(next, 0), ...tap(next, 130), ...tap(next, 260)]);
    await p.wait(1200);
    const k = await p.page.evaluate(() => window.__clicks.length);
    say(k === 3 && (await n()).eaten === e1, 'a pager’s arrow tapped fast', `${k} clicks of 3`);
  }
  await p.context.close();
}
await Promise.all([buttons(), game()].map((x) => x.catch((e) => say(false, 'the tool', String(e).split('\n')[0]))));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
