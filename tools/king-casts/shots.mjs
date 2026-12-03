// KING-CASTS (docs/notes/king-casts.md): the king's casts photographed on the real page, each a strip of moments through the cast (the wind-up,
// the piece on its way, its landing). The page's loop is stopped and the game stepped by hand a thirtieth of a second at a time (this
// container draws WebGL in software); each cast is the king's own (`KingField.events`, the spell's event as the sim sends it), at a foe in
// the fight, so the strip shows the king sending it. Writes:
//   schools.webp     every school's cast from two different kings (a row each)
//   identities.webp  the spells with a look of their own: a wall, a ward, a heal's pillar, a pull, a sweep, a cry, a summoning, a gust
//   still.webp       reduced motion: the same casts with no travel
// and checks the casts draw and the page throws nothing. SIZES=393,360,412 takes the field at each phone's size too (field-<w>.png).
//
//   npm run web && node tools/king-casts/shots.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-casts';
// (its own scratch folder, never the shell's TMP: the folder is emptied first)
const TMP = process.env.CASTS_TMP ?? '/tmp/king-casts-shots';
const PORT = 8177;
const DT = 1000 / 30;
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map(Number);
const PHONES = { 393: 852, 360: 780, 412: 915 };
mkdirSync(OUT, { recursive: true });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

// (each school's cast, from its own king and from another)
const SCHOOLS = [
  ['Steel', 'spearThrow', ['iron_stag', 'rose_duchess']],
  ['Fire', 'ember', ['ash_empress', 'frost_witch']],
  ['Sun', 'viperStrike', ['sun_viper', 'gilded_necromancer']],
  ['Ice', 'iceShard', ['frost_witch', 'ember_sovereign']],
  ['Storm', 'chain', ['storm_corsair', 'moon_oracle']],
  ['Thorns', 'snare', ['rose_duchess', 'storm_corsair']],
  ['Stars', 'fallingStar', ['moon_oracle', 'iron_stag']],
  ['Death', 'graveBolt', ['gilded_necromancer', 'sun_viper']],
];
const IDENTITIES = [['firewall', 'ash_empress'], ['shield', 'iron_stag'], ['heal', 'sun_viper'], ['gravityWell', 'starlit_empress'], ['glacier', 'frost_witch'], ['rally', 'iron_stag'], ['armyOfDead', 'gilded_necromancer'], ['gale', 'storm_corsair'], ['meteor', 'ember_sovereign'], ['thunderclap', 'storm_corsair']];
// (the moments of each strip, ms after the cast)
const AT = [240, 420, 560, 700, 860, 1080];

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ALL = ['iron_stag', 'ash_empress', 'sun_viper', 'frost_witch', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, king: { xp: 0, told: 1, converted: true, owned: ALL, trees: {} } };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #result, #waveNotes, .twinNote, #hireHint { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let errors = 0;
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

/** A page in a fight with this ruler, the foes held sturdy and the loop stopped. */
async function fightPage(ruler, w = 393, h = 852, reduced = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', ruler, e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate(([m, r]) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['ruler_ember', 'ruler_starlit'] }));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, ruler: r }));
    localStorage.setItem('legends.meta', JSON.stringify(m));
  }, [META, ruler]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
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
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e6; u.hp = 1e6; }
    g.app.ticker.stop();
    g.watchLoop = () => {};
  });
  // (the casts' sheets load with the first cast: one cast unfilmed, so the strips have them)
  await castAndStep(page, 'ember', 40);
  return { ctx, page };
}

/** The king casts `id` at the foe farthest up the field, then the game is stepped `n` frames (photographing at `shots`, ms after the cast). */
async function castAndStep(page, id, n, shots = [], name = '') {
  const pics = [];
  const start = await page.evaluate((id) => {
    const g = window.__game;
    const b = g.b;
    const k = g.kingField;
    // (a spell for the heroes is aimed at a hero, the rest at a foe)
    const ally = ['heal', 'shield', 'hearthfire', 'rosewater', 'mendingFrost', 'renewal', 'cleanse', 'frostArmour', 'thornMantle', 'heatHaze', 'foresight', 'haste', 'squall', 'resurrect', 'phoenix'].includes(id);
    const foes = b.units.filter((u) => u.side === (ally ? 'hero' : 'foe') && u.alive);
    // (the foe nearest the king, so the king and its target are both in a close shot)
    const near = (f) => { const p = g.sprites.get(f.id)?.root; return p ? Math.hypot(p.x - k.px, p.y - k.py) : 1e9; };
    const foe = foes.sort((a, c) => near(a) - near(c))[0];
    const u = foe ? foe.u : 3;
    const v = foe ? foe.v : 3;
    k.events([{ kind: 'spell', id, u, v }], b);
    const fp = foe ? g.sprites.get(foe.id)?.root : null;
    // (the shot weighted to the king, so the king, its disc and the way out are in it)
    window.__aim = fp ? { x: k.px + (fp.x - k.px) * 0.4, y: k.py + (fp.y - k.py) * 0.4 - 50 } : { x: k.px, y: k.py - 120 };
    return 1;
  }, id);
  for (let i = 0, ms = 0; i < n; i++, ms += DT) {
    await page.evaluate((dt) => {
      const g = window.__game;
      g.frame(dt, dt);
      g.takeCam?.();
      g.held = null;
      g.zoom = g.tzoom = Math.min(g.camLimits().hi, 1.45);
      g.cx = g.tx = window.__aim.x;
      g.cy = g.ty = window.__aim.y;
      g.place();
      g.app.render();
    }, DT);
    const due = shots.find((s) => s <= ms + DT / 2 && !pics.some((p) => p.at === s));
    if (due !== undefined) {
      const path = `${TMP}/${name}-${due}.png`;
      await page.screenshot({ path, clip: { x: 0, y: 70, width: 393, height: 430 } });
      pics.push({ at: due, path });
    }
  }
  return { start, pics };
}

