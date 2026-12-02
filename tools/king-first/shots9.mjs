// KING-FIRST 9 shots and checks (docs/notes/king-first-9.md), the spell passives. For each upright size:
//   node-<w>     the King page, Shield Bash tapped: its node a card over the tree (KING-FIRST 10, the owner's rule: no scrolling),
//                its three passives side by side, two open, the third with what it still asks; nothing scrolls, the card stands whole;
//                KING-FIRST 10: its numbers on the card, with what a Rank up makes of them ("Blow 62 → 68 ▲"), and Rally at its top
//                rank showing "Max rank";
//   chosen-<w>   the second chosen (saved), the page still no wider than the phone; the card closed by a tap outside it and by Close,
//   fight-<w>    a fight carrying the chosen passive.
//   node tools/king-first/shots9.mjs   (ROOT=out/web, OUT=docs/samples/king-first-9)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-9';
const PORT = 8182;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }';
// (king level 12: 3,744 XP or so; the curve's total to 12 is 5,000 at most)
const META = (o = {}) => ({ seed: 7, crowns: 2000, stones: 0, unlocked: PARTY, party: PARTY, chapel: true, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 5, stable: 0, library: 0 }, xp: {},
  armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 1, slotsTold: 4,
  king: { xp: 5200, told: 12, converted: true, pcasts: true, casts: { shieldBash: 130, shield: 30, rally: 4 }, trees: { iron_stag: { nodes: { shieldBash: { r: 3 }, shield: { r: 2, e: true, p: 1 }, rally: { r: 5 } }, passives: {}, slots: ['shieldBash', 'shield', 'rally'] } } }, lecternGone: true,
  spellbook: { owned: ['heal', 'meteor', 'haste', 'shieldBash', 'shield'], equipped: ['shieldBash', 'shield'], open: 'heal', school: 'iron_stag', slots: 4 }, ...o });

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

async function open(w, h, meta) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((items) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 1, ruler: 'iron_stag', rulerPicked: true }, 'legends.meta': meta });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}
const kingPage = async (page) => {
  await page.evaluate(() => window.__game.home.show('spells'));
  await page.waitForTimeout(900);
};

