// KING-CASTS clips (docs/notes/king-casts.md): a montage for the owner, each of the ten kings on its disc casting two of its spells, each
// spell sent its own way with the king's flourish. At 393x852, device pixel ratio 2, the camera close on the king and its target. Each
// spell is the sim's own cast (`castSpell`, with the mana filled), so its own effect lands too; where the sim will not cast it (no fallen
// to raise, no room), the king's cast alone is played (`KingField.events`).
//
// As tools/combat-king/clips.mjs, the page's loop is stopped and the game stepped a thirtieth of a second at a time, a picture after each
// step (this container draws WebGL in software); the film plays at the game's own speed.
//
//   npm run web && node tools/king-casts/clips.mjs [--out docs/samples/king-casts/clips] [--rulers frost_witch,ash_empress] [--montage-only]
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, launch } from '../calmap/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = opt('--out', 'docs/samples/king-casts/clips');
const TMP = opt('--tmp', '/tmp/king-casts-clips');
const FPS = 30;
const DT = 1000 / FPS;
/** Each spell's share of the film (s): the wind-up, the way there and the landing. */
const EACH = 1.4;
const CASTS = {
  iron_stag: ['spearThrow', 'pikeWall'],
  ash_empress: ['ember', 'firewall'],
  sun_viper: ['viperStrike', 'smite'],
  frost_witch: ['iceShard', 'hail'],
  rose_duchess: ['snare', 'hex'],
  moon_oracle: ['fallingStar', 'gravityWell'],
  storm_corsair: ['chain', 'gale'],
  gilded_necromancer: ['graveBolt', 'bonewall'],
  ember_sovereign: ['meteor', 'cinders'],
  starlit_empress: ['comet', 'moonbeam'],
};
const RULERS = opt('--rulers', Object.keys(CASTS).join(',')).split(',');
const NAMES = { iron_stag: 'Iron Stag', ash_empress: 'Ash Empress', sun_viper: 'Sun Viper', frost_witch: 'Frost Witch', rose_duchess: 'Rose Duchess', moon_oracle: 'Moon Oracle', storm_corsair: 'Storm Corsair', gilded_necromancer: 'Gilded Necromancer', ember_sovereign: 'Ember Sovereign', starlit_empress: 'Starlit Empress' };
const SPELL_NAMES = { spearThrow: 'Spear Throw', pikeWall: 'Pike Wall', ember: 'Ember', firewall: 'Wall of Fire', viperStrike: 'Viper Strike', smite: 'Smite', iceShard: 'Ice Shard', hail: 'Hail', snare: 'Thorn Snare', hex: 'Hex', fallingStar: 'Falling Star', gravityWell: 'Gravity Well', chain: 'Chain Lightning', gale: 'Gale', graveBolt: 'Grave Bolt', bonewall: 'Bone Wall', meteor: 'Meteor', cinders: 'Cinders', comet: 'Comet', moonbeam: 'Moonbeam' };
const PORT = 8178;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const ALL = Object.keys(CASTS);
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, king: { xp: 0, told: 1, converted: true, owned: ALL, trees: {} } };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #result, #waveNotes, .twinNote, #hireHint { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();

