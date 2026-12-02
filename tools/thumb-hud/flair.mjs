// MERGE-FLAIR's photographs and check (docs/notes/thumb-hud.md): for one hero of each family of `mergeFlairRules.ts`, a real merge on the
// board (a fielded hero and its copy on the bench, merged by the page's own `mergeHeroes`), filmed in five frames through its reaction.
// Checks the reaction starts (its pose on the sprite, the strip drawn) and is over within about a second and a half, with no page error.
// Writes docs/samples/thumb-hud/flair-<family>.png (one strip each) and flair-all.png (every family).
//
//   npm run web && node tools/thumb-hud/flair.mjs          (FAMILIES=robot,warrior for some)
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const OUT = 'docs/samples/thumb-hud';
const PORT = 8148;
mkdirSync(OUT, { recursive: true });
mkdirSync('out/shots/flair', { recursive: true });
const KINDS = {
  robot: 'rifleBot', warrior: 'knight', brawler: 'barbarian', mage: 'wizard', archer: 'archer', gunner: 'gunslinger', undead: 'shambler',
  beast: 'werewolf', holy: 'cleric', ninja: 'kunoichi', nature: 'druid', blood: 'vampireLord', storm: 'lightningMage', bard: 'wolfBard',
  sea: 'kraken', star: 'sage', dragon: 'dragoon', stone: 'juggernaut', dark: 'tyrant',
};
const ONLY = process.env.FAMILIES ? process.env.FAMILIES.split(',') : Object.keys(KINDS);
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .coach, #coach, .risePlate, .rise, #risePlates, .rp, [class*=rise], [class*=Rise] { display: none !important; }';

const srv = serve('out/web', PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const TIMES = [120, 330, 540, 760, 980];

const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
await page.goto(`http://localhost:${PORT}/?x=1`);
await page.evaluate(([heroes, tutorials]) => {
  localStorage.clear();
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 0, unlocked: heroes, party: heroes.slice(0, 5), chapel: true, xp: {}, bestStage: 14, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], tutorials }));
}, [Object.values(KINDS), TUTORIALS]);
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
await page.waitForTimeout(1200);
await page.addStyleTag({ content: QUIET });

const files = [];
for (const family of ONLY) {
  const kind = KINDS[family];
  // (the hero alone on the board, its copy on the bench)
  await page.evaluate(async (kind) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 2, over: false, cleared: false, gold: 0, event: undefined, roster: [{ id: 100, kind, grade: 1, paid: 30 }, { id: 101, kind, grade: 1, paid: 30 }], squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 500));
    const b = g.b.board;
    let spot = null;
    for (let v = b.d - 2; v >= b.d - 3 && !spot; v--) for (const u of [3, 4, 2, 5]) if (!spot && g.canPut('100', [u, v])) spot = [u, v];
    g.put('100', spot);
    g.refresh();
    await new Promise((res) => setTimeout(res, 900));
  }, kind);
  const box = await page.evaluate(() => {
    const g = window.__game;
    const u = g.b.units.find((x) => x.tag === 100);
    const p = g.sprites.get(u.id).root.getGlobalPosition();
    const c = g.app.canvas.getBoundingClientRect();
    return { x: c.left + p.x, y: c.top + p.y };
  });
  const clip = { x: Math.max(0, box.x - 90), y: Math.max(0, box.y - 150), width: 180, height: 190 };
  await page.evaluate(() => window.__game.mergeHeroes(101, 100));
  const t0 = Date.now();
  const seen = { pose: false, strip: false };
  for (const [i, ms] of TIMES.entries()) {
    const wait = ms + 180 - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    const s = await page.evaluate(() => {
      const g = window.__game;
      const u = g.b.units.find((x) => x.tag === 100);
      const sp = g.sprites.get(u.id);
      const strip = g.fx.root.children.some((c) => c.constructor?.name !== 'Container' && c.visible && c.texture?.frame?.width === 96);
      return { pose: !!sp.flair, strip };
    });
    seen.pose ||= s.pose;
    seen.strip ||= s.strip;
    const f = `out/shots/flair/${family}-${i}.png`;
    await page.screenshot({ path: f, clip });
    files.push(f);
  }
  await page.waitForTimeout(900);
  const over = await page.evaluate(() => { const g = window.__game; const u = g.b.units.find((x) => x.tag === 100); return !g.sprites.get(u.id).flair && u.grade === 2; });
  check(seen.pose && seen.strip && over, `${family} (${kind}): merged to grade 2, its reaction played (pose ${seen.pose}, strip ${seen.strip}) and is over`);
}
await browser.close();
srv.close();
// (one strip a family, and every family on one sheet)
execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw, ImageFont
fams = sys.argv[1].split(',')
kinds = dict(zip(fams, sys.argv[2].split(',')))
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 20)
rows = []
for f in fams:
    ims = [Image.open(f'out/shots/flair/{f}-{i}.png').convert('RGB') for i in range(5)]
    w, h = ims[0].size
    row = Image.new('RGB', (w * 5 + 4 * 4, h + 30), (24, 20, 16))
    ImageDraw.Draw(row).text((4, 4), f'{f} ({kinds[f]})', font=font, fill=(245, 220, 160))
    for i, im in enumerate(ims):
        row.paste(im, (i * (w + 4), 30))
    q = row.quantize(colors=256)
    q.save(f'${OUT}/flair-{f}.png', optimize=True)
    rows.append(row)
cols = 2
rw, rh = rows[0].size
sheet = Image.new('RGB', (cols * rw + 8, -(-len(rows) // cols) * rh), (24, 20, 16))
for i, r in enumerate(rows):
    sheet.paste(r, ((i % cols) * (rw + 8), (i // cols) * rh))
sheet = sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS)
sheet.quantize(colors=256).save('${OUT}/flair-all.png', optimize=True)
`, ONLY.join(','), ONLY.map((f) => KINDS[f]).join(',')]);
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
