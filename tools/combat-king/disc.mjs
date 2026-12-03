// KING-DISC's look (docs/notes/combat-king-art.md): each ruler named, on the real page, at each size asked:
//   hover-<ruler>      the deploy: the king on its disc behind the heroes' rows (and a close crop)
//   march-<ruler>      a frame strip of the march after a wave won: the disc gliding after the party, shedding its trail
//   arrive-<ruler>     the next deploy: the disc settled behind the new line
// It checks the disc shows and moves with the party, sits behind the heroes (lower on the screen than each), and is clear of the fight's
// corners (the spell fan, the Horn and Advance); no page errors. RULERS=frost_witch,rose_duchess  SIZES=393  OUT=...  TAG=...
//
//   npm run web && node tools/combat-king/disc.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/combat-king-art';
const TAG = process.env.TAG ?? '';
const PORT = Number(process.env.PORT ?? 8174);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
const RULERS = (process.env.RULERS ?? 'frost_witch,ember_sovereign,rose_duchess').split(',');
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const ALL_RULERS = ['iron_stag', 'sun_viper', 'frost_witch', 'ash_empress', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress'];
const meta = () => ({ seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, king: { xp: 0, told: 1, converted: true, owned: ALL_RULERS, trees: {} } });
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #result, #waveNotes { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const name = (n, w) => `${OUT}/${TAG}${n}-${w}.png`;

/** The disc's place on the screen (client px: its top face's middle), and each hero's feet. */
const where = (page) => page.evaluate(() => {
  const g = window.__game;
  const k = g.kingField;
  const c = g.app.canvas.getBoundingClientRect();
  const s = c.width / g.app.renderer.screen.width;
  const f = k.feet();
  const p = k.root.parent ? k.root.parent.toGlobal(f) : f;
  const heroes = [...g.sprites.entries()].filter(([id]) => g.b.units.find((u) => u.id === id && u.side === 'hero' && u.alive)).map(([, sp]) => { const q = sp.root.getGlobalPosition(); return { x: c.left + q.x * s, y: c.top + q.y * s }; });
  return { disc: { x: c.left + p.x * s, y: c.top + p.y * s }, shown: k.root.visible && k.disc.visible, heroes, marching: g.chain.active };
});

/** `n` shots `gap` ms apart, each a square round the disc (it moves; the camera follows the party), so its trail shows. */
async function strip(page, w, h, n, gap) {
  const shots = [];
  for (let i = 0; i < n; i++) {
    const q = await where(page);
    const S = 220;
    const x = Math.max(0, Math.min(w - S, q.disc.x - S / 2));
    const y = Math.max(0, Math.min(h - S, q.disc.y - S * 0.62));
    shots.push(await page.screenshot({ clip: { x, y, width: S, height: S } }));
    await wait(page, gap);
  }
  return shots;
}

for (const [w, h] of SIZES)
  for (const ruler of RULERS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
    await page.goto(`http://localhost:${PORT}/?x=1`);
    await page.evaluate(([m, r]) => {
      localStorage.clear();
      localStorage.setItem('lotf-tips-off', '1');
    // (the two rulers sold in the Shop are owned by their entitlement: without it the game shows the default ruler)
    localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['ruler_ember', 'ruler_starlit'] }));
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler: r }));
      localStorage.setItem('legends.meta', JSON.stringify(m));
    }, [meta(), ruler]);
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
    await wait(page, 1200);
    await page.addStyleTag({ content: QUIET });
    await page.evaluate(async (party) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      await new Promise((res) => setTimeout(res, 600));
      g.autoArrange(true);
    }, PARTY);
    await wait(page, 2500);
    await page.screenshot({ path: name(`hover-${ruler}`, w) });
    const d = await where(page);
    await page.screenshot({ path: name(`hover-close-${ruler}`, w), clip: { x: Math.max(0, d.disc.x - 90), y: Math.max(0, d.disc.y - 150), width: 180, height: 200 } });
    check(d.shown, `${w} ${ruler}: the king stands on its disc`);
    // (behind the heroes' rows: the board may be turned, so "behind" is the near edge's side, not the screen's foot; what the eye needs is
    // that the king and its disc stand in front of no hero: no hero's feet inside their box)
    const clear = (q) => q.heroes.every((p) => Math.abs(p.x - q.disc.x) > 30 || p.y < q.disc.y - 110 || p.y > q.disc.y + 14);
    check(clear(d), `${w} ${ruler}: the king and its disc stand over no hero`);
    // (the fight's corners: none of the disc's box under the spell fan, the Horn or Advance)
    await page.evaluate(() => document.getElementById('fight').click());
    await wait(page, 900);
    const corners = await page.evaluate(() => ['#spellBtn', '#panel > .ehFight', '#tacticBtn'].map((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; }).filter(Boolean));
    const f = await where(page);
    const box = { l: f.disc.x - 40, r: f.disc.x + 40, t: f.disc.y - 110, b: f.disc.y + 14 };
    check(corners.every((c) => box.r < c.l || c.r < box.l || box.b < c.t || c.b < box.t), `${w} ${ruler}: the king and its disc are clear of the fan, the Horn and Advance`);
    // (the wave won: the march, filmed as it goes)
    await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') u.hp = 0; });
    await page.waitForFunction(() => window.__game.chain.active, null, { timeout: 20000 }).catch(() => {});
    const a = await where(page);
    if (process.env.DEBUG) for (let i = 0; i < 6; i++) { console.log('specks', await page.evaluate(() => { const k = window.__game.kingField; return [k.specks.length, Math.round(k.px), Math.round(k.py), k.trail.children.length, k.trail.worldVisible]; })); await wait(page, 200); }
    const shots = await strip(page, w, h, 8, 280);
    const z = await where(page);
    check(a.marching && a.shown, `${w} ${ruler}: the disc is shown on the march`);
    const sharp = await import('node:child_process');
    // (the strip: the eight shots side by side, a quarter size)
    const fs = await import('node:fs');
    const tmp = `${OUT}/.tmp-${ruler}-${w}`;
    fs.mkdirSync(tmp, { recursive: true });
    shots.forEach((b, i) => fs.writeFileSync(`${tmp}/${i}.png`, b));
    sharp.execFileSync('python3', ['-c', `
import glob
from PIL import Image
fs=sorted(glob.glob('${tmp}/*.png'), key=lambda p:int(p.rsplit('/',1)[1][:-4]))
ims=[Image.open(f) for f in fs]
w,h=ims[0].size
k=0.75
out=Image.new('RGB',(int(w*k)*len(ims),int(h*k)))
for i,im in enumerate(ims): out.paste(im.convert('RGB').resize((int(w*k),int(h*k))),(i*int(w*k),0))
out.quantize(256).save('${name(`march-${ruler}`, w)}', optimize=True)
`]);
    fs.rmSync(tmp, { recursive: true });
    await page.waitForFunction(() => !window.__game.chain.active && window.__game.b.phase === 'deploy', null, { timeout: 30000 }).catch(() => {});
    await wait(page, 1500);
    const e = await where(page);
    const moved = Math.hypot(e.disc.x - d.disc.x, e.disc.y - d.disc.y);
    check(a.disc && z.disc && Math.hypot(z.disc.x - a.disc.x, z.disc.y - a.disc.y) > 4, `${w} ${ruler}: it glides with the party (${Math.round(Math.hypot(z.disc.x - a.disc.x, z.disc.y - a.disc.y))} px over the strip)`);
    check(e.shown && clear(e), `${w} ${ruler}: at the next deploy it stands behind the new line, over no hero (moved ${Math.round(moved)} px on the screen)`);
    await page.screenshot({ path: name(`arrive-${ruler}`, w) });
    await ctx.close();
  }
await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
