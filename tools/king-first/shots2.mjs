// KING-FIRST 2 shots and checks (docs/notes/king-first-2.md). For each upright size:
//   ledger-<w>   the Spells page's ledger: "King level N · into / need XP",
//   levelup-<w>  a real wave won by a save one XP short of level 3: the level-up's toast ("King level 3 · a skill point earned").
// Exits 1 on a failed check.
//
//   npm run web && node tools/king-first/shots2.mjs          (SIZES=393 for one size)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-2';
const PORT = 8172;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }';
// (33 to level 2, 76 more to level 3: 108 is one short)
const META = (xp) => ({ seed: 7, crowns: 500, stones: 0, unlocked: PARTY, party: PARTY, chapel: true, castle: {}, xp: {}, armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } },
  featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 1, slotsTold: 4, king: { xp, told: xp >= 33 ? 2 : 1 },
  spellbook: { owned: ['heal', 'meteor', 'haste', 'shieldBash', 'shield'], equipped: ['shieldBash', 'shield'], open: 'heal', school: 'iron_stag', slots: 4 } });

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
  }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 3, ruler: 'iron_stag', rulerPicked: true }, 'legends.meta': meta });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

for (const [w, h] of SIZES) {
  let s = await open(w, h, META(640));
  await s.page.evaluate(() => window.__game.home.show('spells'));
  await s.page.waitForTimeout(900);
  const line = await s.page.evaluate(() => document.querySelector('.lbKing')?.textContent ?? '');
  check(/^King level 5 · \d+ \/ \d+ XP$/.test(line), `ledger-${w}: "${line}"`);
  const fits = await s.page.evaluate(() => { const e = document.querySelector('.lbLedger'); return e.scrollWidth <= e.clientWidth + 1; });
  check(fits, `ledger-${w}: the ledger's words fit`);
  await s.page.screenshot({ path: `${OUT}/ledger-${w}.png` });
  await s.ctx.close();

  s = await open(w, h, META(108));
  await s.page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
  }, PARTY);
  await s.page.evaluate(() => document.getElementById('fight').click());
  await s.page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Got it$/.test(b.textContent.trim()) && b.offsetParent)?.click());
  let told = false;
  for (let i = 0; i < 90 && !told; i++) {
    await s.page.waitForTimeout(1000);
    told = await s.page.evaluate(() => /King level 3 · a skill point earned/.test(document.body.textContent));
  }
  check(told, `levelup-${w}: the level-up is told after the wave`);
  const xp = await s.page.evaluate(() => window.__game.meta.king.xp);
  check(xp > 108, `levelup-${w}: the wave paid the king (${xp} XP)`);
  await s.page.screenshot({ path: `${OUT}/levelup-${w}.png` });
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
