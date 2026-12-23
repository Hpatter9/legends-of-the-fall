// DECREES-GONE (docs/notes/decrees-gone.md): the screens that had a Decree, without one, at the three upright phones; and a save written by an older build
// in the middle of a fight, its Decree armed and full, read by this one.
//   npm run web && node tools/decrees-gone/shots.mjs [--old <an older out/web, with the Decrees>]
import { mkdirSync } from 'node:fs';
import { serve, openGame, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const OLD = process.argv.includes('--old') ? process.argv[process.argv.indexOf('--old') + 1] : '';
const OUT = 'docs/samples/decrees-gone';
mkdirSync(OUT, { recursive: true });
const up = async (root) => { const s = serve(root); await new Promise((r) => s.once('listening', r)); return s; };
const server = await up('out/web');
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const said = (page) => page.evaluate(() => (document.body.innerText.match(/.{0,30}decree.{0,30}/i) ?? [])[0] ?? null);
const reliquary = { ranks: { heraldHorn: 2, firstCrown: 1, squireSignet: 2 }, shards: {}, set: ['firstCrown', 'heraldHorn', 'squireSignet'], pulls: 4, draws: 4, seen: { heraldHorn: 2, firstCrown: 1, squireSignet: 2 } };
const saveOf = (o = {}) => { const m = { ...midSave(), reliquary }; const s = { ...m, ...settled(m) }; return { ...s, ...o, castle: { ...s.castle, ...(o.castle ?? {}) } }; };
/** A run at wave 3, its party hired and placed, its fight begun. */
const begin = (page) => page.evaluate(async () => {
  const g = window.__game;
  const run = JSON.parse(JSON.stringify(g.run));
  Object.assign(run, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 60, event: undefined, duel: undefined, area: undefined, nemesis: undefined, castle: { ...g.meta.castle }, roster: g.meta.party.slice(0, 5).map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200, keptRelics: [{ id: 'firstCrown', rank: 1 }, { id: 'heraldHorn', rank: 2 }] });
  run.runes ??= { bag: [], worn: {}, next: 1 };
  document.getElementById('home').hidden = true;
  g.startRun(run);
  g.endIntro?.();
  const until = async (f) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 200)); };
  await until(() => g.b.phase === 'deploy' && !g.homeUp);
  g.autoArrange(true);
  await new Promise((r) => setTimeout(r, 800));
  document.getElementById('fight').click();
  await until(() => g.b.phase === 'fight' && g.b.t > 300);
  for (const u of g.b.units) if (u.side === 'foe') { u.maxHp *= 40; u.hp = u.maxHp; }
  return g.b.phase;
});

for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, quality: 85 });
  for (const tower of [true, false]) {
    const { context, page, errors } = await openGame(browser, server.address().port, { width: w, height: h, scale: 2, save: saveOf(tower ? {} : { castle: { mageTower: 0 } }) });
    await page.addStyleTag({ content: '.toast, #quip { display: none !important; }' });
    await page.waitForTimeout(800);
    if (tower) {
      await page.evaluate(() => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()); window.__game.home.show('spells'); });
      await page.waitForTimeout(1200);
      check(!(await said(page)) && !(await page.locator('.kgDecree').count()), `${w}: the King page tells no Decree`);
      await shot(page, 'king');
      await page.evaluate(() => { document.getElementById('hmGear')?.click(); });
      await page.waitForTimeout(700);
      await page.getByText('Ruler and Duchess').first().click();
      await page.waitForTimeout(700);
      check(!(await said(page)), `${w}: nor Settings' ruler page (${await said(page)})`);
      await shot(page, 'ruler');
      for (let i = 0; i < 3 && (await page.evaluate(() => !document.getElementById('settings').hidden)); i++) { await page.evaluate(() => document.getElementById('settingsClose').click()); await page.waitForTimeout(500); }
    }
    check((await begin(page)) === 'fight', `${w}: a fight begins`);
    await page.waitForTimeout(1200);
    const st = await page.evaluate(() => ({ hidden: document.getElementById('spellFan').hidden, nodes: document.querySelectorAll('.sfNodes .sfNode').length, spells: window.__game.b.spells }));
    check(!('decree' in st.spells), `${w}: no Decree on the fight`);
    if (!tower) check(st.hidden && !st.nodes, `${w}: no spell button before the Mage Tower stands`);
    else {
      check(!st.hidden && st.nodes >= 1 && st.nodes <= 4, `${w}: ${st.nodes} spells round the book`);
      await shot(page, 'fight');
      await page.evaluate(() => window.__game.fan.show());
      await page.waitForTimeout(700);
      const costs = await page.evaluate(() => [...document.querySelectorAll('.sfNodes .sfCost')].map((e) => e.textContent));
      console.log(`     costs under the Crown: ${costs.join(', ')}`);
      const seen = await page.evaluate(() => [...document.querySelectorAll('.sfNodes .sfNode')].every((n) => { const r = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
      check(seen, `${w}: every spell of the open fan is seen and can be tapped`);
      await shot(page, 'fan');
      await page.evaluate(() => window.__game.fan.close());
    }
    check(!(await said(page)), `${w}: nothing in the fight names it (${await said(page)})`);
    if (!tower) await shot(page, 'fight-no-tower');
    for (const e of errors) check(false, `${w}: ${e}`);
    await context.close();
  }
}
if (OLD) {
  const old = await up(OLD);
  const a = await openGame(browser, old.address().port, { width: 393, height: 852, save: saveOf({ tutorials: [...settled({}).tutorials, 'decree'] }) });
  await a.page.waitForTimeout(800);
  await begin(a.page);
  const armed = await a.page.evaluate(() => { const g = window.__game; g.b.spells.decree.fill = 8; window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('visibilitychange')); return { decree: g.b.spells.decree, crowns: g.meta.crowns, stage: g.run.stage }; });
  const kept = await a.page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  check(!!armed.decree && !!kept['legends.run'], `the old build's fight had its Decree armed and full (${JSON.stringify(armed)}), its run saved`);
  await a.context.close();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((kept) => { if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); localStorage.clear(); for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v); }, kept);
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const got = await page.evaluate(() => ({ crowns: window.__game.meta.crowns, ranks: window.__game.meta.reliquary.ranks, saved: JSON.parse(localStorage.getItem('legends.run')).stage, damaged: Object.keys(localStorage).filter((k) => /unreadable/.test(k)) }));
  check(got.crowns === armed.crowns && got.saved === armed.stage && got.ranks.firstCrown === 1 && !got.damaged.length, `read by this build whole: ${JSON.stringify(got)}`);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Continue/.test(b.textContent.trim()) && b.getClientRects().length)?.click());
  await page.waitForTimeout(4000);
  const on = await page.evaluate(() => ({ phase: window.__game.b.phase, stage: window.__game.run.stage, home: window.__game.homeUp }));
  check(on.stage === armed.stage && !on.home, `and its run goes on: ${JSON.stringify(on)}`);
  for (const e of errors) check(false, e);
  await ctx.close();
  old.close();
}
await browser.close(); server.close();
console.log(bad ? `${bad} faults` : 'no faults');
process.exit(bad ? 1 : 0);