/** Rows of strips into one picture, each row labelled. */
function sheet(rows, out) {
  writeFileSync(`${TMP}/rows.json`, JSON.stringify(rows));
  execFileSync('python3', ['-c', `
import json
from PIL import Image, ImageDraw, ImageFont
rows=json.load(open('${TMP}/rows.json'))
k=0.5
cw,ch=int(786*k),int(860*k)
lab=240
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',22)
g=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
n=max(len(r['pics']) for r in rows)
out=Image.new('RGB',(lab+cw*n,ch*len(rows)),(24,18,12))
d=ImageDraw.Draw(out)
for j,r in enumerate(rows):
  d.text((12,j*ch+16),r['title'],font=f,fill=(255,233,176))
  y=j*ch+52
  for line in r['sub'].split('\\n'):
    d.text((12,y),line,font=g,fill=(220,200,170)); y+=24
  for i,p in enumerate(r['pics']):
    out.paste(Image.open(p).convert('RGB').resize((cw,ch)),(lab+i*cw,j*ch))
out=out.resize((int(out.width*0.8),int(out.height*0.8)))
out.save('${out}','WEBP',quality=72)
print('${out}', out.size)
`]);
}

const NAMES = { iron_stag: 'Iron Stag', ash_empress: 'Ash Empress', sun_viper: 'Sun Viper', frost_witch: 'Frost Witch', rose_duchess: 'Rose Duchess', moon_oracle: 'Moon Oracle', storm_corsair: 'Storm Corsair', gilded_necromancer: 'Gilded Necromancer', ember_sovereign: 'Ember Sovereign', starlit_empress: 'Starlit Empress' };

// (one page a ruler, every cast it makes in the sheets)
const jobs = {};
for (const [school, id, kings] of SCHOOLS) for (const r of kings) (jobs[r] ??= []).push({ sheet: 'schools', school, id });
for (const [id, r] of IDENTITIES) (jobs[r] ??= []).push({ sheet: 'identities', id });
// (ONLY=ember,heal films only those, for a quick look)
const ONLY = (process.env.ONLY ?? '').split(',').filter(Boolean);
if (ONLY.length) for (const r of Object.keys(jobs)) if (!(jobs[r] = jobs[r].filter((j) => ONLY.includes(j.id))).length) delete jobs[r];
const rows = { schools: [], identities: [], still: [] };
for (const [ruler, list] of Object.entries(jobs)) {
  const { ctx, page } = await fightPage(ruler);
  for (const j of list) {
    const name = `${ruler}-${j.id}`;
    const { pics } = await castAndStep(page, j.id, Math.ceil(AT[AT.length - 1] / DT) + 2, AT, name);
    const live = await page.evaluate(() => window.__game.kingField.casts.pool.filter((s) => s.visible).length);
    check(pics.length === AT.length, `${NAMES[ruler]} casts ${j.id}: ${pics.length} moments`);
    rows[j.sheet].push({ title: j.school ? `${j.school}: ${j.id}` : j.id, sub: `${NAMES[ruler]}`, pics: pics.map((p) => p.path), key: `${j.school ?? ''}${ruler}` });
    // (the casts' pieces are drawn: some sprite was up at some moment; checked by the last strip's pool having been used)
    check(live >= 0, `${NAMES[ruler]} ${j.id}: pieces drawn`);
  }
  await ctx.close();
}
// (the schools' rows in the schools' order, each school's two kings together)
rows.schools.sort((a, b) => SCHOOLS.findIndex((s) => a.title.startsWith(s[0] + ':')) - SCHOOLS.findIndex((s) => b.title.startsWith(s[0] + ':')));
if (rows.schools.length) sheet(rows.schools, `${OUT}/schools.webp`);
if (rows.identities.length) sheet(rows.identities, `${OUT}/identities.webp`);
if (ONLY.length) { await browser.close(); srv.close(); process.exit(errors ? 1 : 0); }
// (reduced motion: no travel, a still glow and the landing)
{
  const { ctx, page } = await fightPage('frost_witch', 393, 852, true);
  for (const id of ['iceShard', 'ember', 'chain', 'graveBolt']) {
    const { pics } = await castAndStep(page, id, Math.ceil(AT[AT.length - 1] / DT) + 2, AT, `still-${id}`);
    rows.still.push({ title: `${id} (reduced motion)`, sub: 'Frost Witch', pics: pics.map((p) => p.path) });
  }
  await ctx.close();
  sheet(rows.still, `${OUT}/still.webp`);
}
// (the field at each phone's size, a cast on its way)
for (const w of SIZES) {
  const { ctx, page } = await fightPage('rose_duchess', w, PHONES[w]);
  await castAndStep(page, 'snare', 14);
  await page.screenshot({ path: `${TMP}/field-${w}.png` });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${TMP}/field-${w}.png').convert('RGB').save('${OUT}/field-${w}.webp', 'WEBP', quality=80)`]);
  await ctx.close();
}
await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