for (const [w, h] of SIZES) {
  let s = await open(w, h, META());
  await kingPage(s.page);
  await s.page.evaluate(() => document.querySelector('.kgNode[data-spell="shieldBash"]').click());
  await s.page.waitForTimeout(300);
  const node = await s.page.evaluate(() => [...document.querySelectorAll('.kgPass')].map((b) => ({ name: b.querySelector('.kgPassName')?.textContent, state: b.querySelector('.kgPassState')?.textContent, shut: b.disabled, on: b.classList.contains('kgPassOn') })));
  check(node.length === 3 && node[0].name === 'Shield Charge' && node[2].name === 'Ricochet Shield', `node-${w}: the three passives (${node.map((n) => n.name).join(', ')})`);
  check(!node[0].shut && !node[1].shut && node[2].shut && node[2].state === 'King level 11 · 130/240 casts', `node-${w}: two open, the third shut: ${node[2].state}`);
  const stats = await s.page.evaluate(() => [...document.querySelectorAll('#kgNodeCard .kgStat')].map((e) => e.textContent.trim()));
  const head = await s.page.evaluate(() => document.querySelector('#kgNodeCard .kgStatHead')?.textContent);
  // (the ▲ is drawn as the painted chevron, ART-SWEEP: a picture, not a letter)
  const ups = await s.page.evaluate(() => document.querySelectorAll('#kgNodeCard .kgStatNext img').length);
  check(ups === 2, `node-${w}: the numbers that change marked with their chevrons (${ups})`);
  const better = await s.page.evaluate(() => [...document.querySelectorAll('#kgNodeCard .kgStatNext img')].every((i) => /up/.test(i.getAttribute('src') ?? '')));
  check(better, `node-${w}: both marked better (the blow up, the cooldown shorter): the green chevron`);
  check(stats.includes('Blow 62 → 68') && stats.includes('Stun 0.5s') && stats.some((t) => t.startsWith('Cooldown 4.4s → 4.1s')) && head === 'Rank up · rank 3 → 4', `node-${w}: its numbers, current → next: ${stats.join(' · ')} (${head})`);
  const fit = await s.page.evaluate(() => {
    const card = document.querySelector('#kgNodeCard .om');
    const body = document.querySelector('#kgNodeCard .omBody');
    const wrap = document.querySelector('.lbWrap');
    const r = card?.getBoundingClientRect();
    return { open: !!card, body: body ? body.scrollHeight - body.clientHeight : -1, top: r?.top ?? -1, bottom: r ? innerHeight - r.bottom : -1, page: wrap ? wrap.scrollTop : 0, up: wrap ? wrap.scrollHeight - wrap.clientHeight : 0 };
  });
  check(fit.open && fit.body <= 1 && fit.top >= 0 && fit.bottom >= 0, `node-${w}: the node a card over the tree, standing whole with nothing scrolling (body ${fit.body}px over, ${Math.round(fit.top)}px / ${Math.round(fit.bottom)}px clear)`);
  check(fit.page === 0 && fit.up <= 1, `node-${w}: the page under it unscrolled and still fitting (${fit.up}px over)`);
  await s.page.screenshot({ path: `${OUT}/node-${w}.png` });
  // (Rally at its top rank: "Max rank", nothing next; then back to Shield Bash)
  await s.page.evaluate(() => document.querySelector('.kgNode[data-spell="rally"]').click());
  await s.page.waitForTimeout(300);
  const top = await s.page.evaluate(() => ({ head: document.querySelector('#kgNodeCard .kgStatHead')?.textContent, next: document.querySelectorAll('#kgNodeCard .kgStatNext').length, body: (() => { const b = document.querySelector('#kgNodeCard .omBody'); return b ? b.scrollHeight - b.clientHeight : -1; })() }));
  check(top.head === 'Max rank' && top.next === 0 && top.body <= 1, `node-${w}: Rally at rank 5 says Max rank, nothing next, nothing scrolling`);
  await s.page.screenshot({ path: `${OUT}/max-${w}.png` });
  await s.page.evaluate(() => document.querySelector('.kgNode[data-spell="shieldBash"]').click());
  await s.page.waitForTimeout(300);
  await s.page.evaluate(() => document.querySelector('.kgPass[data-n="2"]').click());
  await s.page.waitForTimeout(300);
  const chosen = await s.page.evaluate(() => ({ on: document.querySelector('.kgPass.kgPassOn')?.dataset.n, saved: JSON.parse(localStorage.getItem('legends.meta')).king.trees.iron_stag.nodes.shieldBash.p, wide: document.documentElement.scrollWidth > innerWidth }));
  check(chosen.on === '2' && chosen.saved === 2 && !chosen.wide, `chosen-${w}: Bash and Hold chosen and saved (${chosen.saved}), nothing wider than the phone`);
  await s.page.screenshot({ path: `${OUT}/chosen-${w}.png` });
  // (a tap on the chosen one sets it aside; choose it again for the fight)
  await s.page.evaluate(() => document.querySelector('.kgPass[data-n="2"]').click());
  await s.page.waitForTimeout(200);
  const none = await s.page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).king.trees.iron_stag.nodes.shieldBash.p);
  check(none === undefined, `chosen-${w}: a tap on the chosen one sets it aside`);
  await s.page.evaluate(() => document.querySelector('.kgPass[data-n="2"]').click());
  await s.page.waitForTimeout(200);
  // (closed by a tap outside it, then opened again and closed by its Close)
  await s.page.mouse.click(6, Math.round(h * 0.5));
  await s.page.waitForTimeout(300);
  const outside = await s.page.evaluate(() => !document.getElementById('kgNodeCard'));
  await s.page.evaluate(() => document.querySelector('.kgNode[data-spell="shieldBash"]').click());
  await s.page.waitForTimeout(300);
  const again = await s.page.evaluate(() => !!document.getElementById('kgNodeCard'));
  await s.page.evaluate(() => document.querySelector('#kgNodeCard .omBack')?.click());
  await s.page.waitForTimeout(300);
  const closed = await s.page.evaluate(() => !document.getElementById('kgNodeCard'));
  check(outside && again && closed, `chosen-${w}: closed by a tap outside (${outside}) and by Close (${closed})`);
  await s.ctx.close();

  s = await open(w, h, META({ king: { xp: 5200, told: 12, converted: true, pcasts: true, casts: { shieldBash: 130, shield: 30 }, trees: { iron_stag: { nodes: { shieldBash: { r: 3, p: 2 }, shield: { r: 2, e: true, p: 1 }, rally: { r: 1 } }, passives: {}, slots: ['shieldBash', 'shield', 'rally'] } } } }));
  await s.page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
  }, PARTY);
  await s.page.evaluate(() => document.getElementById('fight').click());
  await s.page.waitForTimeout(1200);
  const fight = await s.page.evaluate(() => window.__game.b.spells.kingFx?.pass);
  check(fight?.shieldBash === 2 && fight?.shield === 1, `fight-${w}: the fight carries the chosen passives (${JSON.stringify(fight)})`);
  await s.page.screenshot({ path: `${OUT}/fight-${w}.png` });
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