async function film(ruler) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', ruler, e.message));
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
    // (the sheets of the casts warmed by one cast unfilmed, far off)
    g.kingField.events([{ kind: 'spell', id: 'ember', u: 0, v: 0 }], g.b);
    for (let i = 0; i < 50; i++) g.frame(33, 33);
  });
  await page.waitForTimeout(800);
  const dir = `${TMP}/${ruler}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let f = 0;
  for (const id of CASTS[ruler]) {
    const n = Math.round(EACH * FPS);
    for (let i = 0; i < n; i++) {
      await page.evaluate(([i, dt, id, castAt]) => {
        const g = window.__game;
        const b = g.b;
        const k = g.kingField;
        if (i === 0) {
          // (the foe nearest the king: the shot holds the king and its target)
          const foes = b.units.filter((u) => u.side === 'foe' && u.alive);
          const near = (u) => { const p = g.sprites.get(u.id)?.root; return p ? Math.hypot(p.x - k.px, p.y - k.py) : 1e9; };
          const foe = foes.sort((a, c) => near(a) - near(c))[0];
          const fp = foe ? g.sprites.get(foe.id)?.root : null;
          window.__clip = { foe, aim: fp ? { x: k.px + (fp.x - k.px) * 0.42, y: k.py + (fp.y - k.py) * 0.42 - 50 } : { x: k.px + 40, y: k.py - 120 } };
        }
        if (i === castAt) {
          const foe = window.__clip.foe;
          const u = foe ? foe.u : 3;
          const v = foe ? foe.v : 3;
          b.spells.mana = 10;
          for (const s of Object.keys(b.spells.ready)) b.spells.ready[s] = 0;
          if (!window.__castSpell?.(b, id, u, v)) k.events([{ kind: 'spell', id, u, v }], b);
        }
        g.frame(dt, dt);
        g.takeCam?.();
        g.held = null;
        g.zoom = g.tzoom = Math.min(g.camLimits().hi, 1.45);
        g.cx = g.tx = window.__clip.aim.x;
        g.cy = g.ty = window.__clip.aim.y;
        g.place();
        g.app.render();
      }, [i, DT, id, 4]);
      await page.screenshot({ path: `${dir}/${String(f++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
    }
  }
  await ctx.close();
  return dir;
}

// (`--montage-only`: the montage cut again from the frames already filmed)
const made = [];
for (const r of RULERS) {
  made.push([r, args.includes('--montage-only') ? `${TMP}/${r}` : await film(r)]);
  console.log('filmed', r);
}
await browser.close();
srv.close();

// (the montage: every king's two casts, the king's name and the spell at the foot, 590x1278, under 4 MB)
const n = Math.round(EACH * FPS);
const font = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf';
const parts = made.map(([, dir]) => ['-framerate', String(FPS), '-i', `${dir}/%04d.jpg`]).flat();
const label = (r, i) => {
  const [a, b] = CASTS[r].map((id) => SPELL_NAMES[id] ?? id);
  const say = (t) => t.replace(/'/g, '');
  return `drawtext=fontfile=${font}:text='${say(NAMES[r])}':fontcolor=0xffe9b0:fontsize=34:borderw=3:bordercolor=0x1a1208:box=1:boxcolor=0x140e08@0.82:boxborderw=10:x=(w-text_w)/2:y=h-156,` +
    `drawtext=fontfile=${font}:text='${say(a)}':enable='lt(n,${n})':fontcolor=0xffffff:fontsize=26:borderw=3:bordercolor=0x1a1208:box=1:boxcolor=0x140e08@0.82:boxborderw=8:x=(w-text_w)/2:y=h-106,` +
    `drawtext=fontfile=${font}:text='${say(b)}':enable='gte(n,${n})':fontcolor=0xffffff:fontsize=26:borderw=3:bordercolor=0x1a1208:box=1:boxcolor=0x140e08@0.82:boxborderw=8:x=(w-text_w)/2:y=h-106`;
};
const filter = made.map(([r], i) => `[${i}:v]setpts=PTS-STARTPTS,scale=590:1278,${label(r, i)}[v${i}]`).join(';') + ';' + made.map((_, i) => `[v${i}]`).join('') + `concat=n=${made.length}:v=1:a=0[out]`;
const mont = `${OUT}/montage.mp4`;
for (let crf = 26; ; crf += 2) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...parts, '-filter_complex', filter, '-map', '[out]', '-r', String(FPS), '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', mont]);
  const mb = statSync(mont).size / 1048576;
  if (mb <= 3.9 || crf >= 36) {
    console.log(`${mont}: ${mb.toFixed(2)} MB (crf ${crf})`);
    break;
  }
}
